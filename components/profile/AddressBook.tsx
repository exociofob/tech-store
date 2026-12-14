"use client";

import { useState } from "react";
import { toast } from "@/lib/toast";
import { addressTitle, MAX_SAVED_ADDRESSES, type SavedAddress } from "@/lib/addressTypes";
import { COURIER_ADDRESS_MAX, COURIER_ADDRESS_MIN, COURIER_CITY } from "@/lib/delivery";
import NovaPoshtaPicker, { type NpSelection } from "@/components/checkout/NovaPoshtaPicker";

type Kind = "NOVA_POSHTA" | "COURIER";

const inputClass = (hasError: boolean) =>
  `w-full bg-zinc-800 border rounded-xl px-4 py-3 text-white placeholder-zinc-500 focus:outline-none transition-colors ${
    hasError ? "border-red-500/60 focus:border-red-500" : "border-white/10 focus:border-purple-500"
  }`;

/** Адреса доставки в кабинете: список, добавление (Нова Пошта или курьер), удаление. */
export default function AddressBook({ initial }: { initial: SavedAddress[] }) {
  const [addresses, setAddresses] = useState(initial);
  const [adding, setAdding] = useState(false);
  const [kind, setKind] = useState<Kind>("NOVA_POSHTA");
  const [np, setNp] = useState<NpSelection | null>(null);
  const [courier, setCourier] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  const closeForm = () => {
    setAdding(false);
    setNp(null);
    setCourier("");
    setError(undefined);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (kind === "NOVA_POSHTA" && !np) return setError("Оберіть відділення або поштомат");
    if (kind === "COURIER" && courier.trim().length < COURIER_ADDRESS_MIN) {
      return setError("Вкажіть вулицю, будинок і квартиру");
    }
    setError(undefined);
    setSaving(true);
    try {
      const res = await fetch("/api/addresses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          kind === "NOVA_POSHTA" ? { kind, npWarehouseRef: np?.warehouseRef } : { kind, addressLine: courier }
        ),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.field) setError(data.message);
        else toast.error(data.message || "Не вдалося зберегти адресу");
        if (data.field === "npWarehouse") setNp(null);
        return;
      }
      // Такой же адрес мог уже быть — он поднимается наверх, а не дублируется
      setAddresses((list) => [data as SavedAddress, ...list.filter((a) => a.id !== data.id)]);
      toast.success("Адресу збережено");
      closeForm();
    } catch {
      toast.error("Помилка мережі. Спробуйте ще раз");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    setDeleting(id);
    try {
      const res = await fetch(`/api/addresses/${id}`, { method: "DELETE" });
      if (!res.ok && res.status !== 404) {
        const data = await res.json().catch(() => ({}));
        toast.error(data.message || "Не вдалося видалити адресу");
        return;
      }
      setAddresses((list) => list.filter((a) => a.id !== id));
    } catch {
      toast.error("Помилка мережі. Спробуйте ще раз");
    } finally {
      setDeleting(null);
    }
  };

  return (
    <section className="bg-zinc-900 border border-white/10 rounded-2xl p-6">
      <div className="flex items-center justify-between gap-4 mb-4">
        <div>
          <h2 className="text-xl font-bold text-white">Адреси доставки</h2>
          <p className="text-zinc-500 text-sm mt-1">Підставляються при оформленні замовлення. Зберігаємо до {MAX_SAVED_ADDRESSES} останніх.</p>
        </div>
        {!adding && (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm transition-colors whitespace-nowrap"
          >
            + Додати
          </button>
        )}
      </div>

      {addresses.length === 0 && !adding && (
        <p className="text-zinc-500 text-sm">
          Збережених адрес ще немає. Адреса доставки збережеться сама після першого замовлення Новою Поштою або кур&apos;єром.
        </p>
      )}

      {addresses.length > 0 && (
        <ul className="space-y-3">
          {addresses.map((a) => (
            <li key={a.id} className="flex items-start justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.02] p-4">
              <div className="min-w-0">
                <p className="text-white font-semibold text-sm">
                  {addressTitle(a)} <span className="text-zinc-500 font-normal">· {a.city}</span>
                </p>
                <p className="text-zinc-400 text-sm break-words">{a.addressLine}</p>
              </div>
              <button
                type="button"
                onClick={() => remove(a.id)}
                disabled={deleting === a.id}
                aria-label={`Видалити адресу ${a.addressLine}`}
                className="text-sm text-zinc-500 hover:text-red-400 disabled:opacity-50 whitespace-nowrap"
              >
                {deleting === a.id ? "..." : "Видалити"}
              </button>
            </li>
          ))}
        </ul>
      )}

      {adding && (
        <form onSubmit={save} noValidate className="mt-4 space-y-4 rounded-xl border border-white/10 p-4">
          <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Спосіб доставки">
            {([
              { value: "NOVA_POSHTA", title: "Нова Пошта" },
              { value: "COURIER", title: `Кур'єр (${COURIER_CITY})` },
            ] as const).map((opt) => (
              <label
                key={opt.value}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl border cursor-pointer transition-colors ${
                  kind === opt.value ? "border-purple-500 bg-purple-500/10" : "border-white/10 hover:border-white/20"
                }`}
              >
                <input
                  type="radio"
                  name="addressKind"
                  checked={kind === opt.value}
                  onChange={() => {
                    setKind(opt.value);
                    setError(undefined);
                  }}
                  className="accent-purple-500"
                />
                <span className="text-white text-sm font-semibold">{opt.title}</span>
              </label>
            ))}
          </div>

          {kind === "NOVA_POSHTA" ? (
            <NovaPoshtaPicker
              value={np}
              onChange={(v) => {
                setNp(v);
                setError(undefined);
              }}
              error={error}
            />
          ) : (
            <div>
              <label htmlFor="newCourierAddress" className="block text-zinc-400 text-sm mb-2">
                Адреса в місті {COURIER_CITY}
              </label>
              <input
                id="newCourierAddress"
                value={courier}
                onChange={(e) => setCourier(e.target.value)}
                onFocus={() => setError(undefined)}
                placeholder="Вулиця, будинок, квартира, під'їзд"
                autoComplete="street-address"
                maxLength={COURIER_ADDRESS_MAX}
                aria-invalid={!!error}
                className={inputClass(!!error)}
              />
              {error && <p className="text-red-400 text-sm mt-1">{error}</p>}
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-sm transition-colors disabled:opacity-50"
            >
              {saving ? "Збереження..." : "Зберегти адресу"}
            </button>
            <button
              type="button"
              onClick={closeForm}
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm transition-colors"
            >
              Скасувати
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
