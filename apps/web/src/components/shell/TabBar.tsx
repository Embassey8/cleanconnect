"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const SVG = { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true   sliders: <><path d="M4 7h10M18 7h2M4 17h2M10 17h10" /><circle cx="16" cy="7" r="2" /><circle cx="8" cy="17" r="2" /></>,
} as const;

export const TAB_ICONS = {
  home: <><path d="M3 11l9-7 9 7" /><path d="M5 10v10h14V10" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></>,
  car: <><path d="M5 16V12l2-5h10l2 5v4" /><path d="M3 16h18v3H3z" /></>,
  chat: <path d="M4 5h16v11H8l-4 4z" />,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></>,
  list: <><path d="M8 6h12M8 12h12M8 18h12" /><path d="M4 6h.01M4 12h.01M4 18h.01" /></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  wallet: <><rect x="3" y="6" width="18" height="14" rx="2" /><path d="M16 13h2M3 10h18" /></>,
  truck: <><path d="M3 7h11v9H3z" /><path d="M14 10h4l3 3v3h-7" /><circle cx="7" cy="17.5" r="1.5" /><circle cx="17" cy="17.5" r="1.5" /></>,
  star: <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />,
  check: <><path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" /><path d="M9 12l2 2 4-4" /></>,
  help: <><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01" /></>,
  chart: <><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></>,
  tag: <><path d="M3 12V4h8l10 10-8 8z" /><path d="M7.5 8.5h.01" /></>,
  pin: <><path d="M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11z" /><circle cx="12" cy="10" r="2.5" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  crown: <path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z" />,
  people: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.8-3.5 3.3-5.5 6.5-5.5s5.7 2 6.5 5.5" /><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.8c1.8.7 3 2.4 3.5 5.2" /></>,
} as const;

/** Small icon for sidebar navigation (desktop). */
export function NavIcon({ name }: { name?: keyof typeof TAB_ICONS }) {
  if (!name) return null;
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 opacity-80">{TAB_ICONS[name]}</svg>;
}

export interface Tab {
  href: string;
  label: string;
  icon: keyof typeof TAB_ICONS;
  /** Extra paths that count as this tab (exact or prefix). */
  also?: string[];
  badge?: number;
}

/** Bottom tab bar from the mobile designs, shared by every role. Hidden from `md` up, where the sidebar or header nav takes over. */
export function TabBar({ tabs, label = "Tabs", accent = "primary" }: { tabs: Tab[]; label?: string; accent?: "primary" | "carwash" }) {
  const path = usePathname();
  const on = accent === "carwash" ? "text-carwash" : "text-primary";
  return (
    <nav aria-label={label} style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}
      className="safe-b fixed inset-x-0 bottom-0 z-40 grid border-t border-border bg-surface/95 px-1 pt-1.5 backdrop-blur md:hidden">
      {tabs.map((t) => {
        const hit = (h: string) => (h === "/" ? path === "/" : path === h || path.startsWith(`${h}/`));
        const active = hit(t.href) || (t.also ?? []).some(hit);
        return (
          <Link key={t.href} href={t.href} aria-current={active ? "page" : undefined}
            className={`flex min-h-[52px] flex-col items-center justify-center gap-0.5 text-[11px] ${active ? `font-bold ${on}` : "font-semibold text-muted"}`}>
            <span className={`tab-pill tab-${accent} relative flex h-7 w-12 items-center justify-center rounded-full`}>
              <svg {...SVG}>{TAB_ICONS[t.icon]}</svg>
              {!!t.badge && <span className="absolute -right-0.5 -top-1 min-w-[18px] rounded-full bg-accent px-1 text-center text-[10px] font-extrabold leading-[18px] text-ink">{t.badge > 9 ? "9+" : t.badge}</span>}
            </span>
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Spacer so page content is never hidden behind the fixed bar. */
export function TabBarSpacer() {
  return <div className="h-[calc(64px+env(safe-area-inset-bottom))] md:hidden" aria-hidden="true" />;
}
