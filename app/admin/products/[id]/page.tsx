import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import ProductForm from "@/components/admin/ProductForm";
import ProductActions from "@/components/admin/ProductActions";
import InventoryQuantityInput from "@/components/admin/InventoryQuantityInput";

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const [product, brands, categories] = await Promise.all([
    prisma.product.findUnique({
      where: { id },
      include: {
        brand: true,
        category: true,
        specifications: { orderBy: { id: "asc" } },
        inventories: { include: { pickupPoint: true }, orderBy: { pickupPoint: { name: "asc" } } },
        _count: { select: { orderItems: true } },
      },
    }),
    prisma.brand.findMany({ select: { name: true }, orderBy: { name: "asc" } }),
    prisma.category.findMany({ select: { name: true }, orderBy: { name: "asc" } }),
  ]);

  if (!product) notFound();

  return (
    <div className="max-w-5xl">
      <Link href="/admin/products" className="text-sm text-zinc-400 hover:text-white">
        ← Усі товари
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mt-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white">{product.name}</h1>
          <p className="text-zinc-400 text-sm mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
            {product.isActive ? (
              <span className="text-green-400">У каталозі</span>
            ) : (
              <span className="text-yellow-400">Приховано з каталогу</span>
            )}
            <span>Замовлень з товаром: {product._count.orderItems}</span>
            <Link href={`/product/${product.id}`} className="text-purple-400 hover:text-purple-300">
              Відкрити на сайті ↗
            </Link>
          </p>
        </div>
        <ProductActions
          productId={product.id}
          productName={product.name}
          isActive={product.isActive}
          showEdit={false}
          redirectAfterDelete="/admin/products"
        />
      </div>

      <ProductForm
        // Новый key сбрасывает форму после «Приховати/Показати», чтобы галочка не отставала
        key={`${product.id}-${product.updatedAt.getTime()}`}
        productId={product.id}
        initial={{
          name: product.name,
          brand: product.brand.name,
          category: product.category.name,
          price: String(product.price),
          description: product.description,
          images: product.images.length ? product.images : product.image ? [product.image] : [],
          isActive: product.isActive,
          specifications: product.specifications.map((s) => ({ name: s.name, value: s.value })),
        }}
        brands={brands.map((b) => b.name)}
        categories={categories.map((c) => c.name)}
      />

      <section className="bg-zinc-900 border border-white/10 rounded-2xl p-6 mt-6">
        <h2 className="text-white font-semibold mb-1">Залишки</h2>
        <p className="text-zinc-500 text-sm mb-4">
          Зберігаються окремо від форми: змініть число та натисніть «Зберегти» або Enter.
        </p>
        {product.inventories.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {product.inventories.map((inv) => (
              <div key={inv.id} className="flex items-center justify-between gap-3 bg-white/[0.03] rounded-xl px-4 py-2">
                <span className="text-zinc-300 text-sm">{inv.pickupPoint.name}</span>
                <InventoryQuantityInput inventoryId={inv.id} initialQuantity={inv.quantity} />
              </div>
            ))}
          </div>
        ) : (
          <p className="text-zinc-500 text-sm">Немає записів складу для цього товару.</p>
        )}
      </section>
    </div>
  );
}
