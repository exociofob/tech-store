/** Способы и статусы оплаты. Файл без серверных зависимостей — можно импортировать в клиентские компоненты. */

export const PAYMENT_METHODS = ["CASH", "LIQPAY"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export function isPaymentMethod(value: unknown): value is PaymentMethod {
  return typeof value === "string" && (PAYMENT_METHODS as readonly string[]).includes(value);
}

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  CASH: "При отриманні",
  LIQPAY: "Онлайн карткою",
};

export function paymentLabel(method: string, status: string) {
  if (method !== "LIQPAY") return "при отриманні";
  if (status === "PAID") return "оплачено онлайн";
  if (status === "FAILED") return "онлайн, оплата не пройшла";
  return "онлайн, очікує оплати";
}

export function paymentBadge(method: string, status: string) {
  if (method !== "LIQPAY") return { text: "Оплата при отриманні", className: "bg-zinc-500/10 text-zinc-400" };
  if (status === "PAID") return { text: "Оплачено", className: "bg-green-500/10 text-green-400" };
  if (status === "FAILED") return { text: "Оплата не пройшла", className: "bg-red-500/10 text-red-400" };
  return { text: "Очікує оплати", className: "bg-amber-500/10 text-amber-400" };
}

/** Можно ли (ещё) оплатить заказ онлайн. */
export function canPayOnline(order: { paymentMethod: string; paymentStatus: string; status: string }) {
  return (
    order.paymentMethod === "LIQPAY" &&
    order.paymentStatus !== "PAID" &&
    order.status !== "CANCELLED" &&
    order.status !== "COMPLETED"
  );
}
