import Link from "next/link";
import { prisma } from "@/lib/prisma";
import ProductForm from "@/components/admin/ProductForm";

export default async function NewProductPage() {
  const [brands, categories, pickupPoints] = await Promise.all([
    prisma.brand.findMany({ select: { name: true }, orderBy: { name: "asc" } }),
    prisma.category.findMany({ select: { name: true }, orderBy: { name: "asc" } }),
    prisma.pickupPoint.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);

  return (
    <div className="max-w-5xl">
      <Link href="/admin/products" className="text-sm text-zinc-400 hover:text-white">
        ← Усі товари
      </Link>
      <h1 className="text-3xl font-bold text-white mt-4 mb-8">Новий товар</h1>

      <ProductForm
        initial={{
          name: "",
          brand: "",
          category: "",
          price: "",
          description: "",
          image: null,
          isActive: true,
          specifications: [],
        }}
        brands={brands.map((b) => b.name)}
        categories={categories.map((c) => c.name)}
        pickupPoints={pickupPoints}
      />
    </div>
  );
}
