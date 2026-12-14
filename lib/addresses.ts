import { prisma } from "@/lib/prisma";
import { COURIER_ADDRESS_MAX, COURIER_ADDRESS_MIN, COURIER_CITY } from "@/lib/delivery";
import { getWarehouse, isNpRef } from "@/lib/novaPoshta";
import { MAX_SAVED_ADDRESSES, type AddressKind } from "@/lib/addressTypes";

export type AddressData = {
  kind: AddressKind;
  city: string;
  addressLine: string;
  npWarehouseRef: string | null;
};

export type AddressParseResult =
  | { ok: true; data: AddressData }
  | { ok: false; field: "npWarehouse" | "courierAddress" | "kind"; message: string; status?: number };

function cleanText(value: unknown) {
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
}

/**
 * Проверяет адрес из профиля: { kind: "NOVA_POSHTA", npWarehouseRef } или { kind: "COURIER", addressLine }.
 * Название отделения НП берём из справочника, а не из запроса. Может бросить NovaPoshtaError.
 */
export async function parseAddressInput(body: unknown): Promise<AddressParseResult> {
  const b = (body ?? {}) as Record<string, unknown>;
  if (b.kind === "NOVA_POSHTA") {
    if (!isNpRef(b.npWarehouseRef)) {
      return { ok: false, field: "npWarehouse", message: "Оберіть відділення або поштомат" };
    }
    const warehouse = await getWarehouse(b.npWarehouseRef);
    if (!warehouse) {
      return { ok: false, field: "npWarehouse", message: "Це відділення не знайдено або воно не працює. Оберіть інше" };
    }
    return {
      ok: true,
      data: { kind: "NOVA_POSHTA", city: warehouse.city, addressLine: warehouse.description, npWarehouseRef: warehouse.ref },
    };
  }
  if (b.kind === "COURIER") {
    const line = cleanText(b.addressLine);
    if (line.length < COURIER_ADDRESS_MIN || line.length > COURIER_ADDRESS_MAX) {
      return { ok: false, field: "courierAddress", message: "Вкажіть вулицю, будинок і квартиру" };
    }
    return { ok: true, data: { kind: "COURIER", city: COURIER_CITY, addressLine: line, npWarehouseRef: null } };
  }
  return { ok: false, field: "kind", message: "Оберіть спосіб доставки" };
}

/**
 * Сохраняет адрес покупателя. Такой же адрес не дублируется — он поднимается наверх списка.
 * Лишние (старше MAX_SAVED_ADDRESSES) удаляются.
 */
export async function saveAddress(userId: string, data: AddressData) {
  const existing = await prisma.address.findFirst({
    where:
      data.kind === "NOVA_POSHTA"
        ? { userId, kind: "NOVA_POSHTA", npWarehouseRef: data.npWarehouseRef }
        : { userId, kind: "COURIER", addressLine: { equals: data.addressLine, mode: "insensitive" } },
  });

  const address = existing
    ? await prisma.address.update({
        where: { id: existing.id },
        // Отделение могли переименовать — обновляем текст; updatedAt поднимет адрес вверх
        data: { city: data.city, addressLine: data.addressLine },
      })
    : await prisma.address.create({ data: { userId, ...data } });

  const extra = await prisma.address.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
    skip: MAX_SAVED_ADDRESSES,
    select: { id: true },
  });
  if (extra.length > 0) {
    await prisma.address.deleteMany({ where: { id: { in: extra.map((a) => a.id) } } });
  }
  return address;
}

/** Адреса покупателя для профиля и оформления: последние использованные — первыми. */
export function listAddresses(userId: string) {
  return prisma.address.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
    select: { id: true, kind: true, city: true, addressLine: true, npWarehouseRef: true },
  });
}
