import { prisma } from "./lib/prisma";

async function checkCart() {
  const cartItems = await prisma.cartItem.findMany({
    include: { product: true }
  });
  console.log("Cart Items:", JSON.stringify(cartItems, null, 2));
}

checkCart().catch(console.error).finally(() => prisma.$disconnect());
