export const ORDER_STATUSES = ["NEW", "PROCESSING", "DELIVERING", "COMPLETED", "CANCELLED"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  NEW: "Нове",
  PROCESSING: "В обробці",
  DELIVERING: "Доставляється",
  COMPLETED: "Виконано",
  CANCELLED: "Скасовано",
};

export const ORDER_STATUS_COLORS: Record<OrderStatus, string> = {
  NEW: "bg-blue-500/10 text-blue-400",
  PROCESSING: "bg-yellow-500/10 text-yellow-400",
  DELIVERING: "bg-purple-500/10 text-purple-400",
  COMPLETED: "bg-green-500/10 text-green-400",
  CANCELLED: "bg-red-500/10 text-red-400",
};

/** Куда можно перевести заказ из текущего статуса. COMPLETED и CANCELLED — финальные. */
export const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  NEW: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["DELIVERING", "COMPLETED", "CANCELLED"],
  DELIVERING: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

export function isOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === "string" && (ORDER_STATUSES as readonly string[]).includes(value);
}

export function statusLabel(status: string) {
  return isOrderStatus(status) ? ORDER_STATUS_LABELS[status] : status;
}

export function statusColor(status: string) {
  return isOrderStatus(status) ? ORDER_STATUS_COLORS[status] : "bg-zinc-500/10 text-zinc-400";
}
