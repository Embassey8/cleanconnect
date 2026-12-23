"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ICON = { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

const TABS = [
  { href: "/", label: "Home", icon: <><path d="M3 11l9-7 9 7" /><path d="M5 10v10h14V10" /></> },
  { href: "/marketplace", label: "Explore", icon: <><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></> },
  { href: "/car-wash", label: "Car wash", icon: <><path d="M5 16V12l2-5h10l2 5v4" /><path d="M3 16h18v3H3z" /></> },
  { href: "/messages", label: "Chats", icon: <path d="M4 5h16v11H8l-4 4z" /> },
  { href: "/account", label: "Account", icon: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></> },
];

/** Bottom tab bar from the mobile designs. Hidden from `md` up, where the header nav takes over. */
export function BottomTabs() {
  const path = usePathname();
  return (
    <nav aria-label="Tabs" className="safe-b fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-border bg-surface/95 px-1 pt-1.5 backdrop-blur md:hidden">
      {TABS.map((t) => {
        const active = t.href === "/" ? path === "/" : path === t.href || path.startsWith(`${t.href}/`);
        return (
          <Link key={t.href} href={t.href} aria-current={active ? "page" : undefined}
            className={`flex min-h-[52px] flex-col items-center justify-center gap-0.5 text-[11px] ${active ? "font-bold text-primary" : "font-semibold text-muted"}`}>
            <span className="tab-pill flex h-7 w-12 items-center justify-center rounded-full"><svg {...ICON}>{t.icon}</svg></span>
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
