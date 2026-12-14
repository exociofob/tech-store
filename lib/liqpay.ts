import { createHash, timingSafeEqual } from "crypto";
import { prisma } from "@/lib/prisma";
import { siteUrl } from "@/lib/mail";

/**
 * Онлайн-оплата через LiqPay (https://www.liqpay.ua/documentation/api/aquiring/checkout/doc).
 * Ключи — в .env. Для тестов берите sandbox-ключи из кабинета LiqPay и LIQPAY_SANDBOX=1:
 * деньги не списываются.
 */

const CHECKOUT_URL = "https://www.liqpay.ua/api/3/checkout";
const API_URL = "https://www.liqpay.ua/api/request";

export function liqpayEnabled() {
  return Boolean(process.env.LIQPAY_PUBLIC_KEY && process.env.LIQPAY_PRIVATE_KEY);
}

function sign(data: string) {
  const key = process.env.LIQPAY_PRIVATE_KEY ?? "";
  return createHash("sha1").update(key + data + key).digest("base64");
}

function encode(params: Record<string, unknown>) {
  const data = Buffer.from(JSON.stringify(params)).toString("base64");
  return { data, signature: sign(data) };
}

export function verifySignature(data: string, signature: string) {
  const expected = Buffer.from(sign(data));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

export type LiqpayResult = {
  status?: string;
  order_id?: string;
  amount?: number;
  currency?: string;
  payment_id?: number | string;
  err_description?: string;
};

export function decodeData(data: string): LiqpayResult | null {
  try {
    return JSON.parse(Buffer.from(data, "base64").toString("utf8"));
  } catch {
    return null;
  }
}

/** Поля формы, которую браузер отправляет POST-ом на страницу оплаты LiqPay. */
export function checkoutForm(order: {
  id: string;
  number: number;
  totalAmount: number;
  userId: string | null;
  accessToken: string | null;
}) {
  const base = siteUrl();
  // Покупатель с аккаунтом возвращается в кабинет, гость — на страницу своего заказа
  const resultUrl =
    !order.userId && order.accessToken
      ? `${base}/order/${order.accessToken}?paid=1`
      : `${base}/profile?paid=${order.id}`;
  const { data, signature } = encode({
    version: 3,
    public_key: process.env.LIQPAY_PUBLIC_KEY,
    action: "pay",
    amount: Math.round(order.totalAmount * 100) / 100,
    currency: "UAH",
    description: `Оплата замовлення #${order.number} у TechStore`,
    order_id: order.id,
    language: "uk",
    result_url: resultUrl,
    server_url: `${base}/api/payments/liqpay/callback`,
    ...(process.env.LIQPAY_SANDBOX === "1" ? { sandbox: "1" } : {}),
  });
  return { action: CHECKOUT_URL, data, signature };
}

const SUCCESS = new Set(["success", "sandbox"]);
const FAILURE = new Set(["failure", "error"]);

/**
 * Применяет ответ LiqPay к заказу. Возвращает true, если заказ только что стал оплаченным
 * (чтобы письмо «оплату получено» ушло ровно один раз).
 */
export async function applyLiqpayResult(result: LiqpayResult): Promise<boolean> {
  if (!result.order_id || !result.status) return false;

  const order = await prisma.order.findUnique({ where: { id: result.order_id } });
  if (!order || order.paymentMethod !== "LIQPAY") return false;

  if (SUCCESS.has(result.status)) {
    const sameAmount = Math.abs(Number(result.amount) - order.totalAmount) < 0.01;
    if (!sameAmount || result.currency !== "UAH") {
      console.error(`LiqPay: сума не збігається для замовлення #${order.number}`, result);
      return false;
    }
    const { count } = await prisma.order.updateMany({
      where: { id: order.id, paymentStatus: { not: "PAID" } },
      data: {
        paymentStatus: "PAID",
        paidAt: new Date(),
        paymentRef: result.payment_id != null ? String(result.payment_id) : null,
      },
    });
    return count > 0;
  }

  if (FAILURE.has(result.status)) {
    await prisma.order.updateMany({
      where: { id: order.id, paymentStatus: "UNPAID" },
      data: { paymentStatus: "FAILED" },
    });
  }
  return false;
}

/**
 * Спрашивает у LiqPay статус платежа. Нужен, когда callback не дошёл до сервера
 * (например, сайт запущен на localhost и LiqPay не может к нему достучаться).
 */
export async function fetchLiqpayStatus(orderId: string): Promise<LiqpayResult | null> {
  if (!liqpayEnabled()) return null;
  const { data, signature } = encode({
    version: 3,
    public_key: process.env.LIQPAY_PUBLIC_KEY,
    action: "status",
    order_id: orderId,
  });
  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ data, signature }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    return (await res.json()) as LiqpayResult;
  } catch (error) {
    console.error("LiqPay status error:", error);
    return null;
  }
}
