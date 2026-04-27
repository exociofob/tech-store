import { prisma } from "@/lib/prisma";
import Link from "next/link";

export default async function AdminProducts() {
  const products = await prisma.product.findMany({
    include: {
      category: true,
      brand: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-white">Управление товарами</h1>
        <button className="px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl transition-colors shadow-lg shadow-purple-500/20">
          + Добавить товар
        </button>
      </div>

      <div className="bg-zinc-900 border border-white/10 rounded-2xl overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-zinc-800/50 text-zinc-400">
            <tr>
              <th className="px-6 py-4 font-medium">Название</th>
              <th className="px-6 py-4 font-medium">Бренд</th>
              <th className="px-6 py-4 font-medium">Категория</th>
              <th className="px-6 py-4 font-medium">Цена</th>
              <th className="px-6 py-4 font-medium text-right">Действия</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {products.map((product) => (
              <tr key={product.id} className="hover:bg-white/5 transition-colors">
                <td className="px-6 py-4 text-white font-medium">{product.name}</td>
                <td className="px-6 py-4 text-zinc-400">{product.brand.name}</td>
                <td className="px-6 py-4 text-zinc-400">{product.category.name}</td>
                <td className="px-6 py-4 text-white font-bold">${product.price.toLocaleString()}</td>
                <td className="px-6 py-4 text-right">
                  <button className="text-blue-400 hover:text-blue-300 mr-4">Ред.</button>
                  <button className="text-red-400 hover:text-red-300">Удалить</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
