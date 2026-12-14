"use client";

import { useEffect } from "react";
import Link from "next/link";

/** Ошибка при отрисовке страницы: показываем в дизайне сайта и даём повторить. */
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="max-w-2xl mx-auto px-4 py-20 text-center" role="alert">
      <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-red-500/10 text-red-400">
        <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 9v3.75m0 3.75h.008M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
        </svg>
      </div>
      <h1 className="text-3xl font-black text-white mb-3">Щось пішло не так</h1>
      <p className="text-zinc-400 mb-8">
        Не вдалося завантажити сторінку. Спробуйте ще раз — зазвичай це допомагає. Якщо помилка повторюється, напишіть
        нам або зателефонуйте.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="px-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-semibold"
        >
          Спробувати ще раз
        </button>
        <Link href="/" className="px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors">
          На головну
        </Link>
      </div>
      {error.digest && <p className="text-xs text-zinc-600 mt-8">Код помилки: {error.digest}</p>}
    </div>
  );
}
