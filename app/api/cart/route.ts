import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentCart, touchCart } from "@/lib/cartSession";
import { MAX_CART_QUANTITY, maxOrderableQuantity, stockLimitMessage } from "@/lib/cart";

export async function POST(req: Request) {
  try {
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

    // Корзина аккаунта или гостя (создаётся при первом добавлении, гостю ставится cookie)
    const cart = await getCurrentCart({ create: true });
    if (!cart) {
      return NextResponse.json({ message: "Не вдалося створити кошик" }, { status: 500 });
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
    await touchCart(cart);

    return NextResponse.json({ message: "Товар додано до кошика" }, { status: 200 });
  } catch (error) {
    console.error("Cart error:", error);
    return NextResponse.json({ message: "Внутрішня помилка сервера" }, { status: 500 });
  }
}

export async function GET(req: Request) {
  try {
    // ?count — только число товаров для значка в шапке (на каждой странице), без данных товаров
    const countOnly = new URL(req.url).searchParams.has("count");

    // Здесь же гостевая корзина переносится в аккаунт сразу после входа
    const current = await getCurrentCart();
    if (!current) return NextResponse.json(countOnly ? { count: 0 } : { items: [] }, { status: 200 });

    if (countOnly) {
      const sum = await prisma.cartItem.aggregate({ where: { cartId: current.id }, _sum: { quantity: true } });
      return NextResponse.json({ count: sum._sum.quantity ?? 0 }, { status: 200 });
    }

    const cart = await prisma.cart.findUnique({
      where: { id: current.id },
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
