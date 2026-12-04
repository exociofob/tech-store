import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcrypt";
import { validateRegistration } from "@/lib/registration";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ message: "Некоректний запит" }, { status: 400 });
    }

    const result = validateRegistration(body);
    if (!result.ok) {
      return NextResponse.json({ message: result.message, field: result.field }, { status: 400 });
    }
    const { name, email, phone, password } = result.data;

    // Без учёта регистра: старые аккаунты могли быть сохранены как «User@x.com»
    const existingUser = await prisma.user.findFirst({
      where: { email: { equals: email, mode: "insensitive" } },
      select: { id: true },
    });
    if (existingUser) {
      return NextResponse.json(
        { message: "Користувач з таким email вже зареєстрований", field: "email" },
        { status: 409 }
      );
    }

    const userRole = await prisma.role.upsert({
      where: { name: "USER" },
      update: {},
      create: { name: "USER" },
    });

    const password_hash = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: { name, email, password_hash, phone, roleId: userRole.id },
    });

    return NextResponse.json({ message: "Акаунт створено", userId: user.id }, { status: 201 });
  } catch (error) {
    // Два одновременных запроса с одним email: второй упрётся в unique
    if (typeof error === "object" && error !== null && (error as { code?: string }).code === "P2002") {
      return NextResponse.json(
        { message: "Користувач з таким email вже зареєстрований", field: "email" },
        { status: 409 }
      );
    }
    console.error("Registration error:", error);
    return NextResponse.json({ message: "Внутрішня помилка сервера" }, { status: 500 });
  }
}
