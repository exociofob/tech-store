import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import OrderStatusControl from "@/components/admin/OrderStatusControl";
import { formatUaPhone } from "@/lib/phone";
import { formatPrice } from "@/lib/format";
import { paymentBadge } from "@/lib/payment";
import { deliverySummary } from "@/lib/delivery";

export default async function AdminOrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      user: true,
      pickupPoint: true,
      items: { include: { product: { include: { brand: true } } } },
    },
  });

  if (!order) notFound();

  const itemsCount = order.items.reduce((sum, i) => sum + i.quantity, 0);
  const delivery = deliverySummary(order);

  return (
    <div className="max-w-5xl">
      <Link href="/admin/orders" className="text-sm text-zinc-400 hover:text-white">
        ← Усі замовлення
      </Link>

      <div className="mt-4 mb-8">
        <h1 className="text-3xl font-bold text-white">Замовлення #{order.number}</h1>
        <p className="text-zinc-600 font-mono text-xs mt-1 break-all">{order.id}</p>
        <p className="text-zinc-400 text-sm mt-2">
          Створено {new Date(order.createdAt).toLocaleString("uk-UA")}
          {order.updatedAt.getTime() !== order.createdAt.getTime() &&
            ` · оновлено ${new Date(order.updatedAt).toLocaleString("uk-UA")}`}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <section className="bg-zinc-900 border border-white/10 rounded-2xl p-6 lg:col-span-1">
          <h2 className="text-white font-semibold mb-4">Статус</h2>
          <OrderStatusControl orderId={order.id} status={order.status} />
          <div className="mt-4 pt-4 border-t border-white/10">
            <p className="text-zinc-500 text-xs mb-2">Оплата</p>
            <span className={`px-3 py-1 rounded-full text-xs font-bold ${paymentBadge(order.paymentMethod, order.paymentStatus).className}`}>
              {paymentBadge(order.paymentMethod, order.paymentStatus).text}
            </span>
            {order.paidAt && (
              <p className="text-zinc-400 text-xs mt-2">
                {new Date(order.paidAt).toLocaleString("uk-UA")}
                {order.paymentRef && ` · LiqPay ${order.paymentRef}`}
              </p>
            )}
            {order.status === "CANCELLED" && order.paymentStatus === "PAID" && (
              <p className="text-amber-400 text-xs mt-2">Замовлення скасовано після оплати — поверніть кошти в кабінеті LiqPay.</p>
            )}
          </div>
        </section>

        <section className="bg-zinc-900 border border-white/10 rounded-2xl p-6">
          <h2 className="text-white font-semibold mb-4">Отримувач</h2>
          {order.recipientName ? (
            <>
              <p className="text-white">{order.recipientName}</p>
              {order.recipientPhone && (
                <a href={`tel:${order.recipientPhone}`} className="text-zinc-300 text-sm hover:text-white">
                  {formatUaPhone(order.recipientPhone)}
                </a>
              )}
            </>
          ) : (
            <p className="text-zinc-500 text-sm">Не вказано (старе замовлення)</p>
          )}
          <div className="mt-4 pt-4 border-t border-white/10">
            <p className="text-zinc-500 text-xs mb-1">Акаунт</p>
            {order.user ? (
              <>
                <p className="text-zinc-300 text-sm">{order.user.name}</p>
                <p className="text-zinc-400 text-sm">{order.user.email}</p>
              </>
            ) : (
              <>
                <p className="text-zinc-300 text-sm">Гість, без реєстрації</p>
                <p className="text-zinc-400 text-sm">{order.guestEmail ?? "email не вказано"}</p>
              </>
            )}
          </div>
        </section>

        <section className="bg-zinc-900 border border-white/10 rounded-2xl p-6">
          <h2 className="text-white font-semibold mb-4">Отримання</h2>
          <p className="text-white">{delivery.title}</p>
          {delivery.lines.map((line) => (
            <p key={line} className="text-zinc-400 text-sm">{line}</p>
          ))}
          {order.deliveryMethod !== "PICKUP" && (
            <p className="text-zinc-500 text-xs mt-3 pt-3 border-t border-white/10">
              {order.pickupPoint ? `Відправити з: ${order.pickupPoint.name}` : "Пункт відправлення не вказано"}
              {order.deliveryCost > 0 && ` · доставка ${formatPrice(order.deliveryCost)}`}
            </p>
          )}
        </section>
      </div>

      <section className="bg-zinc-900 border border-white/10 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[560px]">
            <thead className="bg-zinc-800/50 text-zinc-400">
              <tr>
                <th className="px-6 py-4 font-medium">Товар</th>
                <th className="px-6 py-4 font-medium text-right">Ціна</th>
                <th className="px-6 py-4 font-medium text-right">Кількість</th>
                <th className="px-6 py-4 font-medium text-right">Сума</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {order.items.map((item) => (
                <tr key={item.id}>
                  <td className="px-6 py-4">
                    <Link
                      href={`/product/${item.productId}`}
                      className="flex items-center gap-3 text-white hover:text-purple-300"
                    >
                      <div className="relative w-12 h-12 rounded-lg bg-white/5 overflow-hidden flex-shrink-0">
                        {item.product.image && (
                          <Image
                            src={item.product.image}
                            alt={item.product.name}
                            fill
                            sizes="48px"
                            className="object-contain p-1"
                          />
                        )}
                      </div>
                      <div>
                        <div>{item.product.name}</div>
                        <div className="text-xs text-zinc-500">{item.product.brand.name}</div>
                      </div>
                    </Link>
                  </td>
                  <td className="px-6 py-4 text-right text-zinc-300">
                    {formatPrice(item.price)}
                  </td>
                  <td className="px-6 py-4 text-right text-zinc-300">{item.quantity}</td>
                  <td className="px-6 py-4 text-right text-white font-semibold">
                    {formatPrice(item.price * item.quantity)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t border-white/10">
              <tr>
                <td className="px-6 py-4 text-zinc-400" colSpan={2}>
                  Разом{order.deliveryCost > 0 && ` (з доставкою ${formatPrice(order.deliveryCost)})`}
                </td>
                <td className="px-6 py-4 text-right text-zinc-300">{itemsCount} шт.</td>
                <td className="px-6 py-4 text-right text-white font-bold text-lg">
                  {formatPrice(order.totalAmount)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
    </div>
  );
}
