/**
 * Справочник Новой Почты: города и отделения/почтоматы.
 * https://developers.novaposhta.ua — методы searchSettlements и getWarehouses работают и без ключа,
 * но с ключом (NOVA_POSHTA_API_KEY в .env) у запросов выше лимиты.
 */

const API_URL = "https://api.novaposhta.ua/v2.0/json/";
const REF_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isNpRef(value: unknown): value is string {
  return typeof value === "string" && REF_RE.test(value);
}

export class NovaPoshtaError extends Error {}

type NpResponse<T> = { success: boolean; data: T[]; errors?: string[] };

async function call<T>(modelName: string, calledMethod: string, methodProperties: Record<string, string>) {
  const key = process.env.NOVA_POSHTA_API_KEY;
  let res: Response;
  try {
    res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...(key ? { apiKey: key } : {}), modelName, calledMethod, methodProperties }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
  } catch (error) {
    throw new NovaPoshtaError(`Nova Poshta ${calledMethod}: ${String(error)}`);
  }
  if (!res.ok) throw new NovaPoshtaError(`Nova Poshta ${calledMethod}: HTTP ${res.status}`);
  const json = (await res.json().catch(() => null)) as NpResponse<T> | null;
  if (!json || !json.success) {
    throw new NovaPoshtaError(`Nova Poshta ${calledMethod}: ${json?.errors?.join("; ") || "bad response"}`);
  }
  return json.data;
}

export type NpCity = { ref: string; name: string; label: string };

export async function searchCities(query: string): Promise<NpCity[]> {
  type Raw = {
    Addresses?: { Present: string; MainDescription: string; DeliveryCity: string; Warehouses: number }[];
  };
  const data = await call<Raw>("Address", "searchSettlements", { CityName: query, Limit: "20", Page: "1" });
  const seen = new Set<string>();
  return (data[0]?.Addresses ?? [])
    .filter((a) => a.Warehouses > 0 && isNpRef(a.DeliveryCity))
    .filter((a) => (seen.has(a.DeliveryCity) ? false : (seen.add(a.DeliveryCity), true)))
    .slice(0, 10)
    .map((a) => ({ ref: a.DeliveryCity, name: a.MainDescription, label: a.Present }));
}

export type NpWarehouse = {
  ref: string;
  number: string;
  description: string;
  city: string;
  cityRef: string;
  postomat: boolean;
};

type RawWarehouse = {
  Ref: string;
  Number: string;
  Description: string;
  CityDescription: string;
  CityRef: string;
  CategoryOfWarehouse: string;
  WarehouseStatus: string;
};

function mapWarehouse(w: RawWarehouse): NpWarehouse {
  return {
    ref: w.Ref,
    number: w.Number,
    description: w.Description,
    city: w.CityDescription,
    cityRef: w.CityRef,
    postomat: w.CategoryOfWarehouse === "Postomat",
  };
}

export async function searchWarehouses(cityRef: string, query: string): Promise<NpWarehouse[]> {
  const data = await call<RawWarehouse>("Address", "getWarehouses", {
    CityRef: cityRef,
    ...(query ? { FindByString: query } : {}),
    Limit: "50",
    Page: "1",
  });
  return data.filter((w) => w.WarehouseStatus === "Working").map(mapWarehouse);
}

/** Отделение по Ref — сервер сверяет выбор покупателя при оформлении. null — такого нет или оно не работает. */
export async function getWarehouse(ref: string): Promise<NpWarehouse | null> {
  const data = await call<RawWarehouse>("Address", "getWarehouses", { Ref: ref });
  const w = data.find((x) => x.Ref === ref);
  return w && w.WarehouseStatus === "Working" ? mapWarehouse(w) : null;
}
