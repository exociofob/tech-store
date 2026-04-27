import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import CancelOrderButton from "@/components/CancelOrderButton";

export default async function ProfilePage() {
  const session = await getServerSession(authOptions);

  if (!session || !session.user || !(session.user as any).id) {
    redirect("/login");
  }

  const userId = (session.user as any).id;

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

  const getStatusColor = (status: string) => {
    switch(status) {
      case "NEW": return "bg-blue-500/10 text-blue-400";
      case "PROCESSING": return "bg-yellow-500/10 text-yellow-400";
      case "DELIVERING": return "bg-purple-500/10 text-purple-400";
      case "COMPLETED": return "bg-green-500/10 text-green-400";
      case "CANCELLED": return "bg-red-500/10 text-red-400";
      default: return "bg-zinc-500/10 text-zinc-400";
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="text-3xl font-black text-white mb-8">Личный кабинет</h1>
      
      <div className="bg-zinc-900 border border-white/10 rounded-2xl p-6 mb-8">
        <h2 className="text-xl font-bold text-white mb-4">Информация о пользователе</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-zinc-400">
          <p><span className="font-semibold text-white">Имя:</span> {user.name}</p>
          <p><span className="font-semibold text-white">Email:</span> {user.email}</p>
          <p><span className="font-semibold text-white">Телефон:</span> {user.phone || "Не указан"}</p>
          <p><span className="font-semibold text-white">Дата регистрации:</span> {new Date(user.createdAt).toLocaleDateString()}</p>
        </div>
      </div>

      <h2 className="text-2xl font-bold text-white mb-6">История заказов</h2>
      
      {user.orders.length === 0 ? (
        <div className="text-center py-16 bg-zinc-900/50 border border-white/5 rounded-3xl">
          <p className="text-xl text-zinc-400 mb-6">У вас пока нет заказов.</p>
          <Link href="/" className="px-6 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-colors">
            Перейти к покупкам
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {user.orders.map((order) => (
            <div key={order.id} className="bg-zinc-900 border border-white/10 rounded-2xl overflow-hidden">
              <div className="p-6 bg-zinc-800/50 border-b border-white/5 flex flex-wrap justify-between items-center gap-4">
                <div>
                  <p className="text-sm text-zinc-400">Заказ № <span className="font-mono text-zinc-300">{order.id}</span></p>
                  <p className="text-sm text-zinc-400">{new Date(order.createdAt).toLocaleDateString()}</p>
                </div>
                <div className="text-right flex items-center gap-4">
                  <div>
                    <p className="text-lg font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-600">
                      ${order.totalAmount.toLocaleString()}
                    </p>
                    <span className={`px-3 py-1 rounded-full text-xs font-bold mt-2 inline-block ${getStatusColor(order.status)}`}>
                      {order.status}
                    </span>
                  </div>
                  {(order.status === "NEW" || order.status === "PROCESSING") && (
                    <CancelOrderButton orderId={order.id} />
                  )}
                </div>
              </div>
              <div className="p-6">
                <h4 className="text-sm font-semibold text-white mb-3">Состав заказа:</h4>
                <div className="space-y-3">
                  {order.items.map((item) => (
                    <div key={item.id} className="flex justify-between items-center text-sm">
                      <Link href={`/product/${item.productId}`} className="text-zinc-300 hover:text-purple-400 transition-colors">
                        {item.product.name}
                      </Link>
                      <span className="text-zinc-500">
                        {item.quantity} шт. x ${item.price.toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-6 pt-6 border-t border-white/5">
                  <h4 className="text-sm font-semibold text-white mb-2">Пункт выдачи:</h4>
                  <p className="text-sm text-zinc-400">
                    {order.pickupPoint?.name || "Доставка курьером"} ({order.pickupPoint?.address})
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
