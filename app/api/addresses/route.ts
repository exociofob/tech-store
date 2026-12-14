import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { listAddresses, parseAddressInput, saveAddress } from "@/lib/addresses";
import { NovaPoshtaError } from "@/lib/novaPoshta";

async function currentUserId() {
  const session = await getServerSession(authOptions);
  return session?.user?.id ?? null;
}

export async function GET() {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ message: "Увійдіть в акаунт" }, { status: 401 });
  return NextResponse.json(await listAddresses(userId));
}

/** Сохранить адрес: { kind: "NOVA_POSHTA", npWarehouseRef } или { kind: "COURIER", addressLine }. */
export async function POST(req: Request) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ message: "Увійдіть в акаунт" }, { status: 401 });

  try {
    const parsed = await parseAddressInput(await req.json().catch(() => null));
    if (!parsed.ok) return NextResponse.json({ message: parsed.message, field: parsed.field }, { status: 400 });
    const address = await saveAddress(userId, parsed.data);
    return NextResponse.json(
      {
        id: address.id,
        kind: address.kind,
        city: address.city,
        addressLine: address.addressLine,
        npWarehouseRef: address.npWarehouseRef,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof NovaPoshtaError) {
      console.error("Nova Poshta check failed:", error);
      return NextResponse.json(
        { message: "Не вдалося перевірити відділення Нової Пошти. Спробуйте ще раз за хвилину" },
        { status: 503 }
      );
    }
    console.error("Save address error:", error);
    return NextResponse.json({ message: "Внутрішня помилка сервера" }, { status: 500 });
  }
}
