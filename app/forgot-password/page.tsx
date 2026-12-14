"use client";

import { useState } from "react";
import Link from "next/link";
import { isValidEmail, normalizeEmail } from "@/lib/registration";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!isValidEmail(normalizeEmail(email))) {
      setError("Вкажіть коректний email");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (res.ok) {
        setSent(true);
      } else {
        const data = await res.json().catch(() => ({}));
        setError(data.message || "Не вдалося надіслати лист. Спробуйте ще раз");
      }
    } catch {
      setError("Помилка мережі. Спробуйте ще раз");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-6 bg-zinc-900 border border-white/10 p-8 rounded-3xl shadow-2xl">
        <h1 className="mt-2 text-center text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-600">
          Відновлення пароля
        </h1>

        {sent ? (
          <div className="space-y-6 text-center">
            <p className="text-zinc-300" role="status">
              Якщо акаунт з email <span className="text-white font-semibold">{normalizeEmail(email)}</span> існує, ми
              надіслали на нього лист із посиланням. Посилання діє 1 годину.
            </p>
            <p className="text-zinc-500 text-sm">Не бачите листа? Перевірте папку «Спам» або спробуйте ще раз за хвилину.</p>
            <div className="flex flex-col gap-3">
              <button
                onClick={() => setSent(false)}
                className="w-full py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-semibold transition-colors"
              >
                Надіслати ще раз
              </button>
              <Link href="/login" className="text-sm font-medium text-purple-400 hover:text-purple-300">
                ← Повернутися до входу
              </Link>
            </div>
          </div>
        ) : (
          <form className="space-y-6" onSubmit={handleSubmit} noValidate>
            <p className="text-zinc-400 text-sm text-center">
              Вкажіть email, з яким ви реєструвалися. Ми надішлемо посилання для створення нового пароля.
            </p>
            <div>
              <label htmlFor="email" className="sr-only">Email</label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                autoFocus
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError("");
                }}
                aria-invalid={!!error}
                className={`appearance-none relative block w-full px-4 py-3 border bg-zinc-800 placeholder-zinc-500 text-white rounded-xl focus:outline-none transition-colors sm:text-sm ${
                  error ? "border-red-500/60 focus:border-red-500" : "border-white/10 focus:border-purple-500"
                }`}
                placeholder="Email адреса"
              />
              {error && <p className="text-red-400 text-sm mt-1">{error}</p>}
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center py-3 px-4 text-sm font-bold rounded-xl text-white bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 shadow-lg shadow-purple-500/25 active:scale-[0.98] transition-all disabled:opacity-50"
            >
              {loading ? "Надсилаємо..." : "Надіслати посилання"}
            </button>
            <div className="text-center text-sm">
              <Link href="/login" className="font-medium text-purple-400 hover:text-purple-300">
                ← Повернутися до входу
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
