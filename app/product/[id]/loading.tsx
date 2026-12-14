import { Bone, LoadingLabel } from "@/components/skeletons/Skeletons";

export default function ProductLoading() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <LoadingLabel text="Завантаження товару..." />
      <Bone className="h-4 w-64 mb-8" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        <div>
          <div className="aspect-square rounded-3xl animate-pulse bg-white/[0.06]" aria-hidden="true" />
          <div className="flex gap-3 mt-4">
            {Array.from({ length: 4 }, (_, i) => (
              <Bone key={i} className="h-20 w-20 rounded-xl" />
            ))}
          </div>
        </div>
        <div className="space-y-4">
          <Bone className="h-4 w-24" />
          <Bone className="h-10 w-4/5" />
          <Bone className="h-5 w-40" />
          <div className="space-y-2 pt-4">
            <Bone className="h-5 w-full" />
            <Bone className="h-5 w-full" />
            <Bone className="h-5 w-2/3" />
          </div>
          <Bone className="h-14 w-56 mt-6" />
          <div className="flex gap-4 pt-2">
            <Bone className="h-12 w-48 rounded-xl" />
            <Bone className="h-12 w-12 rounded-xl" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-10">
            {Array.from({ length: 6 }, (_, i) => (
              <Bone key={i} className="h-16 w-full rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
