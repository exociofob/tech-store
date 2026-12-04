import { prisma } from "@/lib/prisma";
import Link from "next/link";
import Image from "next/image";
import ProductActions from "@/components/admin/ProductActions";
import { formatPrice } from "@/lib/format";

export default async function AdminProducts() {
  const products = await prisma.product.findMany({
    include: {
      category: true,
      brand: true,
      inventories: { select: { quantity: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const hiddenCount = products.filter((p) => !p.isActive).length;

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white">Управління товарами</h1>
          <p className="text-zinc-500 text-sm mt-1">
            Усього {products.length}
            {hiddenCount > 0 && `, приховано ${hiddenCount}`}
          </p>
        </div>
        <Link
          href="/admin/products/new"
          className="self-start px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl transition-colors shadow-lg shadow-purple-500/20"
        >
          + Додати товар
        </Link>
      </div>

      <div className="bg-zinc-900 border border-white/10 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[760px]">
            <thead className="bg-zinc-800/50 text-zinc-400">
              <tr>
                <th className="px-6 py-4 font-medium">Назва</th>
                <th className="px-6 py-4 font-medium">Бренд</th>
                <th className="px-6 py-4 font-medium">Категорія</th>
                <th className="px-6 py-4 font-medium text-right">Ціна</th>
                <th className="px-6 py-4 font-medium text-right">Залишок</th>
                <th className="px-6 py-4 font-medium text-right">Дії</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {products.map((product) => {
                const stock = product.inventories.reduce((sum, i) => sum + i.quantity, 0);
                return (
                  <tr
                    key={product.id}
                    className={`hover:bg-white/5 transition-colors ${product.isActive ? "" : "opacity-60"}`}
                  >
                    <td className="px-6 py-3">
                      <Link
                        href={`/admin/products/${product.id}`}
                        className="flex items-center gap-3 text-white font-medium hover:text-purple-300"
                      >
                        <div className="relative w-10 h-10 rounded-lg bg-zinc-200 overflow-hidden flex-shrink-0">
                          {product.image && (
                            <Image
                              src={product.image}
                              alt=""
                              fill
                              sizes="40px"
                              className="object-contain p-1 mix-blend-multiply"
                            />
                          )}
                        </div>
                        <span>
                          {product.name}
                          {!product.isActive && (
                            <span className="ml-2 px-2 py-0.5 rounded-full bg-yellow-500/10 text-yellow-400 text-xs font-semibold">
                              приховано
                            </span>
                          )}
                        </span>
                      </Link>
                    </td>
                    <td className="px-6 py-3 text-zinc-400">{product.brand.name}</td>
                    <td className="px-6 py-3 text-zinc-400">{product.category.name}</td>
                    <td className="px-6 py-3 text-white font-bold text-right">
                      {formatPrice(product.price)}
                    </td>
                    <td
                      className={`px-6 py-3 text-right font-semibold ${
                        stock > 10 ? "text-green-400" : stock > 0 ? "text-yellow-400" : "text-red-400"
                      }`}
                    >
                      {stock} шт.
                    </td>
                    <td className="px-6 py-3 text-right">
                      <ProductActions productId={product.id} productName={product.name} isActive={product.isActive} />
                    </td>
                  </tr>
                );
              })}

              {products.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-zinc-500">
                    Товарів ще немає.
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
