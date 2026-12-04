import Link from "next/link";
import Image from "next/image";
import QuickAddToCart from "@/components/QuickAddToCart";
import FavoriteButton from "@/components/FavoriteButton";
import { formatPrice } from "@/lib/format";
import { plural, REVIEW_FORMS } from "@/lib/plural";
import type { HomeBadge, HomeProduct } from "./types";

const BADGE_TONES: Record<HomeBadge["tone"], string> = {
  blue: "bg-blue-600 text-white",
  pink: "bg-pink-600 text-white",
  purple: "bg-purple-600 text-white",
  zinc: "bg-zinc-700 text-zinc-100",
};

export function Rating({ rating, reviews }: { rating: number; reviews: number }) {
  if (reviews === 0) return <div className="text-xs text-zinc-500">Ще немає відгуків</div>;
  return (
    <div className="flex items-center gap-1.5 text-xs text-zinc-400">
      <svg className="h-3.5 w-3.5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path d="M9.05 2.93c.3-.92 1.6-.92 1.9 0l1.07 3.29a1 1 0 00.95.69h3.46c.97 0 1.37 1.24.59 1.81l-2.8 2.03a1 1 0 00-.36 1.12l1.07 3.3c.3.91-.76 1.68-1.54 1.11l-2.8-2.03a1 1 0 00-1.18 0l-2.8 2.03c-.78.57-1.84-.2-1.54-1.12l1.07-3.29a1 1 0 00-.36-1.12L2.98 8.72c-.78-.57-.38-1.81.59-1.81h3.46a1 1 0 00.95-.69l1.07-3.29z" />
      </svg>
      <span className="font-semibold text-zinc-200">{rating.toFixed(1).replace(".", ",")}</span>
      <span>· {reviews} {plural(reviews, REVIEW_FORMS)}</span>
    </div>
  );
}

export default function HomeProductCard({
  product,
  badge,
  className = "",
}: {
  product: HomeProduct;
  badge?: HomeBadge;
  className?: string;
}) {
  const href = `/product/${product.id}`;
  return (
    <div
      className={`group relative flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#141428]/80 transition-all duration-300 hover:-translate-y-0.5 hover:border-purple-500/50 hover:shadow-[0_12px_40px_-12px_rgba(139,92,246,0.45)] ${className}`}
    >
      <Link href={href} className="relative block h-44 bg-zinc-100 overflow-hidden" tabIndex={-1} aria-hidden="true">
        {product.image && (
          <Image
            src={product.image}
            alt=""
            fill
            sizes="(min-width: 1024px) 260px, (min-width: 640px) 33vw, 60vw"
            className="object-contain p-5 mix-blend-multiply transition-transform duration-500 group-hover:scale-105"
          />
        )}
      </Link>
      {badge && (
        <span className={`absolute left-3 top-3 z-10 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${BADGE_TONES[badge.tone]}`}>
          {badge.label}
        </span>
      )}
      <FavoriteButton productId={product.id} />

      <div className="flex flex-1 flex-col p-4">
        <div className="text-xs text-zinc-500">{product.brand}</div>
        <Link href={href} className="mt-0.5 font-bold text-white transition-colors hover:text-purple-300 line-clamp-1">
          {product.name}
        </Link>
        <p className="mt-1 min-h-8 text-xs leading-4 text-zinc-500 line-clamp-2">{product.spec}</p>
        <div className="mt-2">
          <Rating rating={product.rating} reviews={product.reviews} />
        </div>
        <div className="mt-auto flex items-end justify-between gap-2 pt-4">
          <div>
            {!product.inStock && <div className="text-[11px] text-zinc-500">Немає в наявності</div>}
            <div className="text-xl font-black text-white">{formatPrice(product.price)}</div>
          </div>
          <QuickAddToCart productId={product.id} variant="cart" />
        </div>
      </div>
    </div>
  );
}
