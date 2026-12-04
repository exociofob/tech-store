import { prisma } from "@/lib/prisma";

export default async function AdminUsers() {
  const users = await prisma.user.findMany({
    include: { role: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="max-w-6xl mx-auto">
      <h1 className="text-3xl font-black text-white mb-8">Користувачі</h1>
      
      <div className="bg-zinc-900 border border-white/10 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[640px]">
          <thead>
            <tr className="bg-white/5 border-b border-white/10">
              <th className="p-4 text-sm font-semibold text-zinc-400">Ім’я</th>
              <th className="p-4 text-sm font-semibold text-zinc-400">Email</th>
              <th className="p-4 text-sm font-semibold text-zinc-400">Телефон</th>
              <th className="p-4 text-sm font-semibold text-zinc-400">Роль</th>
              <th className="p-4 text-sm font-semibold text-zinc-400">Реєстрація</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {users.map((user) => (
              <tr key={user.id} className="hover:bg-white/[0.02] transition-colors">
                <td className="p-4 text-white font-medium">{user.name}</td>
                <td className="p-4 text-zinc-300">{user.email}</td>
                <td className="p-4 text-zinc-300">{user.phone || "—"}</td>
                <td className="p-4">
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                    user.role.name === "ADMIN" 
                      ? "bg-purple-500/20 text-purple-400" 
                      : "bg-blue-500/20 text-blue-400"
                  }`}>
                    {user.role.name}
                  </span>
                </td>
                <td className="p-4 text-zinc-400 text-sm">
                  {new Date(user.createdAt).toLocaleDateString("uk-UA")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </div>
    </div>
  );
}
