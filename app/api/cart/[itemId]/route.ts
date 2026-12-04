import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { MAX_CART_QUANTITY, maxOrderableQuantity, stockLimitMessage } from "@/lib/cart";

/** Находит позицию корзины и проверяет, что она принадлежит текущему пользователю. */
async function findOwnItem(params: Promise<{ itemId: string }>) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user || !session.user.id) {
    return { error: NextResponse.json({ message: "Увійдіть в акаунт" }, { status: 401 }) };
  }

  const { itemId } = await params;
  const cartItem = await prisma.cartItem.findUnique({
    where: { id: itemId },
    include: { cart: true },
  });

  if (!cartItem) {
    return { error: NextResponse.json({ message: "Позицію не знайдено" }, { status: 404 }) };
  }
  if (cartItem.cart.userId !== session.user.id) {
    return { error: NextResponse.json({ message: "Доступ заборонено" }, { status: 403 }) };
  }
  return { cartItem };
}

/** Изменить количество: body { quantity: 1..99 }, не больше, чем есть в одном пункте. */
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ itemId: string }> }
) {
  try {
    const found = await findOwnItem(params);
    if ("error" in found) return found.error;
    const { cartItem } = found;

    const body = await req.json().catch(() => null);
    const quantity = body?.quantity;
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_CART_QUANTITY) {
      return NextResponse.json(
        { message: `Кількість має бути цілим числом від 1 до ${MAX_CART_QUANTITY}` },
        { status: 400 }
      );
    }

    // Уменьшать можно всегда; увеличивать — только в пределах остатка
    if (quantity > cartItem.quantity) {
      const available = await maxOrderableQuantity(cartItem.productId);
      if (quantity > available) {
        return NextResponse.json(
          { message: stockLimitMessage(available), available },
          { status: 400 }
        );
      }
    }

    const updated = await prisma.cartItem.update({
      where: { id: cartItem.id },
      data: { quantity },
    });

    return NextResponse.json({ quantity: updated.quantity }, { status: 200 });
  } catch (error) {
    console.error("Update cart item error:", error);
    return NextResponse.json({ message: "Внутрішня помилка сервера" }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ itemId: string }> }
) {
  try {
    const found = await findOwnItem(params);
    if ("error" in found) return found.error;
    const { cartItem } = found;

    await prisma.cartItem.delete({ where: { id: cartItem.id } });

    return NextResponse.json({ message: "Товар видалено з кошика" }, { status: 200 });
  } catch (error) {
    console.error("Remove from cart error:", error);
    return NextResponse.json({ message: "Внутрішня помилка сервера" }, { status: 500 });
  }
}
