import Link from "next/link";
import Logo from "@/components/Logo";
import { prisma } from "@/lib/prisma";
import { CATALOG_PATH, catalogHref } from "@/lib/catalog";

async function getCategories() {
  try {
    return await prisma.category.findMany({
      where: { products: { some: { isActive: true } } },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    });
  } catch {
    // Без базы (например, при сборке) подвал всё равно должен отрисоваться
    return [];
  }
}

export default async function Footer() {
  const categories = await getCategories();

  return (
    <footer className="mt-16 border-t border-white/10 bg-[#07070f] pt-12 pb-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
          <div className="col-span-2 md:col-span-1">
            <Link href="/" aria-label="TechStore — на головну" className="text-xl">
              <Logo iconClassName="h-8 w-8" />
            </Link>
            <p className="mt-3 max-w-xs text-sm text-zinc-400">Ваш надійний магазин преміальної техніки.</p>
          </div>
          <div>
            <h4 className="mb-3 text-sm font-semibold text-white">Каталог</h4>
            <ul className="space-y-2 text-sm text-zinc-400">
              {categories.map((c) => (
                <li key={c.id}>
                  <Link href={catalogHref("", { category: c.id })} className="transition-colors hover:text-white">{c.name}</Link>
                </li>
              ))}
              <li><Link href={CATALOG_PATH} className="transition-colors hover:text-white">Усі товари</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="mb-3 text-sm font-semibold text-white">Покупцям</h4>
            <ul className="space-y-2 text-sm text-zinc-400">
              <li><Link href="/#pickup" className="transition-colors hover:text-white">Пункти видачі</Link></li>
              <li><Link href="/cart" className="transition-colors hover:text-white">Кошик</Link></li>
              <li><Link href="/favorites" className="transition-colors hover:text-white">Обране</Link></li>
              <li><Link href="/profile" className="transition-colors hover:text-white">Особистий кабінет</Link></li>
            </ul>
          </div>
          <div className="col-span-2 md:col-span-1">
            <h4 className="mb-3 text-sm font-semibold text-white">Контакти</h4>
            <ul className="space-y-2 text-sm text-zinc-400">
              <li><a href="tel:+380487000000" className="whitespace-nowrap transition-colors hover:text-white">+380 48 700 00 00</a></li>
              <li><a href="mailto:support@techstore.com" className="transition-colors hover:text-white">support@techstore.com</a></li>
              <li>Пн–Нд, 09:00–21:00</li>
            </ul>
          </div>
        </div>
        <div className="mt-10 border-t border-white/10 pt-6 text-center text-xs text-zinc-500">
          © {new Date().getFullYear()} TechStore. Всі права захищені.
        </div>
      </div>
    </footer>
  );
}
