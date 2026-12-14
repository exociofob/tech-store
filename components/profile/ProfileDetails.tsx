"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { toast } from "@/lib/toast";
import { formatUaPhone, normalizeUaPhone } from "@/lib/phone";
import { validateProfile } from "@/lib/registration";

const inputClass = (hasError: boolean) =>
  `w-full bg-zinc-800 border rounded-xl px-4 py-2.5 text-white placeholder-zinc-500 focus:outline-none transition-colors ${
    hasError ? "border-red-500/60 focus:border-red-500" : "border-white/10 focus:border-purple-500"
  }`;

/** «Мої дані»: просмотр и редактирование имени и телефона. Email не меняется — по нему вход. */
export default function ProfileDetails({
  name: initialName,
  email,
  phone: initialPhone,
  createdAt,
}: {
  name: string;
  email: string;
  phone: string | null;
  createdAt: string;
}) {
  const router = useRouter();
  const { update } = useSession();
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState({ name: initialName, phone: initialPhone });
  const [name, setName] = useState(initialName);
  const [phone, setPhone] = useState(initialPhone ? formatUaPhone(initialPhone) : "");
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});
  const [saving, setSaving] = useState(false);

  const cancel = () => {
    setName(saved.name);
    setPhone(saved.phone ? formatUaPhone(saved.phone) : "");
    setErrors({});
    setEditing(false);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateProfile({ name, phone });
    if (!check.ok) return setErrors({ [check.field]: check.message });
    setErrors({});

    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.field === "name" || data.field === "phone") setErrors({ [data.field]: data.message });
        else toast.error(data.message || "Не вдалося зберегти");
        return;
      }
      setSaved({ name: data.name, phone: data.phone });
      setName(data.name);
      setPhone(data.phone ? formatUaPhone(data.phone) : "");
      setEditing(false);
      toast.success("Дані збережено");
      await update(); // имя в шапке берётся из сессии
      router.refresh();
    } catch {
      toast.error("Помилка мережі. Спробуйте ще раз");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="bg-zinc-900 border border-white/10 rounded-2xl p-6">
      <div className="flex items-center justify-between gap-4 mb-4">
        <h2 className="text-xl font-bold text-white">Мої дані</h2>
        {!editing && (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm transition-colors"
          >
            Редагувати
          </button>
        )}
      </div>

      {editing ? (
        <form onSubmit={submit} noValidate className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="profileName" className="block text-zinc-400 text-sm mb-2">Ім&apos;я та прізвище</label>
              <input
                id="profileName"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                autoFocus
                maxLength={100}
                aria-invalid={!!errors.name}
                className={inputClass(!!errors.name)}
              />
              {errors.name && <p className="text-red-400 text-sm mt-1">{errors.name}</p>}
            </div>
            <div>
              <label htmlFor="profilePhone" className="block text-zinc-400 text-sm mb-2">Телефон</label>
              <input
                id="profilePhone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                onBlur={() =>
                  phone.trim() && !normalizeUaPhone(phone) && setErrors((er) => ({ ...er, phone: "Формат: +380 XX XXX XX XX" }))
                }
                onFocus={() => setErrors((er) => ({ ...er, phone: undefined }))}
                placeholder="+380 67 123 45 67"
                autoComplete="tel"
                inputMode="tel"
                aria-invalid={!!errors.phone}
                className={inputClass(!!errors.phone)}
              />
              {errors.phone && <p className="text-red-400 text-sm mt-1">{errors.phone}</p>}
            </div>
          </div>
          <p className="text-zinc-500 text-sm">
            Email: <span className="text-zinc-300">{email}</span> — за ним ви входите, його змінити не можна.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-sm transition-colors disabled:opacity-50"
            >
              {saving ? "Збереження..." : "Зберегти"}
            </button>
            <button
              type="button"
              onClick={cancel}
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm transition-colors"
            >
              Скасувати
            </button>
          </div>
        </form>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-zinc-400">
          <p><span className="font-semibold text-white">Ім&apos;я:</span> {saved.name}</p>
          <p><span className="font-semibold text-white">Email:</span> {email}</p>
          <p><span className="font-semibold text-white">Телефон:</span> {saved.phone ? formatUaPhone(saved.phone) : "Не вказано"}</p>
          <p><span className="font-semibold text-white">Дата реєстрації:</span> {createdAt}</p>
        </div>
      )}
    </section>
  );
}
