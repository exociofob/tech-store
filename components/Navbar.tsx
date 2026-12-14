"use client";

import { useState, useEffect, Suspense, type ReactNode } from "react";
import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import SearchBox from "@/components/catalog/SearchBox";
import Logo from "@/components/Logo";
import { CATALOG_PATH } from "@/lib/catalog";

export default function Navbar() {
  const { data: session, status } = useSession();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [cartCount, setCartCount] = useState<number>(0);

  const userId = session?.user?.id;
  const isAdmin = session?.user?.role === "ADMIN";
  const close = () => setIsMobileMenuOpen(false);

  // Корзина есть и у гостя. Смена userId (вход/выход) перечитывает счётчик:
  // после входа сервер переносит гостевую корзину в аккаунт.
  useEffect(() => {
    if (status === "loading") return;
    let cancelled = false;

    const fetchCartCount = async () => {
      try {
        const res = await fetch("/api/cart?count");
        if (!res.ok || cancelled) return;
        const data: { count?: number } = await res.json();
        if (!cancelled) setCartCount(data.count ?? 0);
      } catch (error) {
        console.error("Failed to fetch cart", error);
      }
    };

    fetchCartCount();
    window.addEventListener("cart-updated", fetchCartCount);
    return () => {
      cancelled = true;
      window.removeEventListener("cart-updated", fetchCartCount);
    };
  }, [userId, status]);

  const badge = cartCount;

  return (
    <>
      {/* Промо-полоса */}
      <div className="bg-gradient-to-r from-purple-700 via-violet-600 to-purple-700 text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-center gap-3 px-4 py-1.5 text-center text-xs">
          <span className="hidden sm:inline">Самовивіз в Одесі · Нова Пошта по всій Україні</span>
          <span className="font-semibold">Оплата онлайн через LiqPay або при отриманні</span>
          <Link href={CATALOG_PATH} className="hidden whitespace-nowrap rounded-full bg-white/20 px-2.5 py-0.5 font-semibold hover:bg-white/30 sm:inline">
            До каталогу →
          </Link>
        </div>
      </div>

      {/* Инфо-строка */}
      <div className="hidden border-b border-white/5 bg-black/40 text-xs text-zinc-400 md:block">
        <div className="mx-auto flex h-9 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-5">
            <span className="flex items-center gap-1.5 text-zinc-300">
              <Icon className="h-3.5 w-3.5"><path strokeLinecap="round" strokeLinejoin="round" d="M12 21s-7-6.2-7-11a7 7 0 1114 0c0 4.8-7 11-7 11z" /><circle cx="12" cy="10" r="2.5" /></Icon>
              Одеса
            </span>
            <Link href={CATALOG_PATH} className="hover:text-white">Каталог</Link>
            <Link href="/#pickup" className="hover:text-white">Пункти видачі</Link>
            <Link href="/#benefits" className="hover:text-white">Оплата та гарантія</Link>
          </div>
          <div className="flex items-center gap-4">
            <a href="tel:+380487000000" className="font-semibold text-white hover:text-purple-300">+380 48 700 00 00</a>
            <span>Пн–Нд, 09:00–21:00</span>
          </div>
        </div>
      </div>

      <nav className="sticky top-0 z-50 w-full border-b border-white/10 bg-[#0a0a18]/85 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center gap-3 md:h-[72px] md:gap-4">
            <Link
              href="/"
              aria-label="TechStore — на головну"
              className="flex-shrink-0 text-2xl transition-opacity hover:opacity-80"
            >
              <Logo iconClassName="h-9 w-9 md:h-10 md:w-10" />
            </Link>

            <Link
              href={CATALOG_PATH}
              className="hidden flex-shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-purple-600/25 transition-opacity hover:opacity-90 md:flex"
            >
              <Icon className="h-4 w-4"><path strokeLinecap="round" strokeLinejoin="round" d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" /></Icon>
              <span className="hidden lg:inline">Каталог товарів</span>
              <span className="lg:hidden">Каталог</span>
            </Link>

            <Suspense fallback={<div className="hidden flex-1 md:block" />}>
              <SearchBox variant="header" className="hidden flex-1 md:block" />
            </Suspense>

            <div className="ml-auto hidden items-center gap-1 md:flex">
              {session ? (
                <HeaderIcon href="/profile" label={session.user?.name?.split(" ")[0] || "Профіль"}>
                  <UserIcon />
                </HeaderIcon>
              ) : (
                <HeaderIcon href="/login" label="Увійти">
                  <UserIcon />
                </HeaderIcon>
              )}
              {isAdmin && (
                <HeaderIcon href="/admin" label="Адмін" accent>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M10.3 4.3c.4-1.7 3-1.7 3.4 0a1.7 1.7 0 002.6 1.1c1.5-.9 3.3.8 2.4 2.4a1.7 1.7 0 001 2.5c1.8.4 1.8 3 0 3.4a1.7 1.7 0 00-1 2.6c.9 1.5-.9 3.3-2.4 2.4a1.7 1.7 0 00-2.6 1c-.4 1.8-3 1.8-3.4 0a1.7 1.7 0 00-2.5-1c-1.6.9-3.3-.9-2.4-2.4a1.7 1.7 0 00-1.1-2.6c-1.7-.4-1.7-3 0-3.4a1.7 1.7 0 001.1-2.5c-.9-1.6.8-3.3 2.4-2.4a1.7 1.7 0 002.5-1.1z" />
                  <circle cx="12" cy="12" r="3" />
                </HeaderIcon>
              )}
              <HeaderIcon href="/favorites" label="Обране">
                <HeartPath />
              </HeaderIcon>
              <Link
                href="/cart"
                className="ml-2 flex items-center gap-2 rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
              >
                <CartIcon />
                Кошик
                {badge > 0 && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-purple-600 px-1.5 text-[11px] font-bold">{badge}</span>
                )}
              </Link>
              {session && (
                <button
                  type="button"
                  onClick={() => signOut()}
                  className="ml-1 rounded-lg p-2 text-zinc-500 transition-colors hover:bg-white/10 hover:text-white"
                  aria-label="Вийти"
                  title="Вийти"
                >
                  <Icon className="h-5 w-5"><path strokeLinecap="round" strokeLinejoin="round" d="M15 17l5-5-5-5M20 12H9M12 20H5a1 1 0 01-1-1V5a1 1 0 011-1h7" /></Icon>
                </button>
              )}
            </div>

            {/* Мобильный: корзина и меню */}
            <div className="ml-auto flex items-center gap-1 md:hidden">
              <Link href="/cart" className="relative p-2 text-gray-200" aria-label="Кошик">
                <CartIcon />
                {badge > 0 && (
                  <span className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-purple-600 px-1 text-[10px] font-bold text-white">{badge}</span>
                )}
              </Link>
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="p-2 text-gray-300 hover:text-white"
                aria-label={isMobileMenuOpen ? "Закрити меню" : "Відкрити меню"}
                aria-expanded={isMobileMenuOpen}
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
          <div className="border-t border-white/10 bg-black/95 backdrop-blur-xl md:hidden">
            <div className="space-y-4 px-4 pb-6 pt-4">
              <div onSubmit={close}>
                <Suspense fallback={null}>
                  <SearchBox />
                </Suspense>
              </div>
              <Link href={CATALOG_PATH} onClick={close} className="block text-base font-medium text-gray-300 hover:text-white">
                Каталог товарів
              </Link>
              <Link href="/favorites" onClick={close} className="block text-base font-medium text-gray-300 hover:text-white">
                Обране
              </Link>
              <Link href="/cart" onClick={close} className="flex items-center text-base font-medium text-gray-300 hover:text-white">
                Кошик
                {badge > 0 && <span className="ml-1">({badge})</span>}
              </Link>
              <Link href="/#pickup" onClick={close} className="block text-base font-medium text-gray-300 hover:text-white">
                Пункти видачі
              </Link>
              <div className="border-t border-white/10 pt-4">
                {session ? (
                  <div className="space-y-4">
                    <Link href="/profile" onClick={close} className="block text-base font-medium text-gray-300 hover:text-white">
                      Профіль ({session.user?.name})
                    </Link>
                    {isAdmin && (
                      <Link href="/admin" onClick={close} className="block text-base font-medium text-purple-400 hover:text-purple-300">
                        Адмін-панель
                      </Link>
                    )}
                    <button
                      onClick={() => { signOut(); close(); }}
                      className="block w-full text-left text-base font-medium text-gray-300 hover:text-white"
                    >
                      Вийти
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col space-y-4">
                    <Link href="/login" onClick={close} className="block text-base font-medium text-gray-300 hover:text-white">
                      Увійти
                    </Link>
                    <Link
                      href="/register"
                      onClick={close}
                      className="block w-full rounded-full bg-blue-600 px-4 py-2 text-center text-white shadow-lg shadow-blue-500/30 hover:bg-blue-700"
                    >
                      Реєстрація
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </nav>
    </>
  );
}

function Icon({ children, className = "h-5 w-5" }: { children: ReactNode; className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
      {children}
    </svg>
  );
}

function HeaderIcon({ href, label, accent, children }: { href: string; label: string; accent?: boolean; children: ReactNode }) {
  return (
    <Link
      href={href}
      className={`flex min-w-[56px] flex-col items-center gap-0.5 rounded-lg px-2 py-1 text-[11px] transition-colors hover:bg-white/5 ${
        accent ? "text-purple-300 hover:text-purple-200" : "text-zinc-400 hover:text-white"
      }`}
    >
      <Icon>{children}</Icon>
      <span className="max-w-[72px] truncate">{label}</span>
    </Link>
  );
}

function UserIcon() {
  return (
    <>
      <circle cx="12" cy="8" r="4" />
      <path strokeLinecap="round" d="M4 21a8 8 0 0116 0" />
    </>
  );
}

function HeartPath() {
  return (
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
    />
  );
}

function CartIcon() {
  return (
    <Icon>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l.4 2M7 13h10l3-8H5.4M7 13L5.4 5M7 13l-2 4h13M9 21a1 1 0 100-2 1 1 0 000 2zm8 0a1 1 0 100-2 1 1 0 000 2z" />
    </Icon>
  );
}
