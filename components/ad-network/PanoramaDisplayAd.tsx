"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { usePanoramaAd } from "./PanoramaAdContext";
import { sanitizeExternalUrl } from "@/lib/security";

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
  const [serverImgBroken, setServerImgBroken] = useState(false);
  const dwellTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const emitted = useRef(false);

  const serverCreative = displayDecision?.creative;
  const useAdDecision = config.useAdDecision !== false;

  useEffect(() => {
    emitted.current = false;
    setState("idle");
  }, [config.consentGranted]);

  useEffect(() => {
    setServerImgBroken(false);
  }, [serverCreative?.assetUrl, serverCreative?.id]);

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

  const safeClickUrl = sanitizeExternalUrl(serverCreative?.clickUrl);
  const safeAssetUrl = serverCreative ? resolvePublisherAssetUrl(serverCreative.assetUrl) : "";

  return (
    <div
      ref={rootRef}
      className="panorama-ad-display relative w-full max-w-xl overflow-hidden rounded-xl border border-[rgba(227,211,255,0.28)] bg-[rgba(16,7,46,0.85)] shadow-[0_12px_40px_rgba(0,0,0,0.35)]"
      data-panorama-surface="display"
      data-panorama-state={state}
    >
      <span className="absolute h-px w-px overflow-hidden whitespace-nowrap">{label}</span>
      <div className="absolute right-2 top-2 z-10 rounded bg-black/50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-violet-200">
        {serverCreative && safeAssetUrl ? "Panorama · served" : "Panorama · display · RISC Zero–ready"}
      </div>
      <div className="px-5 pb-4 pt-10 sm:px-7 sm:pt-12 sm:pb-5">
        {useAdDecision && displayDecisionLoading ? (
          <div className="relative mx-auto w-full max-w-lg">
            <div className="opacity-95">{children}</div>
            <p
              className="pointer-events-none absolute bottom-2 left-2 right-2 rounded-md bg-black/65 px-2 py-1.5 text-center text-[11px] font-medium text-violet-100"
              aria-live="polite"
            >
              Fetching flight from market-api…
            </p>
          </div>
        ) : serverCreative && safeAssetUrl && !serverImgBroken ? (
          safeClickUrl ? (
            <a
              href={safeClickUrl}
              target="_blank"
              rel="noopener noreferrer sponsored"
              className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
            >
              <img
                src={safeAssetUrl}
                alt={serverCreative.title || label}
                width={serverCreative.width}
                height={serverCreative.height}
                className="mx-auto block h-auto max-h-[min(80vh,520px)] w-full rounded-lg object-contain bg-white/5"
                loading="eager"
                decoding="async"
                onError={() => setServerImgBroken(true)}
              />
            </a>
          ) : (
            <img
              src={safeAssetUrl}
              alt={serverCreative.title || label}
              width={serverCreative.width}
              height={serverCreative.height}
              className="mx-auto block h-auto max-h-[min(80vh,520px)] w-full rounded-lg object-contain bg-white/5"
              loading="eager"
              decoding="async"
              onError={() => setServerImgBroken(true)}
            />
          )
        ) : (
          <div className="mx-auto w-full max-w-lg">
            {children}
            {serverImgBroken ? (
              <p className="mt-2 text-center text-[11px] text-amber-200/90">
                Served creative URL failed to load — showing bundled fallback. Check{" "}
                <code className="rounded bg-black/30 px-1">/demo/adexample.png</code> on this origin.
              </p>
            ) : null}
          </div>
        )}
      </div>
      <div className="flex items-center justify-between border-t border-white/10 px-4 py-2.5 text-[11px] text-violet-200/90">
        <span>Correlation {config.correlationId.slice(0, 12)}…</span>
        <span className="uppercase tracking-wide">{state}</span>
      </div>
    </div>
  );
}
