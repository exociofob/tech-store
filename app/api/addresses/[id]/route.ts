import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/** Удалить свой сохранённый адрес. Оформленные заказы хранят адрес у себя и не меняются. */
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ message: "Увійдіть в акаунт" }, { status: 401 });

  const { id } = await params;
  const { count } = await prisma.address.deleteMany({ where: { id, userId } });
  if (count === 0) return NextResponse.json({ message: "Адресу не знайдено" }, { status: 404 });
  return NextResponse.json({ message: "Адресу видалено" });
}
