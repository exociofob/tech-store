"use client";

/**
 * Общий для всех кнопок «сердечко» список избранного: один запрос к API на страницу,
 * а не по запросу на каждую карточку каталога.
 */

export const FAVORITES_EVENT = "favorites-updated";

let ownerId: string | null = null;
let ids: Set<string> | null = null;
let pending: Promise<Set<string>> | null = null;

function notify() {
  window.dispatchEvent(new Event(FAVORITES_EVENT));
}

export function loadFavorites(userId: string): Promise<Set<string>> {
  if (ownerId !== userId) {
    ownerId = userId;
    ids = null;
    pending = null;
  }
  if (ids) return Promise.resolve(ids);
  if (!pending) {
    pending = fetch("/api/favorites")
      .then((res) => (res.ok ? res.json() : { ids: [] }))
      .then((data: { ids?: string[] }) => {
        ids = new Set(data.ids ?? []);
        return ids;
      })
      .catch(() => {
        pending = null;
        return new Set<string>();
      });
  }
  return pending;
}

export function getFavoriteIds() {
  return ids;
}

/** Локально меняет состояние (для мгновенного отклика) и сообщает остальным кнопкам. */
export function setFavoriteLocal(productId: string, value: boolean) {
  if (!ids) ids = new Set();
  if (value) ids.add(productId);
  else ids.delete(productId);
  notify();
}
