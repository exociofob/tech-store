import "dotenv/config";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("Seeding database with more brands and products...");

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
      phone: "+1234567890",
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
      phone: "+0987654321",
      roleId: userRole.id,
    },
  });

  // 4. Categories & Brands
  const catPhones = await prisma.category.upsert({
    where: { name: "Smartphones" },
    update: {},
    create: { name: "Smartphones" },
  });
  const catLaptops = await prisma.category.upsert({
    where: { name: "Laptops" },
    update: {},
    create: { name: "Laptops" },
  });
  const catAudio = await prisma.category.upsert({
    where: { name: "Audio" },
    update: {},
    create: { name: "Audio" },
  });

  const brandsData = ["Apple", "Samsung", "Google", "Xiaomi", "OnePlus", "Sony", "Asus"];
  const brands = await Promise.all(
    brandsData.map(async (name) => {
      return prisma.brand.upsert({
        where: { name },
        update: {},
        create: { name },
      });
    })
  );

  const brandApple = brands.find(b => b.name === "Apple")!;
  const brandSamsung = brands.find(b => b.name === "Samsung")!;
  const brandGoogle = brands.find(b => b.name === "Google")!;
  const brandXiaomi = brands.find(b => b.name === "Xiaomi")!;
  const brandOnePlus = brands.find(b => b.name === "OnePlus")!;
  const brandSony = brands.find(b => b.name === "Sony")!;
  const brandAsus = brands.find(b => b.name === "Asus")!;

  // 5. Pickup Points
  const pickupPoint1 = await prisma.pickupPoint.upsert({
    where: { id: "main-point-1" },
    update: {},
    create: {
      id: "main-point-1",
      name: "Отделение Центр",
      address: "ул. Дерибасовская, 1",
      workingHours: "09:00 - 21:00",
    },
  });

  const pickupPoint2 = await prisma.pickupPoint.upsert({
    where: { id: "north-point-2" },
    update: {},
    create: {
      id: "north-point-2",
      name: "Отделение Таирова",
      address: "пр-т Небесной Сотни, 2",
      workingHours: "10:00 - 20:00",
    },
  });

  const pickupPoint3 = await prisma.pickupPoint.upsert({
    where: { id: "south-point-3" },
    update: {},
    create: {
      id: "south-point-3",
      name: "Отделение Поселок Котовского",
      address: "ул. Заболотного, 50",
      workingHours: "08:00 - 22:00",
    },
  });

  // 6. Clear everything
  await prisma.review.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.cartItem.deleteMany();
  await prisma.inventory.deleteMany();
  await prisma.productSpecification.deleteMany();
  await prisma.order.deleteMany();
  await prisma.product.deleteMany();

  // 7. Products (at least 7 phones + others)
  const products = [
    {
      name: "iPhone 15 Pro",
      description: "The latest iPhone 15 Pro with A17 Pro chip and Titanium body.",
      price: 999.0,
      brandId: brandApple.id,
      categoryId: catPhones.id,
      specs: [
        { name: "Screen Size", value: "6.1 inches" },
        { name: "Storage", value: "256 GB" },
        { name: "Camera", value: "48MP Main" },
      ]
    },
    {
      name: "Galaxy S24 Ultra",
      description: "AI-powered Samsung Galaxy S24 Ultra with an advanced S-Pen.",
      price: 1199.0,
      brandId: brandSamsung.id,
      categoryId: catPhones.id,
      specs: [
        { name: "Screen Size", value: "6.8 inches" },
        { name: "Storage", value: "512 GB" },
        { name: "Camera", value: "200MP Main" },
      ]
    },
    {
      name: "Google Pixel 8 Pro",
      description: "The best of Google AI with an amazing camera.",
      price: 899.0,
      brandId: brandGoogle.id,
      categoryId: catPhones.id,
      specs: [
        { name: "Screen Size", value: "6.7 inches" },
        { name: "Storage", value: "256 GB" },
        { name: "Chip", value: "Tensor G3" },
      ]
    },
    {
      name: "Xiaomi 14 Pro",
      description: "Incredible Leica optics and snapdragon 8 Gen 3 performance.",
      price: 850.0,
      brandId: brandXiaomi.id,
      categoryId: catPhones.id,
      specs: [
        { name: "Screen Size", value: "6.73 inches" },
        { name: "Storage", value: "256 GB" },
        { name: "Charging", value: "120W Fast Charge" },
      ]
    },
    {
      name: "OnePlus 12",
      description: "Smooth beyond belief. Hasselblad camera for mobile.",
      price: 799.0,
      brandId: brandOnePlus.id,
      categoryId: catPhones.id,
      specs: [
        { name: "Screen Size", value: "6.82 inches" },
        { name: "RAM", value: "16 GB" },
        { name: "Battery", value: "5400 mAh" },
      ]
    },
    {
      name: "Sony Xperia 1 V",
      description: "Pro camera, pro display, pro audio.",
      price: 1399.0,
      brandId: brandSony.id,
      categoryId: catPhones.id,
      specs: [
        { name: "Screen Size", value: "6.5 inches 4K OLED" },
        { name: "Camera", value: "Exmor T for mobile" },
        { name: "Audio", value: "High-Resolution Audio" },
      ]
    },
    {
      name: "ROG Phone 8 Pro",
      description: "The ultimate gaming phone, now more daily-driver friendly.",
      price: 1199.0,
      brandId: brandAsus.id,
      categoryId: catPhones.id,
      specs: [
        { name: "Screen Size", value: "6.78 inches 165Hz" },
        { name: "RAM", value: "24 GB" },
        { name: "Cooling", value: "GameCool 8" },
      ]
    },
    {
      name: "iPhone 13",
      description: "A super bright display in a durable design.",
      price: 599.0,
      brandId: brandApple.id,
      categoryId: catPhones.id,
      specs: [
        { name: "Screen Size", value: "6.1 inches" },
        { name: "Storage", value: "128 GB" },
      ]
    },
    {
      name: "MacBook Pro 14",
      description: "Supercharged by M3 Pro.",
      price: 1999.0,
      brandId: brandApple.id,
      categoryId: catLaptops.id,
      specs: [
        { name: "RAM", value: "18 GB" },
        { name: "Storage", value: "512 GB SSD" },
      ]
    },
    {
      name: "Sony WH-1000XM5",
      description: "Industry-leading noise cancellation.",
      price: 349.0,
      brandId: brandSony.id,
      categoryId: catAudio.id,
      specs: [
        { name: "Battery Life", value: "Up to 30 hours" },
        { name: "Type", value: "Over-ear" },
      ]
    }
  ];

  for (const p of products) {
    const { specs, ...pData } = p;
    await prisma.product.create({
      data: {
        ...pData,
        specifications: {
          create: specs,
        },
        inventories: {
          create: [
            { pickupPointId: pickupPoint1.id, quantity: Math.floor(Math.random() * 50) },
            { pickupPointId: pickupPoint2.id, quantity: Math.floor(Math.random() * 30) },
            { pickupPointId: pickupPoint3.id, quantity: Math.floor(Math.random() * 100) },
          ],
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
