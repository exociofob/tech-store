/** Способы доставки. Файл без серверных зависимостей — можно импортировать в клиентские компоненты. */

export const DELIVERY_METHODS = ["PICKUP", "NOVA_POSHTA", "COURIER"] as const;
export type DeliveryMethod = (typeof DELIVERY_METHODS)[number];

export function isDeliveryMethod(value: unknown): value is DeliveryMethod {
  return typeof value === "string" && (DELIVERY_METHODS as readonly string[]).includes(value);
}

export const DELIVERY_LABELS: Record<DeliveryMethod, string> = {
  PICKUP: "Самовивіз",
  NOVA_POSHTA: "Нова Пошта",
  COURIER: "Кур'єр",
};

/** Курьер работает только там, где есть пункты выдачи магазина. */
export const COURIER_CITY = "Одеса";
export const COURIER_FEE = 150;
export const COURIER_FREE_FROM = 10_000;
export const COURIER_ADDRESS_MIN = 5;
export const COURIER_ADDRESS_MAX = 200;

/** Стоимость доставки, которую магазин добавляет к заказу. Новую Пошту оплачивают при получении по тарифам перевозчика. */
export function deliveryCost(method: DeliveryMethod, subtotal: number): number {
  if (method !== "COURIER") return 0;
  return subtotal >= COURIER_FREE_FROM ? 0 : COURIER_FEE;
}

export type DeliveryInfo = {
  deliveryMethod: string;
  deliveryCity: string | null;
  deliveryAddress: string | null;
  pickupPoint?: { name: string; address: string; workingHours: string } | null;
};

/** Как получить заказ — для кабинета, админки и писем. */
export function deliverySummary(order: DeliveryInfo): { title: string; lines: string[] } {
  if (order.deliveryMethod === "NOVA_POSHTA") {
    return {
      title: "Нова Пошта",
      lines: [order.deliveryCity, order.deliveryAddress].filter((l): l is string => Boolean(l)),
    };
  }
  if (order.deliveryMethod === "COURIER") {
    const address = [order.deliveryCity, order.deliveryAddress].filter(Boolean).join(", ");
    return { title: "Доставка кур'єром", lines: address ? [address] : [] };
  }
  const p = order.pickupPoint;
  return p
    ? { title: `Самовивіз: ${p.name}`, lines: [p.address, p.workingHours] }
    : { title: "Самовивіз", lines: [] };
}
