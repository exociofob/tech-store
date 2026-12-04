"use client";

import { useState } from "react";
import { toast, errorMessage } from "@/lib/toast";
import { redirectToPayment } from "@/lib/redirectToPayment";

export default function PayOrderButton({ orderId }: { orderId: string }) {
  const [loading, setLoading] = useState(false);

  const pay = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/orders/${orderId}/pay`, { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        redirectToPayment(data.payment);
        return;
      }
      toast.error(await errorMessage(res, "Не вдалося перейти до оплати"));
    } catch {
      toast.error("Помилка мережі. Спробуйте ще раз");
    }
    setLoading(false);
  };

  return (
    <button
      onClick={pay}
      disabled={loading}
      className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white text-sm font-semibold transition-all disabled:opacity-50"
    >
      {loading ? "Перехід..." : "Оплатити"}
    </button>
  );
}
