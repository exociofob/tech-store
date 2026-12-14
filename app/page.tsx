import Link from "next/link";
import Image from "next/image";
import type { ReactNode } from "react";
import { prisma } from "@/lib/prisma";
import { formatPrice } from "@/lib/format";
import { plural, MODEL_FORMS } from "@/lib/plural";
import { CATALOG_PATH, catalogHref } from "@/lib/catalog";
import HeroSlider, { type HeroSlide } from "@/components/home/HeroSlider";
import DealOfDay from "@/components/home/DealOfDay";
import HitsCarousel from "@/components/home/HitsCarousel";
import HomeProductCard from "@/components/home/HomeProductCard";
import type { HomeBadge, HomeProduct } from "@/components/home/types";

// Главная собирается один раз и обновляется в фоне не чаще раза в минуту (ISR):
// посетитель получает готовый HTML, а не ждёт 4 запроса к базе. «Товар дня», хиты и
// наличие отстают максимум на минуту; правки в админке сбрасывают кэш сразу (revalidatePath).
export const revalidate = 60;

/** Какие характеристики показывать в короткой строке карточки (по порядку). */
const SPEC_PRIORITY = ["Екран", "Процесор", "Вбудована пам'ять", "Накопичувач", "Відеокарта", "Шумозаглушення", "Тип", "Автономність"];

/** Тексты слайдов для известных флагманов. Остальные слайды собираются из описания товара. */
const HERO_COPY: Record<string, { eyebrow: string; title: string; accent: string; thumb: string }> = {
  "Galaxy S24 Ultra": { eyebrow: "Флагман Samsung", title: "Galaxy S24", accent: "Ultra", thumb: "Galaxy S24 Ultra" },
  "MacBook Air M3": { eyebrow: "Легкий і тихий", title: "MacBook Air", accent: "M3", thumb: "MacBook Air M3" },
  "AirPods Pro (2nd gen)": { eyebrow: "Тиша на замовлення", title: "AirPods", accent: "Pro 2", thumb: "Навушники AirPods Pro" },
  "ROG Zephyrus G14": { eyebrow: "Для геймерів", title: "ROG Zephyrus", accent: "G14", thumb: "Ігрові ROG" },
};

/** Оформление карточек «Популярні категорії» — по порядку категорий. */
const CATEGORY_STYLES = [
  "from-[#1e3a8a] via-[#1e2a6a] to-[#141a40]",
  "from-[#5b21b6] via-[#3b1a7a] to-[#1e1340]",
  "from-[#9d174d] via-[#6b1240] to-[#2a0f26]",
];

function shortSpec(specs: { name: string; value: string }[]) {
  const values: string[] = [];
  for (const name of SPEC_PRIORITY) {
    const spec = specs.find((s) => s.name === name);
    if (spec) values.push(spec.value.split(", ")[0].trim());
    if (values.length === 3) break;
  }
  return values.join(" · ");
}

/** Номер дня по Киеву — чтобы «товар дня» был один для всех и менялся в полночь. */
function kyivDayNumber() {
  const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Kyiv" }).format(new Date()); // YYYY-MM-DD
  return Math.floor(Date.parse(`${date}T00:00:00Z`) / 86_400_000);
}

