"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { usePanoramaAd } from "./PanoramaAdContext";

type PanoramaDisplayAdProps = {
  /** IAB-style label for screen readers. */
  label: string;
  /** Minimum intersection ratio (0–1). */
  viewabilityThreshold?: number;
  /** Time in ms the slot must stay in view after threshold met. */
  dwellMs?: number;
  children: React.ReactNode;
};

/**
 * Static display surface: viewability-gated signed impression aligned with
 * Panorama PoI — one emission per mount when policy passes.
 */
export function PanoramaDisplayAd({
  label,
  viewabilityThreshold = 0.5,
  dwellMs = 900,
  children,
}: PanoramaDisplayAdProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const {
    emitDisplayImpression,
    config,
    displayDecision,
    displayDecisionLoading,
    resolvePublisherAssetUrl,
  } = usePanoramaAd();
  const [state, setState] = useState<"idle" | "watching" | "armed" | "emitted" | "error">("idle");
  const dwellTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const emitted = useRef(false);

  useEffect(() => {
    emitted.current = false;
    setState("idle");
  }, [config.consentGranted]);

  const clearDwell = () => {
    if (dwellTimer.current) {
      clearTimeout(dwellTimer.current);
      dwellTimer.current = null;
    }
  };

  const runEmit = useCallback(async () => {
    if (emitted.current) return;
    emitted.current = true;
    setState("emitted");
    const rect = rootRef.current?.getBoundingClientRect();
    const res = await emitDisplayImpression({
      viewabilityThreshold,
      dwellMs,
      box: rect
        ? { w: Math.round(rect.width), h: Math.round(rect.height), top: Math.round(rect.top) }
        : null,
    });
    if (!res.ok) setState("error");
  }, [dwellMs, emitDisplayImpression, viewabilityThreshold]);

  useEffect(() => {
    const el = rootRef.current;
    if (!el || !config.consentGranted) return;

    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries.some((e) => e.isIntersecting && e.intersectionRatio >= viewabilityThreshold);
        if (hit) {
          setState((s) => (s === "idle" ? "watching" : s));
          clearDwell();
          dwellTimer.current = setTimeout(() => {
            void runEmit();
          }, dwellMs);
        } else {
          setState("idle");
          clearDwell();
        }
      },
      { threshold: [0, viewabilityThreshold, 0.99] }
    );
    io.observe(el);
    return () => {
      io.disconnect();
      clearDwell();
    };
  }, [config.consentGranted, dwellMs, runEmit, viewabilityThreshold]);

  if (!config.consentGranted) {
    return (
      <div className="relative w-full max-w-xl rounded-xl border border-amber-500/40 bg-amber-950/30 p-4 text-sm text-amber-100">
        <strong className="block text-amber-200">Ads paused</strong>
        Enable consent in the demo toolbar to exercise viewability, ingestion, and simulated RISC Zero receipts.
      </div>
    );
  }

  const serverCreative = displayDecision?.creative;
  const useAdDecision = config.useAdDecision !== false;

  return (
    <div
      ref={rootRef}
      className="panorama-ad-display relative w-full max-w-xl overflow-hidden rounded-xl border border-[rgba(227,211,255,0.28)] bg-[rgba(16,7,46,0.85)] shadow-[0_12px_40px_rgba(0,0,0,0.35)]"
      data-panorama-surface="display"
      data-panorama-state={state}
    >
      <span className="absolute h-px w-px overflow-hidden whitespace-nowrap">{label}</span>
      <div className="absolute right-2 top-2 z-10 rounded bg-black/50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-violet-200">
        {serverCreative ? "Panorama · served" : "Panorama · display · RISC Zero–ready"}
      </div>
      <div className="p-2 pt-8">
        {useAdDecision && displayDecisionLoading ? (
          <div className="flex min-h-[200px] items-center justify-center text-sm text-violet-200/80">
            Resolving placement via market-api…
          </div>
        ) : serverCreative ? (
          serverCreative.clickUrl ? (
            <a
              href={serverCreative.clickUrl}
              target="_blank"
              rel="noreferrer noopener sponsored"
              className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
            >
              <img
                src={resolvePublisherAssetUrl(serverCreative.assetUrl)}
                alt={serverCreative.title || label}
                width={serverCreative.width}
                height={serverCreative.height}
                className="mx-auto block h-auto max-h-80 w-full rounded-lg object-contain"
                loading="eager"
                decoding="async"
              />
            </a>
          ) : (
            <img
              src={resolvePublisherAssetUrl(serverCreative.assetUrl)}
              alt={serverCreative.title || label}
              width={serverCreative.width}
              height={serverCreative.height}
              className="mx-auto block h-auto max-h-80 w-full rounded-lg object-contain"
              loading="eager"
              decoding="async"
            />
          )
        ) : (
          children
        )}
      </div>
      <div className="flex items-center justify-between border-t border-white/10 px-3 py-2 text-[11px] text-violet-200/90">
        <span>Correlation {config.correlationId.slice(0, 12)}…</span>
        <span className="uppercase tracking-wide">{state}</span>
      </div>
    </div>
  );
}
