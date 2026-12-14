import { randomBytes } from "crypto";
import { cookies } from "next/headers";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { MAX_CART_QUANTITY } from "@/lib/cart";

/**
 * Корзина текущего посетителя.
 * Покупатель с аккаунтом — корзина по userId. Гость — корзина по токену из httpOnly-cookie.
 * Когда гость входит в аккаунт, его корзина при первом же запросе к корзине переносится в аккаунт.
 * Работает только в route handlers: там можно ставить и удалять cookie.
 */

export const GUEST_CART_COOKIE = "guest_cart";
const GUEST_CART_DAYS = 30;
const TOKEN_RE = /^[A-Za-z0-9_-]{32}$/;

export type CurrentCart = { id: string; userId: string | null };

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: GUEST_CART_DAYS * 24 * 60 * 60,
  };
}

/** Переносит товары гостевой корзины в корзину аккаунта и удаляет гостевую. */
async function mergeGuestCart(guestToken: string, userId: string) {
  await prisma.$transaction(async (tx) => {
    const guest = await tx.cart.findUnique({ where: { guestToken }, include: { items: true } });
    if (!guest) return;

    // Удаляем гостевую корзину первой: параллельный запрос будет ждать эту строку
    // и затем увидит count 0 — товары не перенесутся дважды.
    const { count } = await tx.cart.deleteMany({ where: { id: guest.id } });
    if (count === 0 || guest.items.length === 0) return;

    const userCart = await tx.cart.upsert({ where: { userId }, update: {}, create: { userId } });
    const existing = await tx.cartItem.findMany({ where: { cartId: userCart.id } });

    for (const item of guest.items) {
      const same = existing.find((e) => e.productId === item.productId);
      if (same) {
        await tx.cartItem.update({
          where: { id: same.id },
          data: { quantity: Math.min(same.quantity + item.quantity, MAX_CART_QUANTITY) },
        });
      } else {
        await tx.cartItem.create({
          data: { cartId: userCart.id, productId: item.productId, quantity: item.quantity },
        });
      }
    }
    await tx.cart.update({ where: { id: userCart.id }, data: { updatedAt: new Date() } });
  });
}

/**
 * Возвращает корзину посетителя. create: true — создать, если её ещё нет (при добавлении товара).
 */
export async function getCurrentCart({ create = false } = {}): Promise<CurrentCart | null> {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id ?? null;
  const jar = await cookies();
  const rawToken = jar.get(GUEST_CART_COOKIE)?.value;
  const guestToken = rawToken && TOKEN_RE.test(rawToken) ? rawToken : null;

  if (userId) {
    if (rawToken) {
      if (guestToken) await mergeGuestCart(guestToken, userId);
      jar.delete(GUEST_CART_COOKIE);
    }
    const cart = await prisma.cart.findUnique({ where: { userId }, select: { id: true, userId: true } });
    if (cart || !create) return cart;
    return prisma.cart.upsert({
      where: { userId },
      update: {},
      create: { userId },
      select: { id: true, userId: true },
    });
  }

  if (guestToken) {
    const cart = await prisma.cart.findUnique({ where: { guestToken }, select: { id: true, userId: true } });
    if (cart) return cart;
  }
  if (!create) return null;

  // Заодно убираем брошенные гостевые корзины
  const staleBefore = new Date(Date.now() - GUEST_CART_DAYS * 24 * 60 * 60 * 1000);
  await prisma.cart.deleteMany({ where: { userId: null, updatedAt: { lt: staleBefore } } });

  const token = randomBytes(24).toString("base64url"); // 32 символа
  const cart = await prisma.cart.create({ data: { guestToken: token }, select: { id: true, userId: true } });
  jar.set(GUEST_CART_COOKIE, token, cookieOptions());
  return cart;
}

/** Отмечает активность корзины и продлевает cookie гостя, чтобы живая корзина не считалась брошенной. */
export async function touchCart(cart: CurrentCart) {
  await prisma.cart.update({ where: { id: cart.id }, data: { updatedAt: new Date() } });
  if (!cart.userId) {
    const jar = await cookies();
    const token = jar.get(GUEST_CART_COOKIE)?.value;
    if (token) jar.set(GUEST_CART_COOKIE, token, cookieOptions());
  }
}
