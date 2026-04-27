import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user || !(session.user as any).id) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const userId = (session.user as any).id;

    // Find the order and ensure it belongs to the user and can be cancelled
    const order = await prisma.order.findUnique({
      where: { id },
      include: { items: true },
    });

    if (!order) {
      return NextResponse.json({ message: "Order not found" }, { status: 404 });
    }

    if (order.userId !== userId) {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    if (order.status !== "NEW" && order.status !== "PROCESSING") {
      return NextResponse.json({ 
        message: "Order cannot be cancelled in current status" 
      }, { status: 400 });
    }

    // Cancel order and return inventory in a transaction
    await prisma.$transaction(async (tx) => {
      // 1. Update order status
      await tx.order.update({
        where: { id },
        data: { status: "CANCELLED" },
      });

      // 2. Return inventory
      if (order.pickupPointId) {
        for (const item of order.items) {
          await tx.inventory.update({
            where: {
              productId_pickupPointId: {
                productId: item.productId,
                pickupPointId: order.pickupPointId,
              },
            },
            data: {
              quantity: { increment: item.quantity },
            },
          });
        }
      }
    });

    return NextResponse.json({ message: "Order cancelled" }, { status: 200 });
  } catch (error) {
    console.error("Cancel order error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
