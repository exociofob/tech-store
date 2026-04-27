import { prisma } from "./lib/prisma";

async function checkUsers() {
  const users = await prisma.user.findMany({
    include: {
      cart: {
        include: { items: true }
      }
    }
  });
  console.log("Users and Carts:", JSON.stringify(users, null, 2));
}

checkUsers().catch(console.error).finally(() => prisma.$disconnect());
