import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user || !(session.user as any).id) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const userId = (session.user as any).id;
    const { pickupPointId } = await req.json();

    if (!pickupPointId) {
      return NextResponse.json({ message: "Pickup point required" }, { status: 400 });
    }

    const cart = await prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: { product: true },
        },
      },
    });

    if (!cart || cart.items.length === 0) {
      return NextResponse.json({ message: "Cart is empty" }, { status: 400 });
    }

    // Check inventory availability
    for (const item of cart.items) {
      const inventory = await prisma.inventory.findUnique({
        where: {
          productId_pickupPointId: {
            productId: item.productId,
            pickupPointId,
          },
        },
      });

      if (!inventory || inventory.quantity < item.quantity) {
        return NextResponse.json({ 
          message: `Not enough stock for ${item.product.name} at this pickup point` 
        }, { status: 400 });
      }
    }

    // Process order in a transaction
    await prisma.$transaction(async (tx) => {
      const totalAmount = cart.items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

      // Create order
      const order = await tx.order.create({
        data: {
          userId,
          status: "NEW",
          totalAmount,
          pickupPointId,
          items: {
            create: cart.items.map(item => ({
              productId: item.productId,
              quantity: item.quantity,
              price: item.product.price,
            })),
          },
        },
      });

      // Decrease inventory
      for (const item of cart.items) {
        await tx.inventory.update({
          where: {
            productId_pickupPointId: {
              productId: item.productId,
              pickupPointId,
            },
          },
          data: {
            quantity: { decrement: item.quantity },
          },
        });
      }

      // Clear cart
      await tx.cartItem.deleteMany({
        where: { cartId: cart.id },
      });
    });

    return NextResponse.json({ message: "Order created successfully" }, { status: 201 });
  } catch (error) {
    console.error("Checkout error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
