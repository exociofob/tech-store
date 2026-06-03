import { redirect } from "next/navigation";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import Link from "next/link";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);

  if (!session || (session.user as any)?.role !== "ADMIN") {
    redirect("/");
  }

  return (
    <div className="flex h-full min-h-[calc(100vh-4rem)]">
      {/* Admin Sidebar */}
      <aside className="w-64 bg-zinc-900 border-r border-white/10 flex-shrink-0">
        <div className="p-6">
          <h2 className="text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600 mb-8">
            Панель керування
          </h2>
          <nav className="space-y-2">
            <Link href="/admin" className="block px-4 py-3 rounded-xl hover:bg-white/5 text-zinc-300 hover:text-white transition-colors">
              Дашборд
            </Link>
            <Link href="/admin/products" className="block px-4 py-3 rounded-xl hover:bg-white/5 text-zinc-300 hover:text-white transition-colors">
              Товари
            </Link>
            <Link href="/admin/orders" className="block px-4 py-3 rounded-xl hover:bg-white/5 text-zinc-300 hover:text-white transition-colors">
              Замовлення
            </Link>
            <Link href="/admin/inventory" className="block px-4 py-3 rounded-xl hover:bg-white/5 text-zinc-300 hover:text-white transition-colors">
              Склад
            </Link>
            <Link href="/admin/users" className="block px-4 py-3 rounded-xl hover:bg-white/5 text-zinc-300 hover:text-white transition-colors">
              Користувачі
            </Link>
          </nav>
        </div>
      </aside>

      {/* Admin Content */}
      <main className="flex-grow p-8 bg-black overflow-auto">
        {children}
      </main>
    </div>
  );
}
