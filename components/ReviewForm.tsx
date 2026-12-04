"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast, errorMessage } from "@/lib/toast";

const MAX = 2000;
const LABELS = ["", "Погано", "Так собі", "Нормально", "Добре", "Чудово"];

type Props = {
  productId: string;
  /** null — не авторизован, false — не покупал, true — может писать */
  canReview: boolean | null;
  existing: { rating: number; comment: string | null } | null;
};

export default function ReviewForm({ productId, canReview, existing }: Props) {
  const router = useRouter();
  const [editing, setEditing] = useState(!existing);
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState(existing?.comment ?? "");
  const [saving, setSaving] = useState(false);

  if (canReview === null) {
    return (
      <p className="text-zinc-400 text-sm">
        <Link href={`/login?callbackUrl=/product/${productId}`} className="text-purple-400 hover:text-purple-300 underline">
          Увійдіть
        </Link>
        , щоб залишити відгук.
      </p>
    );
  }

  if (!canReview && !existing) {
    return <p className="text-zinc-500 text-sm">Відгук можна залишити після отримання товару.</p>;
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rating < 1) {
      toast.error("Поставте оцінку");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/products/${productId}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating, comment }),
      });
      if (res.ok) {
        toast.success(existing ? "Відгук оновлено" : "Дякуємо за відгук!");
        setEditing(false);
        router.refresh();
      } else {
        toast.error(await errorMessage(res, "Не вдалося зберегти відгук"));
      }
    } catch {
      toast.error("Помилка мережі. Спробуйте ще раз");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!confirm("Видалити ваш відгук?")) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/products/${productId}/reviews`, { method: "DELETE" });
      if (res.ok) {
        toast.success("Відгук видалено");
        setRating(0);
        setComment("");
        setEditing(true);
        router.refresh();
      } else {
        toast.error(await errorMessage(res, "Не вдалося видалити відгук"));
      }
    } catch {
      toast.error("Помилка мережі. Спробуйте ще раз");
    } finally {
      setSaving(false);
    }
  };

  if (!editing) {
    return (
      <div className="flex flex-wrap gap-3 text-sm">
        <button onClick={() => setEditing(true)} className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors">
          Редагувати мій відгук
        </button>
        <button onClick={remove} disabled={saving} className="px-4 py-2 rounded-xl text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-50">
          Видалити
        </button>
      </div>
    );
  }

  const shown = hover || rating;

  return (
    <form onSubmit={save} className="bg-zinc-900/50 border border-white/10 rounded-2xl p-5 space-y-4">
      <div>
        <p className="text-white font-semibold mb-2">{existing ? "Ваш відгук" : "Залишити відгук"}</p>
        <div className="flex items-center gap-3">
          <div className="flex" role="radiogroup" aria-label="Оцінка" onMouseLeave={() => setHover(0)}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={rating === n}
                aria-label={`${n} з 5`}
                onClick={() => setRating(n)}
                onMouseEnter={() => setHover(n)}
                className="p-0.5"
              >
                <svg className={`w-7 h-7 ${n <= shown ? "text-yellow-400 fill-current" : "text-zinc-600 fill-current"}`} viewBox="0 0 20 20">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
              </button>
            ))}
          </div>
          <span className="text-sm text-zinc-400">{LABELS[shown]}</span>
        </div>
      </div>
      <div>
        <label htmlFor="review-comment" className="block text-zinc-400 text-sm mb-2">Коментар (необов&apos;язково)</label>
        <textarea
          id="review-comment"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          maxLength={MAX}
          rows={4}
          placeholder="Що сподобалося, а що ні?"
          className="w-full bg-zinc-800 border border-white/10 focus:border-purple-500 rounded-xl px-4 py-3 text-white placeholder-zinc-500 focus:outline-none transition-colors resize-y"
        />
        <p className="text-xs text-zinc-500 text-right mt-1">{comment.length}/{MAX}</p>
      </div>
      <div className="flex gap-3">
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-semibold transition-all disabled:opacity-50"
        >
          {saving ? "Збереження..." : "Зберегти"}
        </button>
        {existing && (
          <button type="button" onClick={() => setEditing(false)} className="px-5 py-2.5 rounded-xl text-zinc-400 hover:text-white transition-colors">
            Скасувати
          </button>
        )}
      </div>
    </form>
  );
}
