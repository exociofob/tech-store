import { redirect } from "next/navigation";
import Link from "next/link";
import { currentUserIsAdmin } from "@/lib/admin";
import AdminNav from "@/components/admin/AdminNav";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Роль проверяется по БД, а не по сессии: права могли отозвать после входа
  if (!(await currentUserIsAdmin())) {
    redirect("/");
  }

  return (
    <div className="flex flex-col md:flex-row h-full min-h-[calc(100vh-4rem)]">
      {/* На телефоне — полоса вкладок сверху, с md — боковая панель */}
      <aside className="md:w-64 bg-zinc-900 border-b md:border-b-0 md:border-r border-white/10 flex-shrink-0">
        <div className="px-4 py-3 md:p-6 md:sticky md:top-16">
          <div className="flex items-center justify-between gap-4 mb-3 md:mb-8">
            <h2 className="text-lg md:text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600">
              Панель керування
            </h2>
            <Link href="/" className="md:hidden text-xs text-zinc-400 hover:text-white whitespace-nowrap">
              ← До магазину
            </Link>
          </div>
          <AdminNav />
          <Link href="/" className="hidden md:block mt-8 px-4 text-sm text-zinc-500 hover:text-white transition-colors">
            ← До магазину
          </Link>
        </div>
      </aside>

      {/* min-w-0 не даёт широким таблицам растягивать страницу за край экрана */}
      <main className="flex-grow min-w-0 p-4 sm:p-6 md:p-8 bg-black">
        {children}
      </main>
    </div>
  );
}
