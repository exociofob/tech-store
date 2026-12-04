import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import AddToCartButton from "@/components/AddToCartButton";
import { formatPrice } from "@/lib/format";
import { plural, REVIEW_FORMS } from "@/lib/plural";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import FavoriteButton from "@/components/FavoriteButton";
import ReviewForm from "@/components/ReviewForm";
import { hasPurchased } from "@/lib/reviews";

function Stars({ value, size = "w-5 h-5" }: { value: number; size?: string }) {
  return (
    <div className="flex text-yellow-400" aria-label={`Оцінка ${value} з 5`}>
      {[...Array(5)].map((_, i) => (
        <svg key={i} className={`${size} ${i < Math.round(value) ? "fill-current" : "text-zinc-600 fill-current"}`} viewBox="0 0 20 20" aria-hidden>
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
    </div>
  );
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      brand: true,
      category: true,
      specifications: true,
      inventories: {
        include: { pickupPoint: true },
      },
      reviews: {
        include: { user: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!product) {
    notFound();
  }

  const averageRating = product.reviews.length > 0 
    ? product.reviews.reduce((acc, rev) => acc + rev.rating, 0) / product.reviews.length 
    : 0;

  const session = await getServerSession(authOptions);
  const userId = session?.user?.id ?? null;
  const myReview = userId ? product.reviews.find((r) => r.userId === userId) ?? null : null;
  const canReview = userId ? await hasPurchased(userId, product.id) : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Breadcrumbs */}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-zinc-400 mb-8">
        <Link href="/" className="hover:text-white transition-colors">Головна</Link>
        <span>/</span>
        <Link href={`/catalog?category=${product.categoryId}`} className="hover:text-white transition-colors">{product.category.name}</Link>
        <span>/</span>
        <span className="text-white">{product.name}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        {/* Product Image Area */}
        <div className="relative rounded-3xl bg-zinc-200 border border-white/10 aspect-square flex items-center justify-center overflow-hidden">
          {product.image ? (
            <div className="relative w-full h-full p-8">
              <Image 
                src={product.image} 
                alt={product.name} 
                fill
                sizes="(min-width: 1024px) 600px, 100vw"
                preload
                className="object-contain p-8 mix-blend-multiply"
              />
            </div>
          ) : (
            <>
              <div className="absolute inset-0 bg-gradient-to-tr from-purple-500/10 to-blue-500/10" />
              <svg className="w-32 h-32 text-zinc-700 relative z-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </>
          )}
        </div>

        {/* Product Info */}
        <div className="flex flex-col">
          <div className="mb-2 text-zinc-400 text-sm font-medium">
            {product.brand.name}
          </div>
          <h1 className="text-4xl font-black text-white mb-4">{product.name}</h1>
          
          <a href="#reviews" className="flex items-center space-x-4 mb-6 w-fit group">
            <Stars value={averageRating} />
            <span className="text-zinc-400 text-sm group-hover:text-white transition-colors">
              {product.reviews.length > 0 && `${averageRating.toFixed(1)} · `}
              {product.reviews.length} {plural(product.reviews.length, REVIEW_FORMS)}
            </span>
          </a>

          <p className="text-zinc-400 text-lg mb-8 leading-relaxed whitespace-pre-line">
            {product.description}
          </p>

          <div className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-zinc-400 mb-8">
            {formatPrice(product.price)}
          </div>

          <div className="flex space-x-4 mb-12">
            {product.isActive ? (
              <AddToCartButton productId={product.id} />
            ) : (
              <p className="px-5 py-3 rounded-xl bg-white/5 border border-white/10 text-zinc-300">
                Товар знято з продажу
              </p>
            )}
            <FavoriteButton productId={product.id} variant="large" />
          </div>

          {/* Specifications */}
          {product.specifications.length > 0 && (
          <div className="mb-12 border-t border-white/10 pt-8">
            <h2 className="text-2xl font-bold text-white mb-6">Характеристики</h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {product.specifications.map((spec) => (
                <div key={spec.id} className="bg-zinc-900/50 p-4 rounded-xl border border-white/5">
                  <dt className="text-sm text-zinc-500 mb-1">{spec.name}</dt>
                  <dd className="text-base text-white font-medium">{spec.value}</dd>
                </div>
              ))}
            </dl>
          </div>
          )}

          {/* Availability */}
          {product.isActive && product.inventories.length > 0 && (
          <div className="border-t border-white/10 pt-8">
            <h2 className="text-2xl font-bold text-white mb-6">Наявність у пунктах видачі</h2>
            <div className="space-y-3">
              {product.inventories.map((inv) => (
                <div key={inv.id} className="flex flex-col sm:flex-row sm:justify-between items-start sm:items-center gap-3 sm:gap-0 bg-zinc-900/50 p-4 rounded-xl border border-white/5">
                  <div>
                    <h4 className="text-white font-medium">{inv.pickupPoint.name}</h4>
                    <p className="text-sm text-zinc-500">{inv.pickupPoint.address}</p>
                  </div>
                  <div className={`px-3 py-1 rounded-full text-sm font-medium self-start sm:self-auto ${inv.quantity > 0 ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'}`}>
                    {inv.quantity > 0 ? `В наявності: ${inv.quantity} шт.` : 'Немає в наявності'}
                  </div>
                </div>
              ))}
            </div>
          </div>
          )}
        </div>
      </div>

      {/* Reviews */}
      <section id="reviews" className="mt-16 border-t border-white/10 pt-10 scroll-mt-24 max-w-3xl">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <h2 className="text-2xl font-bold text-white">
            Відгуки <span className="text-zinc-500 font-normal">{product.reviews.length}</span>
          </h2>
          {product.reviews.length > 0 && (
            <div className="flex items-center gap-3">
              <span className="text-3xl font-black text-white">{averageRating.toFixed(1)}</span>
              <Stars value={averageRating} />
            </div>
          )}
        </div>

        <div className="mb-8">
          <ReviewForm
            key={myReview ? `${myReview.id}-${myReview.updatedAt.getTime()}` : "new"}
            productId={product.id}
            canReview={canReview}
            existing={myReview ? { rating: myReview.rating, comment: myReview.comment } : null}
          />
        </div>

        {product.reviews.length === 0 ? (
          <p className="text-zinc-500">Відгуків поки немає. Будьте першим!</p>
        ) : (
          <ul className="space-y-4">
            {product.reviews.map((review) => (
              <li key={review.id} className="bg-zinc-900/50 border border-white/5 rounded-2xl p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-3">
                    <span className="text-white font-semibold">
                      {review.user.name}
                      {review.userId === userId && <span className="text-zinc-500 font-normal"> (ви)</span>}
                    </span>
                    <Stars value={review.rating} size="w-4 h-4" />
                  </div>
                  <time className="text-xs text-zinc-500" dateTime={review.createdAt.toISOString()}>
                    {review.createdAt.toLocaleDateString("uk-UA", { day: "numeric", month: "long", year: "numeric" })}
                  </time>
                </div>
                <p className="text-xs text-green-400/80 mb-2">✓ Покупка підтверджена</p>
                {review.comment && <p className="text-zinc-300 whitespace-pre-line leading-relaxed">{review.comment}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
