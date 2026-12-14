import "dotenv/config";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";
import { BRANDS, CATEGORIES, PICKUP_POINTS, PRODUCTS, type CategoryKey } from "./content";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("Seeding database...");

  // 1. Roles
  const adminRole = await prisma.role.upsert({
    where: { name: "ADMIN" },
    update: {},
    create: { name: "ADMIN" },
  });

  const userRole = await prisma.role.upsert({
    where: { name: "USER" },
    update: {},
    create: { name: "USER" },
  });

  // 2. Admin User
  const adminPasswordHash = await bcrypt.hash("admin123", 10);
  await prisma.user.upsert({
    where: { email: "admin@techstore.com" },
    update: {},
    create: {
      name: "Admin",
      email: "admin@techstore.com",
      password_hash: adminPasswordHash,
      phone: "+380501234567",
      roleId: adminRole.id,
    },
  });

  // 3. User
  const userPasswordHash = await bcrypt.hash("user123", 10);
  await prisma.user.upsert({
    where: { email: "user@techstore.com" },
    update: {},
    create: {
      name: "Test User",
      email: "user@techstore.com",
      password_hash: userPasswordHash,
      phone: "+380671234567",
      roleId: userRole.id,
    },
  });

  // 4. Categories & Brands
  const categoryIds = {} as Record<CategoryKey, string>;
  for (const [key, name] of Object.entries(CATEGORIES) as [CategoryKey, string][]) {
    const category = await prisma.category.upsert({ where: { name }, update: {}, create: { name } });
    categoryIds[key] = category.id;
  }

  const brandIds: Record<string, string> = {};
  for (const name of BRANDS) {
    const brand = await prisma.brand.upsert({ where: { name }, update: {}, create: { name } });
    brandIds[name] = brand.id;
  }

  // 5. Pickup Points
  for (const point of PICKUP_POINTS) {
    const { id, ...data } = point;
    await prisma.pickupPoint.upsert({ where: { id }, update: data, create: point });
  }

  // 6. Clear everything
  await prisma.review.deleteMany();
  await prisma.favorite.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.cartItem.deleteMany();
  await prisma.inventory.deleteMany();
  await prisma.productSpecification.deleteMany();
  await prisma.order.deleteMany();
  await prisma.product.deleteMany();

  // 7. Products
  const pointIds = PICKUP_POINTS.map((p) => p.id);
  const maxStock = [50, 30, 100];
  for (const p of PRODUCTS) {
    await prisma.product.create({
      data: {
        name: p.name,
        description: p.description,
        price: p.price,
        image: p.images[0] ?? null,
        images: p.images,
        brandId: brandIds[p.brand],
        categoryId: categoryIds[p.category],
        specifications: { create: p.specs },
        inventories: {
          create: pointIds.map((pickupPointId, i) => ({
            pickupPointId,
            quantity: Math.floor(Math.random() * maxStock[i % maxStock.length]),
          })),
        },
      },
    });
  }

  console.log("Database seeded successfully!");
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