export default async function Home() {
  const [rawProducts, ratings, sales, pickupPoints] = await Promise.all([
    prisma.product.findMany({
      where: { isActive: true },
      include: {
        brand: true,
        category: true,
        specifications: { select: { name: true, value: true } },
        inventories: { select: { quantity: true } },
      },
      orderBy: [{ createdAt: "desc" }, { name: "asc" }],
    }),
    prisma.review.groupBy({ by: ["productId"], _avg: { rating: true }, _count: { _all: true } }),
    prisma.orderItem.groupBy({
      by: ["productId"],
      where: { order: { status: { not: "CANCELLED" } } },
      _sum: { quantity: true },
    }),
    prisma.pickupPoint.findMany({ orderBy: { id: "asc" } }),
  ]);

  const ratingMap = new Map(ratings.map((r) => [r.productId, r]));
  const salesMap = new Map(sales.map((s) => [s.productId, s._sum.quantity ?? 0]));

  const products: HomeProduct[] = rawProducts.map((p) => {
    const r = ratingMap.get(p.id);
    return {
      id: p.id,
      name: p.name,
      price: p.price,
      image: p.image,
      brand: p.brand.name,
      brandId: p.brandId,
      category: p.category.name,
      categoryId: p.categoryId,
      spec: shortSpec(p.specifications),
      rating: r?._avg.rating ?? 0,
      reviews: r?._count._all ?? 0,
      sold: salesMap.get(p.id) ?? 0,
      inStock: p.inventories.some((i) => i.quantity > 0),
    };
  });

  // Хиты: по продажам, затем по числу отзывов; товары без остатков — в конец
  const hits = [...products].sort(
    (a, b) => Number(b.inStock) - Number(a.inStock) || b.sold - a.sold || b.reviews - a.reviews || b.price - a.price,
  );
  const badges: Record<string, HomeBadge> = {};
  hits.filter((p) => p.sold > 0).slice(0, 3).forEach((p) => (badges[p.id] = { label: "Хіт", tone: "blue" }));
  products.slice(0, 2).forEach((p) => (badges[p.id] ??= { label: "Новинка", tone: "purple" }));

  // Категории с количеством моделей и минимальной ценой
  const categoryMap = new Map<string, { id: string; name: string; count: number; minPrice: number; image: string | null }>();
  for (const p of hits) {
    const c = categoryMap.get(p.categoryId);
    if (c) {
      c.count++;
      c.minPrice = Math.min(c.minPrice, p.price);
    } else {
      categoryMap.set(p.categoryId, { id: p.categoryId, name: p.category, count: 1, minPrice: p.price, image: p.image });
    }
  }
  const categories = [...categoryMap.values()].sort((a, b) => b.count - a.count);
  const brands = [...new Map(products.map((p) => [p.brandId, { id: p.brandId, name: p.brand }])).values()].sort((a, b) =>
    a.name.localeCompare(b.name),
  );
  const byName = (name: string) => products.find((p) => p.name === name);
  const brandId = (name: string) => brands.find((b) => b.name === name)?.id;

  // Слайдер: флагманы из HERO_COPY, если их нет в базе — самые продаваемые
  const heroProducts = Object.keys(HERO_COPY).map(byName).filter((p): p is HomeProduct => Boolean(p));
  for (const p of hits) {
    if (heroProducts.length >= 4) break;
    if (!heroProducts.includes(p)) heroProducts.push(p);
  }
  const descriptions = new Map(rawProducts.map((p) => [p.id, p.description.split("\n")[0]]));
  const slides: HeroSlide[] = heroProducts.slice(0, 4).map((p) => {
    const copy = HERO_COPY[p.name];
    return {
      id: p.id,
      eyebrow: copy?.eyebrow ?? p.category,
      title: copy?.title ?? p.name,
      accent: copy?.accent ?? "",
      text: descriptions.get(p.id) ?? "",
      price: p.price,
      image: p.image,
      thumb: copy?.thumb ?? p.name,
    };
  });

  // Товар дня — по кругу из товаров в наличии
  const dealPool = hits.filter((p) => p.inStock && !heroProducts.slice(0, 4).includes(p));
  const deal = dealPool.length ? dealPool[kyivDayNumber() % dealPool.length] : hits[0];

  const laptops = hits.filter((p) => p.category === "Ноутбуки").slice(0, 4);
  const laptopCategoryId = laptops[0]?.categoryId;
  const audioCategory = categories.find((c) => c.name === "Аудіо");

  const appleImage = byName("MacBook Pro 14")?.image ?? byName("MacBook Air M3")?.image;
  const gamerImage = byName("ROG Zephyrus G14")?.image ?? byName("ROG Phone 8 Pro")?.image;
  const budsImage = byName("Galaxy Buds2 Pro")?.image ?? byName("AirPods Pro (2nd gen)")?.image;
  const apple = brandId("Apple");
  const asus = brandId("Asus");

  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-6 sm:px-6 md:py-8 lg:px-8">
      {/* ── Первый экран: меню категорий, слайдер, товар дня ── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[220px_minmax(0,1fr)_240px]">
        <aside className="hidden flex-col rounded-3xl border border-white/10 bg-white/[0.03] p-3 lg:flex">
          <nav aria-label="Категорії">
            <Link
              href={CATALOG_PATH}
              className="flex items-center gap-3 rounded-xl bg-purple-500/15 px-3 py-2 text-sm font-semibold text-purple-200 hover:bg-purple-500/25"
            >
              <GridIcon className="h-4 w-4" />
              Усі товари
            </Link>
            <ul className="mt-1 space-y-0.5">
              {categories.map((c) => (
                <li key={c.id}>
                  <Link
                    href={catalogHref("", { category: c.id })}
                    className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-zinc-300 transition-colors hover:bg-white/5 hover:text-white"
                  >
                    <CategoryIcon name={c.name} />
                    <span className="flex-1">{c.name}</span>
                    <span className="text-xs text-zinc-500">{c.count}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="mt-5 px-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">Бренди</div>
          <div className="mt-2 flex flex-wrap gap-1.5 px-2">
            {brands.map((b) => (
              <Link
                key={b.id}
                href={catalogHref("", { brand: b.id })}
                className="rounded-full border border-white/10 px-2.5 py-1 text-xs text-zinc-300 transition-colors hover:border-purple-500/50 hover:text-white"
              >
                {b.name}
              </Link>
            ))}
          </div>
          <Link
            href="#pickup"
            className="mt-auto flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-xs text-zinc-300 hover:bg-white/[0.06]"
          >
            <StoreIcon className="h-4 w-4 flex-shrink-0 text-purple-300" />
            Самовивіз з {pickupPoints.length} пунктів в Одесі — сьогодні
          </Link>
        </aside>

        <HeroSlider slides={slides} />

        {deal && <DealOfDay product={deal} />}
      </div>

      {/* ── Преимущества ── */}
      <div id="benefits" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Benefit icon={<PinIcon />} title="Самовивіз сьогодні" text={`${pickupPoints.length} пункти видачі в Одесі`} />
        <Benefit icon={<CardIcon />} title="Онлайн-оплата LiqPay" text="Карткою, Apple Pay, Google Pay" />
        <Benefit icon={<ShieldIcon />} title="Офіційна гарантія" text="На всю техніку в каталозі" />
        <Benefit icon={<ReturnIcon />} title="Повернення 14 днів" text="Без зайвих питань" />
      </div>

      {/* ── Популярные категории ── */}
      <section>
        <SectionHeader title="Популярні категорії" href={CATALOG_PATH} link="Весь каталог" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {categories.slice(0, 3).map((c, i) => (
            <Link
              key={c.id}
              href={catalogHref("", { category: c.id })}
              className={`group relative flex min-h-[150px] items-center overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br p-5 transition-transform hover:-translate-y-0.5 ${CATEGORY_STYLES[i % CATEGORY_STYLES.length]}`}
            >
              <div className="relative z-10 flex h-full flex-col">
                <h3 className="text-xl font-black text-white">{c.name}</h3>
                <p className="mt-0.5 text-xs text-white/60">
                  {c.count} {plural(c.count, MODEL_FORMS)} · від {formatPrice(c.minPrice)}
                </p>
                <span className="mt-auto w-fit rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur group-hover:bg-white/25">
                  Перейти
                </span>
              </div>
              <div className="relative ml-auto h-28 w-28 flex-shrink-0 rounded-full bg-white shadow-2xl transition-transform duration-500 group-hover:scale-105">
                {c.image && <Image src={c.image} alt="" fill sizes="112px" className="object-contain p-4 mix-blend-multiply" />}
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ── Хиты продаж ── */}
      <HitsCarousel
        products={hits}
        badges={badges}
        tabs={[{ id: null, name: "Усі" }, ...categories.map((c) => ({ id: c.id, name: c.name }))]}
      />

      {/* ── Актуальные предложения ── */}
      <section>
        <SectionHeader title="Актуальні пропозиції" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <PromoCard
            href={apple ? catalogHref("", { brand: apple }) : CATALOG_PATH}
            tag="Apple"
            title="MacBook та iPhone"
            text="Уся лінійка Apple: від iPhone 13 до MacBook Pro"
            cta="До покупок"
            image={appleImage}
            tone="light"
          />
          <PromoCard
            href={asus ? catalogHref("", { brand: asus }) : CATALOG_PATH}
            tag="Для геймерів"
            title="ROG Phone 8 Pro та Zephyrus G14"
            text="Екрани 120–165 Гц і RTX у компактному корпусі"
            cta="Обрати"
            image={gamerImage}
            tone="vivid"
          />
          <PromoCard
            href={audioCategory ? catalogHref("", { category: audioCategory.id }) : CATALOG_PATH}
            tag="Аудіо"
            title="Навушники та TWS"
            text="AirPods, Galaxy Buds, Pixel Buds, Sony"
            cta="Дивитися"
            image={budsImage}
            tone="pink"
          />
        </div>
      </section>

      {/* ── Ноутбуки ── */}
      {laptops.length > 0 && (
        <section>
          <SectionHeader
            title="Ноутбуки для роботи та ігор"
            href={laptopCategoryId ? catalogHref("", { category: laptopCategoryId }) : CATALOG_PATH}
            link="Усі ноутбуки"
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {laptops.map((p) => (
              <HomeProductCard key={p.id} product={p} badge={badges[p.id]} />
            ))}
          </div>
        </section>
      )}

      {/* ── Пункты выдачи ── */}
      {pickupPoints.length > 0 && (
        <section
          id="pickup"
          className="grid scroll-mt-24 grid-cols-1 gap-6 rounded-3xl border border-white/10 bg-white/[0.03] p-6 md:p-8 lg:grid-cols-[1fr_2fr] lg:items-center"
        >
          <div>
            <h2 className="text-2xl font-black text-white md:text-3xl">Забирайте замовлення в Одесі</h2>
            <p className="mt-3 text-sm text-zinc-400">
              Оформіть онлайн, оберіть зручний пункт видачі — ми повідомимо, щойно все буде готово.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {pickupPoints.map((p) => (
              <div key={p.id} className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                <div className="text-sm font-bold text-white">{p.name}</div>
                <div className="mt-1 text-xs text-zinc-400">{p.address.replace(/^Одеса,\s*/, "")}</div>
                <div className="mt-2 text-xs font-semibold text-blue-400">{p.workingHours}</div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function SectionHeader({ title, href, link }: { title: string; href?: string; link?: string }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <h2 className="text-2xl font-black text-white">{title}</h2>
      {href && link && (
        <Link href={href} className="whitespace-nowrap text-sm font-semibold text-blue-400 hover:text-blue-300">
          {link} →
        </Link>
      )}
    </div>
  );
}

function Benefit({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-purple-500/15 text-purple-300">{icon}</span>
      <div>
        <div className="text-sm font-bold text-white">{title}</div>
        <div className="text-xs text-zinc-500">{text}</div>
      </div>
    </div>
  );
}

const PROMO_TONES = {
  light: { box: "bg-white", tag: "bg-black text-white", title: "text-black", text: "text-zinc-500", cta: "text-blue-600", circle: "" },
  vivid: {
    box: "bg-gradient-to-br from-purple-600 via-indigo-600 to-blue-600",
    tag: "bg-white/20 text-white",
    title: "text-white",
    text: "text-white/70",
    cta: "text-white",
    circle: "rounded-full bg-white",
  },
  pink: { box: "bg-pink-50", tag: "bg-pink-600 text-white", title: "text-black", text: "text-zinc-500", cta: "text-pink-600", circle: "" },
} as const;

function PromoCard({
  href,
  tag,
  title,
  text,
  cta,
  image,
  tone,
}: {
  href: string;
  tag: string;
  title: string;
  text: string;
  cta: string;
  image?: string | null;
  tone: keyof typeof PROMO_TONES;
}) {
  const t = PROMO_TONES[tone];
  return (
    <Link href={href} className={`group relative flex min-h-[160px] overflow-hidden rounded-3xl p-5 transition-transform hover:-translate-y-0.5 ${t.box}`}>
      <div className="relative z-10 flex max-w-[58%] flex-col">
        <span className={`w-fit rounded-full px-2.5 py-0.5 text-[11px] font-bold ${t.tag}`}>{tag}</span>
        <h3 className={`mt-2 text-xl font-black leading-tight ${t.title}`}>{title}</h3>
        <p className={`mt-1 text-xs ${t.text}`}>{text}</p>
        <span className={`mt-auto pt-4 text-sm font-bold ${t.cta}`}>{cta} →</span>
      </div>
      {image && (
        <div className={`absolute right-4 top-1/2 h-28 w-28 -translate-y-1/2 transition-transform duration-500 group-hover:scale-105 md:h-32 md:w-32 ${t.circle}`}>
          <Image src={image} alt="" fill sizes="128px" className={`object-contain mix-blend-multiply ${t.circle ? "p-4" : ""}`} />
        </div>
      )}
    </Link>
  );
}

/* ── Иконки ── */

function Svg({ children, className = "h-5 w-5" }: { children: ReactNode; className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
      {children}
    </svg>
  );
}

function GridIcon({ className }: { className?: string }) {
  return (
    <Svg className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" />
    </Svg>
  );
}

function CategoryIcon({ name }: { name: string }) {
  const d =
    name === "Смартфони"
      ? "M8 2h8a2 2 0 012 2v16a2 2 0 01-2 2H8a2 2 0 01-2-2V4a2 2 0 012-2zm3 17h2"
      : name === "Ноутбуки"
        ? "M4 6a2 2 0 012-2h12a2 2 0 012 2v9H4V6zM2 18h20"
        : name === "Аудіо"
          ? "M4 15v-3a8 8 0 0116 0v3M4 15a2 2 0 002 2h1v-5H6a2 2 0 00-2 2v1zm16 0a2 2 0 01-2 2h-1v-5h1a2 2 0 012 2v1z"
          : "M4 4h16v16H4z";
  return (
    <Svg className="h-4 w-4 text-zinc-400">
      <path strokeLinecap="round" strokeLinejoin="round" d={d} />
    </Svg>
  );
}

function StoreIcon({ className }: { className?: string }) {
  return (
    <Svg className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 9l1.5-5h15L21 9M3 9h18M3 9v11h18V9M9 20v-6h6v6" />
    </Svg>
  );
}

function PinIcon() {
  return (
    <Svg>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 21s-7-6.2-7-11a7 7 0 1114 0c0 4.8-7 11-7 11z" />
      <circle cx="12" cy="10" r="2.5" />
    </Svg>
  );
}

function CardIcon() {
  return (
    <Svg>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path strokeLinecap="round" d="M3 10h18M7 15h3" />
    </Svg>
  );
}

function ShieldIcon() {
  return (
    <Svg>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6l8-3z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4" />
    </Svg>
  );
}

function ReturnIcon() {
  return (
    <Svg>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h5M4.6 13A8 8 0 1012 4a8 8 0 00-7.4 5" />
    </Svg>
  );
}
