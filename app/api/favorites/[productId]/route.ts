import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function DELETE(_req: Request, { params }: { params: Promise<{ productId: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id;
    if (!userId) return NextResponse.json({ message: "Увійдіть в акаунт" }, { status: 401 });

    const { productId } = await params;
    await prisma.favorite.deleteMany({ where: { userId, productId } });
    return NextResponse.json({ message: "Видалено з обраного" }, { status: 200 });
  } catch (error) {
    console.error("Favorite remove error:", error);
    return NextResponse.json({ message: "Внутрішня помилка сервера" }, { status: 500 });
  }
}
