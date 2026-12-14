import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
import { prisma } from "@/lib/prisma";
import { passwordError } from "@/lib/registration";
import { hashResetToken } from "@/lib/passwordReset";

const INVALID_LINK = "Посилання недійсне або застаріло. Запросіть нове";

class InvalidTokenError extends Error {}

/** Новый пароль по ссылке из письма: body { token, password }. Ответ — email, чтобы форма сразу вошла в аккаунт. */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const token = typeof body?.token === "string" ? body.token : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (!token || token.length > 100) {
    return NextResponse.json({ message: INVALID_LINK }, { status: 400 });
  }
  const pwError = passwordError(password);
  if (pwError) return NextResponse.json({ message: pwError, field: "password" }, { status: 400 });

  try {
    const password_hash = await bcrypt.hash(password, 10);

    const email = await prisma.$transaction(async (tx) => {
      const record = await tx.passwordResetToken.findUnique({
        where: { tokenHash: hashResetToken(token) },
        include: { user: { select: { email: true } } },
      });
      if (!record) throw new InvalidTokenError();

      // Помечаем ссылку использованной только если она ещё действует: повторная отправка формы не пройдёт
      const now = new Date();
      const { count } = await tx.passwordResetToken.updateMany({
        where: { id: record.id, usedAt: null, expiresAt: { gt: now } },
        data: { usedAt: now },
      });
      if (count === 0) throw new InvalidTokenError();

      // passwordChangedAt завершает все прежние сессии (см. lib/auth.ts)
      await tx.user.update({
        where: { id: record.userId },
        data: { password_hash, passwordChangedAt: now },
      });
      await tx.passwordResetToken.deleteMany({ where: { userId: record.userId, id: { not: record.id } } });
      return record.user.email;
    });

    return NextResponse.json({ message: "Пароль змінено", email });
  } catch (error) {
    if (error instanceof InvalidTokenError) {
      return NextResponse.json({ message: INVALID_LINK }, { status: 400 });
    }
    console.error("Reset password error:", error);
    return NextResponse.json({ message: "Внутрішня помилка сервера" }, { status: 500 });
  }
}
