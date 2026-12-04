"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

const LINKS = [
  { href: "/admin", label: "Дашборд" },
  { href: "/admin/products", label: "Товари" },
  { href: "/admin/orders", label: "Замовлення" },
  { href: "/admin/inventory", label: "Склад" },
  { href: "/admin/users", label: "Користувачі" },
];

function isActive(pathname: string, href: string) {
  return href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Меню админки. На телефоне — горизонтальная полоса вкладок с прокруткой над контентом,
 * с md и шире — боковая панель.
 */
export default function AdminNav() {
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);

  // На телефоне полоса вкладок прокручивается: показываем активную, даже если она в конце
  useEffect(() => {
    const nav = navRef.current;
    const active = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !active || nav.scrollWidth <= nav.clientWidth) return;
    const offset = active.getBoundingClientRect().left - nav.getBoundingClientRect().left + nav.scrollLeft;
    nav.scrollTo({ left: offset - (nav.clientWidth - active.offsetWidth) / 2 });
  }, [pathname]);

  return (
    <nav ref={navRef} aria-label="Розділи адмін-панелі" className="flex md:flex-col gap-1 md:gap-2 overflow-x-auto md:overflow-visible -mx-4 px-4 md:mx-0 md:px-0">
      {LINKS.map((link) => {
        const active = isActive(pathname, link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={`flex-shrink-0 whitespace-nowrap px-4 py-2 md:py-3 rounded-xl text-sm md:text-base transition-colors ${
              active
                ? "bg-purple-500/15 text-white font-semibold"
                : "text-zinc-300 hover:bg-white/5 hover:text-white"
            }`}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
