"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { toast } from "@/lib/toast";
import { safeCallbackUrl } from "@/lib/safeRedirect";
import { PASSWORD_MIN_LENGTH, validateRegistration, type RegistrationField } from "@/lib/registration";

type Field = RegistrationField | "confirmPassword";

const inputBase =
  "appearance-none relative block w-full px-4 py-3 border bg-zinc-800 placeholder-zinc-500 text-white rounded-xl focus:outline-none focus:ring-purple-500 transition-colors";

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = safeCallbackUrl(searchParams.get("callbackUrl"));
  const [formData, setFormData] = useState({ name: "", email: "", password: "", confirmPassword: "", phone: "" });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);

  const update = (field: Field, value: string) => {
    setFormData((d) => ({ ...d, [field]: value }));
    if (errors[field]) setErrors((e) => ({ ...e, [field]: undefined }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    const check = validateRegistration(formData);
    if (!check.ok) {
      setErrors({ [check.field]: check.message });
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      setErrors({ confirmPassword: "Паролі не співпадають" });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          password: formData.password,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        if (data.field) setErrors({ [data.field as Field]: data.message });
        else setFormError(data.message || "Помилка при реєстрації");
        setLoading(false);
        return;
      }

      // Сразу входим тем же email и паролем, без повторного ввода на /login
      const login = await signIn("credentials", {
        email: check.data.email,
        password: formData.password,
        redirect: false,
      });

      if (login?.error) {
        toast.success("Акаунт створено. Увійдіть, щоб продовжити");
        router.push(callbackUrl === "/" ? "/login" : `/login?callbackUrl=${encodeURIComponent(callbackUrl)}`);
        return;
      }

      toast.success(`Вітаємо, ${check.data.name}! Акаунт створено`);
      router.push(callbackUrl);
      router.refresh();
    } catch {
      setFormError("Не вдалося зв’язатися з сервером");
      setLoading(false);
    }
  };

  const field = (name: Field) => ({
    "aria-invalid": !!errors[name],
    className: `${inputBase} ${errors[name] ? "border-red-500/60 focus:border-red-500" : "border-white/10 focus:border-purple-500"}`,
  });
  const hint = (name: Field) => errors[name] && <p className="text-red-400 text-sm mt-1">{errors[name]}</p>;

  const loginHref = callbackUrl === "/" ? "/login" : `/login?callbackUrl=${encodeURIComponent(callbackUrl)}`;

  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8 bg-zinc-900 border border-white/10 p-8 rounded-3xl shadow-2xl">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-600">
            Реєстрація
          </h2>
        </div>
        <form className="mt-8 space-y-6" onSubmit={handleSubmit} noValidate>
          {formError && <div className="text-red-500 text-sm text-center">{formError}</div>}
          <div className="space-y-4">
            <div>
              <input
                type="text"
                autoComplete="name"
                maxLength={100}
                value={formData.name}
                onChange={(e) => update("name", e.target.value)}
                placeholder="Ваше ім'я"
                {...field("name")}
              />
              {hint("name")}
            </div>
            <div>
              <input
                type="email"
                autoComplete="email"
                value={formData.email}
                onChange={(e) => update("email", e.target.value)}
                placeholder="Email адреса"
                {...field("email")}
              />
              {hint("email")}
            </div>
            <div>
              <input
                type="tel"
                autoComplete="tel"
                inputMode="tel"
                value={formData.phone}
                onChange={(e) => update("phone", e.target.value)}
                placeholder="Телефон, +380… (необов'язково)"
                {...field("phone")}
              />
              {hint("phone")}
            </div>
            <div>
              <input
                type="password"
                autoComplete="new-password"
                value={formData.password}
                onChange={(e) => update("password", e.target.value)}
                placeholder={`Пароль (від ${PASSWORD_MIN_LENGTH} символів)`}
                {...field("password")}
              />
              {hint("password")}
            </div>
            <div>
              <input
                type="password"
                autoComplete="new-password"
                value={formData.confirmPassword}
                onChange={(e) => update("confirmPassword", e.target.value)}
                placeholder="Підтвердіть пароль"
                {...field("confirmPassword")}
              />
              {hint("confirmPassword")}
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={loading}
              className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-bold rounded-xl text-white bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 focus:outline-none shadow-lg shadow-purple-500/25 active:scale-[0.98] transition-all disabled:opacity-60"
            >
              {loading ? "Реєстрація..." : "Зареєструватися"}
            </button>
          </div>

          <div className="text-center text-sm text-zinc-400">
            Вже є акаунт?{" "}
            <Link href={loginHref} className="font-medium text-purple-400 hover:text-purple-300">
              Увійти
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <RegisterForm />
    </Suspense>
  );
}
