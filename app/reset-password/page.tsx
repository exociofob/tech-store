"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { toast } from "@/lib/toast";
import { PASSWORD_MIN_LENGTH, passwordError } from "@/lib/registration";

const inputClass = (hasError: boolean) =>
  `appearance-none relative block w-full px-4 py-3 border bg-zinc-800 placeholder-zinc-500 text-white rounded-xl focus:outline-none transition-colors sm:text-sm ${
    hasError ? "border-red-500/60 focus:border-red-500" : "border-white/10 focus:border-purple-500"
  }`;

function ResetPasswordForm() {
  const router = useRouter();
  const token = useSearchParams().get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});
  const [linkError, setLinkError] = useState(token ? "" : "Посилання неповне. Відкрийте його з листа ще раз");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const pwError = passwordError(password);
    if (pwError) return setErrors({ password: pwError });
    if (password !== confirm) return setErrors({ confirm: "Паролі не співпадають" });
    setErrors({});

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.field === "password") setErrors({ password: data.message });
        else setLinkError(data.message || "Не вдалося змінити пароль");
        setLoading(false);
        return;
      }

      // Пароль сменён — сразу входим с новым паролем
      const login = await signIn("credentials", { email: data.email, password, redirect: false });
      if (login?.error) {
        toast.success("Пароль змінено. Увійдіть з новим паролем");
        router.push("/login");
        return;
      }
      toast.success("Пароль змінено");
      router.push("/profile");
      router.refresh();
    } catch {
      toast.error("Помилка мережі. Спробуйте ще раз");
      setLoading(false);
    }
  };

  if (linkError) {
    return (
      <div className="space-y-6 text-center">
        <p className="text-amber-300" role="alert">{linkError}</p>
        <Link
          href="/forgot-password"
          className="inline-block w-full py-3 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white text-sm font-bold transition-all"
        >
          Отримати нове посилання
        </Link>
      </div>
    );
  }

  return (
    <form className="space-y-5" onSubmit={handleSubmit} noValidate>
      <p className="text-zinc-400 text-sm text-center">Придумайте новий пароль: щонайменше {PASSWORD_MIN_LENGTH} символів.</p>
      <div>
        <label htmlFor="password" className="block text-zinc-400 text-sm mb-2">Новий пароль</label>
        <input
          id="password"
          type="password"
          autoComplete="new-password"
          autoFocus
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          aria-invalid={!!errors.password}
          className={inputClass(!!errors.password)}
        />
        {errors.password && <p className="text-red-400 text-sm mt-1">{errors.password}</p>}
      </div>
      <div>
        <label htmlFor="confirm" className="block text-zinc-400 text-sm mb-2">Повторіть пароль</label>
        <input
          id="confirm"
          type="password"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          aria-invalid={!!errors.confirm}
          className={inputClass(!!errors.confirm)}
        />
        {errors.confirm && <p className="text-red-400 text-sm mt-1">{errors.confirm}</p>}
      </div>
      <button
        type="submit"
        disabled={loading}
        className="w-full flex justify-center py-3 px-4 text-sm font-bold rounded-xl text-white bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 shadow-lg shadow-purple-500/25 active:scale-[0.98] transition-all disabled:opacity-50"
      >
        {loading ? "Зберігаємо..." : "Зберегти пароль"}
      </button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-6 bg-zinc-900 border border-white/10 p-8 rounded-3xl shadow-2xl">
        <h1 className="mt-2 text-center text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-600">
          Новий пароль
        </h1>
        <Suspense fallback={<div className="h-48" />}>
          <ResetPasswordForm />
        </Suspense>
      </div>
    </div>
  );
}
