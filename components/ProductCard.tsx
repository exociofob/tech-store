import Link from "next/link";
import Image from "next/image";
import QuickAddToCart from "./QuickAddToCart";
import FavoriteButton from "./FavoriteButton";
import { formatPrice } from "@/lib/format";

interface Product {
  id: string;
  name: string;
  price: number;
  description: string;
  image?: string | null;
  brand: { name: string };
  category: { name: string };
}

export default function ProductCard({
  product,
  preload = false,
  refreshFavorites = false,
}: {
  product: Product;
  preload?: boolean;
  /** На странице «Обране»: после снятия сердечка карточка исчезает */
  refreshFavorites?: boolean;
}) {
  return (
    <div className="group relative flex flex-col bg-white/[0.03] backdrop-blur-xl border border-white/10 rounded-2xl overflow-hidden hover:border-purple-500/50 transition-all duration-500 hover:shadow-[0_0_30px_-5px_rgba(168,85,247,0.3)]">
      <Link href={`/product/${product.id}`} className="relative h-64 w-full bg-zinc-200 group-hover:bg-zinc-300 transition-colors duration-500 flex items-center justify-center overflow-hidden">
        {product.image ? (
          <Image 
            src={product.image} 
            alt={product.name} 
            fill
            sizes="(min-width: 1280px) 400px, (min-width: 640px) 50vw, 100vw"
            preload={preload}
            className="object-contain p-4 group-hover:scale-105 transition-transform duration-500 mix-blend-multiply"
          />
        ) : (
          <>
            <div className="absolute inset-0 bg-gradient-to-br from-zinc-800 to-zinc-900 opacity-50 group-hover:opacity-100 transition-opacity duration-500" />
            <div className="z-10 text-zinc-500 group-hover:scale-110 transition-transform duration-500">
              <svg className="w-16 h-16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
          </>
        )}
      </Link>
      <FavoriteButton productId={product.id} refreshOnChange={refreshFavorites} />

      <div className="p-6 flex flex-col flex-grow">
        <div className="text-sm font-medium text-zinc-500 mb-1">{product.brand.name}</div>
        <div className="flex justify-between items-start mb-2">
          <Link href={`/product/${product.id}`}>
            <h3 className="text-lg font-bold text-white group-hover:text-purple-400 transition-colors line-clamp-1">
              {product.name}
            </h3>
          </Link>
        </div>
        <p className="text-zinc-400 text-sm mb-6 line-clamp-2 flex-grow">
          {product.description}
        </p>
        
        <div className="flex items-center justify-between mt-auto">
          <span className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-zinc-400">
            {formatPrice(product.price)}
          </span>
          <QuickAddToCart productId={product.id} />
        </div>
      </div>
    </div>
  );
}
