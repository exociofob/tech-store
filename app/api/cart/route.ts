import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { MAX_CART_QUANTITY, maxOrderableQuantity, stockLimitMessage } from "@/lib/cart";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user || !session.user.id) {
      return NextResponse.json({ message: "Увійдіть в акаунт" }, { status: 401 });
    }

    const userId = session.user.id;
    const body = await req.json().catch(() => null);
    const productId = body?.productId;
    const quantity = body?.quantity ?? 1;

    if (typeof productId !== "string" || productId.length === 0) {
      return NextResponse.json({ message: "Некоректний товар" }, { status: 400 });
    }

    if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_CART_QUANTITY) {
      return NextResponse.json(
        { message: `Кількість має бути цілим числом від 1 до ${MAX_CART_QUANTITY}` },
        { status: 400 }
      );
    }

    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) {
      return NextResponse.json({ message: "Товар не знайдено" }, { status: 404 });
    }
    if (!product.isActive) {
      return NextResponse.json({ message: "Товар знято з продажу" }, { status: 400 });
    }

    // Find or create cart
    let cart = await prisma.cart.findUnique({ where: { userId } });
    if (!cart) {
      cart = await prisma.cart.create({ data: { userId } });
    }

    const existingItem = await prisma.cartItem.findFirst({
      where: { cartId: cart.id, productId },
    });
    const newQuantity = (existingItem?.quantity ?? 0) + quantity;

    const available = await maxOrderableQuantity(productId);
    if (newQuantity > available) {
      const inCart = existingItem?.quantity ?? 0;
      const message =
        available === 0 || !existingItem
          ? stockLimitMessage(available)
          : inCart >= available
            ? `У кошику вже ${inCart} шт. — це весь доступний залишок`
            : `У кошику вже ${inCart} шт., можна додати ще ${available - inCart}`;
      return NextResponse.json({ message }, { status: 400 });
    }

    if (existingItem) {
      await prisma.cartItem.update({
        where: { id: existingItem.id },
        data: { quantity: newQuantity },
      });
    } else {
      await prisma.cartItem.create({
        data: { cartId: cart.id, productId, quantity },
      });
    }

    return NextResponse.json({ message: "Товар додано до кошика" }, { status: 200 });
  } catch (error) {
    console.error("Cart error:", error);
    return NextResponse.json({ message: "Внутрішня помилка сервера" }, { status: 500 });
  }
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user || !session.user.id) {
      return NextResponse.json({ message: "Увійдіть в акаунт" }, { status: 401 });
    }

    const userId = session.user.id;
    const cart = await prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          orderBy: { id: "asc" },
          include: {
            product: {
              include: {
                // Остатки по пунктам: корзина показывает лимит, checkout — где можно забрать
                inventories: { select: { pickupPointId: true, quantity: true } },
              },
            },
          },
        },
      },
    });

    return NextResponse.json(cart || { items: [] }, { status: 200 });
  } catch (error) {
    console.error("Cart error:", error);
    return NextResponse.json({ message: "Внутрішня помилка сервера" }, { status: 500 });
  }
}
