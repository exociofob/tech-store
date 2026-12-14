import Link from "next/link";
import { catalogHref } from "@/lib/catalog";

/** Экран 404 с поиском и ссылками в каталог. Общий для всего сайта и для удалённых товаров. */
export default function NotFoundView({
  title,
  text,
  categories = [],
}: {
  title: string;
  text: string;
  categories?: { id: string; name: string }[];
}) {
  return (
    <div className="max-w-3xl mx-auto px-4 py-20 text-center">
      <p className="text-8xl sm:text-9xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-600 leading-none">
        404
      </p>
      <h1 className="text-3xl font-black text-white mt-6 mb-3">{title}</h1>
      <p className="text-zinc-400 mb-8">{text}</p>

      {/* Обычная форма: работает и без JavaScript */}
      <form action="/catalog" method="get" role="search" className="flex gap-2 max-w-lg mx-auto mb-8">
        <label htmlFor="notFoundSearch" className="sr-only">Пошук товарів</label>
        <input
          id="notFoundSearch"
          name="q"
          type="search"
          placeholder="Наприклад, iPhone або навушники"
          maxLength={100}
          className="flex-1 min-w-0 bg-zinc-900 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500"
        />
        <button
          type="submit"
          className="px-5 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-semibold"
        >
          Знайти
        </button>
      </form>

      {categories.length > 0 && (
        <div className="flex flex-wrap justify-center gap-2 mb-10">
          {categories.map((c) => (
            <Link
              key={c.id}
              href={catalogHref("", { category: c.id })}
              className="px-4 py-2 rounded-full border border-white/10 bg-white/5 text-sm text-zinc-200 hover:border-purple-500/50 hover:text-white transition-colors"
            >
              {c.name}
            </Link>
          ))}
        </div>
      )}

      <div className="flex flex-wrap justify-center gap-3">
        <Link href="/catalog" className="px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors">
          До каталогу
        </Link>
        <Link href="/" className="px-6 py-3 rounded-xl text-zinc-400 hover:text-white transition-colors">
          На головну
        </Link>
      </div>
    </div>
  );
}
