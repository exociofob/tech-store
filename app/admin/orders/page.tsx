import { prisma } from "@/lib/prisma";

export default async function AdminOrders() {
  const orders = await prisma.order.findMany({
    include: {
      user: true,
      pickupPoint: true,
    },
    orderBy: { createdAt: "desc" },
  });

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
    <div>
      <h1 className="text-3xl font-bold text-white mb-8">Управління замовленнями</h1>

      <div className="bg-zinc-900 border border-white/10 rounded-2xl overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-zinc-800/50 text-zinc-400">
            <tr>
              <th className="px-6 py-4 font-medium">ID Замовлення</th>
              <th className="px-6 py-4 font-medium">Клієнт</th>
              <th className="px-6 py-4 font-medium">Дата</th>
              <th className="px-6 py-4 font-medium">Сума</th>
              <th className="px-6 py-4 font-medium">Пункт видачі</th>
              <th className="px-6 py-4 font-medium">Статус</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {orders.map((order) => (
              <tr key={order.id} className="hover:bg-white/5 transition-colors">
                <td className="px-6 py-4 text-zinc-400 font-mono text-xs">{order.id}</td>
                <td className="px-6 py-4 text-white">
                  <div>{order.user.name}</div>
                  <div className="text-xs text-zinc-500">{order.user.email}</div>
                </td>
                <td className="px-6 py-4 text-zinc-400">
                  {new Date(order.createdAt).toLocaleDateString()}
                </td>
                <td className="px-6 py-4 text-white font-bold">${order.totalAmount.toLocaleString()}</td>
                <td className="px-6 py-4 text-zinc-400">{order.pickupPoint?.name || "Доставка"}</td>
                <td className="px-6 py-4">
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${getStatusColor(order.status)}`}>
                    {order.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
