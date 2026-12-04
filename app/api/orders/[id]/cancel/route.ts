import { NextResponse, after } from "next/server";
import { sendOrderEmail } from "@/lib/orderEmails";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

const CANCELLABLE = ["NEW", "PROCESSING"];

class AlreadyChangedError extends Error {}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user || !session.user.id) {
      return NextResponse.json({ message: "Увійдіть в акаунт" }, { status: 401 });
    }

    const { id } = await params;
    const userId = session.user.id;

    const order = await prisma.order.findUnique({
      where: { id },
      include: { items: true },
    });

    if (!order || order.userId !== userId) {
      return NextResponse.json({ message: "Замовлення не знайдено" }, { status: 404 });
    }

    if (!CANCELLABLE.includes(order.status)) {
      return NextResponse.json(
        { message: "Це замовлення вже не можна скасувати" },
        { status: 400 }
      );
    }

    await prisma.$transaction(async (tx) => {
      // Статус меняется только если он всё ещё отменяемый: повторный клик
      // или параллельная смена статуса админом не вернут товар на склад дважды.
      const { count } = await tx.order.updateMany({
        where: { id, status: { in: CANCELLABLE } },
        data: { status: "CANCELLED" },
      });
      if (count === 0) throw new AlreadyChangedError();

      if (order.pickupPointId) {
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
    });

    after(() => sendOrderEmail(id, "status"));
    return NextResponse.json({ message: "Замовлення скасовано" }, { status: 200 });
  } catch (error) {
    if (error instanceof AlreadyChangedError) {
      return NextResponse.json(
        { message: "Статус замовлення вже змінився. Оновіть сторінку" },
        { status: 409 }
      );
    }
    console.error("Cancel order error:", error);
    return NextResponse.json({ message: "Внутрішня помилка сервера" }, { status: 500 });
  }
}
