import { prisma } from "@/lib/prisma";
import { formatPrice } from "@/lib/format";

export default async function AdminDashboard() {
  const [usersCount, productsCount, ordersCount, totalRevenue] = await Promise.all([
    prisma.user.count(),
    prisma.product.count(),
    prisma.order.count(),
    prisma.order.aggregate({
      _sum: { totalAmount: true },
      where: { status: "COMPLETED" },
    }),
  ]);

  return (
    <div>
      <h1 className="text-3xl font-bold text-white mb-8">Дашборд</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-zinc-900 border border-white/10 rounded-2xl p-6">
          <h3 className="text-zinc-400 text-sm font-medium mb-2">Всього користувачів</h3>
          <p className="text-3xl font-bold text-white">{usersCount}</p>
        </div>
        
        <div className="bg-zinc-900 border border-white/10 rounded-2xl p-6">
          <h3 className="text-zinc-400 text-sm font-medium mb-2">Товарів у каталозі</h3>
          <p className="text-3xl font-bold text-white">{productsCount}</p>
        </div>
        
        <div className="bg-zinc-900 border border-white/10 rounded-2xl p-6">
          <h3 className="text-zinc-400 text-sm font-medium mb-2">Всього замовлень</h3>
          <p className="text-3xl font-bold text-white">{ordersCount}</p>
        </div>
        
        <div className="bg-zinc-900 border border-white/10 rounded-2xl p-6">
          <h3 className="text-zinc-400 text-sm font-medium mb-2">Виручка (завершені)</h3>
          <p className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-emerald-600">
            {formatPrice(totalRevenue._sum.totalAmount ?? 0)}
          </p>
        </div>
      </div>
    </div>
  );
}
