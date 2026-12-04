"use client";

import { useRef, useState } from "react";
import HomeProductCard from "./HomeProductCard";
import { Chevron } from "./HeroSlider";
import type { HomeBadge, HomeProduct } from "./types";

type Tab = { id: string | null; name: string };

/** «Хіти продажу»: вкладки по категориям и горизонтальная прокрутка карточек. */
export default function HitsCarousel({
  products,
  tabs,
  badges,
}: {
  products: HomeProduct[];
  tabs: Tab[];
  badges: Record<string, HomeBadge>;
}) {
  const [active, setActive] = useState<string | null>(null);
  const track = useRef<HTMLDivElement>(null);

  const visible = products.filter((p) => !active || p.categoryId === active).slice(0, 10);

  const scroll = (dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  };

  return (
    <section>
      <div className="mb-5 flex flex-wrap items-center gap-x-6 gap-y-3">
        <h2 className="text-2xl font-black text-white">Хіти продажу</h2>
        <div className="flex gap-1 overflow-x-auto rounded-full border border-white/10 bg-white/[0.03] p-1" role="tablist">
          {tabs.map((t) => (
            <button
              key={t.id ?? "all"}
              type="button"
              role="tab"
              aria-selected={active === t.id}
              onClick={() => {
                setActive(t.id);
                track.current?.scrollTo({ left: 0 });
              }}
              className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                active === t.id ? "bg-white text-black" : "text-zinc-300 hover:text-white"
              }`}
            >
              {t.name}
            </button>
          ))}
        </div>
        <div className="ml-auto hidden gap-2 sm:flex">
          <button
            type="button"
            onClick={() => scroll(-1)}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-white hover:bg-white/10"
            aria-label="Прокрутити назад"
          >
            <Chevron dir="left" />
          </button>
          <button
            type="button"
            onClick={() => scroll(1)}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-black hover:bg-zinc-200"
            aria-label="Прокрутити вперед"
          >
            <Chevron dir="right" />
          </button>
        </div>
      </div>

      <div
        ref={track}
        className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {visible.map((p) => (
          <HomeProductCard
            key={p.id}
            product={p}
            badge={badges[p.id]}
            className="w-[70%] flex-shrink-0 snap-start sm:w-[calc((100%-2rem)/3)] lg:w-[calc((100%-4rem)/5)]"
          />
        ))}
      </div>
    </section>
  );
}
