import { NextResponse } from "next/server";
import { isNpRef, searchWarehouses } from "@/lib/novaPoshta";

/** Отделения и почтоматы города: /api/delivery/np/warehouses?cityRef=…&q=15 */
export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const cityRef = params.get("cityRef");
  const q = (params.get("q") ?? "").trim().slice(0, 50);
  if (!isNpRef(cityRef)) return NextResponse.json({ message: "Оберіть місто" }, { status: 400 });

  try {
    return NextResponse.json(await searchWarehouses(cityRef, q));
  } catch (error) {
    console.error("Nova Poshta warehouses error:", error);
    return NextResponse.json({ message: "Довідник Нової Пошти недоступний" }, { status: 502 });
  }
}
