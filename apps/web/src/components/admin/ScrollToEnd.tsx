"use client";

import { useEffect, useRef } from "react";

/** A scrollable box that opens scrolled to its newest content. */
export function ScrollToEnd({ children, className, label }: { children: React.ReactNode; className?: string; label?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.scrollTo({ top: ref.current.scrollHeight }); });
  return <div ref={ref} aria-label={label} role={label ? "log" : undefined} className={className}>{children}</div>;
}
