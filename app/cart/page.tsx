"use client";

import { useState, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import Image from "next/image";
import { toast, errorMessage } from "@/lib/toast";
import { plural, ITEM_FORMS } from "@/lib/plural";
import { formatPrice } from "@/lib/format";

const MAX_CART_QUANTITY = 99;

type CartItem = {
  id: string;
  quantity: number;
  product: {
    id: string;
    name: string;
    price: number;
    image: string | null;
    inventories: { pickupPointId: string; quantity: number }[];
  };
};

/** Сколько можно заказать: заказ собирается в одном пункте, поэтому максимум по пунктам. */
function maxAvailable(item: CartItem) {
  const best = Math.max(0, ...item.product.inventories.map((i) => i.quantity));
  return Math.min(best, MAX_CART_QUANTITY);
}

async function fetchCartItems(): Promise<CartItem[]> {
  const res = await fetch("/api/cart");
  if (!res.ok) throw new Error(String(res.status));
  const data = await res.json();
  return data.items ?? [];
}

export default function CartPage() {
  const { status } = useSession();
  const [items, setItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [pending, setPending] = useState<Record<string, boolean>>({});

  const applyLoad = useCallback((p: Promise<CartItem[]>) => {
    p.then(
      (list) => {
        setItems(list);
        setLoadError(false);
      },
      () => setLoadError(true)
    ).finally(() => setLoading(false));
  }, []);

  // Корзина есть и у гостя. После входа (смена статуса) сервер переносит гостевую корзину в аккаунт.
  useEffect(() => {
    if (status !== "loading") applyLoad(fetchCartItems());
  }, [status, applyLoad]);

  const retry = () => {
    setLoading(true);
    applyLoad(fetchCartItems());
  };

  const setItemPending = (id: string, value: boolean) =>
    setPending((p) => ({ ...p, [id]: value }));

  const changeQuantity = async (item: CartItem, quantity: number) => {
    if (quantity < 1 || quantity === item.quantity) return;
    setItemPending(item.id, true);
    try {
      const res = await fetch(`/api/cart/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quantity }),
      });
      if (!res.ok) {
        toast.error(await errorMessage(res, "Не вдалося змінити кількість"));
        return;
      }
      setItems((list) => list.map((i) => (i.id === item.id ? { ...i, quantity } : i)));
      window.dispatchEvent(new Event("cart-updated"));
    } catch {
      toast.error("Помилка мережі. Спробуйте ще раз");
    } finally {
      setItemPending(item.id, false);
    }
  };

  const removeItem = async (item: CartItem) => {
    setItemPending(item.id, true);
    try {
      const res = await fetch(`/api/cart/${item.id}`, { method: "DELETE" });
      if (!res.ok) {
        toast.error(await errorMessage(res, "Не вдалося видалити товар"));
        return;
      }
      setItems((list) => list.filter((i) => i.id !== item.id));
      window.dispatchEvent(new Event("cart-updated"));
      toast.info(`«${item.product.name}» видалено з кошика`);
    } catch {
      toast.error("Помилка мережі. Спробуйте ще раз");
    } finally {
      setItemPending(item.id, false);
    }
  };

  if (status === "loading" || loading) {
    return <div className="max-w-7xl mx-auto px-4 py-12 text-zinc-400">Завантаження...</div>;
  }

  if (loadError) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12 text-center">
        <h1 className="text-3xl font-black text-white mb-4">Кошик</h1>
        <p className="text-zinc-400 mb-6">Не вдалося завантажити кошик.</p>
        <button
          onClick={retry}
          className="px-6 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-colors"
        >
          Спробувати ще раз
        </button>
      </div>
    );
  }

  const totalAmount = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const totalUnits = items.reduce((sum, item) => sum + item.quantity, 0);
  const hasProblems = items.some((item) => item.quantity > maxAvailable(item));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="text-3xl font-black text-white mb-8">Кошик</h1>

      {items.length === 0 ? (
        <div className="text-center py-16 bg-zinc-900/50 border border-white/5 rounded-3xl">
          <p className="text-xl text-zinc-400 mb-6">Ваш кошик порожній.</p>
          <Link href="/catalog" className="px-6 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-colors">
            Перейти в каталог
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            {items.map((item) => {
              const max = maxAvailable(item);
              const busy = !!pending[item.id];
              const overLimit = item.quantity > max;
              return (
                <div
                  key={item.id}
                  className={`flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6 p-4 sm:p-6 bg-zinc-900 border rounded-2xl transition-opacity ${
                    overLimit ? "border-amber-500/40" : "border-white/10"
                  } ${busy ? "opacity-70" : ""}`}
                >
                  <div className="w-24 h-24 bg-zinc-200 rounded-xl flex items-center justify-center flex-shrink-0 self-center sm:self-auto relative overflow-hidden">
                    {item.product.image ? (
                      <Image
                        src={item.product.image}
                        alt={item.product.name}
                        fill
                        sizes="96px"
                        className="object-contain p-2 mix-blend-multiply"
                      />
                    ) : (
                      <svg className="w-8 h-8 text-zinc-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    )}
                  </div>

                  <div className="flex-grow text-center sm:text-left min-w-0">
                    <Link href={`/product/${item.product.id}`}>
                      <h3 className="text-lg font-bold text-white hover:text-purple-400 transition-colors">
                        {item.product.name}
                      </h3>
                    </Link>
                    <p className="text-zinc-500 text-sm">
                      {formatPrice(item.product.price)} / шт.
                    </p>
                    {max === 0 ? (
                      <p className="text-amber-400 text-sm mt-1">Немає в наявності</p>
                    ) : overLimit ? (
                      <p className="text-amber-400 text-sm mt-1">Доступно лише {max} шт.</p>
                    ) : null}
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 sm:gap-6 w-full sm:w-auto pt-4 sm:pt-0 border-t sm:border-t-0 border-white/10">
                    <div className="flex items-center rounded-xl border border-white/10 bg-zinc-800/60">
                      <button
                        onClick={() => changeQuantity(item, item.quantity - 1)}
                        disabled={busy || item.quantity <= 1}
                        aria-label="Зменшити кількість"
                        className="w-10 h-10 flex items-center justify-center text-white hover:bg-white/10 rounded-l-xl disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
                      >
                        −
                      </button>
                      <span className="w-10 text-center text-white font-semibold tabular-nums" aria-live="polite">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => changeQuantity(item, item.quantity + 1)}
                        disabled={busy || item.quantity >= max}
                        aria-label="Збільшити кількість"
                        title={item.quantity >= max ? "Більше немає в наявності" : undefined}
                        className="w-10 h-10 flex items-center justify-center text-white hover:bg-white/10 rounded-r-xl disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
                      >
                        +
                      </button>
                    </div>

                    <div className="text-xl font-bold text-white min-w-[6rem] text-right tabular-nums">
                      {formatPrice(item.product.price * item.quantity)}
                    </div>

                    <button
                      onClick={() => removeItem(item)}
                      disabled={busy}
                      className="text-zinc-500 hover:text-red-400 transition-colors p-2 disabled:opacity-30"
                      title="Видалити з кошика"
                      aria-label="Видалити з кошика"
                    >
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="bg-zinc-900 border border-white/10 rounded-2xl p-6 h-fit sticky top-24">
            <h2 className="text-xl font-bold text-white mb-6">Ваше замовлення</h2>
            <div className="flex justify-between text-zinc-400 mb-4">
              <span>
                {totalUnits} {plural(totalUnits, ITEM_FORMS)}
              </span>
              <span>{formatPrice(totalAmount)}</span>
            </div>
            <div className="border-t border-white/10 pt-4 mb-8 flex justify-between items-end">
              <span className="text-white font-medium">Всього</span>
              <span className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-600">
                {formatPrice(totalAmount)}
              </span>
            </div>
            {hasProblems && (
              <p className="text-amber-400 text-sm mb-4">
                Деяких товарів не вистачає. Зменшіть кількість або видаліть їх, щоб оформити замовлення.
              </p>
            )}
            <Link
              href="/checkout"
              aria-disabled={hasProblems}
              onClick={(e) => hasProblems && e.preventDefault()}
              className={`block w-full text-center bg-gradient-to-r from-blue-600 to-purple-600 text-white font-bold py-4 rounded-xl transition-all shadow-lg shadow-purple-500/25 ${
                hasProblems
                  ? "opacity-40 cursor-not-allowed"
                  : "hover:from-blue-500 hover:to-purple-500 active:scale-[0.98]"
              }`}
            >
              Оформити замовлення
            </Link>
            {status === "unauthenticated" && (
              <p className="text-zinc-500 text-sm text-center mt-4">
                Можна оформити без реєстрації.{" "}
                <Link href="/login?callbackUrl=/cart" className="text-purple-400 hover:text-purple-300">
                  Увійдіть
                </Link>
                , щоб зберегти кошик і бачити замовлення в кабінеті.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
