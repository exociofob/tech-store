/**
 * Обновляет описания, характеристики, цены и фото товаров из prisma/content.ts в уже заполненной базе.
 * В отличие от seed ничего не удаляет: заказы, корзины, остатки и пользователи остаются.
 * Товары ищутся по названию; товары, добавленные через админку, не трогаются.
 *
 *   npm run content
 */
import "dotenv/config";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { CATEGORIES, PICKUP_POINTS, PRODUCTS } from "./content";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

async function main() {
  for (const name of Object.values(CATEGORIES)) {
    await prisma.category.upsert({ where: { name }, update: {}, create: { name } });
  }

  for (const { id, ...data } of PICKUP_POINTS) {
    await prisma.pickupPoint.updateMany({ where: { id }, data });
  }

  let updated = 0;
  const missing: string[] = [];
  for (const p of PRODUCTS) {
    const products = await prisma.product.findMany({ where: { name: p.name }, select: { id: true } });
    if (products.length === 0) {
      missing.push(p.name);
      continue;
    }
    for (const { id } of products) {
      await prisma.$transaction([
        prisma.product.update({
          where: { id },
          data: {
            description: p.description,
            price: p.price,
            image: p.images[0] ?? null,
            images: p.images,
            category: { connect: { name: CATEGORIES[p.category] } },
          },
        }),
        prisma.productSpecification.deleteMany({ where: { productId: id } }),
        prisma.productSpecification.createMany({ data: p.specs.map((s) => ({ ...s, productId: id })) }),
      ]);
      updated++;
    }
  }

  console.log(`Оновлено товарів: ${updated}`);
  if (missing.length) console.log(`Не знайдено в базі (пропущено): ${missing.join(", ")}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
