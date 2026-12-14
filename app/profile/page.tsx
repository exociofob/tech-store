import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import CancelOrderButton from "@/components/CancelOrderButton";
import { statusColor, statusLabel } from "@/lib/orderStatus";
import { formatUaPhone } from "@/lib/phone";
import { formatPrice } from "@/lib/format";
import { after } from "next/server";
import PayOrderButton from "@/components/PayOrderButton";
import { canPayOnline, paymentBadge } from "@/lib/payment";
import { applyLiqpayResult, fetchLiqpayStatus } from "@/lib/liqpay";
import { sendOrderEmail } from "@/lib/orderEmails";
import { deliverySummary } from "@/lib/delivery";
import { listAddresses } from "@/lib/addresses";
import ProfileDetails from "@/components/profile/ProfileDetails";
import ChangePassword from "@/components/profile/ChangePassword";
import AddressBook from "@/components/profile/AddressBook";

export const metadata = { title: "Особистий кабінет — TechStore" };

/**
 * Покупатель вернулся со страницы LiqPay (?paid=<id заказа>). Callback от LiqPay мог ещё
 * не прийти (или не дойти до localhost), поэтому сами спрашиваем статус платежа.
 */
async function syncReturnedPayment(orderId: string, userId: string) {
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order || order.userId !== userId || order.paymentMethod !== "LIQPAY") return null;
  if (order.paymentStatus !== "PAID") {
    const result = await fetchLiqpayStatus(order.id);
    if (result && (await applyLiqpayResult(result))) {
      after(() => sendOrderEmail(order.id, "paid"));
    }
  }
  return prisma.order.findUnique({ where: { id: orderId }, select: { number: true, paymentStatus: true } });
}

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ paid?: string | string[] }>;
}) {
  const session = await getServerSession(authOptions);

  if (!session || !session.user || !session.user.id) {
    redirect("/login?callbackUrl=/profile");
  }

  const userId = session.user.id;
  const { paid } = await searchParams;
  const returned = typeof paid === "string" ? await syncReturnedPayment(paid, userId) : null;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      orders: {
        include: {
          items: { include: { product: true } },
          pickupPoint: true,
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!user) {
    redirect("/login");
  }

  const addresses = await listAddresses(userId);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="text-3xl font-black text-white mb-8">Особистий кабінет</h1>

      {returned && (
        <div
          role="status"
          className={`mb-8 rounded-2xl border p-5 ${
            returned.paymentStatus === "PAID"
              ? "border-green-500/30 bg-green-500/10 text-green-300"
              : returned.paymentStatus === "FAILED"
                ? "border-red-500/30 bg-red-500/10 text-red-300"
                : "border-amber-500/30 bg-amber-500/10 text-amber-300"
          }`}
        >
          {returned.paymentStatus === "PAID"
            ? `Оплату замовлення #${returned.number} отримано. Дякуємо!`
            : returned.paymentStatus === "FAILED"
              ? `Оплата замовлення #${returned.number} не пройшла. Спробуйте ще раз кнопкою «Оплатити».`
              : `Оплата замовлення #${returned.number} ще обробляється. Оновіть сторінку за хвилину.`}
        </div>
      )}

      <div className="space-y-6 mb-12">
        <ProfileDetails
          name={user.name}
          email={user.email}
          phone={user.phone}
          createdAt={new Date(user.createdAt).toLocaleDateString("uk-UA")}
        />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <AddressBook initial={addresses} />
          <ChangePassword />
        </div>
      </div>

      <h2 className="text-2xl font-bold text-white mb-6">Історія замовлень</h2>

      {user.orders.length === 0 ? (
        <div className="text-center py-16 bg-zinc-900/50 border border-white/5 rounded-3xl">
          <p className="text-xl text-zinc-400 mb-6">У вас поки немає замовлень.</p>
          <Link href="/catalog" className="px-6 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-colors">
            Перейти до покупок
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {user.orders.map((order) => (
            <div key={order.id} className="bg-zinc-900 border border-white/10 rounded-2xl overflow-hidden">
              <div className="p-6 bg-zinc-800/50 border-b border-white/5 flex flex-wrap justify-between items-center gap-4">
                <div>
                  <p className="text-lg font-bold text-white">Замовлення #{order.number}</p>
                  <p className="text-sm text-zinc-400">
                    {new Date(order.createdAt).toLocaleString("uk-UA", { dateStyle: "long", timeStyle: "short" })}
                  </p>
                </div>
                <div className="text-right flex items-center gap-4">
                  <div>
                    <p className="text-lg font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-600">
                      {formatPrice(order.totalAmount)}
                    </p>
                    <div className="flex flex-wrap justify-end gap-2 mt-2">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${paymentBadge(order.paymentMethod, order.paymentStatus).className}`}>
                        {paymentBadge(order.paymentMethod, order.paymentStatus).text}
                      </span>
                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${statusColor(order.status)}`}>
                        {statusLabel(order.status)}
                      </span>
                    </div>
                  </div>
                  {canPayOnline(order) && <PayOrderButton orderId={order.id} />}
                  {(order.status === "NEW" || order.status === "PROCESSING") && (
                    <CancelOrderButton orderId={order.id} orderNumber={order.number} />
                  )}
                </div>
              </div>
              <div className="p-6">
                <h4 className="text-sm font-semibold text-white mb-3">Склад замовлення:</h4>
                <div className="space-y-3">
                  {order.items.map((item) => (
                    <div key={item.id} className="flex justify-between items-center gap-4 text-sm">
                      <Link href={`/product/${item.productId}`} className="text-zinc-300 hover:text-purple-400 transition-colors">
                        {item.product.name}
                      </Link>
                      <span className="flex items-center gap-4">
                        {order.status === "COMPLETED" && (
                          <Link href={`/product/${item.productId}#reviews`} className="text-xs text-purple-400 hover:text-purple-300 whitespace-nowrap">
                            Відгук
                          </Link>
                        )}
                        <span className="text-zinc-500 whitespace-nowrap">
                          {item.quantity} шт. × {formatPrice(item.price)}
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-6 pt-6 border-t border-white/5 grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <h4 className="text-sm font-semibold text-white mb-2">Отримання:</h4>
                    {(() => {
                      const d = deliverySummary(order);
                      return (
                        <>
                          <p className="text-sm text-zinc-300">{d.title}</p>
                          {d.lines.map((line) => (
                            <p key={line} className="text-sm text-zinc-400">{line}</p>
                          ))}
                          {order.deliveryCost > 0 && (
                            <p className="text-xs text-zinc-500 mt-0.5">Доставка: {formatPrice(order.deliveryCost)}</p>
                          )}
                        </>
                      );
                    })()}
                  </div>
                  {order.recipientName && (
                    <div>
                      <h4 className="text-sm font-semibold text-white mb-2">Отримувач:</h4>
                      <p className="text-sm text-zinc-300">{order.recipientName}</p>
                      {order.recipientPhone && (
                        <p className="text-sm text-zinc-400">{formatUaPhone(order.recipientPhone)}</p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
