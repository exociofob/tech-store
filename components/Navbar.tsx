"use client";

import Link from "next/link";
import { useSession, signOut } from "next-auth/react";

export default function Navbar() {
  const { data: session } = useSession();

  return (
    <nav className="sticky top-0 z-50 w-full backdrop-blur-md bg-black/70 border-b border-white/10 transition-all duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <div className="flex-shrink-0 flex items-center">
            <Link href="/" className="text-2xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-600 hover:opacity-80 transition-opacity">
              TechStore
            </Link>
          </div>

          {/* Navigation Links */}
          <div className="hidden md:flex space-x-8 items-center">
            <Link href="/" className="text-gray-300 hover:text-white transition-colors">
              Каталог
            </Link>
            <Link href="/cart" className="text-gray-300 hover:text-white transition-colors flex items-center">
              Корзина
            </Link>
          </div>

          {/* User Actions */}
          <div className="flex items-center space-x-4">
            {session ? (
              <>
                <Link href="/profile" className="text-sm text-gray-300 hover:text-white transition-colors">
                  {session.user?.name}
                </Link>
                {/* @ts-ignore */}
                {session.user?.role === "ADMIN" && (
                  <Link href="/admin" className="text-sm font-semibold text-purple-400 hover:text-purple-300 transition-colors">
                    Админ-панель
                  </Link>
                )}
                <button
                  onClick={() => signOut()}
                  className="text-sm px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-all active:scale-95"
                >
                  Выйти
                </button>
              </>
            ) : (
              <>
                <Link href="/login" className="text-sm text-gray-300 hover:text-white transition-colors">
                  Войти
                </Link>
                <Link
                  href="/register"
                  className="text-sm px-4 py-2 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-500/30 transition-all active:scale-95"
                >
                  Регистрация
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
