import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import NotFoundView from "@/components/NotFoundView";

export const metadata: Metadata = { title: "Сторінку не знайдено — TechStore" };

async function popularCategories() {
  try {
    return await prisma.category.findMany({
      where: { products: { some: { isActive: true } } },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
      take: 6,
    });
  } catch {
    return []; // 404 должна открываться, даже если база недоступна
  }
}

/** 404: адрес не существует или товар удалён. Предлагаем поиск и каталог. */
export default async function NotFound() {
  const categories = await popularCategories();

  return (
    <NotFoundView
      title="Сторінку не знайдено"
      text="Можливо, посилання застаріло або в адресі помилка. Спробуйте знайти потрібне через пошук."
      categories={categories}
    />
  );
}
