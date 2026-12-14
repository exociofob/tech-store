import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";
import { parseProductInput } from "@/lib/productInput";
import { findOrCreateBrand, findOrCreateCategory, isUniqueViolation } from "@/lib/adminProducts";

/** Создать товар. Для каждого пункта выдачи сразу заводится запись склада. */
export async function POST(req: Request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const body = await req.json().catch(() => null);
  const parsed = parseProductInput(body);
  if ("error" in parsed) return NextResponse.json(parsed.error, { status: 400 });
  const input = parsed.data;

  try {
    const product = await prisma.$transaction(async (tx) => {
      const brand = await findOrCreateBrand(tx, input.brand);
      const category = await findOrCreateCategory(tx, input.category);
      const points = await tx.pickupPoint.findMany({ select: { id: true } });

      return tx.product.create({
        data: {
          name: input.name,
          description: input.description,
          price: input.price,
          image: input.image,
          images: input.images,
          isActive: input.isActive,
          brandId: brand.id,
          categoryId: category.id,
          specifications: { create: input.specifications },
          inventories: {
            create: points.map((p) => ({ pickupPointId: p.id, quantity: input.stock[p.id] ?? 0 })),
          },
        },
      });
    });

    revalidatePath("/", "layout");
    return NextResponse.json({ message: "Товар створено", id: product.id }, { status: 201 });
  } catch (error) {
    if (isUniqueViolation(error)) {
      // Бренд или категорию с тем же названием только что создал параллельный запрос
      return NextResponse.json({ message: "Спробуйте зберегти ще раз" }, { status: 409 });
    }
    console.error("Admin create product error:", error);
    return NextResponse.json({ message: "Внутрішня помилка сервера" }, { status: 500 });
  }
}
