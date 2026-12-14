import { Bone, LoadingLabel, ProductGridSkeleton } from "@/components/skeletons/Skeletons";

/** Общая заглушка: показывается, пока сервер готовит страницу, для которой нет своей loading.tsx. */
export default function Loading() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <LoadingLabel />
      <Bone className="h-4 w-40 mb-6" />
      <Bone className="h-10 w-72 mb-10" />
      <ProductGridSkeleton count={3} />
    </div>
  );
}
