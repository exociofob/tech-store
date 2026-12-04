"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "@/lib/toast";
import { normalizeUaPhone } from "@/lib/phone";
import { plural, ITEM_FORMS } from "@/lib/plural";
import { formatPrice } from "@/lib/format";
import { redirectToPayment } from "@/lib/redirectToPayment";
import type { PaymentMethod } from "@/lib/payment";

type CartItem = {
  id: string;
  quantity: number;
  product: {
    id: string;
    name: string;
    price: number;
    inventories: { pickupPointId: string; quantity: number }[];
  };
};

type PickupPoint = { id: string; name: string; address: string; workingHours: string };

type Shortage = { name: string; need: number; have: number };

/** Каких товаров не хватает в пункте выдачи. Пустой массив — можно забрать всё. */
function shortagesAt(pointId: string, items: CartItem[]): Shortage[] {
  return items.flatMap((item) => {
    const have = item.product.inventories.find((i) => i.pickupPointId === pointId)?.quantity ?? 0;
    return have >= item.quantity ? [] : [{ name: item.product.name, need: item.quantity, have }];
  });
}

async function fetchCheckoutData() {
  const [cartRes, pointsRes] = await Promise.all([fetch("/api/cart"), fetch("/api/pickup-points")]);
  if (!cartRes.ok || !pointsRes.ok) throw new Error("load failed");
  const cart = await cartRes.json();
  const pts: PickupPoint[] = await pointsRes.json();
  const cartItems: CartItem[] = cart.items ?? [];
  return { cartItems, pts };
}

