"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { formatPrice } from "@/lib/format";

export type HeroSlide = {
  id: string;
  eyebrow: string;
  title: string;
  accent: string;
  text: string;
  price: number;
  image: string | null;
  thumb: string;
};

const INTERVAL = 6000;

export default function HeroSlider({ slides }: { slides: HeroSlide[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = slides.length;

  const go = useCallback((next: number) => setIndex(((next % count) + count) % count), [count]);

  useEffect(() => {
    if (paused || count < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => go(index + 1), INTERVAL);
    return () => clearTimeout(t);
  }, [index, paused, count, go]);

  if (count === 0) return null;

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <section
        className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#1b1840] via-[#13122b] to-[#0d0c1f] min-h-[320px] md:min-h-[330px]"
        aria-roledescription="carousel"
        aria-label="Пропозиції"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocusCapture={() => setPaused(true)}
        onBlurCapture={() => setPaused(false)}
      >
        <div className="pointer-events-none absolute -right-20 top-1/2 h-80 w-80 -translate-y-1/2 rounded-full bg-purple-600/30 blur-3xl" />
        <div className="pointer-events-none absolute -left-24 -top-24 h-64 w-64 rounded-full bg-blue-600/20 blur-3xl" />

        {slides.map((s, i) => (
          <div
            key={s.id}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} з ${count}`}
            aria-hidden={i !== index}
            inert={i !== index}
            className={`absolute inset-0 grid grid-cols-1 items-center gap-4 px-6 py-7 sm:px-10 md:grid-cols-[1.15fr_1fr] transition-opacity duration-700 ${
              i === index ? "opacity-100" : "opacity-0"
            }`}
          >
            <div className="relative z-10 order-2 md:order-1">
              <span className="inline-block rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-zinc-200">
                {s.eyebrow}
              </span>
              <h2 className="mt-3 text-4xl font-black leading-[0.95] tracking-tight text-white sm:text-5xl">
                {s.title}
                {s.accent && (
                  <>
                    {" "}
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-300 to-purple-300">{s.accent}</span>
                  </>
                )}
              </h2>
              <p className="mt-3 max-w-sm text-sm text-zinc-400 line-clamp-2">{s.text}</p>
              <div className="mt-4 text-3xl font-black text-white">{formatPrice(s.price)}</div>
              <div className="mt-5 flex gap-3">
                <Link
                  href={`/product/${s.id}`}
                  className="rounded-full bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/30 transition-colors hover:bg-blue-500"
                >
                  Купити
                </Link>
                <Link
                  href={`/product/${s.id}`}
                  className="rounded-full border border-white/15 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
                >
                  Детальніше
                </Link>
              </div>
            </div>
            <div className="relative order-1 mx-auto hidden h-44 w-44 sm:block md:order-2 md:h-56 md:w-56 lg:h-64 lg:w-64">
              <div className="absolute inset-0 rounded-full bg-white shadow-[0_0_60px_-10px_rgba(168,85,247,0.6)]" />
              {s.image && (
                <Image
                  src={s.image}
                  alt={s.title}
                  fill
                  sizes="256px"
                  preload={i === 0}
                  className="object-contain p-8 mix-blend-multiply"
                />
              )}
            </div>
          </div>
        ))}

        {count > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(index - 1)}
              className="absolute left-3 top-1/2 z-20 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur hover:bg-black/60 md:flex"
              aria-label="Попередній слайд"
            >
              <Chevron dir="left" />
            </button>
            <button
              type="button"
              onClick={() => go(index + 1)}
              className="absolute right-3 top-1/2 z-20 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur hover:bg-black/60 md:flex"
              aria-label="Наступний слайд"
            >
              <Chevron dir="right" />
            </button>
            <div className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 gap-1.5">
              {slides.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => go(i)}
                  aria-label={`Слайд ${i + 1}`}
                  aria-current={i === index}
                  className={`h-1.5 rounded-full transition-all ${i === index ? "w-6 bg-white" : "w-1.5 bg-white/40 hover:bg-white/70"}`}
                />
              ))}
            </div>
          </>
        )}
      </section>

      {/* Миниатюры-переключатели под слайдером */}
      <div className="hidden grid-cols-4 gap-3 sm:grid">
        {slides.map((s, i) => (
          <button
            key={s.id}
            type="button"
            onClick={() => go(i)}
            aria-label={`Показати: ${s.thumb}`}
            className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-colors ${
              i === index ? "border-purple-500/60 bg-purple-500/10" : "border-white/10 bg-white/[0.03] hover:bg-white/[0.07]"
            }`}
          >
            <span className="relative h-8 w-8 flex-shrink-0 overflow-hidden rounded-lg bg-white">
              {s.image && <Image src={s.image} alt="" fill sizes="32px" className="object-contain p-0.5 mix-blend-multiply" />}
            </span>
            <span className="text-[11px] font-semibold leading-tight text-zinc-200 line-clamp-2">{s.thumb}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function Chevron({ dir, className = "h-4 w-4" }: { dir: "left" | "right"; className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d={dir === "left" ? "M15 19l-7-7 7-7" : "M9 5l7 7-7 7"} />
    </svg>
  );
}
