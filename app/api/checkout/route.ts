import { NextResponse, after } from "next/server";
import { isPaymentMethod } from "@/lib/payment";
import { checkoutForm, liqpayEnabled } from "@/lib/liqpay";
import { sendOrderEmail } from "@/lib/orderEmails";
import { prisma } from "@/lib/prisma";
import { normalizeUaPhone } from "@/lib/phone";
import { getCurrentCart } from "@/lib/cartSession";
import { isValidEmail, normalizeEmail } from "@/lib/registration";
import { newOrderAccessToken, orderPagePath } from "@/lib/orderAccess";
import {
  COURIER_ADDRESS_MAX,
  COURIER_ADDRESS_MIN,
  COURIER_CITY,
  deliveryCost,
  isDeliveryMethod,
} from "@/lib/delivery";
import { getWarehouse, isNpRef, NovaPoshtaError } from "@/lib/novaPoshta";
import { saveAddress } from "@/lib/addresses";

class OutOfStockError extends Error {
  constructor(public productName: string, public pickup: boolean) {
    super(`Out of stock: ${productName}`);
  }
}

class CartChangedError extends Error {}

function bad(message: string, field?: string, status = 400) {
  return NextResponse.json(field ? { message, field } : { message }, { status });
}

function cleanText(value: unknown) {
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const recipientName = cleanText(body?.recipientName);
    const recipientPhone = normalizeUaPhone(body?.recipientPhone);
    const paymentMethod = body?.paymentMethod ?? "CASH";
    const deliveryMethod = body?.deliveryMethod ?? "PICKUP";

    if (!isPaymentMethod(paymentMethod)) return bad("Невідомий спосіб оплати");
    if (paymentMethod === "LIQPAY" && !liqpayEnabled()) {
      return bad("Онлайн-оплата тимчасово недоступна. Оберіть оплату при отриманні");
    }
    if (!isDeliveryMethod(deliveryMethod)) return bad("Невідомий спосіб доставки");

    if (recipientName.length < 2 || recipientName.length > 100) {
      return bad("Вкажіть ім'я та прізвище отримувача", "recipientName");
    }
    if (!recipientPhone) {
      return bad("Вкажіть телефон у форматі +380 XX XXX XX XX", "recipientPhone");
    }

    // Корзина аккаунта или гостя. Гостевая корзина при входе уже перенесена в аккаунт.
    const current = await getCurrentCart();
    const userId = current?.userId ?? null;

    // Гостю email не обязателен, но если указан — должен быть корректным (на него придут письма)
    let guestEmail: string | null = null;
    if (!userId) {
      const email = normalizeEmail(body?.email);
      if (email) {
        if (!isValidEmail(email)) return bad("Вкажіть коректний email або залиште поле порожнім", "email");
        guestEmail = email;
      }
    }

    // Куда и как доставить
    let pickupPointId: string | null = null;
    let deliveryCity: string | null = null;
    let deliveryAddress: string | null = null;
    let npWarehouseRef: string | null = null;

    if (deliveryMethod === "PICKUP") {
      if (typeof body?.pickupPointId !== "string" || !body.pickupPointId) return bad("Оберіть пункт видачі");
      const point = await prisma.pickupPoint.findUnique({ where: { id: body.pickupPointId } });
      if (!point) return bad("Пункт видачі не знайдено");
      pickupPointId = point.id;
    } else if (deliveryMethod === "NOVA_POSHTA") {
      if (!isNpRef(body?.npWarehouseRef)) return bad("Оберіть відділення або поштомат Нової Пошти", "npWarehouse");
      // Название отделения берём из справочника НП, а не из запроса
      let warehouse;
      try {
        warehouse = await getWarehouse(body.npWarehouseRef);
      } catch (error) {
        console.error("Nova Poshta check failed:", error);
        return bad("Не вдалося перевірити відділення Нової Пошти. Спробуйте ще раз за хвилину", undefined, 503);
      }
      if (!warehouse) return bad("Це відділення не знайдено або воно не працює. Оберіть інше", "npWarehouse");
      deliveryCity = warehouse.city;
      deliveryAddress = warehouse.description;
      npWarehouseRef = warehouse.ref;
    } else {
      const address = cleanText(body?.courierAddress);
      if (address.length < COURIER_ADDRESS_MIN || address.length > COURIER_ADDRESS_MAX) {
        return bad("Вкажіть вулицю, будинок і квартиру", "courierAddress");
      }
      deliveryCity = COURIER_CITY;
      deliveryAddress = address;
    }

    const cart = current
      ? await prisma.cart.findUnique({
          where: { id: current.id },
          include: { items: { include: { product: true } } },
        })
      : null;

    if (!cart || cart.items.length === 0) return bad("Кошик порожній");

    // Guard against bad quantities already stored in the cart
    const invalidItem = cart.items.find((item) => !Number.isInteger(item.quantity) || item.quantity < 1);
    if (invalidItem) return bad(`Некоректна кількість товару «${invalidItem.product.name}» у кошику`);

    const hiddenItem = cart.items.find((item) => !item.product.isActive);
    if (hiddenItem) return bad(`Товар «${hiddenItem.product.name}» знято з продажу. Видаліть його з кошика`);

    // Доставку отправляем из пункта, где есть весь заказ: с него и списываем товар
    if (!pickupPointId) {
      const points = await prisma.pickupPoint.findMany({
        orderBy: { name: "asc" },
        select: { id: true, inventories: { select: { productId: true, quantity: true } } },
      });
      const source = points.find((p) =>
        cart.items.every(
          (item) => (p.inventories.find((i) => i.productId === item.productId)?.quantity ?? 0) >= item.quantity
        )
      );
      if (!source) {
        return bad("Немає складу, де є всі товари в потрібній кількості. Змініть кошик");
      }
      pickupPointId = source.id;
    }
    const sourcePointId = pickupPointId;

    const subtotal = cart.items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
    const shipping = deliveryCost(deliveryMethod, subtotal);

    // Process order in a transaction
    const order = await prisma.$transaction(async (tx) => {
      // Decrease inventory atomically: the row is updated only if there is
      // enough stock, so concurrent orders can never push it below zero.
      for (const item of cart.items) {
        const { count } = await tx.inventory.updateMany({
          where: {
            productId: item.productId,
            pickupPointId: sourcePointId,
            quantity: { gte: item.quantity },
          },
          data: {
            quantity: { decrement: item.quantity },
          },
        });

        if (count === 0) {
          // Throwing rolls back every decrement made so far
          throw new OutOfStockError(item.product.name, deliveryMethod === "PICKUP");
        }
      }

      const order = await tx.order.create({
        data: {
          userId,
          guestEmail,
          accessToken: newOrderAccessToken(),
          status: "NEW",
          totalAmount: subtotal + shipping,
          deliveryCost: shipping,
          deliveryMethod,
          deliveryCity,
          deliveryAddress,
          npWarehouseRef,
          pickupPointId: sourcePointId,
          recipientName,
          recipientPhone,
          paymentMethod,
          items: {
            create: cart.items.map((item) => ({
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

      if (userId) {
        // Запоминаем телефон в профиле, если его там ещё нет — в следующий раз подставится сам
        await tx.user.updateMany({
          where: { id: userId, phone: null },
          data: { phone: recipientPhone },
        });
      }

      return order;
    });

    // Адрес доставки запоминаем в профиле (если покупатель не снял галочку) — в следующий раз выберет в один клик
    if (userId && deliveryMethod !== "PICKUP" && deliveryCity && deliveryAddress && body?.saveAddress !== false) {
      await saveAddress(userId, {
        kind: deliveryMethod,
        city: deliveryCity,
        addressLine: deliveryAddress,
        npWarehouseRef,
      }).catch((error) => console.error("Save address after checkout failed:", error));
    }

    after(() => sendOrderEmail(order.id, "created"));

    return NextResponse.json(
      {
        message: "Замовлення оформлено",
        id: order.id,
        number: order.number,
        orderUrl: orderPagePath(order),
        payment: paymentMethod === "LIQPAY" ? checkoutForm(order) : undefined,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof OutOfStockError) {
      return bad(
        `Недостатньо товару «${error.productName}» ${error.pickup ? "у вибраному пункті видачі" : "на складі"}. Оновіть сторінку`
      );
    }
    if (error instanceof CartChangedError) {
      return bad("Кошик змінився під час оформлення. Оновіть сторінку та спробуйте ще раз", undefined, 409);
    }
    if (error instanceof NovaPoshtaError) {
      return bad("Не вдалося перевірити відділення Нової Пошти. Спробуйте ще раз за хвилину", undefined, 503);
    }
    console.error("Checkout error:", error);
    return NextResponse.json({ message: "Внутрішня помилка сервера" }, { status: 500 });
  }
}
