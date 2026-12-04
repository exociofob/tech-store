"use client";

import { useEffect, useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CATALOG_PATH, SORT_OPTIONS, catalogHref, type CatalogParams } from "@/lib/catalog";
import { plural, ITEM_FORMS } from "@/lib/plural";
import SearchBox from "./SearchBox";
import { formatPrice } from "@/lib/format";

type Option = { id: string; name: string };

type Props = {
  params: CatalogParams;
  categories: Option[];
  brands: Option[];
  priceRange: { min: number; max: number };
  count: number;
  children: ReactNode;
};


export default function CatalogShell({ params, categories, brands, priceRange, count, children }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const href = (changes: Record<string, string | null>) => catalogHref(searchParams.toString(), changes);
  const navigate = (changes: Record<string, string | null>) => {
    startTransition(() => router.replace(href(changes), { scroll: false }));
  };

  // Выдвижная панель: блокируем прокрутку страницы и закрываем по Esc.
  useEffect(() => {
    if (!drawerOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrawerOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [drawerOpen]);

  const categoryName = categories.find((c) => c.id === params.category)?.name;
  const brandName = brands.find((b) => b.id === params.brand)?.name;

  const chips: { key: string; label: string; remove: Record<string, null> }[] = [];
  if (params.q) chips.push({ key: "q", label: `«${params.q}»`, remove: { q: null } });
  if (categoryName) chips.push({ key: "category", label: categoryName, remove: { category: null } });
  if (brandName) chips.push({ key: "brand", label: brandName, remove: { brand: null } });
  if (params.min !== undefined || params.max !== undefined) {
    const label =
      params.min !== undefined && params.max !== undefined
        ? `${formatPrice(params.min)} – ${formatPrice(params.max)}`
        : params.min !== undefined
          ? `від ${formatPrice(params.min)}`
          : `до ${formatPrice(params.max!)}`;
    chips.push({ key: "price", label, remove: { min: null, max: null } });
  }
  if (params.inStock) chips.push({ key: "stock", label: "Є в наявності", remove: { stock: null } });

  const filterCount = chips.filter((c) => c.key !== "q").length;
  const resetHref = params.q ? catalogHref("", { q: params.q }) : CATALOG_PATH;

  const panel = (
    <FilterPanel
      params={params}
      categories={categories}
      brands={brands}
      priceRange={priceRange}
      href={href}
      navigate={navigate}
      resetHref={filterCount ? resetHref : null}
    />
  );

  return (
    <div className="flex flex-col lg:flex-row gap-8">
      {/* Фильтры: сбоку на десктопе */}
      <aside className="hidden lg:block w-64 flex-shrink-0">
        <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto bg-white/[0.02] border border-white/10 rounded-2xl p-6 backdrop-blur-xl">
          <h2 className="text-xl font-bold mb-6 text-white">Фільтри</h2>
          {panel}
        </div>
      </aside>

      <div className="flex-grow min-w-0">
        <SearchBox className="md:hidden mb-4" />

        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 className="text-2xl font-bold text-white" aria-live="polite">
            {count} {plural(count, ITEM_FORMS)}
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-white hover:bg-white/10"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5h18M6 12h12M10 19h4" />
              </svg>
              Фільтри
              {filterCount > 0 && (
                <span className="rounded-full bg-purple-600 px-1.5 text-xs font-semibold">{filterCount}</span>
              )}
            </button>
            <label className="sr-only" htmlFor="catalog-sort">Сортування</label>
            <select
              id="catalog-sort"
              value={params.sort}
              onChange={(e) => navigate({ sort: e.target.value === "new" ? null : e.target.value })}
              className="rounded-full border border-white/10 bg-zinc-900 px-4 py-2 text-sm text-white outline-none focus:border-purple-500/60"
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
        </div>

        {chips.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 mb-6">
            {chips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={() => navigate(chip.remove)}
                className="group inline-flex items-center gap-1.5 rounded-full border border-purple-500/30 bg-purple-500/10 px-3 py-1 text-sm text-purple-200 hover:border-purple-400/60"
                aria-label={`Прибрати фільтр ${chip.label}`}
              >
                {chip.label}
                <span className="text-purple-300/70 group-hover:text-white" aria-hidden="true">×</span>
              </button>
            ))}
            {chips.length > 1 && (
              <button
                type="button"
                onClick={() => startTransition(() => router.replace(CATALOG_PATH, { scroll: false }))}
                className="text-sm text-zinc-400 hover:text-white underline-offset-4 hover:underline"
              >
                Скинути все
              </button>
            )}
          </div>
        )}

        <div className={`transition-opacity duration-200 ${isPending ? "opacity-50 pointer-events-none" : ""}`} aria-busy={isPending}>
          {children}
        </div>
      </div>

      {/* Фильтры: выдвижная панель на мобильном и планшете */}
      <div
        className={`lg:hidden fixed inset-0 z-[60] ${drawerOpen ? "" : "pointer-events-none"}`}
        aria-hidden={!drawerOpen}
      >
        <div
          className={`absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300 ${drawerOpen ? "opacity-100" : "opacity-0"}`}
          onClick={() => setDrawerOpen(false)}
        />
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Фільтри"
          className={`absolute right-0 top-0 flex h-full w-[85%] max-w-sm flex-col border-l border-white/10 bg-zinc-950 shadow-2xl transition-transform duration-300 ${drawerOpen ? "translate-x-0" : "translate-x-full"}`}
        >
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
            <h2 className="text-lg font-bold text-white">Фільтри</h2>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="rounded-full p-2 text-zinc-400 hover:bg-white/10 hover:text-white"
              aria-label="Закрити фільтри"
              tabIndex={drawerOpen ? 0 : -1}
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-5 py-5" inert={!drawerOpen}>
            {panel}
          </div>
          <div className="border-t border-white/10 p-4">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              tabIndex={drawerOpen ? 0 : -1}
              className="w-full rounded-full bg-gradient-to-r from-blue-600 to-purple-600 py-3 font-semibold text-white disabled:opacity-60"
              disabled={isPending}
            >
              {isPending ? "Оновлюємо…" : `Показати ${count} ${plural(count, ITEM_FORMS)}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function FilterPanel({
  params,
  categories,
  brands,
  priceRange,
  href,
  navigate,
  resetHref,
}: {
  params: CatalogParams;
  categories: Option[];
  brands: Option[];
  priceRange: { min: number; max: number };
  href: (changes: Record<string, string | null>) => string;
  navigate: (changes: Record<string, string | null>) => void;
  resetHref: string | null;
}) {
  const option = (active: boolean, label: string, changes: Record<string, string | null>, color: string) => (
      <Link
        href={href(changes)}
        scroll={false}
        onClick={(e) => {
          e.preventDefault();
          navigate(changes);
        }}
        aria-current={active ? "true" : undefined}
        className={`block transition-colors ${active ? `${color} font-medium` : "text-zinc-300 hover:text-white"}`}
      >
        {label}
      </Link>
  );

  return (
    <div className="space-y-8">
      <section>
        <h3 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider mb-4">Категорії</h3>
        <ul className="space-y-3">
          <li>{option(!params.category, "Всі категорії", { category: null }, "text-purple-400")}</li>
          {categories.map((c) => (
            <li key={c.id}>
              {option(params.category === c.id, c.name, { category: c.id }, "text-purple-400")}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h3 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider mb-4">Бренди</h3>
        <ul className="space-y-3">
          <li>{option(!params.brand, "Всі бренди", { brand: null }, "text-blue-400")}</li>
          {brands.map((b) => (
            <li key={b.id}>
              {option(params.brand === b.id, b.name, { brand: b.id }, "text-blue-400")}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h3 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider mb-4">Ціна, ₴</h3>
        {/* key: при смене цены в URL (чип, сброс) поля заполняются заново */}
        <PriceForm key={`${params.min ?? ""}-${params.max ?? ""}`} params={params} priceRange={priceRange} navigate={navigate} />
      </section>

      <section>
        <label className="flex cursor-pointer items-center gap-3 text-zinc-300 hover:text-white">
          <input
            type="checkbox"
            checked={params.inStock}
            onChange={(e) => navigate({ stock: e.target.checked ? "1" : null })}
            className="h-4 w-4 accent-purple-500"
          />
          Тільки в наявності
        </label>
      </section>

      {resetHref && (
        <Link
          href={resetHref}
          scroll={false}
          onClick={(e) => {
            e.preventDefault();
            navigate({ category: null, brand: null, min: null, max: null, stock: null });
          }}
          className="block text-center text-sm text-zinc-400 hover:text-white underline-offset-4 hover:underline"
        >
          Скинути фільтри
        </Link>
      )}
    </div>
  );
}

function PriceForm({
  params,
  priceRange,
  navigate,
}: {
  params: CatalogParams;
  priceRange: { min: number; max: number };
  navigate: (changes: Record<string, string | null>) => void;
}) {
  const [min, setMin] = useState(params.min?.toString() ?? "");
  const [max, setMax] = useState(params.max?.toString() ?? "");

  return (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            navigate({ min: min.trim() || null, max: max.trim() || null });
          }}
          className="space-y-3"
        >
          <div className="flex items-center gap-2">
            <input
              type="number"
              inputMode="numeric"
              min={0}
              value={min}
              onChange={(e) => setMin(e.target.value)}
              placeholder={`від ${priceRange.min}`}
              aria-label="Ціна від"
              className="w-full min-w-0 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-zinc-500 outline-none focus:border-purple-500/60"
            />
            <span className="text-zinc-500">–</span>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              value={max}
              onChange={(e) => setMax(e.target.value)}
              placeholder={`до ${priceRange.max}`}
              aria-label="Ціна до"
              className="w-full min-w-0 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-zinc-500 outline-none focus:border-purple-500/60"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-lg bg-white/10 py-2 text-sm font-medium text-white hover:bg-white/20"
          >
            Застосувати
          </button>
        </form>
  );
}
