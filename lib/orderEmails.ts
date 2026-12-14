import { prisma } from "@/lib/prisma";
import { escapeHtml, sendMail, siteUrl } from "@/lib/mail";
import { formatPrice } from "@/lib/format";
import { formatUaPhone } from "@/lib/phone";
import { statusLabel } from "@/lib/orderStatus";
import { paymentLabel } from "@/lib/payment";
import { deliverySummary } from "@/lib/delivery";
import { orderPagePath } from "@/lib/orderAccess";

export type OrderEmailKind = "created" | "status" | "paid";

const SUBJECTS: Record<OrderEmailKind, (n: number, status: string) => string> = {
  created: (n) => `Замовлення #${n} оформлено — TechStore`,
  status: (n, s) => `Замовлення #${n}: ${statusLabel(s).toLowerCase()} — TechStore`,
  paid: (n) => `Оплату замовлення #${n} отримано — TechStore`,
};

const STATUS_TEXT: Record<string, string> = {
  PROCESSING: "Ми почали збирати ваше замовлення.",
  DELIVERING: "Замовлення вже в дорозі.",
  COMPLETED: "Замовлення видано. Дякуємо за покупку! Будемо вдячні за відгук про товар.",
  CANCELLED: "Замовлення скасовано.",
};

async function buildAndSend(orderId: string, kind: OrderEmailKind) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { user: true, pickupPoint: true, items: { include: { product: true } } },
  });
  if (!order) return;

  // Гость мог не указать email — тогда писать некуда
  const to = order.user?.email ?? order.guestEmail;
  if (!to) return;
  const greetingName = order.recipientName || order.user?.name || "";

  const lead =
    kind === "created"
      ? "Дякуємо! Ми отримали ваше замовлення."
      : kind === "paid"
        ? "Оплату успішно отримано. Дякуємо!"
        : STATUS_TEXT[order.status] ?? `Новий статус: ${statusLabel(order.status)}.`;

  const cancelledPaid = order.status === "CANCELLED" && order.paymentStatus === "PAID";
  const payLine = cancelledPaid
    ? "Оплату буде повернуто на картку протягом кількох робочих днів."
    : `Оплата: ${paymentLabel(order.paymentMethod, order.paymentStatus)}`;

  const orderUrl = `${siteUrl()}${orderPagePath(order)}`;
  const delivery = deliverySummary(order);
  const deliveryText = [delivery.title, ...delivery.lines].join(", ");

  const text = [
    greetingName ? `Вітаємо, ${greetingName}!` : "Вітаємо!",
    "",
    lead,
    "",
    `Замовлення #${order.number} · статус: ${statusLabel(order.status)}`,
    ...order.items.map((i) => `• ${i.product.name} × ${i.quantity} — ${formatPrice(i.price * i.quantity)}`),
    order.deliveryCost > 0 ? `Доставка: ${formatPrice(order.deliveryCost)}` : "",
    `Разом: ${formatPrice(order.totalAmount)}`,
    payLine,
    `Отримання: ${deliveryText}`,
    order.recipientPhone ? `Телефон отримувача: ${formatUaPhone(order.recipientPhone)}` : "",
    "",
    `Деталі замовлення: ${orderUrl}`,
  ]
    .filter((line, idx, arr) => line !== "" || arr[idx - 1] !== "")
    .join("\n");

  const rows = order.items
    .map(
      (i) => `<tr>
        <td style="padding:8px 0;border-bottom:1px solid #eee">${escapeHtml(i.product.name)} × ${i.quantity}</td>
        <td style="padding:8px 0;border-bottom:1px solid #eee;text-align:right;white-space:nowrap">${escapeHtml(formatPrice(i.price * i.quantity))}</td>
      </tr>`
    )
    .join("");

  const html = `<!doctype html>
<html lang="uk"><body style="margin:0;background:#f4f4f5;font-family:Arial,Helvetica,sans-serif;color:#18181b">
  <div style="max-width:560px;margin:0 auto;padding:24px">
    <div style="background:#fff;border-radius:16px;padding:28px">
      <p style="margin:0 0 4px;font-size:20px;font-weight:bold;color:#7c3aed">TechStore</p>
      <h1 style="margin:16px 0 8px;font-size:22px">Замовлення #${order.number}</h1>
      <p style="margin:0 0 4px">${greetingName ? `Вітаємо, ${escapeHtml(greetingName)}!` : "Вітаємо!"}</p>
      <p style="margin:0 0 20px">${escapeHtml(lead)}</p>
      <p style="margin:0 0 12px"><b>Статус:</b> ${escapeHtml(statusLabel(order.status))}</p>
      <table style="width:100%;border-collapse:collapse;font-size:14px">${rows}
        ${order.deliveryCost > 0 ? `<tr><td style="padding:8px 0;border-bottom:1px solid #eee">Доставка</td><td style="padding:8px 0;border-bottom:1px solid #eee;text-align:right;white-space:nowrap">${escapeHtml(formatPrice(order.deliveryCost))}</td></tr>` : ""}
        <tr><td style="padding:12px 0;font-weight:bold">Разом</td>
        <td style="padding:12px 0;text-align:right;font-weight:bold;white-space:nowrap">${escapeHtml(formatPrice(order.totalAmount))}</td></tr>
      </table>
      <p style="margin:8px 0;font-size:14px">${escapeHtml(payLine)}</p>
      <p style="margin:8px 0;font-size:14px"><b>${escapeHtml(delivery.title)}</b>${delivery.lines.map((l) => `<br><span style="color:#71717a">${escapeHtml(l)}</span>`).join("")}</p>
      <p style="margin:24px 0 0"><a href="${orderUrl}" style="display:inline-block;background:#7c3aed;color:#fff;text-decoration:none;padding:12px 20px;border-radius:10px">Переглянути замовлення</a></p>
    </div>
    <p style="text-align:center;color:#a1a1aa;font-size:12px;margin-top:16px">Цей лист надіслано автоматично, відповідати на нього не потрібно.</p>
  </div>
</body></html>`;

  await sendMail({ to, subject: SUBJECTS[kind](order.number, order.status), html, text });
}

/**
 * Письмо покупателю о заказе. Ошибка почты не должна ломать оформление
 * или смену статуса, поэтому она только логируется. Вызывать через after(),
 * чтобы ответ клиенту не ждал SMTP.
 */
export async function sendOrderEmail(orderId: string, kind: OrderEmailKind) {
  try {
    await buildAndSend(orderId, kind);
  } catch (error) {
    console.error(`Order email (${kind}) error:`, error);
  }
}
