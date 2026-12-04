import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import ProductCard from "@/components/ProductCard";
import { plural, ITEM_FORMS } from "@/lib/plural";

export const metadata = { title: "Обране — TechStore" };

export default async function FavoritesPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect("/login?callbackUrl=/favorites");

  const favorites = await prisma.favorite.findMany({
    where: { userId: session.user.id },
    include: { product: { include: { brand: true, category: true } } },
    orderBy: { createdAt: "desc" },
  });

  const active = favorites.filter((f) => f.product.isActive);
  const hidden = favorites.filter((f) => !f.product.isActive);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="text-3xl font-black text-white mb-2">Обране</h1>
      <p className="text-zinc-400 mb-8">
        {favorites.length > 0 ? `${favorites.length} ${plural(favorites.length, ITEM_FORMS)}` : "Тут з'являться товари, які ви позначите сердечком."}
      </p>

      {favorites.length === 0 ? (
        <div className="text-center py-16 bg-zinc-900/50 border border-white/5 rounded-3xl">
          <p className="text-xl text-zinc-400 mb-6">У вас поки немає обраних товарів.</p>
          <Link href="/catalog" className="px-6 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-colors">
            Перейти в каталог
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {active.map((f) => (
              <ProductCard key={f.productId} product={f.product} refreshFavorites />
            ))}
          </div>

          {hidden.length > 0 && (
            <>
              <h2 className="text-xl font-bold text-white mt-12 mb-4">Знято з продажу</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 opacity-60">
                {hidden.map((f) => (
                  <ProductCard key={f.productId} product={f.product} refreshFavorites />
                ))}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
