import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const points = await prisma.pickupPoint.findMany();
    return NextResponse.json(points);
  } catch (error) {
    console.error("Failed to load pickup points", error);
    return NextResponse.json({ message: "Не вдалося завантажити пункти видачі" }, { status: 500 });
  }
}
