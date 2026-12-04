import { prisma } from "@/lib/prisma";

export const MAX_CART_QUANTITY = 99;

/**
 * Сколько штук товара можно заказать одним заказом.
 * Заказ собирается в одном пункте выдачи, поэтому берётся максимум по пунктам, а не сумма.
 */
export async function maxOrderableQuantity(productId: string): Promise<number> {
  // Скрытый из каталога товар заказать нельзя
  const best = await prisma.inventory.aggregate({
    where: { productId, product: { isActive: true } },
    _max: { quantity: true },
  });
  return Math.min(best._max.quantity ?? 0, MAX_CART_QUANTITY);
}

export function stockLimitMessage(available: number) {
  return available <= 0
    ? "Товару немає в наявності"
    : `Можна замовити не більше ${available} шт. цього товару`;
}

/** Номер заказа для покупателя: #1001 */
export function orderNumber(order: { number: number }) {
  return `#${order.number}`;
}
