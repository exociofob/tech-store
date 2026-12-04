import { prisma } from "@/lib/prisma";

export const REVIEW_COMMENT_MAX = 2000;

/** Отзыв может оставить только тот, кто получил этот товар (заказ в статусе «Виконано»). */
export async function hasPurchased(userId: string, productId: string) {
  const item = await prisma.orderItem.findFirst({
    where: { productId, order: { userId, status: "COMPLETED" } },
    select: { id: true },
  });
  return item !== null;
}
