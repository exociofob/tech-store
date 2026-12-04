"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  isOrderStatus,
  ORDER_STATUS_LABELS,
  ORDER_TRANSITIONS,
  statusColor,
  statusLabel,
} from "@/lib/orderStatus";

export default function OrderStatusControl({
  orderId,
  status,
  compact = false,
}: {
  orderId: string;
  status: string;
  compact?: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const next = isOrderStatus(status) ? ORDER_TRANSITIONS[status] : [];

  const change = async (target: string) => {
    if (target === "CANCELLED" && !confirm("Скасувати замовлення? Товари повернуться на склад.")) {
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: target }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.message || "Не вдалося змінити статус");
      } else {
        router.refresh();
      }
    } catch {
      setError("Помилка мережі");
    } finally {
      setLoading(false);
    }
  };

  const badge = (
    <span className={`px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap ${statusColor(status)}`}>
      {statusLabel(status)}
    </span>
  );

  if (next.length === 0) return badge;

  if (compact) {
    return (
      <div className="flex flex-col gap-1">
        <select
          value=""
          disabled={loading}
          onChange={(e) => e.target.value && change(e.target.value)}
          aria-label="Змінити статус"
          className={`rounded-full text-xs font-bold px-3 py-1 border border-white/10 cursor-pointer disabled:opacity-50 ${statusColor(status)}`}
        >
          <option value="" className="bg-zinc-900 text-white">
            {loading ? "Збереження..." : `${statusLabel(status)} ▾`}
          </option>
          {next.map((s) => (
            <option key={s} value={s} className="bg-zinc-900 text-white">
              → {ORDER_STATUS_LABELS[s]}
            </option>
          ))}
        </select>
        {error && <span className="text-xs text-red-400">{error}</span>}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <span className="text-zinc-400 text-sm">Поточний статус:</span>
        {badge}
      </div>
      <div className="flex flex-wrap gap-2">
        {next.map((s) => (
          <button
            key={s}
            onClick={() => change(s)}
            disabled={loading}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors disabled:opacity-50 ${
              s === "CANCELLED"
                ? "bg-red-500/10 hover:bg-red-500/20 text-red-400"
                : "bg-white/10 hover:bg-white/20 text-white"
            }`}
          >
            {s === "CANCELLED" ? "Скасувати" : `→ ${ORDER_STATUS_LABELS[s]}`}
          </button>
        ))}
      </div>
      {error && <p className="text-sm text-red-400">{error}</p>}
    </div>
  );
}
