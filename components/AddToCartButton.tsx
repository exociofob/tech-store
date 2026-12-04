"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { toast, errorMessage } from "@/lib/toast";

export default function AddToCartButton({ productId }: { productId: string }) {
  const { data: session } = useSession();
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleAddToCart = async () => {
    if (!session) {
      router.push(`/login?callbackUrl=/product/${productId}`);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, quantity: 1 }),
      });
      if (res.ok) {
        window.dispatchEvent(new Event("cart-updated"));
        toast.success("Товар додано до кошика", { label: "До кошика", href: "/cart" });
      } else {
        toast.error(await errorMessage(res, "Не вдалося додати товар до кошика"));
      }
    } catch {
      toast.error("Помилка мережі. Спробуйте ще раз");
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleAddToCart}
      disabled={loading}
      className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-bold py-4 rounded-2xl transition-all shadow-lg shadow-purple-500/25 active:scale-[0.98] disabled:opacity-50"
    >
      {loading ? "Додавання..." : "У кошик"}
    </button>
  );
}
