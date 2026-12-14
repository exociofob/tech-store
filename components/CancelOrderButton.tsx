"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast, errorMessage } from "@/lib/toast";

export default function CancelOrderButton({
  orderId,
  orderNumber,
  accessToken,
}: {
  orderId: string;
  orderNumber: number;
  /** Для гостя: секрет из ссылки на заказ вместо входа в аккаунт */
  accessToken?: string;
}) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleCancel = async () => {
    if (!confirm(`Скасувати замовлення #${orderNumber}?`)) return;

    setLoading(true);
    try {
      const res = await fetch(`/api/orders/${orderId}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: accessToken }),
      });

      if (res.ok) {
        toast.success(`Замовлення #${orderNumber} скасовано`);
        router.refresh();
      } else {
        toast.error(await errorMessage(res, "Не вдалося скасувати замовлення"));
      }
    } catch {
      toast.error("Помилка мережі. Спробуйте ще раз");
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleCancel}
      disabled={loading}
      className="text-sm px-4 py-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 transition-colors disabled:opacity-50"
    >
      {loading ? "Скасування..." : "Скасувати"}
    </button>
  );
}
