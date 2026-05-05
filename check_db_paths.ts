import { prisma } from './lib/prisma';

async function main() {
  const products = await prisma.product.findMany({
    select: { name: true, image: true }
  });
  console.log(products);
}

main().catch(console.error);
