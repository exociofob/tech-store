/** Заглушки на время загрузки страниц (loading.tsx). Повторяют размеры настоящих блоков, чтобы страница не прыгала. */

export function Bone({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-white/[0.06] ${className}`} aria-hidden="true" />;
}

export function ProductCardSkeleton() {
  return (
    <div className="flex flex-col bg-white/[0.03] border border-white/10 rounded-2xl overflow-hidden" aria-hidden="true">
      <div className="h-64 w-full animate-pulse bg-white/[0.06]" />
      <div className="p-6 space-y-3">
        <Bone className="h-4 w-20" />
        <Bone className="h-6 w-3/4" />
        <Bone className="h-4 w-full" />
        <Bone className="h-4 w-2/3" />
        <div className="flex items-center justify-between pt-4">
          <Bone className="h-8 w-28" />
          <Bone className="h-10 w-10 rounded-xl" />
        </div>
      </div>
    </div>
  );
}

export function ProductGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
      {Array.from({ length: count }, (_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
}

/** Подпись для скринридеров: заглушки сами по себе скрыты. */
export function LoadingLabel({ text = "Завантаження..." }: { text?: string }) {
  return (
    <p role="status" className="sr-only">
      {text}
    </p>
  );
}
