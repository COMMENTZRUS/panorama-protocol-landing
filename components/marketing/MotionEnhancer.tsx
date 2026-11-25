"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Progressive-enhancement Material Design 3 motion layer:
 * 1. Staggered IntersectionObserver reveals for tiled sections & cards.
 * 2. Subtle radial pointer state-layer sheen (--m3-x / --m3-y) on hovered tiles.
 * Automatically disables motion when `prefers-reduced-motion: reduce` is enabled.
 */
export function MotionEnhancer() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === "undefined") return;
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) return;

    // 1. Subtle pointer state-layer tracking on M3 tiles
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

    // 2. Scroll-reveal for tiles below the initial viewport
    const elements = Array.from(
      document.querySelectorAll<HTMLElement>(
        ".page > section:not(.hero), .page > .grid > .card, .docs__section"
      )
    );

    const vh = window.innerHeight || 800;
    const toObserve: HTMLElement[] = [];

    elements.forEach((el, idx) => {
      const rect = el.getBoundingClientRect();
      // Keep above-the-fold tiles immediately visible with zero flash
      if (rect.top < vh * 0.92) {
        el.classList.remove("m3-reveal-pending");
        el.classList.add("m3-reveal-visible");
        return;
      }
      el.classList.add("m3-reveal-pending");
      el.style.transitionDelay = `${Math.min((idx % 3) * 60, 120)}ms`;
      toObserve.push(el);
    });

    let io: IntersectionObserver | null = null;
    if (toObserve.length > 0 && "IntersectionObserver" in window) {
      io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const node = entry.target as HTMLElement;
            node.classList.remove("m3-reveal-pending");
            node.classList.add("m3-reveal-visible");
            io?.unobserve(node);
          });
        },
        { threshold: 0.08, rootMargin: "0px 0px -24px 0px" }
      );
      toObserve.forEach((el) => io?.observe(el));
    } else {
      toObserve.forEach((el) => {
        el.classList.remove("m3-reveal-pending");
        el.classList.add("m3-reveal-visible");
      });
    }

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      io?.disconnect();
    };
  }, [pathname]);

  return null;
}
