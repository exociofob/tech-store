import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";
import { parseProductInput } from "@/lib/productInput";
import { findOrCreateBrand, findOrCreateCategory, isUniqueViolation } from "@/lib/adminProducts";
import { deleteProductImage } from "@/lib/productImages";

type Params = { params: Promise<{ id: string }> };

/**
 * Изменить товар.
 * - `{ isActive: boolean }` — только показать/скрыть в каталоге;
 * - иначе — полные данные формы. Характеристики заменяются целиком, остатки
 *   здесь не меняются (их правят на странице товара или «Склад»).
 */
export async function PATCH(req: Request, { params }: Params) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { id } = await params;
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ message: "Некоректний запит" }, { status: 400 });
  }

  const current = await prisma.product.findUnique({ where: { id }, select: { image: true, images: true } });
  if (!current) return NextResponse.json({ message: "Товар не знайдено" }, { status: 404 });

  const keys = Object.keys(body);
  if (keys.length === 1 && keys[0] === "isActive") {
    const isActive = (body as { isActive: unknown }).isActive;
    if (typeof isActive !== "boolean") {
      return NextResponse.json({ message: "Некоректний запит" }, { status: 400 });
    }
    await prisma.product.update({ where: { id }, data: { isActive } });
    revalidatePath("/", "layout");
    return NextResponse.json({ message: isActive ? "Товар знову в каталозі" : "Товар приховано з каталогу" });
  }

  const parsed = parseProductInput(body);
  if ("error" in parsed) return NextResponse.json(parsed.error, { status: 400 });
  const input = parsed.data;

  try {
    await prisma.$transaction(async (tx) => {
      const brand = await findOrCreateBrand(tx, input.brand);
      const category = await findOrCreateCategory(tx, input.category);

      await tx.productSpecification.deleteMany({ where: { productId: id } });
      await tx.product.update({
        where: { id },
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
        },
      });
    });

    // Убранные из галереи загруженные фото больше никому не нужны
    const removed = new Set([current.image, ...current.images]);
    for (const url of input.images) removed.delete(url);
    for (const url of removed) await deleteProductImage(url);

    revalidatePath("/", "layout");
    return NextResponse.json({ message: "Зміни збережено" });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return NextResponse.json({ message: "Спробуйте зберегти ще раз" }, { status: 409 });
    }
    console.error("Admin update product error:", error);
    return NextResponse.json({ message: "Внутрішня помилка сервера" }, { status: 500 });
  }
}

/**
 * Удалить товар. Если он уже есть в заказах, удалять нельзя (история заказов
 * сломается) — тогда 409 и предложение скрыть товар из каталога.
 */
export async function DELETE(_req: Request, { params }: Params) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { id } = await params;

  try {
    const product = await prisma.product.findUnique({
      where: { id },
      select: { image: true, images: true, _count: { select: { orderItems: true } } },
    });
    if (!product) return NextResponse.json({ message: "Товар не знайдено" }, { status: 404 });

    if (product._count.orderItems > 0) {
      return NextResponse.json(
        { message: "Товар уже є в замовленнях, тому його не можна видалити. Приховайте його з каталогу.", canHide: true },
        { status: 409 }
      );
    }

    // Позиции корзин, склад, характеристики и отзывы удаляются каскадом
    await prisma.product.delete({ where: { id } });
    for (const url of new Set([product.image, ...product.images])) await deleteProductImage(url);

    revalidatePath("/", "layout");
    return NextResponse.json({ message: "Товар видалено" });
  } catch (error) {
    // Заказ на этот товар оформили между проверкой и удалением
    if ((error as { code?: string } | null)?.code === "P2003") {
      return NextResponse.json(
        { message: "Товар щойно замовили, тому його не можна видалити. Приховайте його з каталогу.", canHide: true },
        { status: 409 }
      );
    }
    console.error("Admin delete product error:", error);
    return NextResponse.json({ message: "Внутрішня помилка сервера" }, { status: 500 });
  }
}
