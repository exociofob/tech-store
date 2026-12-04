import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPurchased, REVIEW_COMMENT_MAX } from "@/lib/reviews";

async function currentUserId() {
  const session = await getServerSession(authOptions);
  return session?.user?.id ?? null;
}

/** Создать или обновить свой отзыв о товаре. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = await currentUserId();
    if (!userId) return NextResponse.json({ message: "Увійдіть в акаунт" }, { status: 401 });

    const { id: productId } = await params;
    const body = await req.json().catch(() => null);
    const rating = body?.rating;
    const comment = typeof body?.comment === "string" ? body.comment.trim() : "";

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return NextResponse.json({ message: "Поставте оцінку від 1 до 5" }, { status: 400 });
    }
    if (comment.length > REVIEW_COMMENT_MAX) {
      return NextResponse.json(
        { message: `Відгук задовгий (максимум ${REVIEW_COMMENT_MAX} символів)` },
        { status: 400 }
      );
    }

    const product = await prisma.product.findUnique({ where: { id: productId }, select: { id: true } });
    if (!product) return NextResponse.json({ message: "Товар не знайдено" }, { status: 404 });

    if (!(await hasPurchased(userId, productId))) {
      return NextResponse.json(
        { message: "Відгук можна залишити після отримання товару" },
        { status: 403 }
      );
    }

    const review = await prisma.review.upsert({
      where: { productId_userId: { productId, userId } },
      create: { productId, userId, rating, comment: comment || null },
      update: { rating, comment: comment || null },
    });

    revalidatePath(`/product/${productId}`);
    return NextResponse.json({ message: "Відгук збережено", id: review.id }, { status: 200 });
  } catch (error) {
    console.error("Review save error:", error);
    return NextResponse.json({ message: "Внутрішня помилка сервера" }, { status: 500 });
  }
}

/** Удалить свой отзыв. */
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = await currentUserId();
    if (!userId) return NextResponse.json({ message: "Увійдіть в акаунт" }, { status: 401 });

    const { id: productId } = await params;
    await prisma.review.deleteMany({ where: { productId, userId } });

    revalidatePath(`/product/${productId}`);
    return NextResponse.json({ message: "Відгук видалено" }, { status: 200 });
  } catch (error) {
    console.error("Review delete error:", error);
    return NextResponse.json({ message: "Внутрішня помилка сервера" }, { status: 500 });
  }
}
