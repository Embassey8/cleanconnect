import { Suspense } from "react";
import Link from "next/link";
import { HeaderActions } from "./HeaderActions";
import { NavLinks } from "./NavLinks";
import { MobileMenu } from "./MobileMenu";
import { BottomTabs } from "./BottomTabs";
import { TabBarSpacer } from "./TabBar";

export function Logo() {
  return (
    <Link href="/" className="flex min-h-11 items-center gap-2.5 text-xl font-extrabold text-ink">
      <span className="flex size-9 items-center justify-center rounded-[10px] bg-primary">
        <svg data-logo width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3l1.8 4.6L18 9l-4.2 1.4L12 15l-1.8-4.6L6 9l4.2-1.4z" /><path d="M19 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" />
        </svg>
      </span>
      CleanConnect
    </Link>
  );
}

/** Site header and footer from the designs. `bare` lets a page (the home hero) manage its own width. */
export function PublicShell({ children, bare = false }: { children: React.ReactNode; bare?: boolean }) {
  return (
    // One wrapper on purpose: after a page change Next scrolls to the page's top-level elements,
    // and with several of them it could stop at the footer.
    <div className="flex flex-1 flex-col">
      <a href="#main" className="skip-link">Skip to content</a>
      <header className="sticky top-0 z-40 border-b border-border bg-surface/90 backdrop-blur supports-[backdrop-filter]:bg-surface/80">
        <div className="mx-auto flex max-w-[1240px] items-center gap-x-7 px-4 py-3 md:px-6 md:py-3.5">
          <Logo />
          <div className="hidden flex-1 md:block"><Suspense fallback={null}><NavLinks /></Suspense></div>
          <div className="hidden md:block"><Suspense fallback={<div className="h-11" />}><HeaderActions /></Suspense></div>
          <div className="ml-auto md:hidden">
            <Suspense fallback={<div className="size-11" />}>
              <MobileMenu><Suspense fallback={<div className="h-11" />}><HeaderActions stacked /></Suspense></MobileMenu>
            </Suspense>
          </div>
        </div>
      </header>
      {bare ? <div id="main" className="contents">{children}</div> : <main id="main" className="mx-auto w-full max-w-[1240px] flex-1 px-4 py-8 md:px-6">{children}</main>}
      <footer className="mt-auto border-t border-border bg-surface">
        <div className="mx-auto grid max-w-[1240px] grid-cols-2 gap-x-4 gap-y-6 px-6 py-6 text-sm md:py-10 text-muted md:grid-cols-[1.4fr_1fr_1fr_1fr] md:gap-8">
          <div className="col-span-2 flex flex-col gap-3 max-md:hidden md:col-span-1">
            <Logo />
            <p className="max-w-xs leading-relaxed">Verified cleaners, laundry shops and car wash partners across Nigeria. Pay from your wallet, track every order.</p>
          </div>
          <nav aria-label="Book" className="max-md:hidden flex flex-col gap-0.5 md:gap-2.5 [&>a]:flex [&>a]:min-h-11 [&>a]:items-center md:[&>a]:min-h-0">
            <span className="text-xs font-bold uppercase tracking-wide text-ink">Book</span>
            <Link href="/marketplace?service=cleaning" className="hover:text-primary">House cleaning</Link>
            <Link href="/marketplace?service=laundry" className="hover:text-primary">Laundry</Link>
            <Link href="/car-wash" className="hover:text-primary">Car wash</Link>
          </nav>
          <nav aria-label="Providers" className="flex flex-col gap-0.5 md:gap-2.5 [&>a]:flex [&>a]:min-h-11 [&>a]:items-center md:[&>a]:min-h-0">
            <span className="text-xs font-bold uppercase tracking-wide text-ink">Providers</span>
            <Link href="/providers/join" className="hover:text-primary">Offer a service</Link>
            <Link href="/providers/join" className="hover:text-primary">VIP benefits</Link>
            <Link href="/apply?kind=partner" className="hover:text-primary">Car wash partners</Link>
          </nav>
          <nav aria-label="Help" className="flex flex-col gap-0.5 md:gap-2.5 [&>a]:flex [&>a]:min-h-11 [&>a]:items-center md:[&>a]:min-h-0">
            <span className="text-xs font-bold uppercase tracking-wide text-ink">Help</span>
            <Link href="/support" className="hover:text-primary">Help &amp; support</Link>
            <Link href="/login" className="hover:text-primary">Sign in</Link>
          </nav>
        </div>
        <div className="border-t border-border"><div className="mx-auto max-w-[1240px] px-6 py-3 text-xs text-muted md:py-4">© CleanConnect</div></div>
      </footer>
      <TabBarSpacer />
      <BottomTabs />
    </div>
  );
}
