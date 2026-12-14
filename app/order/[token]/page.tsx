import Link from "next/link";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { prisma } from "@/lib/prisma";
import CancelOrderButton from "@/components/CancelOrderButton";
import PayOrderButton from "@/components/PayOrderButton";
import { statusColor, statusLabel } from "@/lib/orderStatus";
import { canPayOnline, paymentBadge } from "@/lib/payment";
import { deliverySummary } from "@/lib/delivery";
import { formatPrice } from "@/lib/format";
import { formatUaPhone } from "@/lib/phone";
import { applyLiqpayResult, fetchLiqpayStatus } from "@/lib/liqpay";
import { sendOrderEmail } from "@/lib/orderEmails";

export const metadata = {
  title: "Замовлення — TechStore",
  robots: { index: false, follow: false },
};

const TOKEN_RE = /^[A-Za-z0-9_-]{32}$/;

/**
 * Страница заказа по секретной ссылке. Её получает гость после оформления и в письме,
 * поэтому заказ можно посмотреть, оплатить и отменить без аккаунта.
 */
export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ paid?: string }>;
}) {
  const { token } = await params;
  if (!TOKEN_RE.test(token)) notFound();

  const find = () =>
    prisma.order.findUnique({
      where: { accessToken: token },
      include: { items: { include: { product: true } }, pickupPoint: true },
    });

  let order = await find();
  if (!order) notFound();

  // Вернулись со страницы LiqPay: callback мог не дойти (localhost) — спрашиваем статус сами
  const { paid } = await searchParams;
  const returnedFromPayment = paid !== undefined && order.paymentMethod === "LIQPAY";
  if (returnedFromPayment && order.paymentStatus !== "PAID") {
    const result = await fetchLiqpayStatus(order.id);
    if (result && (await applyLiqpayResult(result))) {
      const orderId = order.id;
      after(() => sendOrderEmail(orderId, "paid"));
    }
    order = (await find()) ?? order;
  }

  const delivery = deliverySummary(order);
  const badge = paymentBadge(order.paymentMethod, order.paymentStatus);
  const canCancel = order.status === "NEW" || order.status === "PROCESSING";

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
      {returnedFromPayment && (
        <div
          role="status"
          className={`mb-8 rounded-2xl border p-5 ${
            order.paymentStatus === "PAID"
              ? "border-green-500/30 bg-green-500/10 text-green-300"
              : order.paymentStatus === "FAILED"
                ? "border-red-500/30 bg-red-500/10 text-red-300"
                : "border-amber-500/30 bg-amber-500/10 text-amber-300"
          }`}
        >
          {order.paymentStatus === "PAID"
            ? "Оплату отримано. Дякуємо!"
            : order.paymentStatus === "FAILED"
              ? "Оплата не пройшла. Спробуйте ще раз кнопкою «Оплатити»."
              : "Оплата ще обробляється. Оновіть сторінку за хвилину."}
        </div>
      )}

      <div className="flex flex-wrap items-start justify-between gap-4 mb-2">
        <h1 className="text-3xl font-black text-white">Замовлення #{order.number}</h1>
        <div className="flex flex-wrap gap-2">
          <span className={`px-3 py-1 rounded-full text-xs font-bold ${badge.className}`}>{badge.text}</span>
          <span className={`px-3 py-1 rounded-full text-xs font-bold ${statusColor(order.status)}`}>
            {statusLabel(order.status)}
          </span>
        </div>
      </div>
      <p className="text-zinc-400 text-sm mb-6">
        {new Date(order.createdAt).toLocaleString("uk-UA", { dateStyle: "long", timeStyle: "short" })}
      </p>

      {!order.userId && (
        <p className="mb-8 rounded-2xl border border-white/10 bg-zinc-900 p-4 text-sm text-zinc-400">
          Збережіть посилання на цю сторінку: за ним можна перевірити статус замовлення.
          {order.guestEmail ? ` Ми також надіслали його на ${order.guestEmail}.` : ""}
        </p>
      )}

      {(canPayOnline(order) || canCancel) && (
        <div className="flex flex-wrap gap-3 mb-8">
          {canPayOnline(order) && <PayOrderButton orderId={order.id} accessToken={token} />}
          {canCancel && <CancelOrderButton orderId={order.id} orderNumber={order.number} accessToken={token} />}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-6">
        <section className="bg-zinc-900 border border-white/10 rounded-2xl p-6">
          <h2 className="text-sm font-semibold text-white mb-2">Отримання</h2>
          <p className="text-sm text-zinc-300">{delivery.title}</p>
          {delivery.lines.map((line) => (
            <p key={line} className="text-sm text-zinc-400">{line}</p>
          ))}
        </section>
        {order.recipientName && (
          <section className="bg-zinc-900 border border-white/10 rounded-2xl p-6">
            <h2 className="text-sm font-semibold text-white mb-2">Отримувач</h2>
            <p className="text-sm text-zinc-300">{order.recipientName}</p>
            {order.recipientPhone && <p className="text-sm text-zinc-400">{formatUaPhone(order.recipientPhone)}</p>}
          </section>
        )}
      </div>

      <section className="bg-zinc-900 border border-white/10 rounded-2xl p-6">
        <h2 className="text-sm font-semibold text-white mb-4">Склад замовлення</h2>
        <div className="space-y-3">
          {order.items.map((item) => (
            <div key={item.id} className="flex justify-between items-center gap-4 text-sm">
              <Link href={`/product/${item.productId}`} className="text-zinc-300 hover:text-purple-400 transition-colors">
                {item.product.name}
              </Link>
              <span className="text-zinc-500 whitespace-nowrap">
                {item.quantity} шт. × {formatPrice(item.price)}
              </span>
            </div>
          ))}
          {order.deliveryCost > 0 && (
            <div className="flex justify-between gap-4 text-sm">
              <span className="text-zinc-300">Доставка</span>
              <span className="text-zinc-500">{formatPrice(order.deliveryCost)}</span>
            </div>
          )}
        </div>
        <div className="mt-6 pt-4 border-t border-white/10 flex justify-between items-end">
          <span className="text-white font-medium">Разом</span>
          <span className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-600">
            {formatPrice(order.totalAmount)}
          </span>
        </div>
      </section>

      <div className="mt-8 text-center">
        <Link href="/catalog" className="text-sm text-purple-400 hover:text-purple-300">
          Продовжити покупки →
        </Link>
      </div>
    </div>
  );
}
