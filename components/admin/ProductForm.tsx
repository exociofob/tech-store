"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "@/lib/toast";
import { PRODUCT_LIMITS } from "@/lib/productLimits";

export type ProductFormValues = {
  name: string;
  brand: string;
  category: string;
  price: string;
  description: string;
  /** Фото по порядку, первое — главное */
  images: string[];
  isActive: boolean;
  specifications: { name: string; value: string }[];
};

type Spec = { key: number; name: string; value: string };

const inputClass =
  "w-full bg-zinc-800 border rounded-xl px-4 py-2.5 text-white placeholder:text-zinc-500 focus:outline-none focus:border-purple-500";

function border(invalid: boolean) {
  return invalid ? "border-red-500" : "border-white/10";
}

export default function ProductForm({
  productId,
  initial,
  brands,
  categories,
  pickupPoints,
}: {
  /** Нет — создание нового товара. */
  productId?: string;
  initial: ProductFormValues;
  brands: string[];
  categories: string[];
  /** Пункты выдачи для начальных остатков (только при создании). */
  pickupPoints?: { id: string; name: string }[];
}) {
  const router = useRouter();
  const isNew = !productId;
  const nextKey = useRef(initial.specifications.length + 1);
  const fileInput = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(initial.name);
  const [brand, setBrand] = useState(initial.brand);
  const [category, setCategory] = useState(initial.category);
  const [price, setPrice] = useState(initial.price);
  const [description, setDescription] = useState(initial.description);
  const [images, setImages] = useState<string[]>(initial.images);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [isActive, setIsActive] = useState(initial.isActive);
  const [specs, setSpecs] = useState<Spec[]>(() =>
    (initial.specifications.length ? initial.specifications : [{ name: "", value: "" }]).map((s, i) => ({
      key: i,
      ...s,
    })),
  );
  const [stock, setStock] = useState<Record<string, string>>(() =>
    Object.fromEntries((pickupPoints ?? []).map((p) => [p.id, "0"])),
  );

  const [uploading, setUploading] = useState(0); // сколько файлов ещё загружается
  const [dragOver, setDragOver] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<{ field: string; message: string } | null>(null);

  const fieldError = (field: string) => (error?.field === field ? error.message : null);

  const uploadOne = async (file: File): Promise<string | null> => {
    if (file.size > PRODUCT_LIMITS.maxImageBytes) {
      setError({ field: "image", message: `«${file.name}» більший за 5 МБ` });
      return null;
    }
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/admin/uploads", { method: "POST", body: form });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError({ field: "image", message: `«${file.name}»: ${data.message || "не вдалося завантажити"}` });
        return null;
      }
      return data.url as string;
    } catch {
      setError({ field: "image", message: "Помилка мережі" });
      return null;
    }
  };

  /** Загружает файлы по очереди и добавляет в конец галереи в том же порядке. */
  const upload = async (fileList: FileList | null | undefined) => {
    const free = PRODUCT_LIMITS.maxImages - images.length;
    const files = Array.from(fileList ?? []).filter((f) => f.type.startsWith("image/") || f.type === "");
    if (files.length === 0) return;
    setError(null);
    if (free <= 0) {
      setError({ field: "image", message: `Не більше ${PRODUCT_LIMITS.maxImages} фото` });
      return;
    }
    const batch = files.slice(0, free);
    if (files.length > free) {
      setError({ field: "image", message: `Додано лише ${free} з ${files.length}: максимум ${PRODUCT_LIMITS.maxImages} фото` });
    }
    setUploading(batch.length);
    try {
      for (const file of batch) {
        const url = await uploadOne(file);
        if (url) setImages((list) => (list.includes(url) ? list : [...list, url]));
        setUploading((n) => n - 1);
      }
    } finally {
      setUploading(0);
      if (fileInput.current) fileInput.current.value = "";
    }
  };

  const moveImage = (from: number, to: number) =>
    setImages((list) => {
      if (to < 0 || to >= list.length || from === to) return list;
      const next = [...list];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });

  const removeImage = (url: string) => setImages((list) => list.filter((u) => u !== url));

  const updateSpec = (key: number, patch: Partial<Spec>) =>
    setSpecs((list) => list.map((s) => (s.key === key ? { ...s, ...patch } : s)));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uploading > 0) return;

    const stockNumbers: Record<string, number> = {};
    for (const [id, value] of Object.entries(stock)) {
      const n = Number(value || 0);
      if (!Number.isInteger(n) || n < 0 || n > PRODUCT_LIMITS.maxStock) {
        setError({ field: "stock", message: `Залишок — ціле число від 0 до ${PRODUCT_LIMITS.maxStock}` });
        return;
      }
      stockNumbers[id] = n;
    }

    setSaving(true);
    setError(null);
    try {
      const res = await fetch(isNew ? "/api/admin/products" : `/api/admin/products/${productId}`, {
        method: isNew ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          brand,
          category,
          price,
          description,
          images,
          isActive,
          specifications: specs.map(({ name, value }) => ({ name, value })),
          ...(isNew ? { stock: stockNumbers } : {}),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const field = data.field || "form";
        setError({ field, message: data.message || "Не вдалося зберегти" });
        // Кнопка внизу, а поле с ошибкой может быть вверху — показываем его
        requestAnimationFrame(() => {
          const el = document.querySelector<HTMLElement>(`[data-field="${field}"]`);
          el?.scrollIntoView({ behavior: "smooth", block: "center" });
          el?.querySelector<HTMLElement>("input, textarea")?.focus({ preventScroll: true });
        });
        return;
      }
      toast.success(isNew ? `Товар «${name.trim()}» створено` : "Зміни збережено");
      router.push("/admin/products");
      router.refresh();
    } catch {
      setError({ field: "form", message: "Помилка мережі" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-6" noValidate>
      <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-6">
        {/* Фото */}
        <section data-field="image" className="bg-zinc-900 border border-white/10 rounded-2xl p-6">
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <h2 className="text-white font-semibold">Фото</h2>
            <span className="text-xs text-zinc-500">
              {images.length} / {PRODUCT_LIMITS.maxImages}
            </span>
          </div>

          {images.length > 0 && (
            <ul className="grid grid-cols-3 gap-2 mb-3" aria-label="Фото товару, перше — головне">
              {images.map((url, i) => (
                <li
                  key={url}
                  draggable
                  onDragStart={(e) => {
                    setDragIndex(i);
                    e.dataTransfer.effectAllowed = "move";
                  }}
                  onDragOver={(e) => {
                    if (dragIndex === null) return; // файлы с компьютера обрабатывает зона ниже
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                  onDrop={(e) => {
                    if (dragIndex === null) return;
                    e.preventDefault();
                    e.stopPropagation();
                    moveImage(dragIndex, i);
                    setDragIndex(null);
                  }}
                  onDragEnd={() => setDragIndex(null)}
                  className={`group relative aspect-square rounded-lg overflow-hidden bg-zinc-200 cursor-grab active:cursor-grabbing ring-2 ${
                    i === 0 ? "ring-purple-500" : "ring-transparent"
                  } ${dragIndex === i ? "opacity-40" : ""}`}
                >
                  <Image src={url} alt={`Фото ${i + 1}`} fill sizes="100px" className="object-contain p-1.5 mix-blend-multiply pointer-events-none" />
                  {i === 0 && (
                    <span className="absolute left-1 top-1 rounded bg-purple-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                      Головне
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => removeImage(url)}
                    aria-label={`Прибрати фото ${i + 1}`}
                    className="absolute right-1 top-1 h-6 w-6 rounded-full bg-black/70 text-white text-xs opacity-100 sm:opacity-0 group-hover:opacity-100 focus:opacity-100 hover:bg-red-600"
                  >
                    ✕
                  </button>
                  <div className="absolute inset-x-1 bottom-1 flex justify-between opacity-100 sm:opacity-0 group-hover:opacity-100 focus-within:opacity-100">
                    <button
                      type="button"
                      onClick={() => moveImage(i, i - 1)}
                      disabled={i === 0}
                      aria-label={`Посунути фото ${i + 1} ліворуч`}
                      className="h-6 w-6 rounded-full bg-black/70 text-white text-xs disabled:invisible hover:bg-purple-600"
                    >
                      ←
                    </button>
                    {i > 0 && (
                      <button
                        type="button"
                        onClick={() => moveImage(i, 0)}
                        className="h-6 rounded-full bg-black/70 px-2 text-[10px] text-white hover:bg-purple-600"
                      >
                        Головне
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => moveImage(i, i + 1)}
                      disabled={i === images.length - 1}
                      aria-label={`Посунути фото ${i + 1} праворуч`}
                      className="h-6 w-6 rounded-full bg-black/70 text-white text-xs disabled:invisible hover:bg-purple-600"
                    >
                      →
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {images.length < PRODUCT_LIMITS.maxImages && (
            <div
              onDragOver={(e) => {
                if (dragIndex !== null) return;
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                if (dragIndex !== null) return;
                e.preventDefault();
                setDragOver(false);
                upload(e.dataTransfer.files);
              }}
              className={`relative rounded-xl border-2 border-dashed transition-colors ${
                images.length === 0 ? "aspect-square" : "h-28"
              } ${dragOver ? "border-purple-500 bg-purple-500/10" : "border-white/15 bg-white/[0.03]"}`}
            >
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                disabled={uploading > 0}
                className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-zinc-400 hover:text-white p-4 text-center disabled:cursor-wait"
              >
                {images.length === 0 && (
                  <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                )}
                <span className="text-sm">
                  {uploading > 0
                    ? `Завантаження... (${uploading})`
                    : images.length === 0
                      ? "Натисніть або перетягніть фото сюди"
                      : "+ Додати ще фото"}
                </span>
                <span className="text-xs text-zinc-500">JPG, PNG або WebP, до 5 МБ. Можна кілька одразу</span>
              </button>
            </div>
          )}
          <input
            ref={fileInput}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => upload(e.target.files)}
          />
          {images.length > 1 && (
            <p className="text-xs text-zinc-500 mt-2">Перше фото — головне: його видно в каталозі й кошику. Порядок можна змінити перетягуванням або стрілками.</p>
          )}
          {fieldError("image") && <p className="text-sm text-red-400 mt-2">{fieldError("image")}</p>}
        </section>

        {/* Основное */}
        <section className="bg-zinc-900 border border-white/10 rounded-2xl p-6 space-y-4">
          <h2 className="text-white font-semibold">Основне</h2>

          <label data-field="name" className="block">
            <span className="block text-sm text-zinc-400 mb-1">Назва *</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={PRODUCT_LIMITS.name}
              placeholder="Наприклад, iPhone 15 Pro 256GB"
              className={`${inputClass} ${border(!!fieldError("name"))}`}
            />
            {fieldError("name") && <span className="block text-sm text-red-400 mt-1">{fieldError("name")}</span>}
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            <label data-field="brand" className="block">
              <span className="block text-sm text-zinc-400 mb-1">Бренд *</span>
              <input
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                list="brand-options"
                maxLength={PRODUCT_LIMITS.brand}
                placeholder="Оберіть або введіть"
                className={`${inputClass} ${border(!!fieldError("brand"))}`}
              />
              <datalist id="brand-options">
                {brands.map((b) => (
                  <option key={b} value={b} />
                ))}
              </datalist>
              {fieldError("brand") && <span className="block text-sm text-red-400 mt-1">{fieldError("brand")}</span>}
            </label>

            <label data-field="category" className="block">
              <span className="block text-sm text-zinc-400 mb-1">Категорія *</span>
              <input
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                list="category-options"
                maxLength={PRODUCT_LIMITS.category}
                placeholder="Оберіть або введіть"
                className={`${inputClass} ${border(!!fieldError("category"))}`}
              />
              <datalist id="category-options">
                {categories.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
              {fieldError("category") && (
                <span className="block text-sm text-red-400 mt-1">{fieldError("category")}</span>
              )}
            </label>

            <label data-field="price" className="block">
              <span className="block text-sm text-zinc-400 mb-1">Ціна, ₴ *</span>
              <input
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                inputMode="decimal"
                placeholder="41999"
                className={`${inputClass} ${border(!!fieldError("price"))}`}
              />
              {fieldError("price") && <span className="block text-sm text-red-400 mt-1">{fieldError("price")}</span>}
            </label>
          </div>
          <p className="text-xs text-zinc-500 -mt-2">
            Якщо бренду чи категорії ще немає, вони створяться автоматично.
          </p>

          <label data-field="description" className="block">
            <span className="block text-sm text-zinc-400 mb-1">Опис</span>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={PRODUCT_LIMITS.description}
              rows={6}
              placeholder="Що це за товар, чим він хороший, що в комплекті"
              className={`${inputClass} ${border(!!fieldError("description"))} resize-y`}
            />
            <span className="flex justify-between text-xs mt-1">
              <span className="text-red-400">{fieldError("description")}</span>
              <span className="text-zinc-500">
                {description.length} / {PRODUCT_LIMITS.description}
              </span>
            </span>
          </label>

          <label className="flex items-center gap-3 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="w-4 h-4 accent-purple-600"
            />
            <span className="text-white text-sm">Показувати в каталозі</span>
          </label>
        </section>
      </div>

      {/* Характеристики */}
      <section data-field="specifications" className="bg-zinc-900 border border-white/10 rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-white font-semibold">Характеристики</h2>
          <button
            type="button"
            onClick={() => setSpecs((list) => [...list, { key: nextKey.current++, name: "", value: "" }])}
            disabled={specs.length >= PRODUCT_LIMITS.specs}
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-sm disabled:opacity-50"
          >
            + Додати
          </button>
        </div>
        <div className="space-y-2">
          {specs.map((spec) => (
            <div key={spec.key} className="flex flex-col sm:flex-row gap-2">
              <input
                value={spec.name}
                onChange={(e) => updateSpec(spec.key, { name: e.target.value })}
                maxLength={PRODUCT_LIMITS.specName}
                placeholder="Назва (напр. Екран)"
                aria-label="Назва характеристики"
                className={`${inputClass} border-white/10 sm:w-1/3`}
              />
              <div className="flex gap-2 flex-1">
                <input
                  value={spec.value}
                  onChange={(e) => updateSpec(spec.key, { value: e.target.value })}
                  maxLength={PRODUCT_LIMITS.specValue}
                  placeholder={'Значення (напр. 6.1" OLED)'}
                  aria-label="Значення характеристики"
                  className={`${inputClass} border-white/10`}
                />
                <button
                  type="button"
                  onClick={() => setSpecs((list) => list.filter((s) => s.key !== spec.key))}
                  aria-label="Видалити характеристику"
                  className="px-3 rounded-xl text-zinc-500 hover:text-red-400 hover:bg-red-500/10"
                >
                  ✕
                </button>
              </div>
            </div>
          ))}
          {specs.length === 0 && <p className="text-sm text-zinc-500">Характеристик немає.</p>}
        </div>
        {fieldError("specifications") && (
          <p className="text-sm text-red-400 mt-2">{fieldError("specifications")}</p>
        )}
      </section>

      {/* Начальные остатки — только для нового товара */}
      {isNew && pickupPoints && pickupPoints.length > 0 && (
        <section data-field="stock" className="bg-zinc-900 border border-white/10 rounded-2xl p-6">
          <h2 className="text-white font-semibold mb-1">Залишки</h2>
          <p className="text-zinc-500 text-sm mb-4">Скільки штук є в кожному пункті видачі. Потім їх можна змінити.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {pickupPoints.map((p) => (
              <label key={p.id} className="flex items-center justify-between gap-3 bg-white/[0.03] rounded-xl px-4 py-2">
                <span className="text-zinc-300 text-sm">{p.name}</span>
                <span className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={PRODUCT_LIMITS.maxStock}
                    step={1}
                    value={stock[p.id] ?? "0"}
                    onChange={(e) => setStock((s) => ({ ...s, [p.id]: e.target.value }))}
                    className={`w-24 bg-zinc-800 border rounded-lg px-3 py-1.5 text-sm text-white ${border(!!fieldError("stock"))} focus:outline-none focus:border-purple-500`}
                  />
                  <span className="text-zinc-500 text-sm">шт.</span>
                </span>
              </label>
            ))}
          </div>
          {fieldError("stock") && <p className="text-sm text-red-400 mt-2">{fieldError("stock")}</p>}
        </section>
      )}

      {error?.field === "form" && (
        <p data-field="form" className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3">
          {error.message}
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={saving || uploading > 0}
          className="px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white font-semibold rounded-xl transition-colors shadow-lg shadow-purple-500/20 disabled:opacity-50"
        >
          {saving ? "Збереження..." : isNew ? "Створити товар" : "Зберегти зміни"}
        </button>
        <Link href="/admin/products" className="px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white">
          Скасувати
        </Link>
      </div>
    </form>
  );
}
