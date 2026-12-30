"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Progressive-enhancement Material Design 3 motion layer:
 * Subtle radial pointer state-layer sheen (--m3-x / --m3-y) on hovered tiles.
 * Never hides sections behind opacity: 0 scroll traps so legal pages, deep links,
 * and fast scrolls always remain immediately readable.
 */
export function MotionEnhancer() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === "undefined") return;
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) return;

    // Ensure no section is ever stuck in a hidden pending state across route transitions
    document.querySelectorAll<HTMLElement>(".m3-reveal-pending").forEach((el) => {
      el.classList.remove("m3-reveal-pending");
      el.classList.add("m3-reveal-visible");
    });

    // Subtle pointer state-layer tracking on M3 tiles
    const handlePointerMove = (e: PointerEvent) => {
      const target = (e.target as HTMLElement | null)?.closest<HTMLElement>(
        ".copy, .card, .docs__roadmap-card, .docs__timeline-step, .demo-partner-card"
      );
      if (!target) return;
      const rect = target.getBoundingClientRect();
      target.style.setProperty("--m3-x", `${Math.round(e.clientX - rect.left)}px`);
      target.style.setProperty("--m3-y", `${Math.round(e.clientY - rect.top)}px`);
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
    };
  }, [pathname]);

  return null;
}
