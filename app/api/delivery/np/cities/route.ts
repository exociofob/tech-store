import { NextResponse } from "next/server";
import { searchCities } from "@/lib/novaPoshta";

/** Поиск населённого пункта Новой Почты: /api/delivery/np/cities?q=Оде */
export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim();
  if (q.length < 2 || q.length > 50) return NextResponse.json([]);

  try {
    return NextResponse.json(await searchCities(q));
  } catch (error) {
    console.error("Nova Poshta cities error:", error);
    return NextResponse.json({ message: "Довідник Нової Пошти недоступний" }, { status: 502 });
  }
}
