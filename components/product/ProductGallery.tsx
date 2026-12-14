"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";

const SWIPE_PX = 40;
const ZOOM = 2.5;

function Chevron({ dir }: { dir: "left" | "right" }) {
  return (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={dir === "left" ? "M15 19l-7-7 7-7" : "M9 5l7 7-7 7"} />
    </svg>
  );
}

/** Свайп влево/вправо на телефоне. */
function useSwipe(onPrev: () => void, onNext: () => void) {
  const start = useRef<{ x: number; y: number } | null>(null);
  return {
    onTouchStart: (e: React.TouchEvent) => {
      start.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    },
    onTouchEnd: (e: React.TouchEvent) => {
      if (!start.current) return;
      const dx = e.changedTouches[0].clientX - start.current.x;
      const dy = e.changedTouches[0].clientY - start.current.y;
      start.current = null;
      if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy)) (dx > 0 ? onPrev : onNext)();
    },
  };
}

/**
 * Галерея на странице товара: большое фото, миниатюры, стрелки и свайп,
 * увеличение при наведении и полноэкранный просмотр с зумом по клику.
 */
export default function ProductGallery({ images, name }: { images: string[]; name: string }) {
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const count = images.length;
  const many = count > 1;

  const prev = useCallback(() => setIndex((i) => (i - 1 + count) % count), [count]);
  const next = useCallback(() => setIndex((i) => (i + 1) % count), [count]);
  const swipe = useSwipe(prev, next);

  // Увеличение под курсором (только мышь): сдвигаем точку масштабирования за курсором
  const [hoverZoom, setHoverZoom] = useState<{ x: number; y: number } | null>(null);

  if (count === 0) {
    return (
      <div className="relative rounded-3xl bg-zinc-200 border border-white/10 aspect-square flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-tr from-purple-500/10 to-blue-500/10" />
        <svg className="w-32 h-32 text-zinc-400 relative z-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-label="Фото немає">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      </div>
    );
  }

  return (
    <div>
      <div
        className="group relative rounded-3xl bg-zinc-200 border border-white/10 aspect-square overflow-hidden"
        {...swipe}
      >
        <button
          type="button"
          onClick={() => setOpen(true)}
          onMouseMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            setHoverZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
          }}
          onMouseLeave={() => setHoverZoom(null)}
          aria-label={`Відкрити фото ${index + 1} з ${count} на весь екран`}
          className="absolute inset-0 cursor-zoom-in"
        >
          {images.map((src, i) => (
            <Image
              key={src}
              src={src}
              alt={i === 0 ? name : `${name}, фото ${i + 1}`}
              fill
              sizes="(min-width: 1024px) 600px, 100vw"
              preload={i === 0}
              className={`object-contain p-8 mix-blend-multiply transition-[opacity,scale] duration-300 ${
                i === index ? "opacity-100" : "opacity-0"
              } ${hoverZoom && i === index ? "[@media(hover:hover)]:scale-[2]" : ""}`}
              style={hoverZoom && i === index ? { transformOrigin: `${hoverZoom.x}% ${hoverZoom.y}%` } : undefined}
            />
          ))}
        </button>

        {many && (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label="Попереднє фото"
              className="absolute left-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur hover:bg-black/70 sm:opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
            >
              <Chevron dir="left" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Наступне фото"
              className="absolute right-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur hover:bg-black/70 sm:opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
            >
              <Chevron dir="right" />
            </button>
            <span className="pointer-events-none absolute bottom-3 right-3 rounded-full bg-black/50 px-2.5 py-1 text-xs font-medium text-white backdrop-blur">
              {index + 1} / {count}
            </span>
          </>
        )}
        <span className="pointer-events-none absolute bottom-3 left-3 hidden items-center gap-1 rounded-full bg-black/50 px-2.5 py-1 text-xs text-white backdrop-blur sm:flex opacity-0 group-hover:opacity-100 transition-opacity">
          <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M11 8v6m-3-3h6m4 0a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          Натисніть, щоб збільшити
        </span>
      </div>

      {many && <Thumbnails images={images} index={index} onSelect={setIndex} name={name} />}

      {open && (
        <Lightbox images={images} name={name} index={index} onIndex={setIndex} onClose={() => setOpen(false)} />
      )}
    </div>
  );
}

