"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { toast, errorMessage } from "@/lib/toast";
import { FAVORITES_EVENT, getFavoriteIds, loadFavorites, setFavoriteLocal } from "@/lib/favoritesStore";

type Props = {
  productId: string;
  /** card — круглая кнопка поверх фото в каталоге, large — рядом с «У кошик» */
  variant?: "card" | "large";
  /** Перерисовать серверную страницу после изменения (страница «Обране») */
  refreshOnChange?: boolean;
};

export default function FavoriteButton({ productId, variant = "card", refreshOnChange = false }: Props) {
  const { data: session } = useSession();
  const router = useRouter();
  const userId = session?.user?.id;
  const [active, setActive] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    const sync = () => {
      const current = getFavoriteIds();
      if (current && !cancelled) setActive(current.has(productId));
    };
    loadFavorites(userId).then(sync);
    window.addEventListener(FAVORITES_EVENT, sync);
    return () => {
      cancelled = true;
      window.removeEventListener(FAVORITES_EVENT, sync);
    };
  }, [userId, productId]);

  const isActive = Boolean(userId) && active;

  const toggle = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!userId) {
      router.push(`/login?callbackUrl=${encodeURIComponent(window.location.pathname + window.location.search)}`);
      return;
    }
    if (busy) return;

    const next = !isActive;
    setBusy(true);
    setFavoriteLocal(productId, next);
    try {
      const res = next
        ? await fetch("/api/favorites", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ productId }),
          })
        : await fetch(`/api/favorites/${productId}`, { method: "DELETE" });
      if (!res.ok) {
        setFavoriteLocal(productId, !next);
        toast.error(await errorMessage(res, "Не вдалося оновити обране"));
        return;
      }
      if (next) toast.success("Додано в обране", { label: "Обране", href: "/favorites" });
      if (refreshOnChange) router.refresh();
    } catch {
      setFavoriteLocal(productId, !next);
      toast.error("Помилка мережі. Спробуйте ще раз");
    } finally {
      setBusy(false);
    }
  };

  const label = isActive ? "Прибрати з обраного" : "Додати в обране";
  const heart = (
    <svg className={variant === "large" ? "w-6 h-6" : "w-5 h-5"} viewBox="0 0 24 24" fill={isActive ? "currentColor" : "none"} stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
    </svg>
  );

  if (variant === "large") {
    return (
      <button
        type="button"
        onClick={toggle}
        aria-pressed={isActive}
        aria-label={label}
        title={label}
        className={`px-5 rounded-2xl border transition-colors active:scale-95 ${
          isActive ? "border-pink-500/50 bg-pink-500/10 text-pink-400" : "border-white/10 bg-white/5 text-zinc-300 hover:text-white hover:bg-white/10"
        }`}
      >
        {heart}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={isActive}
      aria-label={label}
      title={label}
      className={`absolute top-3 right-3 z-20 p-2 rounded-full backdrop-blur transition-colors active:scale-90 ${
        isActive ? "bg-white text-pink-500" : "bg-white/70 text-zinc-600 hover:text-pink-500 hover:bg-white"
      }`}
    >
      {heart}
    </button>
  );
}
