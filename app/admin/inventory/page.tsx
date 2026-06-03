import { prisma } from "@/lib/prisma";

export default async function AdminInventory() {
  const inventories = await prisma.inventory.findMany({
    include: { 
      product: { include: { brand: true } },
      pickupPoint: true 
    },
    orderBy: { product: { name: "asc" } },
  });

  return (
    <div className="max-w-6xl mx-auto">
      <h1 className="text-3xl font-black text-white mb-8">Склад</h1>
      
      <div className="bg-zinc-900 border border-white/10 rounded-2xl overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-white/5 border-b border-white/10">
              <th className="p-4 text-sm font-semibold text-zinc-400">Товар</th>
              <th className="p-4 text-sm font-semibold text-zinc-400">Бренд</th>
              <th className="p-4 text-sm font-semibold text-zinc-400">Пункт видачі</th>
              <th className="p-4 text-sm font-semibold text-zinc-400">Залишок</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {inventories.map((inv) => (
              <tr key={inv.id} className="hover:bg-white/[0.02] transition-colors">
                <td className="p-4 text-white font-medium">
                  {inv.product.name}
                </td>
                <td className="p-4 text-zinc-300">
                  <span className="px-2 py-1 bg-white/10 rounded-md text-xs">
                    {inv.product.brand.name}
                  </span>
                </td>
                <td className="p-4 text-zinc-300">{inv.pickupPoint.name}</td>
                <td className="p-4">
                  <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-bold ${
                    inv.quantity > 10 
                      ? "bg-green-500/20 text-green-400" 
                      : inv.quantity > 0 
                        ? "bg-yellow-500/20 text-yellow-400" 
                        : "bg-red-500/20 text-red-400"
                  }`}>
                    {inv.quantity} шт.
                  </div>
                </td>
              </tr>
            ))}
            
            {inventories.length === 0 && (
              <tr>
                <td colSpan={4} className="p-8 text-center text-zinc-500">
                  Немає даних про склад.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
