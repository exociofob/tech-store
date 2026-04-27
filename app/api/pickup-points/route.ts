import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const points = await prisma.pickupPoint.findMany();
    return NextResponse.json(points);
  } catch (error) {
    return NextResponse.json({ message: "Error loading pickup points" }, { status: 500 });
  }
}
