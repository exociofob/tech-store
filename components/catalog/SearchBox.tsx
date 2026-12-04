"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CATALOG_PATH, catalogHref } from "@/lib/catalog";

/**
 * Поиск по каталогу. В каталоге ищет по мере ввода (с задержкой),
 * на остальных страницах — по Enter, с переходом в каталог.
 * variant="header" — крупное поле с кнопкой поиска для шапки сайта.
 */
export default function SearchBox({
  className = "",
  variant = "default",
}: {
  className?: string;
  variant?: "default" | "header";
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const inCatalog = pathname === CATALOG_PATH;
  const urlQuery = inCatalog ? searchParams.get("q") ?? "" : "";
  const [value, setValue] = useState(urlQuery);
  const [seenQuery, setSeenQuery] = useState(urlQuery);
  const [ownQuery, setOwnQuery] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Запрос в URL сменился не из этого поля (сброс фильтров, «назад» в браузере,
  // поиск в другом месте) — подтягиваем его в поле. Свои переходы не трогают ввод.
  if (urlQuery !== seenQuery) {
    setSeenQuery(urlQuery);
    if (urlQuery !== ownQuery) setValue(urlQuery);
  }

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const go = (q: string, replace: boolean) => {
    if (timer.current) clearTimeout(timer.current);
    const trimmed = q.trim();
    setOwnQuery(trimmed);
    const base = inCatalog ? searchParams.toString() : "";
    const href = catalogHref(base, { q: trimmed || null });
    startTransition(() => {
      if (replace) router.replace(href, { scroll: false });
      else router.push(href);
    });
  };

  const onChange = (next: string) => {
    setValue(next);
    if (!inCatalog) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      if (next.trim() !== (searchParams.get("q") ?? "")) go(next, true);
    }, 400);
  };

  const isHeader = variant === "header";

  const clearButton = value && !isPending && (
    <button
      type="button"
      onClick={() => {
        setValue("");
        if (inCatalog) go("", true);
      }}
      className={`absolute top-1/2 -translate-y-1/2 rounded-full p-1 text-zinc-500 hover:text-white ${isHeader ? "right-14" : "right-2"}`}
      aria-label="Очистити пошук"
    >
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
      </svg>
    </button>
  );

  const spinner = (
    <span className="h-4 w-4 animate-spin rounded-full border-2 border-zinc-600 border-t-purple-400" aria-label="Пошук…" />
  );

  const searchIcon = (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z" />
    </svg>
  );

  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        go(value, false);
      }}
      className={`relative ${className}`}
    >
      {!isHeader && (
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500">{searchIcon}</span>
      )}
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={isHeader ? "Я шукаю… наприклад, iPhone 15 Pro" : "Пошук товарів…"}
        aria-label="Пошук товарів"
        maxLength={100}
        className={
          isHeader
            ? "w-full h-11 rounded-xl border border-white/10 bg-white/[0.04] pl-4 pr-24 text-sm text-white placeholder:text-zinc-500 outline-none transition-colors focus:border-purple-500/60 focus:bg-white/[0.07] [&::-webkit-search-cancel-button]:hidden"
            : "w-full rounded-full border border-white/10 bg-white/5 py-2 pl-9 pr-9 text-sm text-white placeholder:text-zinc-500 outline-none transition-colors focus:border-purple-500/60 focus:bg-white/10 [&::-webkit-search-cancel-button]:hidden"
        }
      />
      {clearButton}
      {isHeader ? (
        <button
          type="submit"
          className="absolute right-1 top-1 bottom-1 w-11 flex items-center justify-center rounded-lg bg-white/10 text-zinc-200 hover:bg-white/20 transition-colors"
          aria-label="Шукати"
        >
          {isPending ? spinner : searchIcon}
        </button>
      ) : (
        isPending && <span className="absolute right-3 top-1/2 -translate-y-1/2">{spinner}</span>
      )}
    </form>
  );
}
