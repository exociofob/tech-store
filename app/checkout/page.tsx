"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

export default function CheckoutPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [cart, setCart] = useState<any>(null);
  const [pickupPoints, setPickupPoints] = useState<any[]>([]);
  const [selectedPickup, setSelectedPickup] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    } else if (status === "authenticated") {
      Promise.all([
        fetch("/api/cart").then(res => res.json()),
        fetch("/api/pickup-points").then(res => res.json())
      ]).then(([cartData, pointsData]) => {
        setCart(cartData);
        setPickupPoints(pointsData);
        if (pointsData.length > 0) {
          setSelectedPickup(pointsData[0].id);
        }
        setLoading(false);
      });
    }
  }, [status, router]);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pickupPointId: selectedPickup }),
      });
      
      if (res.ok) {
        alert("Замовлення успішно оформлено!");
        router.push("/profile"); // redirect to orders history
      } else {
        const data = await res.json();
        alert(data.message || "Помилка при оформленні замовлення");
      }
    } catch (error) {
      alert("Внутрішня помилка сервера");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="max-w-7xl mx-auto px-4 py-12 text-white">Завантаження...</div>;
  
  const items = cart?.items || [];
  if (items.length === 0) {
    return <div className="max-w-7xl mx-auto px-4 py-12 text-white">Кошик порожній</div>;
  }

  const totalAmount = items.reduce((sum: number, item: any) => sum + item.product.price * item.quantity, 0);

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-black text-white mb-8">Оформлення замовлення</h1>
      
      <form onSubmit={handleCheckout} className="space-y-8">
        <div className="bg-zinc-900 border border-white/10 rounded-2xl p-6">
          <h2 className="text-xl font-bold text-white mb-4">Спосіб отримання</h2>
          <div className="space-y-4">
            <label className="block text-zinc-400 text-sm mb-2">Оберіть пункт видачі:</label>
            <select 
              value={selectedPickup} 
              onChange={(e) => setSelectedPickup(e.target.value)}
              className="w-full bg-zinc-800 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-purple-500 transition-colors"
              required
            >
              <option value="" disabled>-- Оберіть пункт видачі --</option>
              {pickupPoints.map(p => (
                <option key={p.id} value={p.id}>{p.name} ({p.address})</option>
              ))}
            </select>
          </div>
        </div>

        <div className="bg-zinc-900 border border-white/10 rounded-2xl p-6">
          <h2 className="text-xl font-bold text-white mb-4">Склад замовлення</h2>
          <div className="space-y-3 mb-6">
            {items.map((item: any) => (
              <div key={item.id} className="flex justify-between text-sm">
                <span className="text-zinc-400">{item.product.name} x {item.quantity}</span>
                <span className="text-white">${(item.product.price * item.quantity).toLocaleString()}</span>
              </div>
            ))}
          </div>
          <div className="border-t border-white/10 pt-4 flex justify-between items-end">
            <span className="text-white font-medium">До сплати</span>
            <span className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-600">
              ${totalAmount.toLocaleString()}
            </span>
          </div>
        </div>

        <button 
          type="submit"
          disabled={submitting}
          className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-bold py-4 rounded-xl transition-all shadow-lg shadow-purple-500/25 active:scale-[0.98] disabled:opacity-50"
        >
          {submitting ? "Оформлення..." : "Підтвердити замовлення"}
        </button>
      </form>
    </div>
  );
}
