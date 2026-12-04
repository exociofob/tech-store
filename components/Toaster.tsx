"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { TOAST_EVENT, type ToastDetail } from "@/lib/toast";

type Item = ToastDetail & { id: number };

const DURATION_MS = 4000;
const MAX_VISIBLE = 3;

const STYLES: Record<ToastDetail["kind"], { box: string; icon: string; path: string }> = {
  success: {
    box: "border-green-500/30",
    icon: "text-green-400",
    path: "M5 13l4 4L19 7",
  },
  error: {
    box: "border-red-500/30",
    icon: "text-red-400",
    path: "M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z",
  },
  info: {
    box: "border-blue-500/30",
    icon: "text-blue-400",
    path: "M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
  },
};

export default function Toaster() {
  const [items, setItems] = useState<Item[]>([]);
  const nextId = useRef(1);

  const dismiss = (id: number) => setItems((list) => list.filter((t) => t.id !== id));

  useEffect(() => {
    const onToast = (e: Event) => {
      const detail = (e as CustomEvent<ToastDetail>).detail;
      const id = nextId.current++;
      setItems((list) => [...list, { ...detail, id }].slice(-MAX_VISIBLE));
      window.setTimeout(() => dismiss(id), DURATION_MS);
    };
    window.addEventListener(TOAST_EVENT, onToast);
    return () => window.removeEventListener(TOAST_EVENT, onToast);
  }, []);

  return (
    <div
      aria-live="polite"
      className="fixed z-[100] bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 flex flex-col gap-2 sm:w-96 pointer-events-none"
    >
      {items.map((t) => {
        const s = STYLES[t.kind];
        return (
          <div
            key={t.id}
            role={t.kind === "error" ? "alert" : "status"}
            className={`toast-in pointer-events-auto flex items-start gap-3 rounded-2xl border ${s.box} bg-zinc-900/95 backdrop-blur px-4 py-3 shadow-2xl shadow-black/40`}
          >
            <svg className={`w-5 h-5 mt-0.5 flex-shrink-0 ${s.icon}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={s.path} />
            </svg>
            <div className="flex-1 text-sm text-white">
              <p>{t.message}</p>
              {t.action && (
                <Link
                  href={t.action.href}
                  onClick={() => dismiss(t.id)}
                  className="mt-1 inline-block font-semibold text-purple-300 hover:text-purple-200"
                >
                  {t.action.label} →
                </Link>
              )}
            </div>
            <button
              onClick={() => dismiss(t.id)}
              aria-label="Закрити"
              className="text-zinc-500 hover:text-white transition-colors -mr-1 p-1"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        );
      })}
    </div>
  );
}
