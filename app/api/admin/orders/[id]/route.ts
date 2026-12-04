import { NextResponse, after } from "next/server";
import { sendOrderEmail } from "@/lib/orderEmails";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";
import { isOrderStatus, ORDER_TRANSITIONS, statusLabel } from "@/lib/orderStatus";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { id } = await params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ message: "Некоректний запит" }, { status: 400 });
  }

  const nextStatus = (body as { status?: unknown })?.status;
  if (!isOrderStatus(nextStatus)) {
    return NextResponse.json({ message: "Невідомий статус" }, { status: 400 });
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({ where: { id }, include: { items: true } });
      if (!order) return { status: 404, message: "Замовлення не знайдено" } as const;

      const current = isOrderStatus(order.status) ? order.status : null;
      const allowed = current ? ORDER_TRANSITIONS[current] : [];
      if (!allowed.includes(nextStatus)) {
        return {
          status: 400,
          message: `Не можна змінити статус «${statusLabel(order.status)}» на «${statusLabel(nextStatus)}»`,
        } as const;
      }

      // Условие на текущий статус защищает от гонки двух админов (или админа и покупателя).
      const updated = await tx.order.updateMany({
        where: { id, status: order.status },
        data: { status: nextStatus },
      });
      if (updated.count === 0) {
        return { status: 409, message: "Статус замовлення щойно змінився. Оновіть сторінку." } as const;
      }

      // При отмене возвращаем товар на склад того пункта, откуда он списывался.
      if (nextStatus === "CANCELLED" && order.pickupPointId) {
        for (const item of order.items) {
          await tx.inventory.upsert({
            where: {
              productId_pickupPointId: {
                productId: item.productId,
                pickupPointId: order.pickupPointId,
              },
            },
            update: { quantity: { increment: item.quantity } },
            create: {
              productId: item.productId,
              pickupPointId: order.pickupPointId,
              quantity: item.quantity,
            },
          });
        }
      }

      return { status: 200, message: "Статус оновлено", orderStatus: nextStatus } as const;
    });

    if (result.status === 200) after(() => sendOrderEmail(id, "status"));
    return NextResponse.json(result, { status: result.status });
  } catch (error) {
    console.error("Admin order status error:", error);
    return NextResponse.json({ message: "Внутрішня помилка сервера" }, { status: 500 });
  }
}
