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
import { isValidEmail, normalizeEmail } from "@/lib/registration";
import {
  COURIER_ADDRESS_MIN,
  COURIER_ADDRESS_MAX,
  COURIER_CITY,
  COURIER_FEE,
  COURIER_FREE_FROM,
  deliveryCost,
  type DeliveryMethod,
} from "@/lib/delivery";
import NovaPoshtaPicker, { type NpSelection } from "@/components/checkout/NovaPoshtaPicker";
import type { SavedAddress } from "@/lib/addressTypes";

type FieldErrors = { name?: string; phone?: string; email?: string; npWarehouse?: string; courierAddress?: string };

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

function npFromSaved(a: SavedAddress): NpSelection {
  return { cityName: a.city, warehouseRef: a.npWarehouseRef ?? "", warehouseDescription: a.addressLine };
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
  isGuest,
  defaultName,
  defaultPhone,
  onlinePayment,
  savedAddresses = [],
}: {
  /** Покупатель без аккаунта: просим email для писем о заказе */
  isGuest: boolean;
  defaultName: string;
  defaultPhone: string;
  /** Настроены ли ключи LiqPay */
  onlinePayment: boolean;
  /** Сохранённые адреса покупателя, последние использованные — первыми */
  savedAddresses?: SavedAddress[];
}) {
  const savedNp = savedAddresses.filter((a) => a.kind === "NOVA_POSHTA" && a.npWarehouseRef);
  const savedCourier = savedAddresses.filter((a) => a.kind === "COURIER");
  // Если есть сохранённые адреса — сразу предлагаем последний использованный
  const lastUsed = savedAddresses.find((a) => a.kind === "COURIER" || (a.kind === "NOVA_POSHTA" && a.npWarehouseRef));

  const [payment, setPayment] = useState<PaymentMethod>("CASH");
  const router = useRouter();
  const [items, setItems] = useState<CartItem[]>([]);
  const [points, setPoints] = useState<PickupPoint[]>([]);
  const [selected, setSelected] = useState("");
  const [name, setName] = useState(defaultName);
  const [phone, setPhone] = useState(defaultPhone);
  const [email, setEmail] = useState("");
  const [delivery, setDelivery] = useState<DeliveryMethod>(
    lastUsed ? (lastUsed.kind as DeliveryMethod) : "PICKUP"
  );
  const [savedNpId, setSavedNpId] = useState<string | null>(savedNp[0]?.id ?? null);
  const [savedCourierId, setSavedCourierId] = useState<string | null>(savedCourier[0]?.id ?? null);
  const [np, setNp] = useState<NpSelection | null>(() => (savedNp[0] ? npFromSaved(savedNp[0]) : null));
  const [courierAddress, setCourierAddress] = useState(savedCourier[0]?.addressLine ?? "");
  const [saveNewAddress, setSaveNewAddress] = useState(true);
  const [errors, setErrors] = useState<FieldErrors>({});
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
    if (isGuest && email.trim() && !isValidEmail(normalizeEmail(email))) next.email = "Перевірте email";
    if (delivery === "NOVA_POSHTA" && !np) next.npWarehouse = "Оберіть відділення або поштомат";
    if (delivery === "COURIER" && courierAddress.trim().length < COURIER_ADDRESS_MIN) {
      next.courierAddress = "Вкажіть вулицю, будинок і квартиру";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    if (delivery === "PICKUP" && !selected) {
      toast.error("Оберіть пункт видачі");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          deliveryMethod: delivery,
          pickupPointId: delivery === "PICKUP" ? selected : undefined,
          npWarehouseRef: delivery === "NOVA_POSHTA" ? np?.warehouseRef : undefined,
          courierAddress: delivery === "COURIER" ? courierAddress : undefined,
          recipientName: name,
          recipientPhone: phone,
          email: isGuest ? email : undefined,
          paymentMethod: payment,
          // Выбранный сохранённый адрес поднимется наверх списка; новый — сохранится, если не сняли галочку
          saveAddress:
            !isGuest &&
            (saveNewAddress ||
              (delivery === "NOVA_POSHTA" && !!savedNpId) ||
              (delivery === "COURIER" && !!savedCourierId)),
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
        router.push(data.orderUrl || "/profile");
        router.refresh();
        return;
      }

      const data = await res.json().catch(() => ({}));
      const fieldKey: Record<string, keyof FieldErrors> = {
        recipientName: "name",
        recipientPhone: "phone",
        email: "email",
        npWarehouse: "npWarehouse",
        courierAddress: "courierAddress",
      };
      if (data.field && fieldKey[data.field]) {
        setErrors((er) => ({ ...er, [fieldKey[data.field]]: data.message }));
        if (data.field === "npWarehouse") {
          setNp(null);
          setSavedNpId(null);
        }
      } else toast.error(data.message || "Не вдалося оформити замовлення");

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

  const subtotal = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const shipping = deliveryCost(delivery, subtotal);
  const totalAmount = subtotal + shipping;
  const totalUnits = items.reduce((sum, item) => sum + item.quantity, 0);
  const noPointHasAll = points.every((p) => shortages[p.id].length > 0);
  // Самовывоз — из выбранного пункта; доставку отправляем из любого пункта, где есть весь заказ
  const canSubmit = delivery === "PICKUP" ? !!selected && shortages[selected]?.length === 0 : !noPointHasAll;
  const freeCourierLeft = COURIER_FREE_FROM - subtotal;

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
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
            <h2 className="text-xl font-bold text-white">Отримувач</h2>
            {isGuest && (
              <p className="text-sm text-zinc-400">
                Вже є акаунт?{" "}
                <Link href="/login?callbackUrl=/checkout" className="text-purple-400 hover:text-purple-300">
                  Увійти
                </Link>
              </p>
            )}
          </div>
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
            {isGuest && (
              <div className="sm:col-span-2">
                <label htmlFor="guestEmail" className="block text-zinc-400 text-sm mb-2">
                  Email <span className="text-zinc-600">(необов&apos;язково)</span>
                </label>
                <input
                  id="guestEmail"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onFocus={() => setErrors((er) => ({ ...er, email: undefined }))}
                  placeholder="Надішлемо підтвердження і посилання на замовлення"
                  autoComplete="email"
                  maxLength={254}
                  aria-invalid={!!errors.email}
                  className={inputClass(!!errors.email)}
                />
                {errors.email && <p className="text-red-400 text-sm mt-1">{errors.email}</p>}
              </div>
            )}
          </div>
        </section>

        <section className="bg-zinc-900 border border-white/10 rounded-2xl p-6">
          <h2 className="text-xl font-bold text-white mb-4">Доставка</h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6" role="radiogroup" aria-label="Спосіб доставки">
            {([
              { value: "PICKUP", title: "Самовивіз", hint: "З пункту видачі в Одесі, безкоштовно" },
              { value: "NOVA_POSHTA", title: "Нова Пошта", hint: "Відділення або поштомат, за тарифами перевізника" },
              {
                value: "COURIER",
                title: "Кур'єр по Одесі",
                hint: `${formatPrice(COURIER_FEE)}, від ${formatPrice(COURIER_FREE_FROM)} — безкоштовно`,
              },
            ] as const).map((opt) => {
              const active = delivery === opt.value;
              return (
                <label
                  key={opt.value}
                  className={`flex gap-3 p-4 rounded-xl border cursor-pointer transition-colors ${
                    active ? "border-purple-500 bg-purple-500/10" : "border-white/10 hover:border-white/20"
                  }`}
                >
                  <input
                    type="radio"
                    name="delivery"
                    value={opt.value}
                    checked={active}
                    onChange={() => setDelivery(opt.value)}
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

          {noPointHasAll && (
            <p className="text-amber-400 text-sm mb-4">
              {delivery === "PICKUP"
                ? "Жоден пункт не має всіх товарів у потрібній кількості."
                : "Немає складу, де є всі товари в потрібній кількості."}{" "}
              <Link href="/cart" className="underline hover:text-amber-300">Змініть кошик</Link>, щоб оформити замовлення.
            </p>
          )}

          {delivery === "NOVA_POSHTA" && savedNp.length > 0 && (
            <SavedAddressList
              name="savedNp"
              addresses={savedNp}
              selectedId={savedNpId}
              otherLabel="Інше відділення або поштомат"
              onSelect={(a) => {
                setSavedNpId(a?.id ?? null);
                setNp(a ? npFromSaved(a) : null);
                setErrors((er) => ({ ...er, npWarehouse: undefined }));
              }}
            />
          )}
          {delivery === "NOVA_POSHTA" && savedNpId && errors.npWarehouse && (
            <p className="text-red-400 text-sm mt-1">{errors.npWarehouse}</p>
          )}

          {/* Выбор НП остаётся смонтированным, чтобы не терять город и отделение при переключении способа */}
          <div className={delivery === "NOVA_POSHTA" && !savedNpId ? "" : "hidden"}>
            <NovaPoshtaPicker
              value={np}
              onChange={(v) => {
                setNp(v);
                setErrors((er) => ({ ...er, npWarehouse: undefined }));
              }}
              error={errors.npWarehouse}
            />
            <p className="text-zinc-500 text-xs mt-3">
              Вартість доставки Новою Поштою оплачується при отриманні за тарифами перевізника.
            </p>
          </div>

          {delivery === "COURIER" && (
            <div className="space-y-2">
              <p className="text-zinc-400 text-sm">
                Місто: <span className="text-white">{COURIER_CITY}</span>. Кур&apos;єр зателефонує перед приїздом.
              </p>
              {savedCourier.length > 0 && (
                <SavedAddressList
                  name="savedCourier"
                  addresses={savedCourier}
                  selectedId={savedCourierId}
                  otherLabel="Інша адреса"
                  onSelect={(a) => {
                    setSavedCourierId(a?.id ?? null);
                    setCourierAddress(a?.addressLine ?? "");
                    setErrors((er) => ({ ...er, courierAddress: undefined }));
                  }}
                />
              )}
              <div className={savedCourierId ? "hidden" : "space-y-2"}>
              <label htmlFor="courierAddress" className="block text-zinc-400 text-sm">Адреса</label>
              <input
                id="courierAddress"
                value={courierAddress}
                onChange={(e) => setCourierAddress(e.target.value)}
                onFocus={() => setErrors((er) => ({ ...er, courierAddress: undefined }))}
                placeholder="Вулиця, будинок, квартира, під'їзд"
                autoComplete="street-address"
                maxLength={COURIER_ADDRESS_MAX}
                aria-invalid={!!errors.courierAddress}
                className={inputClass(!!errors.courierAddress)}
              />
              </div>
              {errors.courierAddress && <p className="text-red-400 text-sm">{errors.courierAddress}</p>}
              {shipping > 0 && freeCourierLeft > 0 && (
                <p className="text-zinc-500 text-xs">
                  Додайте товарів ще на {formatPrice(freeCourierLeft)} — і доставка буде безкоштовною.
                </p>
              )}
            </div>
          )}

          {!isGuest &&
            ((delivery === "NOVA_POSHTA" && !savedNpId) || (delivery === "COURIER" && !savedCourierId)) && (
              <label className="flex items-center gap-2 mt-4 text-sm text-zinc-300 cursor-pointer select-none w-fit">
                <input
                  type="checkbox"
                  checked={saveNewAddress}
                  onChange={(e) => setSaveNewAddress(e.target.checked)}
                  className="w-4 h-4 accent-purple-500"
                />
                Зберегти адресу в профілі
              </label>
            )}

          {delivery === "PICKUP" && (<>
          <p className="text-zinc-500 text-sm mb-4">Замовлення збирається в одному пункті.</p>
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
          </>)}
        </section>

        <section className="bg-zinc-900 border border-white/10 rounded-2xl p-6">
          <h2 className="text-xl font-bold text-white mb-4">Оплата</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Спосіб оплати">
            {([
              {
                value: "CASH",
                title: "При отриманні",
                hint:
                  delivery === "PICKUP"
                    ? "Готівкою або карткою в пункті видачі"
                    : delivery === "NOVA_POSHTA"
                      ? "Накладений платіж у відділенні Нової Пошти"
                      : "Готівкою або карткою кур'єру",
                disabled: false,
              },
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
          <div className="border-t border-white/10 pt-4 mb-4 flex justify-between gap-4 text-sm">
            <span className="text-zinc-400">Доставка</span>
            <span className="text-white tabular-nums">
              {delivery === "NOVA_POSHTA" ? "за тарифами Нової Пошти" : shipping > 0 ? formatPrice(shipping) : "безкоштовно"}
            </span>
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
          disabled={submitting || !canSubmit}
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

/** Сохранённые адреса одного способа доставки + вариант «другой адрес». */
function SavedAddressList({
  name,
  addresses,
  selectedId,
  otherLabel,
  onSelect,
}: {
  name: string;
  addresses: SavedAddress[];
  selectedId: string | null;
  otherLabel: string;
  onSelect: (address: SavedAddress | null) => void;
}) {
  const option = (active: boolean) =>
    `flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
      active ? "border-purple-500 bg-purple-500/10" : "border-white/10 hover:border-white/20"
    }`;
  return (
    <div className="space-y-2 mb-4" role="radiogroup" aria-label="Збережені адреси">
      <p className="text-zinc-400 text-sm">Збережені адреси</p>
      {addresses.map((a) => (
        <label key={a.id} className={option(selectedId === a.id)}>
          <input
            type="radio"
            name={name}
            checked={selectedId === a.id}
            onChange={() => onSelect(a)}
            className="mt-1 accent-purple-500"
          />
          <span className="min-w-0">
            <span className="block text-white text-sm">{a.addressLine}</span>
            <span className="block text-zinc-500 text-xs">{a.city}</span>
          </span>
        </label>
      ))}
      <label className={option(selectedId === null)}>
        <input
          type="radio"
          name={name}
          checked={selectedId === null}
          onChange={() => onSelect(null)}
          className="mt-1 accent-purple-500"
        />
        <span className="text-white text-sm">{otherLabel}</span>
      </label>
    </div>
  );
}
