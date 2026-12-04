import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/** id товаров в избранном текущего пользователя. */
export async function GET() {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ message: "Увійдіть в акаунт" }, { status: 401 });

  const favorites = await prisma.favorite.findMany({ where: { userId }, select: { productId: true } });
  return NextResponse.json({ ids: favorites.map((f) => f.productId) });
}

/** Добавить товар в избранное. Повторное добавление ничего не ломает. */
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id;
    if (!userId) return NextResponse.json({ message: "Увійдіть в акаунт" }, { status: 401 });

    const body = await req.json().catch(() => null);
    const productId = body?.productId;
    if (typeof productId !== "string" || !productId) {
      return NextResponse.json({ message: "Не вказано товар" }, { status: 400 });
    }

    const product = await prisma.product.findUnique({ where: { id: productId }, select: { id: true } });
    if (!product) return NextResponse.json({ message: "Товар не знайдено" }, { status: 404 });

    await prisma.favorite.upsert({
      where: { userId_productId: { userId, productId } },
      create: { userId, productId },
      update: {},
    });
    return NextResponse.json({ message: "Додано в обране" }, { status: 200 });
  } catch (error) {
    console.error("Favorite add error:", error);
    return NextResponse.json({ message: "Внутрішня помилка сервера" }, { status: 500 });
  }
}
