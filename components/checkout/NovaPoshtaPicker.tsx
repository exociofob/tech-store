"use client";

import { useEffect, useState } from "react";

type City = { ref: string; name: string; label: string };
type Warehouse = { ref: string; number: string; description: string; postomat: boolean };

export type NpSelection = { cityName: string; warehouseRef: string; warehouseDescription: string };

/** Поиск с задержкой: запрос уходит, когда покупатель перестал печатать. */
function useDebounced<T>(value: T, ms = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return debounced;
}

type Load<T> = { key: string; data: T[]; error: boolean };

/** Город → отделение или почтомат Новой Почты через /api/delivery/np/*. */
export default function NovaPoshtaPicker({
  value,
  onChange,
  error,
}: {
  value: NpSelection | null;
  onChange: (value: NpSelection | null) => void;
  error?: string;
}) {
  const [cityQuery, setCityQuery] = useState(value?.cityName ?? "");
  const [city, setCity] = useState<City | null>(null);
  const [whQuery, setWhQuery] = useState("");
  const [retry, setRetry] = useState(0);

  const cityQ = useDebounced(cityQuery.trim());
  const whQ = useDebounced(whQuery.trim());

  // Ключ запроса: пока ответ на текущий ключ не пришёл — показываем «Пошук...»
  const cityKey = !city && cityQ.length >= 2 ? `${cityQ}#${retry}` : "";
  const whKey = city ? `${city.ref}|${whQ}#${retry}` : "";
  const [cities, setCities] = useState<Load<City>>({ key: "", data: [], error: false });
  const [warehouses, setWarehouses] = useState<Load<Warehouse>>({ key: "", data: [], error: false });

  useEffect(() => {
    if (!cityKey) return;
    const ctrl = new AbortController();
    fetch(`/api/delivery/np/cities?q=${encodeURIComponent(cityQ)}`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((data: City[]) => setCities({ key: cityKey, data, error: false }))
      .catch((e) => {
        if (e.name !== "AbortError") setCities({ key: cityKey, data: [], error: true });
      });
    return () => ctrl.abort();
  }, [cityKey, cityQ]);

  useEffect(() => {
    if (!whKey || !city) return;
    const ctrl = new AbortController();
    fetch(`/api/delivery/np/warehouses?cityRef=${city.ref}&q=${encodeURIComponent(whQ)}`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((data: Warehouse[]) => setWarehouses({ key: whKey, data, error: false }))
      .catch((e) => {
        if (e.name !== "AbortError") setWarehouses({ key: whKey, data: [], error: true });
      });
    return () => ctrl.abort();
  }, [whKey, whQ, city]);

  const citiesLoading = !!cityKey && cities.key !== cityKey;
  const whLoading = !!whKey && warehouses.key !== whKey;
  const serviceDown = (cities.key === cityKey && cities.error) || (warehouses.key === whKey && warehouses.error);

  const inputClass = (hasError: boolean) =>
    `w-full bg-zinc-800 border rounded-xl px-4 py-3 text-white placeholder-zinc-500 focus:outline-none transition-colors ${
      hasError ? "border-red-500/60 focus:border-red-500" : "border-white/10 focus:border-purple-500"
    }`;

  const chooseCity = (c: City) => {
    setCity(c);
    setCityQuery(c.name);
    setWhQuery("");
    onChange(null);
  };

  const resetCity = () => {
    setCity(null);
    setWhQuery("");
    onChange(null);
  };

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="npCity" className="block text-zinc-400 text-sm mb-2">Місто</label>
        {city ? (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-purple-500/40 bg-purple-500/10 px-4 py-3">
            <span className="text-white">{city.label}</span>
            <button type="button" onClick={resetCity} className="text-sm text-purple-300 hover:text-purple-200">
              Змінити
            </button>
          </div>
        ) : (
          <>
            <input
              id="npCity"
              value={cityQuery}
              onChange={(e) => setCityQuery(e.target.value)}
              placeholder="Почніть вводити назву, наприклад «Київ»"
              autoComplete="address-level2"
              className={inputClass(false)}
            />
            {citiesLoading && <p className="text-zinc-500 text-sm mt-2">Пошук...</p>}
            {!citiesLoading && cityKey && !cities.error && cities.data.length === 0 && (
              <p className="text-zinc-500 text-sm mt-2">Нічого не знайдено. Перевірте назву.</p>
            )}
            {!citiesLoading && cities.key === cityKey && cities.data.length > 0 && (
              <ul className="mt-2 max-h-60 overflow-y-auto rounded-xl border border-white/10 divide-y divide-white/5" role="listbox" aria-label="Міста">
                {cities.data.map((c) => (
                  <li key={c.ref}>
                    <button
                      type="button"
                      onClick={() => chooseCity(c)}
                      className="w-full text-left px-4 py-2.5 text-sm text-zinc-200 hover:bg-white/5"
                    >
                      {c.label}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>

      {city && (
        <div>
          <label htmlFor="npWarehouse" className="block text-zinc-400 text-sm mb-2">Відділення або поштомат</label>
          {value ? (
            <div className="flex items-start justify-between gap-3 rounded-xl border border-purple-500/40 bg-purple-500/10 px-4 py-3">
              <span className="text-white text-sm">{value.warehouseDescription}</span>
              <button type="button" onClick={() => onChange(null)} className="text-sm text-purple-300 hover:text-purple-200 whitespace-nowrap">
                Змінити
              </button>
            </div>
          ) : (
            <>
              <input
                id="npWarehouse"
                value={whQuery}
                onChange={(e) => setWhQuery(e.target.value)}
                placeholder="Номер або вулиця, наприклад «15» чи «Шевченка»"
                aria-invalid={!!error}
                className={inputClass(!!error)}
              />
              {whLoading && <p className="text-zinc-500 text-sm mt-2">Завантаження відділень...</p>}
              {!whLoading && warehouses.key === whKey && !warehouses.error && warehouses.data.length === 0 && (
                <p className="text-zinc-500 text-sm mt-2">Нічого не знайдено.</p>
              )}
              {!whLoading && warehouses.key === whKey && warehouses.data.length > 0 && (
                <ul className="mt-2 max-h-72 overflow-y-auto rounded-xl border border-white/10 divide-y divide-white/5" role="listbox" aria-label="Відділення">
                  {warehouses.data.map((w) => (
                    <li key={w.ref}>
                      <button
                        type="button"
                        onClick={() =>
                          onChange({ cityName: city.name, warehouseRef: w.ref, warehouseDescription: w.description })
                        }
                        className="w-full text-left px-4 py-2.5 text-sm text-zinc-200 hover:bg-white/5"
                      >
                        {w.postomat && (
                          <span className="mr-2 rounded bg-blue-500/15 px-1.5 py-0.5 text-[11px] font-semibold text-blue-300">
                            Поштомат
                          </span>
                        )}
                        {w.description}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
          {error && <p className="text-red-400 text-sm mt-1">{error}</p>}
        </div>
      )}

      {serviceDown && (
        <p className="text-amber-400 text-sm" role="alert">
          Довідник Нової Пошти зараз не відповідає.{" "}
          <button type="button" onClick={() => setRetry((n) => n + 1)} className="underline hover:text-amber-300">
            Спробувати ще раз
          </button>{" "}
          або оберіть самовивіз.
        </p>
      )}
    </div>
  );
}
