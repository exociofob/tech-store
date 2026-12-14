import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { validateProfile } from "@/lib/registration";

/** Изменить имя и телефон: body { name, phone }. Пустой телефон удаляет его из профиля. */
export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ message: "Увійдіть в акаунт" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const result = validateProfile(body ?? {});
  if (!result.ok) return NextResponse.json({ message: result.message, field: result.field }, { status: 400 });

  try {
    const { count } = await prisma.user.updateMany({ where: { id: userId }, data: result.data });
    if (count === 0) return NextResponse.json({ message: "Акаунт не знайдено" }, { status: 404 });
    return NextResponse.json({ message: "Дані збережено", ...result.data });
  } catch (error) {
    console.error("Profile update error:", error);
    return NextResponse.json({ message: "Внутрішня помилка сервера" }, { status: 500 });
  }
}
