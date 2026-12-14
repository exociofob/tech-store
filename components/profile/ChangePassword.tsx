"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { toast } from "@/lib/toast";
import { PASSWORD_MIN_LENGTH, passwordError } from "@/lib/registration";

type Errors = { currentPassword?: string; newPassword?: string; confirm?: string };

const inputClass = (hasError: boolean) =>
  `w-full bg-zinc-800 border rounded-xl px-4 py-2.5 text-white placeholder-zinc-500 focus:outline-none transition-colors ${
    hasError ? "border-red-500/60 focus:border-red-500" : "border-white/10 focus:border-purple-500"
  }`;

/** Смена пароля. После смены другие сессии завершаются, а здесь входим заново с новым паролем. */
export default function ChangePassword() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [currentPassword, setCurrent] = useState("");
  const [newPassword, setNew] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);

  const reset = () => {
    setCurrent("");
    setNew("");
    setConfirm("");
    setErrors({});
    setOpen(false);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword) return setErrors({ currentPassword: "Вкажіть поточний пароль" });
    const pwError = passwordError(newPassword);
    if (pwError) return setErrors({ newPassword: pwError });
    if (newPassword !== confirm) return setErrors({ confirm: "Паролі не співпадають" });
    setErrors({});

    setSaving(true);
    try {
      const res = await fetch("/api/profile/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.field === "currentPassword" || data.field === "newPassword") setErrors({ [data.field]: data.message });
        else toast.error(data.message || "Не вдалося змінити пароль");
        return;
      }

      // Старая сессия перестанет действовать — сразу входим с новым паролем
      const login = await signIn("credentials", { email: data.email, password: newPassword, redirect: false });
      reset();
      if (login?.error) {
        toast.success("Пароль змінено. Увійдіть з новим паролем");
        router.push("/login?callbackUrl=/profile");
        return;
      }
      toast.success("Пароль змінено. На інших пристроях потрібно буде увійти знову");
      router.refresh();
    } catch {
      toast.error("Помилка мережі. Спробуйте ще раз");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="bg-zinc-900 border border-white/10 rounded-2xl p-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">Пароль</h2>
          {!open && <p className="text-zinc-500 text-sm mt-1">Після зміни на інших пристроях потрібно буде увійти знову.</p>}
        </div>
        {!open && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm transition-colors whitespace-nowrap"
          >
            Змінити пароль
          </button>
        )}
      </div>

      {open && (
        <form onSubmit={submit} noValidate className="mt-4 space-y-4">
          <div>
            <label htmlFor="currentPassword" className="block text-zinc-400 text-sm mb-2">Поточний пароль</label>
            <input
              id="currentPassword"
              type="password"
              autoComplete="current-password"
              autoFocus
              value={currentPassword}
              onChange={(e) => setCurrent(e.target.value)}
              aria-invalid={!!errors.currentPassword}
              className={inputClass(!!errors.currentPassword)}
            />
            {errors.currentPassword && <p className="text-red-400 text-sm mt-1">{errors.currentPassword}</p>}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="newPassword" className="block text-zinc-400 text-sm mb-2">Новий пароль</label>
              <input
                id="newPassword"
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNew(e.target.value)}
                placeholder={`Щонайменше ${PASSWORD_MIN_LENGTH} символів`}
                aria-invalid={!!errors.newPassword}
                className={inputClass(!!errors.newPassword)}
              />
              {errors.newPassword && <p className="text-red-400 text-sm mt-1">{errors.newPassword}</p>}
            </div>
            <div>
              <label htmlFor="confirmPassword" className="block text-zinc-400 text-sm mb-2">Повторіть новий пароль</label>
              <input
                id="confirmPassword"
                type="password"
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                aria-invalid={!!errors.confirm}
                className={inputClass(!!errors.confirm)}
              />
              {errors.confirm && <p className="text-red-400 text-sm mt-1">{errors.confirm}</p>}
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-sm transition-colors disabled:opacity-50"
            >
              {saving ? "Зберігаємо..." : "Зберегти пароль"}
            </button>
            <button
              type="button"
              onClick={reset}
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm transition-colors"
            >
              Скасувати
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
