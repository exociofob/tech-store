"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function CancelOrderButton({ orderId }: { orderId: string }) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleCancel = async () => {
    if (!confirm("Вы уверены, что хотите отменить этот заказ?")) return;

    setLoading(true);
    try {
      const res = await fetch(`/api/orders/${orderId}/cancel`, {
        method: "POST",
      });

      if (res.ok) {
        alert("Заказ успешно отменен.");
        router.refresh(); // Reload to show updated status
      } else {
        const data = await res.json();
        alert(data.message || "Ошибка при отмене заказа.");
      }
    } catch (err) {
      alert("Внутренняя ошибка сервера.");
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
      {loading ? "Отмена..." : "Отменить заказ"}
    </button>
  );
}
