import { Bone, LoadingLabel, ProductGridSkeleton } from "@/components/skeletons/Skeletons";

export default function CatalogLoading() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-10">
      <LoadingLabel text="Завантаження каталогу..." />
      <Bone className="h-4 w-32 mb-3" />
      <Bone className="h-10 w-64 mb-8" />
      <div className="flex flex-col lg:flex-row gap-8">
        <div className="hidden lg:block w-64 flex-shrink-0 space-y-4 bg-white/[0.02] border border-white/10 rounded-2xl p-6">
          <Bone className="h-6 w-24 mb-2" />
          {Array.from({ length: 8 }, (_, i) => (
            <Bone key={i} className="h-4 w-full" />
          ))}
        </div>
        <div className="flex-grow min-w-0">
          <div className="flex items-center justify-between gap-3 mb-6">
            <Bone className="h-8 w-40" />
            <Bone className="h-9 w-36 rounded-full" />
          </div>
          <ProductGridSkeleton />
        </div>
      </div>
    </div>
  );
}
