import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";

const MAX_QUANTITY = 100000;

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { id } = await params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ message: "Некоректний запит" }, { status: 400 });
  }

  const quantity = (body as { quantity?: unknown })?.quantity;
  if (
    typeof quantity !== "number" ||
    !Number.isInteger(quantity) ||
    quantity < 0 ||
    quantity > MAX_QUANTITY
  ) {
    return NextResponse.json(
      { message: `Залишок має бути цілим числом від 0 до ${MAX_QUANTITY}` },
      { status: 400 }
    );
  }

  try {
    const updated = await prisma.inventory.updateMany({ where: { id }, data: { quantity } });
    if (updated.count === 0) {
      return NextResponse.json({ message: "Запис складу не знайдено" }, { status: 404 });
    }
    return NextResponse.json({ message: "Залишок оновлено", quantity }, { status: 200 });
  } catch (error) {
    console.error("Admin inventory update error:", error);
    return NextResponse.json({ message: "Внутрішня помилка сервера" }, { status: 500 });
  }
}