function Thumbnails({
  images,
  index,
  onSelect,
  name,
  dark = false,
}: {
  images: string[];
  index: number;
  onSelect: (i: number) => void;
  name: string;
  dark?: boolean;
}) {
  return (
    <div className={`flex gap-3 overflow-x-auto pb-1 ${dark ? "justify-center" : "mt-4"}`} role="tablist" aria-label="Фото товару">
      {images.map((src, i) => (
        <button
          key={src}
          type="button"
          role="tab"
          aria-selected={i === index}
          aria-label={`Фото ${i + 1}`}
          onClick={() => onSelect(i)}
          className={`relative h-16 w-16 sm:h-20 sm:w-20 flex-shrink-0 overflow-hidden rounded-xl bg-zinc-200 border-2 transition-colors ${
            i === index ? "border-purple-500" : "border-transparent hover:border-white/30 opacity-70 hover:opacity-100"
          }`}
        >
          <Image src={src} alt={`${name}, мініатюра ${i + 1}`} fill sizes="80px" className="object-contain p-1.5 mix-blend-multiply" />
        </button>
      ))}
    </div>
  );
}

/** Полноэкранный просмотр: Esc — закрыть, ←/→ — листать, клик по фото — увеличить и двигать мышью. */
function Lightbox({
  images,
  name,
  index,
  onIndex,
  onClose,
}: {
  images: string[];
  name: string;
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
}) {
  const count = images.length;
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const go = useCallback(
    (delta: number) => {
      setZoom(null);
      onIndex((index + delta + count) % count);
    },
    [index, count, onIndex]
  );
  const swipe = useSwipe(() => go(-1), () => go(1));

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
      opener?.focus?.();
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft" && count > 1) go(-1);
      else if (e.key === "ArrowRight" && count > 1) go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, onClose, count]);

  const zoomAt = (e: React.MouseEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 };
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${name}: фото ${index + 1} з ${count}`}
      className="fixed inset-0 z-[100] flex flex-col bg-black/95 backdrop-blur-sm"
    >
      <div className="flex items-center justify-between gap-4 px-4 py-3 text-white">
        <p className="truncate text-sm text-zinc-300">
          {name}
          {count > 1 && <span className="text-zinc-500"> · {index + 1} / {count}</span>}
        </p>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Закрити"
          className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div
        className="relative flex-1 min-h-0 mx-4 sm:mx-16 overflow-hidden rounded-2xl bg-zinc-100"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        {...swipe}
      >
        <button
          type="button"
          onClick={(e) => setZoom(zoom ? null : zoomAt(e))}
          onMouseMove={(e) => zoom && setZoom(zoomAt(e))}
          aria-label={zoom ? "Зменшити" : "Збільшити"}
          className={`absolute inset-0 ${zoom ? "cursor-zoom-out" : "cursor-zoom-in"}`}
        >
          <Image
            key={images[index]}
            src={images[index]}
            alt={`${name}, фото ${index + 1}`}
            fill
            sizes="100vw"
            className="object-contain p-4 sm:p-10 mix-blend-multiply transition-transform duration-200"
            style={zoom ? { transform: `scale(${ZOOM})`, transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
          />
        </button>
      </div>

      {count > 1 && (
        <>
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label="Попереднє фото"
            className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
          >
            <Chevron dir="left" />
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label="Наступне фото"
            className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
          >
            <Chevron dir="right" />
          </button>
          <div className="px-4 py-3">
            <Thumbnails
              images={images}
              index={index}
              onSelect={(i) => {
                setZoom(null);
                onIndex(i);
              }}
              name={name}
              dark
            />
          </div>
        </>
      )}
      {count === 1 && <div className="h-4" />}
    </div>
  );
}