export default function CheckoutForm({
  defaultName,
  defaultPhone,
  onlinePayment,
}: {
  defaultName: string;
  defaultPhone: string;
  /** Настроены ли ключи LiqPay */
  onlinePayment: boolean;
}) {
  const [payment, setPayment] = useState<PaymentMethod>("CASH");
  const router = useRouter();
  const [items, setItems] = useState<CartItem[]>([]);
  const [points, setPoints] = useState<PickupPoint[]>([]);
  const [selected, setSelected] = useState("");
  const [name, setName] = useState(defaultName);
  const [phone, setPhone] = useState(defaultPhone);
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const applyLoad = useCallback((p: ReturnType<typeof fetchCheckoutData>) => {
    p.then(
      ({ cartItems, pts }) => {
        setItems(cartItems);
        setPoints(pts);
        // По умолчанию — первый пункт, где есть всё; если такого нет, ничего не выбираем.
        // Если выбранный пункт после перезагрузки остатков больше не подходит — выбор сбрасывается.
        setSelected((prev) =>
          prev && shortagesAt(prev, cartItems).length === 0
            ? prev
            : pts.find((pt) => shortagesAt(pt.id, cartItems).length === 0)?.id || ""
        );
        setLoadError(false);
      },
      () => setLoadError(true)
    ).finally(() => setLoading(false));
  }, []);

  const load = useCallback(() => applyLoad(fetchCheckoutData()), [applyLoad]);

  useEffect(() => {
    applyLoad(fetchCheckoutData());
  }, [applyLoad]);

  const shortages = useMemo(
    () => Object.fromEntries(points.map((p) => [p.id, shortagesAt(p.id, items)])),
    [points, items]
  );

  const validate = () => {
    const next: typeof errors = {};
    if (name.trim().length < 2) next.name = "Вкажіть ім'я та прізвище";
    if (!normalizeUaPhone(phone)) next.phone = "Формат: +380 XX XXX XX XX";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    if (!selected) {
      toast.error("Оберіть пункт видачі");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pickupPointId: selected,
          recipientName: name,
          recipientPhone: phone,
          paymentMethod: payment,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        window.dispatchEvent(new Event("cart-updated"));
        if (data.payment) {
          // Заказ создан, дальше — страница оплаты LiqPay. Кнопку не разблокируем.
          redirectToPayment(data.payment);
          return;
        }
        toast.success(`Замовлення #${data.number} оформлено`);
        router.push("/profile");
        router.refresh();
        return;
      }

      const data = await res.json().catch(() => ({}));
      if (data.field === "recipientName") setErrors((er) => ({ ...er, name: data.message }));
      else if (data.field === "recipientPhone") setErrors((er) => ({ ...er, phone: data.message }));
      else toast.error(data.message || "Не вдалося оформити замовлення");

      // Остатки могли измениться, пока пользователь был на странице
      if (res.status === 400 || res.status === 409) load();
    } catch {
      toast.error("Помилка мережі. Спробуйте ще раз");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="max-w-3xl mx-auto px-4 py-12 text-zinc-400">Завантаження...</div>;

  if (loadError) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 text-center">
        <p className="text-zinc-400 mb-6">Не вдалося завантажити дані для оформлення.</p>
        <button onClick={() => { setLoading(true); load(); }} className="px-6 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-colors">
          Спробувати ще раз
        </button>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 text-center">
        <h1 className="text-3xl font-black text-white mb-4">Кошик порожній</h1>
        <Link href="/catalog" className="px-6 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-colors inline-block">
          Перейти в каталог
        </Link>
      </div>
    );
  }

  const totalAmount = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const totalUnits = items.reduce((sum, item) => sum + item.quantity, 0);
  const selectedOk = !!selected && shortages[selected]?.length === 0;
  const noPointHasAll = points.every((p) => shortages[p.id].length > 0);

  const inputClass = (hasError: boolean) =>
    `w-full bg-zinc-800 border rounded-xl px-4 py-3 text-white placeholder-zinc-500 focus:outline-none transition-colors ${
      hasError ? "border-red-500/60 focus:border-red-500" : "border-white/10 focus:border-purple-500"
    }`;

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <Link href="/cart" className="text-sm text-zinc-400 hover:text-white">← Повернутися до кошика</Link>
      <h1 className="text-3xl font-black text-white mt-4 mb-8">Оформлення замовлення</h1>

      <form onSubmit={handleSubmit} noValidate className="space-y-8">
        <section className="bg-zinc-900 border border-white/10 rounded-2xl p-6">
          <h2 className="text-xl font-bold text-white mb-4">Отримувач</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="recipientName" className="block text-zinc-400 text-sm mb-2">Ім&apos;я та прізвище</label>
              <input
                id="recipientName"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                maxLength={100}
                aria-invalid={!!errors.name}
                className={inputClass(!!errors.name)}
              />
              {errors.name && <p className="text-red-400 text-sm mt-1">{errors.name}</p>}
            </div>
            <div>
              <label htmlFor="recipientPhone" className="block text-zinc-400 text-sm mb-2">Телефон</label>
              <input
                id="recipientPhone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                onBlur={() => phone && !normalizeUaPhone(phone) && setErrors((er) => ({ ...er, phone: "Формат: +380 XX XXX XX XX" }))}
                onFocus={() => setErrors((er) => ({ ...er, phone: undefined }))}
                placeholder="+380 67 123 45 67"
                autoComplete="tel"
                inputMode="tel"
                aria-invalid={!!errors.phone}
                className={inputClass(!!errors.phone)}
              />
              {errors.phone && <p className="text-red-400 text-sm mt-1">{errors.phone}</p>}
            </div>
          </div>
        </section>

        <section className="bg-zinc-900 border border-white/10 rounded-2xl p-6">
          <h2 className="text-xl font-bold text-white mb-1">Пункт видачі</h2>
          <p className="text-zinc-500 text-sm mb-4">Замовлення збирається в одному пункті.</p>

          {noPointHasAll && (
            <p className="text-amber-400 text-sm mb-4">
              Жоден пункт не має всіх товарів у потрібній кількості.{" "}
              <Link href="/cart" className="underline hover:text-amber-300">Змініть кошик</Link>, щоб оформити замовлення.
            </p>
          )}

          <div className="space-y-3" role="radiogroup" aria-label="Пункт видачі">
            {points.map((p) => {
              const missing = shortages[p.id];
              const ok = missing.length === 0;
              const active = selected === p.id;
              return (
                <label
                  key={p.id}
                  className={`flex gap-3 p-4 rounded-xl border transition-colors ${
                    ok ? "cursor-pointer" : "cursor-not-allowed opacity-60"
                  } ${active ? "border-purple-500 bg-purple-500/10" : "border-white/10 hover:border-white/20"}`}
                >
                  <input
                    type="radio"
                    name="pickupPoint"
                    value={p.id}
                    checked={active}
                    disabled={!ok}
                    aria-label={`${p.name}, ${p.address}${ok ? "" : " — не вистачає товарів"}`}
                    onChange={() => setSelected(p.id)}
                    className="mt-1 accent-purple-500"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-white font-semibold">{p.name}</span>
                      {ok ? (
                        <span className="text-xs font-semibold text-green-400 bg-green-500/10 px-2 py-0.5 rounded-full">
                          Усе в наявності
                        </span>
                      ) : (
                        <span className="text-xs font-semibold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full">
                          Не вистачає товарів
                        </span>
                      )}
                    </div>
                    <p className="text-zinc-400 text-sm">{p.address}</p>
                    <p className="text-zinc-500 text-xs mt-0.5">{p.workingHours}</p>
                    {!ok && (
                      <ul className="mt-2 text-xs text-amber-300/90 space-y-0.5">
                        {missing.map((m) => (
                          <li key={m.name}>
                            {m.name}: {m.have === 0 ? "немає" : `є ${m.have} з ${m.need} шт.`}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </label>
              );
            })}
          </div>
        </section>

        <section className="bg-zinc-900 border border-white/10 rounded-2xl p-6">
          <h2 className="text-xl font-bold text-white mb-4">Оплата</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Спосіб оплати">
            {([
              { value: "CASH", title: "При отриманні", hint: "Готівкою або карткою в пункті видачі", disabled: false },
              {
                value: "LIQPAY",
                title: "Онлайн карткою",
                hint: onlinePayment ? "Visa, Mastercard, Apple Pay, Google Pay через LiqPay" : "Тимчасово недоступно",
                disabled: !onlinePayment,
              },
            ] as const).map((opt) => {
              const active = payment === opt.value;
              return (
                <label
                  key={opt.value}
                  className={`flex gap-3 p-4 rounded-xl border transition-colors ${
                    opt.disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"
                  } ${active ? "border-purple-500 bg-purple-500/10" : "border-white/10 hover:border-white/20"}`}
                >
                  <input
                    type="radio"
                    name="payment"
                    value={opt.value}
                    checked={active}
                    disabled={opt.disabled}
                    onChange={() => setPayment(opt.value)}
                    className="mt-1 accent-purple-500"
                  />
                  <div>
                    <p className="text-white font-semibold">{opt.title}</p>
                    <p className="text-zinc-400 text-sm">{opt.hint}</p>
                  </div>
                </label>
              );
            })}
          </div>
        </section>

        <section className="bg-zinc-900 border border-white/10 rounded-2xl p-6">
          <h2 className="text-xl font-bold text-white mb-4">Склад замовлення</h2>
          <div className="space-y-3 mb-6">
            {items.map((item) => (
              <div key={item.id} className="flex justify-between gap-4 text-sm">
                <span className="text-zinc-400">
                  {item.product.name} × {item.quantity}
                </span>
                <span className="text-white tabular-nums">
                  {formatPrice(item.product.price * item.quantity)}
                </span>
              </div>
            ))}
          </div>
          <div className="border-t border-white/10 pt-4 flex justify-between items-end">
            <span className="text-white font-medium">
              До сплати <span className="text-zinc-500 font-normal">· {totalUnits} {plural(totalUnits, ITEM_FORMS)}</span>
            </span>
            <span className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-600">
              {formatPrice(totalAmount)}
            </span>
          </div>
        </section>

        <button
          type="submit"
          disabled={submitting || !selectedOk}
          className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-bold py-4 rounded-xl transition-all shadow-lg shadow-purple-500/25 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100"
        >
          {submitting
            ? payment === "LIQPAY" ? "Переходимо до оплати..." : "Оформлення..."
            : payment === "LIQPAY" ? "Оформити та оплатити" : "Підтвердити замовлення"}
        </button>
      </form>
    </div>
  );
}
