"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import Image from "next/image";

export default function CartPage() {
  const { data: session, status } = useSession();
  const [cart, setCart] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status === "authenticated") {
      fetch("/api/cart")
        .then((res) => res.json())
        .then((data) => {
          setCart(data);
          setLoading(false);
        });
    } else if (status === "unauthenticated") {
      setLoading(false);
    }
  }, [status]);

  if (loading) {
    return <div className="max-w-7xl mx-auto px-4 py-12 text-white">Загрузка...</div>;
  }

  if (status === "unauthenticated") {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12 text-center text-white">
        <h1 className="text-3xl font-bold mb-4">Кошик</h1>
        <p className="text-zinc-400 mb-8">Увійдіть в акаунт, щоб переглядати кошик.</p>
        <Link href="/login" className="px-6 py-3 bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors">
          Увійти
        </Link>
      </div>
    );
  }

  const items = cart?.items || [];
  const totalAmount = items.reduce((sum: number, item: any) => sum + item.product.price * item.quantity, 0);

  const removeItem = async (itemId: string) => {
    try {
      const res = await fetch(`/api/cart/${itemId}`, { method: "DELETE" });
      if (res.ok) {
        setCart({
          ...cart,
          items: cart.items.filter((i: any) => i.id !== itemId),
        });
        window.dispatchEvent(new Event("cart-updated"));
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="text-3xl font-black text-white mb-8">Кошик</h1>

      {items.length === 0 ? (
        <div className="text-center py-16 bg-zinc-900/50 border border-white/5 rounded-3xl">
          <p className="text-xl text-zinc-400 mb-6">Ваш кошик порожній.</p>
          <Link href="/" className="px-6 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-colors">
            Перейти в каталог
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            {items.map((item: any) => (
              <div key={item.id} className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6 p-4 sm:p-6 bg-zinc-900 border border-white/10 rounded-2xl relative group/item">
                <div className="w-24 h-24 bg-zinc-800 rounded-xl flex items-center justify-center flex-shrink-0 self-center sm:self-auto relative overflow-hidden">
                  {item.product.image ? (
                    <Image 
                      src={item.product.image} 
                      alt={item.product.name} 
                      fill 
                      className="object-contain p-2 mix-blend-multiply"
                    />
                  ) : (
                    <svg className="w-8 h-8 text-zinc-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  )}
                </div>
                <div className="flex-grow text-center sm:text-left">
                  <Link href={`/product/${item.product.id}`}>
                    <h3 className="text-lg font-bold text-white hover:text-purple-400 transition-colors">
                      {item.product.name}
                    </h3>
                  </Link>
                  <p className="text-zinc-500 text-sm">Кількість: {item.quantity}</p>
                </div>
                <div className="sm:text-right flex flex-row sm:flex-col items-center sm:items-end justify-between sm:justify-start w-full sm:w-auto gap-4 mt-2 sm:mt-0 pt-4 sm:pt-0 border-t sm:border-t-0 border-white/10">
                  <div className="text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-white to-zinc-400">
                    ${(item.product.price * item.quantity).toLocaleString()}
                  </div>
                  <button 
                    onClick={() => removeItem(item.id)}
                    className="text-zinc-500 hover:text-red-400 transition-colors p-2"
                    title="Видалити з кошика"
                  >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-zinc-900 border border-white/10 rounded-2xl p-6 h-fit sticky top-24">
            <h2 className="text-xl font-bold text-white mb-6">Ваше замовлення</h2>
            <div className="flex justify-between text-zinc-400 mb-4">
              <span>Товари ({items.length})</span>
              <span>${totalAmount.toLocaleString()}</span>
            </div>
            <div className="border-t border-white/10 pt-4 mb-8 flex justify-between items-end">
              <span className="text-white font-medium">Всього</span>
              <span className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-600">
                ${totalAmount.toLocaleString()}
              </span>
            </div>
            <Link 
              href="/checkout"
              className="block w-full text-center bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-bold py-4 rounded-xl transition-all shadow-lg shadow-purple-500/25 active:scale-[0.98]"
            >
              Оформити замовлення
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
