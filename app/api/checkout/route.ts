import { NextResponse, after } from "next/server";
import { isPaymentMethod } from "@/lib/payment";
import { checkoutForm, liqpayEnabled } from "@/lib/liqpay";
import { sendOrderEmail } from "@/lib/orderEmails";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { normalizeUaPhone } from "@/lib/phone";

class OutOfStockError extends Error {
  constructor(public productName: string) {
    super(`Out of stock: ${productName}`);
  }
}

class CartChangedError extends Error {}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user || !session.user.id) {
      return NextResponse.json({ message: "Увійдіть в акаунт" }, { status: 401 });
    }

    const userId = session.user.id;
    const body = await req.json().catch(() => null);
    const pickupPointId = body?.pickupPointId;
    const recipientName =
      typeof body?.recipientName === "string" ? body.recipientName.trim().replace(/\s+/g, " ") : "";
    const recipientPhone = normalizeUaPhone(body?.recipientPhone);
    const paymentMethod = body?.paymentMethod ?? "CASH";

    if (!isPaymentMethod(paymentMethod)) {
      return NextResponse.json({ message: "Невідомий спосіб оплати" }, { status: 400 });
    }
    if (paymentMethod === "LIQPAY" && !liqpayEnabled()) {
      return NextResponse.json(
        { message: "Онлайн-оплата тимчасово недоступна. Оберіть оплату при отриманні" },
        { status: 400 }
      );
    }

    if (typeof pickupPointId !== "string" || pickupPointId.length === 0) {
      return NextResponse.json({ message: "Оберіть пункт видачі" }, { status: 400 });
    }
    if (recipientName.length < 2 || recipientName.length > 100) {
      return NextResponse.json(
        { message: "Вкажіть ім'я та прізвище отримувача", field: "recipientName" },
        { status: 400 }
      );
    }
    if (!recipientPhone) {
      return NextResponse.json(
        { message: "Вкажіть телефон у форматі +380 XX XXX XX XX", field: "recipientPhone" },
        { status: 400 }
      );
    }

    const pickupPoint = await prisma.pickupPoint.findUnique({ where: { id: pickupPointId } });
    if (!pickupPoint) {
      return NextResponse.json({ message: "Пункт видачі не знайдено" }, { status: 400 });
    }

    const cart = await prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: { product: true },
        },
      },
    });

    if (!cart || cart.items.length === 0) {
      return NextResponse.json({ message: "Кошик порожній" }, { status: 400 });
    }

    // Guard against bad quantities already stored in the cart
    const invalidItem = cart.items.find(
      (item) => !Number.isInteger(item.quantity) || item.quantity < 1
    );
    if (invalidItem) {
      return NextResponse.json(
        { message: `Некоректна кількість товару «${invalidItem.product.name}» у кошику` },
        { status: 400 }
      );
    }

    const hiddenItem = cart.items.find((item) => !item.product.isActive);
    if (hiddenItem) {
      return NextResponse.json(
        { message: `Товар «${hiddenItem.product.name}» знято з продажу. Видаліть його з кошика` },
        { status: 400 }
      );
    }

    // Process order in a transaction
    const order = await prisma.$transaction(async (tx) => {
      // Decrease inventory atomically: the row is updated only if there is
      // enough stock, so concurrent orders can never push it below zero.
      for (const item of cart.items) {
        const { count } = await tx.inventory.updateMany({
          where: {
            productId: item.productId,
            pickupPointId,
            quantity: { gte: item.quantity },
          },
          data: {
            quantity: { decrement: item.quantity },
          },
        });

        if (count === 0) {
          // Throwing rolls back every decrement made so far
          throw new OutOfStockError(item.product.name);
        }
      }

      const totalAmount = cart.items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

      // Create order
      const order = await tx.order.create({
        data: {
          userId,
          status: "NEW",
          totalAmount,
          pickupPointId,
          recipientName,
          recipientPhone,
          paymentMethod,
          items: {
            create: cart.items.map(item => ({
              productId: item.productId,
              quantity: item.quantity,
              price: item.product.price,
            })),
          },
        },
      });

      // Clear exactly the items this order was built from. If some are already
      // gone, the same cart was checked out by a parallel request (double click):
      // roll back so the order is not created twice.
      const { count: removed } = await tx.cartItem.deleteMany({
        where: { id: { in: cart.items.map((item) => item.id) } },
      });
      if (removed !== cart.items.length) {
        throw new CartChangedError();
      }

      // Запоминаем телефон в профиле, если его там ещё нет — в следующий раз подставится сам
      await tx.user.updateMany({
        where: { id: userId, phone: null },
        data: { phone: recipientPhone },
      });

      return order;
    });

    after(() => sendOrderEmail(order.id, "created"));

    return NextResponse.json(
      {
        message: "Замовлення оформлено",
        id: order.id,
        number: order.number,
        payment: paymentMethod === "LIQPAY" ? checkoutForm(order) : undefined,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof OutOfStockError) {
      return NextResponse.json(
        { message: `Недостатньо товару «${error.productName}» у вибраному пункті видачі` },
        { status: 400 }
      );
    }
    if (error instanceof CartChangedError) {
      return NextResponse.json(
        { message: "Кошик змінився під час оформлення. Оновіть сторінку та спробуйте ще раз" },
        { status: 409 }
      );
    }
    console.error("Checkout error:", error);
    return NextResponse.json({ message: "Внутрішня помилка сервера" }, { status: 500 });
  }
}
