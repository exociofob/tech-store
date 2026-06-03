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
      description: "Новітній iPhone 15 Pro з чіпом A17 Pro та титановим корпусом.",
      price: 999.0,
      image: "/images/iphone15.jpg",
      brandId: brandApple.id,
      categoryId: catPhones.id,
      specs: [
        { name: "Діагональ екрану", value: "6.1 дюймів" },
        { name: "Пам'ять", value: "256 ГБ" },
        { name: "Камера", value: "48 МП Основна" },
      ]
    },
    {
      name: "Galaxy S24 Ultra",
      description: "Samsung Galaxy S24 Ultra з підтримкою ШІ та вдосконаленим S-Pen.",
      price: 1199.0,
      image: "/images/galaxy24ultra.jpg",
      brandId: brandSamsung.id,
      categoryId: catPhones.id,
      specs: [
        { name: "Діагональ екрану", value: "6.8 дюймів" },
        { name: "Пам'ять", value: "512 ГБ" },
        { name: "Камера", value: "200 МП Основна" },
      ]
    },
    {
      name: "Google Pixel 8 Pro",
      description: "Найкраще від штучного інтелекту Google з дивовижною камерою.",
      price: 899.0,
      image: "/images/pixel8pro.jpg",
      brandId: brandGoogle.id,
      categoryId: catPhones.id,
      specs: [
        { name: "Діагональ екрану", value: "6.7 дюймів" },
        { name: "Пам'ять", value: "256 ГБ" },
        { name: "Процесор", value: "Tensor G3" },
      ]
    },
    {
      name: "Xiaomi 14 Pro",
      description: "Неймовірна оптика Leica та продуктивність Snapdragon 8 Gen 3.",
      price: 850.0,
      image: "/images/xiomo14pro.jpg",
      brandId: brandXiaomi.id,
      categoryId: catPhones.id,
      specs: [
        { name: "Діагональ екрану", value: "6.73 дюймів" },
        { name: "Пам'ять", value: "256 ГБ" },
        { name: "Зарядка", value: "120 Вт швидка зарядка" },
      ]
    },
    {
      name: "OnePlus 12",
      description: "Неймовірно плавний. Камера Hasselblad для мобільних пристроїв.",
      price: 799.0,
      image: "/images/oneplus12.png",
      brandId: brandOnePlus.id,
      categoryId: catPhones.id,
      specs: [
        { name: "Діагональ екрану", value: "6.82 дюймів" },
        { name: "Оперативна пам'ять", value: "16 ГБ" },
        { name: "Акумулятор", value: "5400 мАг" },
      ]
    },
    {
      name: "Sony Xperia 1 V",
      description: "Професійна камера, професійний дисплей, професійний звук.",
      price: 1399.0,
      image: "/images/Sony_Xperia_1V.jpg",
      brandId: brandSony.id,
      categoryId: catPhones.id,
      specs: [
        { name: "Діагональ екрану", value: "6.5 дюймів 4K OLED" },
        { name: "Камера", value: "Exmor T для мобільних" },
        { name: "Аудіо", value: "Аудіо високої роздільної здатності" },
      ]
    },
    {
      name: "ROG Phone 8 Pro",
      description: "Ідеальний ігровий телефон, тепер ще зручніший для щоденного використання.",
      price: 1199.0,
      image: "/images/rog8pro.jpg",
      brandId: brandAsus.id,
      categoryId: catPhones.id,
      specs: [
        { name: "Діагональ екрану", value: "6.78 дюймів 165 Гц" },
        { name: "Оперативна пам'ять", value: "24 ГБ" },
        { name: "Охолодження", value: "GameCool 8" },
      ]
    },
    {
      name: "iPhone 13",
      description: "Надяскравий дисплей у міцному корпусі.",
      price: 599.0,
      image: "/images/iphone13.jpg",
      brandId: brandApple.id,
      categoryId: catPhones.id,
      specs: [
        { name: "Діагональ екрану", value: "6.1 дюймів" },
        { name: "Пам'ять", value: "128 ГБ" },
      ]
    },
    {
      name: "MacBook Pro 14",
      description: "Суперпотужний завдяки M3 Pro.",
      price: 1999.0,
      image: "/images/macbook14pro.png",
      brandId: brandApple.id,
      categoryId: catLaptops.id,
      specs: [
        { name: "Оперативна пам'ять", value: "18 ГБ" },
        { name: "Пам'ять", value: "512 ГБ SSD" },
      ]
    },
    {
      name: "Sony WH-1000XM5",
      description: "Найкраще в галузі шумозаглушення.",
      price: 349.0,
      image: "/images/Sony_wh.jpg",
      brandId: brandSony.id,
      categoryId: catAudio.id,
      specs: [
        { name: "Час роботи", value: "До 30 годин" },
        { name: "Тип", value: "Накладні" },
      ]
    },
    {
      name: "AirPods Pro (2nd gen)",
      description: "Багате звучання, інтелектуальне шумозаглушення.",
      price: 249.0,
      image: "/images/airpods-pro-2-1.png",
      brandId: brandApple.id,
      categoryId: catAudio.id,
      specs: [
        { name: "Час роботи", value: "До 6 годин прослуховування" },
        { name: "Тип", value: "Внутрішньоканальні" },
      ]
    },
    {
      name: "Galaxy Buds2 Pro",
      description: "24-бітне Hi-Fi аудіо, інтелектуальне ANC.",
      price: 229.0,
      image: "/images/SamsungGalaxyBuds2Pro-Black.webp",
      brandId: brandSamsung.id,
      categoryId: catAudio.id,
      specs: [
        { name: "Час роботи", value: "До 5 годин з ANC" },
        { name: "Тип", value: "Внутрішньоканальні" },
      ]
    },
    {
      name: "Pixel Buds Pro",
      description: "Преміальний звук, активне шумозаглушення.",
      price: 199.0,
      image: "/images/Google-Pixel-Buds-Pro-chrc-01-1600x1600.webp",
      brandId: brandGoogle.id,
      categoryId: catAudio.id,
      specs: [
        { name: "Час роботи", value: "До 11 годин" },
        { name: "Тип", value: "Внутрішньоканальні" },
      ]
    },
    {
      name: "MacBook Air M3",
      description: "Тонкий. Потужний. На базі M3.",
      price: 1099.0,
      image: "/images/mba_13_m3_2024_hero.png",
      brandId: brandApple.id,
      categoryId: catLaptops.id,
      specs: [
        { name: "Оперативна пам'ять", value: "8 ГБ" },
        { name: "Пам'ять", value: "256 ГБ SSD" },
        { name: "Діагональ екрану", value: "13.6 дюймів" },
      ]
    },
    {
      name: "Galaxy Book4 Pro",
      description: "Galaxy AI вже тут. Нова ера ПК від Samsung.",
      price: 1449.0,
      image: "/images/551093584.webp",
      brandId: brandSamsung.id,
      categoryId: catLaptops.id,
      specs: [
        { name: "Оперативна пам'ять", value: "16 ГБ" },
        { name: "Пам'ять", value: "512 ГБ SSD" },
        { name: "Діагональ екрану", value: "14 дюймів" },
      ]
    },
    {
      name: "ROG Zephyrus G14",
      description: "Найпотужніший у світі 14-дюймовий ігровий ноутбук.",
      price: 1599.0,
      image: "/images/ROG_Zephyrus_G14.png",
      brandId: brandAsus.id,
      categoryId: catLaptops.id,
      specs: [
        { name: "Оперативна пам'ять", value: "16 ГБ" },
        { name: "Пам'ять", value: "1 ТБ SSD" },
        { name: "Відеокарта", value: "RTX 4060" },
      ]
    },
    {
      name: "Xiaomi 14",
      description: "Компактний дизайн з флагманською продуктивністю.",
      price: 699.0,
      image: "/images/xiaomi-xiaomi-14-12gb-256gb.webp",
      brandId: brandXiaomi.id,
      categoryId: catPhones.id,
      specs: [
        { name: "Діагональ екрану", value: "6.36 дюймів" },
        { name: "Пам'ять", value: "256 ГБ" },
        { name: "Акумулятор", value: "4610 мАг" },
      ]
    },
    {
      name: "OnePlus 12R",
      description: "Плавна робота для кожного.",
      price: 499.0,
      image: "/images/OnePlus_12R.png",
      brandId: brandOnePlus.id,
      categoryId: catPhones.id,
      specs: [
        { name: "Діагональ екрану", value: "6.78 дюймів" },
        { name: "Пам'ять", value: "128 ГБ" },
        { name: "Акумулятор", value: "5500 мАг" },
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
