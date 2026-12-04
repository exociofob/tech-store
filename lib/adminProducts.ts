import type { Prisma } from "@prisma/client";

type Tx = Prisma.TransactionClient;

/** Находит бренд по названию без учёта регистра или создаёт новый. */
export async function findOrCreateBrand(tx: Tx, name: string) {
  const existing = await tx.brand.findFirst({ where: { name: { equals: name, mode: "insensitive" } } });
  return existing ?? tx.brand.create({ data: { name } });
}

/** Находит категорию по названию без учёта регистра или создаёт новую. */
export async function findOrCreateCategory(tx: Tx, name: string) {
  const existing = await tx.category.findFirst({ where: { name: { equals: name, mode: "insensitive" } } });
  return existing ?? tx.category.create({ data: { name } });
}

/** Нарушение уникальности в Prisma (например, бренд с тем же названием создан параллельно). */
export function isUniqueViolation(error: unknown) {
  return (error as { code?: string } | null)?.code === "P2002";
}
