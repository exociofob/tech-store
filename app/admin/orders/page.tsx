import Link from "next/link";
import { prisma } from "@/lib/prisma";
import OrderStatusControl from "@/components/admin/OrderStatusControl";
import { formatUaPhone } from "@/lib/phone";
import { formatPrice } from "@/lib/format";
import { paymentBadge } from "@/lib/payment";
import { DELIVERY_LABELS, isDeliveryMethod } from "@/lib/delivery";

export default async function AdminOrders() {
  const orders = await prisma.order.findMany({
    include: {
      user: true,
      pickupPoint: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <h1 className="text-3xl font-bold text-white mb-8">Управління замовленнями</h1>

      <div className="bg-zinc-900 border border-white/10 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[760px]">
            <thead className="bg-zinc-800/50 text-zinc-400">
              <tr>
                <th className="px-6 py-4 font-medium">Замовлення</th>
                <th className="px-6 py-4 font-medium">Клієнт</th>
                <th className="px-6 py-4 font-medium">Дата</th>
                <th className="px-6 py-4 font-medium">Сума</th>
                <th className="px-6 py-4 font-medium">Отримання</th>
                <th className="px-6 py-4 font-medium">Статус</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {orders.map((order) => (
                <tr key={order.id} className="hover:bg-white/5 transition-colors">
                  <td className="px-6 py-4">
                    <Link
                      href={`/admin/orders/${order.id}`}
                      className="font-semibold text-purple-300 hover:text-purple-200 underline-offset-4 hover:underline"
                    >
                      #{order.number}
                    </Link>
                  </td>
                  <td className="px-6 py-4 text-white">
                    <div>
                      {order.recipientName || order.user?.name || "—"}
                      {!order.userId && <span className="ml-2 text-[11px] text-zinc-500">гість</span>}
                    </div>
                    <div className="text-xs text-zinc-500">
                      {order.recipientPhone
                        ? formatUaPhone(order.recipientPhone)
                        : order.user?.email ?? order.guestEmail ?? ""}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-zinc-400">
                    {new Date(order.createdAt).toLocaleDateString("uk-UA")}
                  </td>
                  <td className="px-6 py-4 text-white font-bold">
                    {formatPrice(order.totalAmount)}
                    <div className={`mt-1 w-fit px-2 py-0.5 rounded-full text-[11px] font-semibold ${paymentBadge(order.paymentMethod, order.paymentStatus).className}`}>
                      {paymentBadge(order.paymentMethod, order.paymentStatus).text}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-zinc-400">
                    {order.deliveryMethod === "PICKUP"
                      ? order.pickupPoint?.name || "Самовивіз"
                      : isDeliveryMethod(order.deliveryMethod)
                        ? DELIVERY_LABELS[order.deliveryMethod]
                        : order.deliveryMethod}
                    {order.deliveryMethod !== "PICKUP" && order.deliveryCity && (
                      <div className="text-xs text-zinc-500">{order.deliveryCity}</div>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <OrderStatusControl orderId={order.id} status={order.status} compact />
                  </td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-zinc-500">
                    Замовлень поки немає.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
