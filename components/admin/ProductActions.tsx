"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { errorMessage, toast } from "@/lib/toast";

/** Кнопки товара в админке: редактировать, скрыть/показать, удалить. */
export default function ProductActions({
  productId,
  productName,
  isActive,
  showEdit = true,
  redirectAfterDelete,
}: {
  productId: string;
  productName: string;
  isActive: boolean;
  showEdit?: boolean;
  /** Куда перейти после удаления (на странице самого товара). */
  redirectAfterDelete?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const setActive = async (value: boolean) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/products/${productId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: value }),
      });
      if (!res.ok) {
        toast.error(await errorMessage(res, "Не вдалося змінити видимість"));
        return;
      }
      toast.success(value ? `«${productName}» знову в каталозі` : `«${productName}» приховано з каталогу`);
      router.refresh();
    } catch {
      toast.error("Помилка мережі");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!confirm(`Видалити «${productName}»? Його також буде прибрано з кошиків покупців.`)) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/products/${productId}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (res.status === 409 && data.canHide) {
        setBusy(false);
        if (isActive && confirm(`${data.message}\n\nПриховати «${productName}» з каталогу?`)) {
          await setActive(false);
        } else if (!isActive) {
          toast.error(data.message);
        }
        return;
      }
      if (!res.ok) {
        toast.error(data.message || "Не вдалося видалити товар");
        return;
      }
      toast.success(`«${productName}» видалено`);
      if (redirectAfterDelete) router.push(redirectAfterDelete);
      router.refresh();
    } catch {
      toast.error("Помилка мережі");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-center justify-end gap-4 whitespace-nowrap">
      {showEdit && (
        <Link href={`/admin/products/${productId}`} className="text-blue-400 hover:text-blue-300">
          Ред.
        </Link>
      )}
      <button
        onClick={() => setActive(!isActive)}
        disabled={busy}
        className="text-zinc-400 hover:text-white disabled:opacity-50"
      >
        {isActive ? "Приховати" : "Показати"}
      </button>
      <button onClick={remove} disabled={busy} className="text-red-400 hover:text-red-300 disabled:opacity-50">
        Видалити
      </button>
    </div>
  );
}
