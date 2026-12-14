import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { passwordError } from "@/lib/registration";

/**
 * Сменить пароль: body { currentPassword, newPassword }.
 * passwordChangedAt завершает все сессии, открытые до смены (lib/auth.ts), в том числе текущую,
 * поэтому в ответе email — форма сразу входит заново с новым паролем.
 */
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ message: "Увійдіть в акаунт" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const currentPassword = typeof body?.currentPassword === "string" ? body.currentPassword : "";
  const newPassword = typeof body?.newPassword === "string" ? body.newPassword : "";

  if (!currentPassword) {
    return NextResponse.json({ message: "Вкажіть поточний пароль", field: "currentPassword" }, { status: 400 });
  }
  const pwError = passwordError(newPassword);
  if (pwError) return NextResponse.json({ message: pwError, field: "newPassword" }, { status: 400 });

  try {
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true, password_hash: true } });
    if (!user) return NextResponse.json({ message: "Акаунт не знайдено" }, { status: 404 });

    if (!(await bcrypt.compare(currentPassword, user.password_hash))) {
      return NextResponse.json({ message: "Поточний пароль невірний", field: "currentPassword" }, { status: 400 });
    }
    if (await bcrypt.compare(newPassword, user.password_hash)) {
      return NextResponse.json({ message: "Новий пароль збігається з поточним", field: "newPassword" }, { status: 400 });
    }

    const password_hash = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: userId },
      data: { password_hash, passwordChangedAt: new Date() },
    });
    // Ссылки на сброс пароля, запрошенные раньше, больше не нужны
    await prisma.passwordResetToken.deleteMany({ where: { userId } });

    return NextResponse.json({ message: "Пароль змінено", email: user.email });
  } catch (error) {
    console.error("Change password error:", error);
    return NextResponse.json({ message: "Внутрішня помилка сервера" }, { status: 500 });
  }
}
