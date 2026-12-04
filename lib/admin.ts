import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * Является ли пользователь админом прямо сейчас. Роль берётся из БД, а не из
 * сессии: в JWT она могла устареть, если права отозвали после входа.
 */
async function isAdminInDb(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: { select: { name: true } } },
  });
  return user?.role.name === "ADMIN";
}

/** Для страниц админки: true, если текущий пользователь — админ. */
export async function currentUserIsAdmin() {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;
  return userId ? isAdminInDb(userId) : false;
}

/**
 * Серверная проверка роли для admin-API.
 * Возвращает либо сессию администратора, либо готовый ответ 401/403.
 */
export async function requireAdmin() {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;

  if (!userId) {
    return { error: NextResponse.json({ message: "Потрібна авторизація" }, { status: 401 }) };
  }
  if (!(await isAdminInDb(userId))) {
    return { error: NextResponse.json({ message: "Недостатньо прав" }, { status: 403 }) };
  }
  return { session };
}
