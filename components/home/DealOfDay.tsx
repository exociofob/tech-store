"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import QuickAddToCart from "@/components/QuickAddToCart";
import { formatPrice } from "@/lib/format";
import { Rating } from "./HomeProductCard";
import type { HomeProduct } from "./types";

/** Секунд до полуночи по Киеву — «товар дня» меняется в это время. */
function secondsToKyivMidnight() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Kyiv",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return 86400 - (get("hour") * 3600 + get("minute") * 60 + get("second"));
}

const pad = (n: number) => String(n).padStart(2, "0");

export default function DealOfDay({ product }: { product: HomeProduct }) {
  // До монтирования время неизвестно (сервер и браузер дали бы разные цифры)
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setLeft(secondsToKyivMidnight());
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);

  const cells =
    left === null
      ? ["--", "--", "--"]
      : [pad(Math.floor(left / 3600)), pad(Math.floor((left % 3600) / 60)), pad(left % 60)];

  return (
    <aside className="relative flex flex-col rounded-3xl border-2 border-purple-500/70 bg-gradient-to-b from-[#1d1640] to-[#120f2a] p-4 shadow-[0_0_40px_-12px_rgba(168,85,247,0.7)]">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-black text-white">Товар дня</h2>
        <span className="rounded-full bg-pink-600 px-2 py-0.5 text-[11px] font-bold text-white">{product.category}</span>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2" aria-label="До зміни товару дня" role="timer">
        {cells.map((v, i) => (
          <div key={i} className="rounded-xl bg-white/[0.06] py-1.5 text-center">
            <div className="text-xl font-black tabular-nums text-white">{v}</div>
            <div className="text-[10px] text-zinc-500">{["год", "хв", "сек"][i]}</div>
          </div>
        ))}
      </div>

      <Link href={`/product/${product.id}`} className="relative mt-3 block h-36 overflow-hidden rounded-2xl bg-zinc-100 lg:h-40">
        {product.image && (
          <Image src={product.image} alt={product.name} fill sizes="240px" className="object-contain p-4 mix-blend-multiply" />
        )}
      </Link>

      <div className="mt-3 text-xs text-zinc-500">{product.brand}</div>
      <Link href={`/product/${product.id}`} className="font-bold text-white hover:text-purple-300 line-clamp-1">
        {product.name}
      </Link>
      <div className="mt-1">
        <Rating rating={product.rating} reviews={product.reviews} />
      </div>

      <div className="mt-auto flex items-end justify-between pt-4">
        <div className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-pink-400 to-purple-400">
          {formatPrice(product.price)}
        </div>
        <QuickAddToCart productId={product.id} variant="cart" />
      </div>
    </aside>
  );
}
