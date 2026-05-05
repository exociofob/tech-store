"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useSession, signOut } from "next-auth/react";

export default function Navbar() {
  const { data: session } = useSession();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [cartCount, setCartCount] = useState<number>(0);

  const fetchCartCount = async () => {
    if (!session) return;
    try {
      const res = await fetch("/api/cart");
      if (res.ok) {
        const cart = await res.json();
        const count = cart.items?.reduce((acc: number, item: any) => acc + item.quantity, 0) || 0;
        setCartCount(count);
      }
    } catch (error) {
      console.error("Failed to fetch cart", error);
    }
  };

  useEffect(() => {
    fetchCartCount();
    const handleCartUpdated = () => fetchCartCount();
    window.addEventListener("cart-updated", handleCartUpdated);
    return () => window.removeEventListener("cart-updated", handleCartUpdated);
  }, [session]);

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
              {cartCount > 0 && (
                <span className="ml-1">({cartCount})</span>
              )}
            </Link>
          </div>

          {/* User Actions */}
          <div className="hidden md:flex items-center space-x-4">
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

          {/* Mobile Menu Button */}
          <div className="md:hidden flex items-center">
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="text-gray-300 hover:text-white p-2"
            >
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                {isMobileMenuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {isMobileMenuOpen && (
        <div className="md:hidden border-t border-white/10 bg-black/95 backdrop-blur-xl">
          <div className="px-4 pt-2 pb-6 space-y-4">
            <Link href="/" onClick={() => setIsMobileMenuOpen(false)} className="block text-base font-medium text-gray-300 hover:text-white">
              Каталог
            </Link>
            <Link href="/cart" onClick={() => setIsMobileMenuOpen(false)} className="flex items-center text-base font-medium text-gray-300 hover:text-white">
              Корзина
              {cartCount > 0 && (
                <span className="ml-1">({cartCount})</span>
              )}
            </Link>
            <div className="pt-4 border-t border-white/10">
              {session ? (
                <div className="space-y-4">
                  <Link href="/profile" onClick={() => setIsMobileMenuOpen(false)} className="block text-base font-medium text-gray-300 hover:text-white">
                    Профиль ({session.user?.name})
                  </Link>
                  {/* @ts-ignore */}
                  {session.user?.role === "ADMIN" && (
                    <Link href="/admin" onClick={() => setIsMobileMenuOpen(false)} className="block text-base font-medium text-purple-400 hover:text-purple-300">
                      Админ-панель
                    </Link>
                  )}
                  <button
                    onClick={() => { signOut(); setIsMobileMenuOpen(false); }}
                    className="block w-full text-left text-base font-medium text-gray-300 hover:text-white"
                  >
                    Выйти
                  </button>
                </div>
              ) : (
                <div className="space-y-4 flex flex-col">
                  <Link href="/login" onClick={() => setIsMobileMenuOpen(false)} className="block text-base font-medium text-gray-300 hover:text-white">
                    Войти
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="block w-full text-center px-4 py-2 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-500/30"
                  >
                    Регистрация
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}
