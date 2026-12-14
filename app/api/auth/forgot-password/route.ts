import { NextResponse, after } from "next/server";
import { prisma } from "@/lib/prisma";
import { isValidEmail, normalizeEmail } from "@/lib/registration";
import { sendPasswordResetEmail } from "@/lib/passwordReset";

/**
 * Запрос ссылки для сброса пароля: body { email }.
 * Ответ одинаковый, есть такой аккаунт или нет, — так по форме нельзя проверить, зарегистрирован ли email.
 */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const email = normalizeEmail(body?.email);
  if (!isValidEmail(email)) {
    return NextResponse.json({ message: "Вкажіть коректний email", field: "email" }, { status: 400 });
  }

  try {
    const user = await prisma.user.findFirst({
      where: { email: { equals: email, mode: "insensitive" } },
      select: { id: true, name: true, email: true },
    });
    // Письмо уходит после ответа: время ответа не выдаёт, есть ли аккаунт
    if (user) {
      after(async () => {
        try {
          await sendPasswordResetEmail(user);
        } catch (error) {
          console.error("Password reset email error:", error);
        }
      });
    }
  } catch (error) {
    console.error("Forgot password error:", error);
    return NextResponse.json({ message: "Внутрішня помилка сервера" }, { status: 500 });
  }

  return NextResponse.json({
    message: "Якщо акаунт з цим email існує, ми надіслали лист із посиланням для відновлення пароля",
  });
}
