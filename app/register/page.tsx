"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function RegisterPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({ name: "", email: "", password: "", confirmPassword: "", phone: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    if (formData.password !== formData.confirmPassword) {
      setError("Паролі не співпадають");
      setLoading(false);
      return;
    }

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (res.ok) {
        alert("Реєстрація успішна! Тепер ви можете увійти.");
        router.push("/login");
      } else {
        const data = await res.json();
        setError(data.message || "Помилка при реєстрації");
      }
    } catch (err) {
      setError("Внутрішня помилка сервера");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8 bg-zinc-900 border border-white/10 p-8 rounded-3xl shadow-2xl">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-600">
            Реєстрація
          </h2>
        </div>
        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          {error && <div className="text-red-500 text-sm text-center">{error}</div>}
          <div className="rounded-md shadow-sm space-y-4">
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="appearance-none relative block w-full px-4 py-3 border border-white/10 bg-zinc-800 placeholder-zinc-500 text-white rounded-xl focus:outline-none focus:ring-purple-500 focus:border-purple-500 transition-colors"
              placeholder="Ваше ім'я"
            />
            <input
              type="email"
              required
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="appearance-none relative block w-full px-4 py-3 border border-white/10 bg-zinc-800 placeholder-zinc-500 text-white rounded-xl focus:outline-none focus:ring-purple-500 focus:border-purple-500 transition-colors"
              placeholder="Email адреса"
            />
            <input
              type="tel"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              className="appearance-none relative block w-full px-4 py-3 border border-white/10 bg-zinc-800 placeholder-zinc-500 text-white rounded-xl focus:outline-none focus:ring-purple-500 focus:border-purple-500 transition-colors"
              placeholder="Номер телефону (необов'язково)"
            />
            <input
              type="password"
              required
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              className="appearance-none relative block w-full px-4 py-3 border border-white/10 bg-zinc-800 placeholder-zinc-500 text-white rounded-xl focus:outline-none focus:ring-purple-500 focus:border-purple-500 transition-colors"
              placeholder="Пароль"
            />
            <input
              type="password"
              required
              value={formData.confirmPassword}
              onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
              className="appearance-none relative block w-full px-4 py-3 border border-white/10 bg-zinc-800 placeholder-zinc-500 text-white rounded-xl focus:outline-none focus:ring-purple-500 focus:border-purple-500 transition-colors"
              placeholder="Підтвердіть пароль"
            />
          </div>

          <div>
            <button
              type="submit"
              disabled={loading}
              className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-bold rounded-xl text-white bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 focus:outline-none shadow-lg shadow-purple-500/25 active:scale-[0.98] transition-all"
            >
              {loading ? "Реєстрація..." : "Зареєструватися"}
            </button>
          </div>
          
          <div className="text-center text-sm text-zinc-400">
            Вже є акаунт?{" "}
            <Link href="/login" className="font-medium text-purple-400 hover:text-purple-300">
              Увійти
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
