import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canPayOnline } from "@/lib/payment";
import { checkoutForm, liqpayEnabled } from "@/lib/liqpay";

/** Повторный переход к оплате: например, покупатель закрыл страницу LiqPay или платёж не прошёл. */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ message: "Увійдіть в акаунт" }, { status: 401 });

  const { id } = await params;
  const order = await prisma.order.findUnique({ where: { id } });
  if (!order || order.userId !== userId) {
    return NextResponse.json({ message: "Замовлення не знайдено" }, { status: 404 });
  }
  if (!canPayOnline(order)) {
    return NextResponse.json({ message: "Це замовлення не потребує онлайн-оплати" }, { status: 400 });
  }
  if (!liqpayEnabled()) {
    return NextResponse.json({ message: "Онлайн-оплата тимчасово недоступна" }, { status: 503 });
  }

  return NextResponse.json({ payment: checkoutForm(order) });
}
