"use client";

import { useState } from "react";

export default function InventoryQuantityInput({
  inventoryId,
  initialQuantity,
}: {
  inventoryId: string;
  initialQuantity: number;
}) {
  const [saved, setSaved] = useState(initialQuantity);
  const [value, setValue] = useState(String(initialQuantity));
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  const parsed = Number(value);
  const valid = value.trim() !== "" && Number.isInteger(parsed) && parsed >= 0 && parsed <= 100000;
  const dirty = valid && parsed !== saved;

  const save = async () => {
    if (!dirty) return;
    setState("saving");
    setError(null);
    try {
      const res = await fetch(`/api/admin/inventory/${inventoryId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quantity: parsed }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setState("error");
        setError(data.message || "Не вдалося зберегти");
        return;
      }
      setSaved(parsed);
      setState("saved");
    } catch {
      setState("error");
      setError("Помилка мережі");
    }
  };

  const color =
    saved > 10 ? "text-green-400" : saved > 0 ? "text-yellow-400" : "text-red-400";

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2">
        <input
          type="number"
          min={0}
          max={100000}
          step={1}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setState("idle");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") save();
            if (e.key === "Escape") setValue(String(saved));
          }}
          aria-label="Залишок"
          className={`w-24 bg-zinc-800 border rounded-lg px-3 py-1.5 text-sm font-bold ${color} ${
            valid ? "border-white/10" : "border-red-500"
          } focus:outline-none focus:border-purple-500`}
        />
        <span className="text-zinc-500 text-sm">шт.</span>
        {dirty && (
          <button
            onClick={save}
            disabled={state === "saving"}
            className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold disabled:opacity-50"
          >
            {state === "saving" ? "..." : "Зберегти"}
          </button>
        )}
        {state === "saved" && !dirty && <span className="text-xs text-green-400">✓</span>}
      </div>
      {error && <span className="text-xs text-red-400">{error}</span>}
    </div>
  );
}
