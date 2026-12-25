"use client";

import { useEffect, useRef } from "react";

/** A scrollable box that opens scrolled to its newest content. */
export function ScrollToEnd({ children, className, label, bringIntoView }: { children: React.ReactNode; className?: string; label?: string; bringIntoView?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.scrollTo({ top: ref.current.scrollHeight }); });
  // On phones the page title sits above the conversation; open with the conversation itself at the top of the screen.
  useEffect(() => {
    if (bringIntoView && window.innerWidth < 1024) ref.current?.closest("section")?.scrollIntoView({ block: "start" });
  }, [bringIntoView]);
  return <div ref={ref} aria-label={label} role={label ? "log" : undefined} className={className}>{children}</div>;
}
