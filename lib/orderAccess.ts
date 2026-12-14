import { randomBytes, timingSafeEqual } from "crypto";

/**
 * Доступ к заказу: владелец-аккаунт или тот, у кого есть секретная ссылка /order/<accessToken>
 * (гость без аккаунта получает её после оформления и в письме).
 */

export function newOrderAccessToken() {
  return randomBytes(24).toString("base64url");
}

function sameToken(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function canAccessOrder(
  order: { userId: string | null; accessToken: string | null },
  userId: string | null | undefined,
  token: unknown
) {
  if (userId && order.userId === userId) return true;
  return typeof token === "string" && !!order.accessToken && sameToken(order.accessToken, token);
}

/** Страница заказа для покупателя: кабинет для аккаунта, секретная ссылка для гостя. */
export function orderPagePath(order: { id: string; userId: string | null; accessToken: string | null }) {
  if (order.userId || !order.accessToken) return "/profile";
  return `/order/${order.accessToken}`;
}
