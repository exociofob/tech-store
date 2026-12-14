import { Bone, LoadingLabel } from "@/components/skeletons/Skeletons";

export default function ProfileLoading() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <LoadingLabel text="Завантаження кабінету..." />
      <Bone className="h-9 w-64 mb-8" />
      <div className="bg-zinc-900 border border-white/10 rounded-2xl p-6 mb-6 space-y-4">
        <Bone className="h-6 w-32" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Bone key={i} className="h-5 w-3/4" />
          ))}
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-12">
        <Bone className="h-40 rounded-2xl" />
        <Bone className="h-40 rounded-2xl" />
      </div>
      <Bone className="h-8 w-56 mb-6" />
      <div className="space-y-6">
        <Bone className="h-48 rounded-2xl" />
        <Bone className="h-48 rounded-2xl" />
      </div>
    </div>
  );
}
