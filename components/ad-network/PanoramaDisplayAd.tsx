"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { RotateCcw, CheckCircle2, Eye, AlertTriangle } from "lucide-react";
import { usePanoramaAd } from "./PanoramaAdContext";
import { sanitizeExternalUrl } from "@/lib/security";
import type { FilmReelStyle } from "@/lib/embedSnippet";

export type ViewabilityMetrics = {
  visiblePercent: number;
  dwellMs: number;
  thresholdPercent: number;
  creativeHash?: string;
};

export type PanoramaDisplayStatus = {
  state: "idle" | "watching" | "cancelled" | "emitted" | "error";
  visiblePercent: number;
  dwellElapsedMs: number;
  dwellMs: number;
  thresholdPercent: number;
};

type PanoramaDisplayAdProps = {
  /** IAB-style label for screen readers. */
  label: string;
  /** Minimum intersection ratio (0–1). */
  viewabilityThreshold?: number;
  /** Time in ms the slot must stay in view after threshold met. */
  dwellMs?: number;
  /** Optional SHA-256 hash of a custom uploaded creative bound into the impression context. */
  creativeHash?: string;
  /** When true, render `children` directly (e.g., user-uploaded BYOA creative) while keeping live viewability & proof emission. */
  customOverride?: boolean;
  /** Show compact mode (hides replay button when embedded in small spots). */
  showReplay?: boolean;
  /** Hide the top viewability HUD & dwell bar (e.g. when rendered externally above a multi-ad film reel). */
  hideHeader?: boolean;
  /** Hide the bottom correlation/replay footer bar (e.g. inside compact uniform film reels). */
  hideFooter?: boolean;
  /** Optional external container ref to measure IntersectionObserver viewability across multiple ads (e.g. full 3-ad film reel). */
  observeRef?: React.RefObject<HTMLElement | null>;
  /** Extra structured context merged into the signed Proof of Impression payload (e.g. all 3 ads in a film reel). */
  extraContext?: Record<string, unknown>;
  /** Optional external nonce to trigger a viewability & Proof of Impression replay from an outside button. */
  replayNonce?: number;
  /** Live status callback so an external HUD bar can mirror viewability % and dwell progress. */
  onStatusChange?: (status: PanoramaDisplayStatus) => void;
  /** Optional display frame style: horizontal film reel, vertical film reel, or clean (no film reel). */
  filmReel?: FilmReelStyle;
  /** Callback fired once viewability completes and emission runs. */
  onEmitComplete?: (metrics: ViewabilityMetrics) => void;
  children: React.ReactNode;
};

/**
 * Static display surface: viewability-gated signed impression aligned with
 * Panorama PoI — live visibility % meter, dwell progress bar, and optional replay.
 */
export function PanoramaDisplayAd({
  label,
  viewabilityThreshold = 0.5,
  dwellMs = 900,
  creativeHash,
  customOverride = false,
  showReplay = true,
  hideHeader = false,
  hideFooter = false,
  observeRef,
  extraContext,
  replayNonce = 0,
  onStatusChange,
  filmReel = "none",
  onEmitComplete,
  children,
}: PanoramaDisplayAdProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const {
    emitDisplayImpression,
    emitDisplayClick,
    refreshDisplayDecision,
    config,
    effectiveConfig,
    displayDecision,
    displayDecisionLoading,
    resolvePublisherAssetUrl,
  } = usePanoramaAd();

  const [state, setState] = useState<"idle" | "watching" | "cancelled" | "emitted" | "error">("idle");
  const [serverImgBroken, setServerImgBroken] = useState(false);
  const [visiblePercent, setVisiblePercent] = useState(0);
  const [dwellElapsedMs, setDwellElapsedMs] = useState(0);
  const [runNonce, setRunNonce] = useState(0);

  const dwellTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const progressInterval = useRef<ReturnType<typeof setInterval> | null>(null);
  const dwellStartRef = useRef<number | null>(null);
  const latestVisibleRef = useRef<number>(0);
  const emitted = useRef(false);

  const serverCreative = displayDecision?.creative;
  const useAdDecision = config.useAdDecision !== false && !customOverride;
  const thresholdPercent = Math.round(viewabilityThreshold * 100);

  const clearTimers = useCallback(() => {
    if (dwellTimer.current) {
      clearTimeout(dwellTimer.current);
      dwellTimer.current = null;
    }
    if (progressInterval.current) {
      clearInterval(progressInterval.current);
      progressInterval.current = null;
    }
    dwellStartRef.current = null;
  }, []);

  useEffect(() => {
    emitted.current = false;
    clearTimers();
    setState("idle");
    setDwellElapsedMs(0);
  }, [config.consentGranted, creativeHash, customOverride, runNonce, replayNonce, clearTimers]);

  useEffect(() => {
    setServerImgBroken(false);
  }, [serverCreative?.assetUrl, serverCreative?.id]);

  useEffect(() => {
    onStatusChange?.({
      state,
      visiblePercent,
      dwellElapsedMs,
      dwellMs,
      thresholdPercent,
    });
  }, [onStatusChange, state, visiblePercent, dwellElapsedMs, dwellMs, thresholdPercent]);

  const runEmit = useCallback(async () => {
    if (emitted.current) return;
    emitted.current = true;
    clearTimers();
    setDwellElapsedMs(dwellMs);
    setState("emitted");
    const targetEl = observeRef?.current ?? rootRef.current;
    const rect = targetEl?.getBoundingClientRect();
    const visibleAtEmit = Math.max(latestVisibleRef.current, thresholdPercent);
    const res = await emitDisplayImpression({
      viewabilityThreshold,
      viewabilityRatio: Number((visibleAtEmit / 100).toFixed(2)),
      dwellMs,
      ...(creativeHash ? { creativeSha256: creativeHash } : {}),
      ...(customOverride ? { sandboxMode: "byoa-client-preview" } : {}),
      ...(extraContext ?? {}),
      box: rect
        ? { w: Math.round(rect.width), h: Math.round(rect.height), top: Math.round(rect.top) }
        : null,
    });
    if (!res.ok && config.apiUrl) {
      setState("error");
    }
    onEmitComplete?.({
      visiblePercent: visibleAtEmit,
      dwellMs,
      thresholdPercent,
      creativeHash,
    });
  }, [
    clearTimers,
    config.apiUrl,
    creativeHash,
    customOverride,
    dwellMs,
    emitDisplayImpression,
    extraContext,
    observeRef,
    onEmitComplete,
    thresholdPercent,
    viewabilityThreshold,
  ]);

  useEffect(() => {
    const el = observeRef?.current ?? rootRef.current;
    if (!el || !config.consentGranted) return;

    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (!entry) return;
        const pct = Math.round(entry.intersectionRatio * 100);
        latestVisibleRef.current = pct;
        setVisiblePercent(pct);

        if (emitted.current) return;

        const hit = entry.isIntersecting && entry.intersectionRatio >= viewabilityThreshold;
        if (hit) {
          if (!dwellStartRef.current) {
            setState("watching");
            dwellStartRef.current = Date.now();
            setDwellElapsedMs(0);
            progressInterval.current = setInterval(() => {
              if (!dwellStartRef.current) return;
              const elapsed = Math.min(dwellMs, Date.now() - dwellStartRef.current);
              setDwellElapsedMs(elapsed);
            }, 40);
            dwellTimer.current = setTimeout(() => {
              void runEmit();
            }, dwellMs);
          }
        } else if (dwellStartRef.current) {
          clearTimers();
          setDwellElapsedMs(0);
          setState("cancelled");
        } else {
          setState((prev) => (prev === "cancelled" ? "cancelled" : "idle"));
        }
      },
      { threshold: [0, 0.1, 0.25, 0.35, viewabilityThreshold, 0.65, 0.85, 0.99] }
    );
    io.observe(el);
    return () => {
      io.disconnect();
      clearTimers();
    };
  }, [config.consentGranted, dwellMs, observeRef, runEmit, viewabilityThreshold, runNonce, replayNonce, clearTimers]);

  const prevReplayNonceRef = useRef(replayNonce);
  useEffect(() => {
    if (replayNonce !== prevReplayNonceRef.current) {
      prevReplayNonceRef.current = replayNonce;
      void refreshDisplayDecision();
    }
  }, [replayNonce, refreshDisplayDecision]);

  const handleReplay = useCallback(() => {
    emitted.current = false;
    clearTimers();
    setDwellElapsedMs(0);
    setState("idle");
    void refreshDisplayDecision();
    setRunNonce((n) => n + 1);
  }, [clearTimers, refreshDisplayDecision]);

  if (!config.consentGranted) {
    return (
      <div className="relative w-full max-w-xl rounded-xl border border-amber-500/40 bg-amber-950/30 p-4 text-sm text-amber-100">
        <strong className="block text-amber-200">Measurement paused</strong>
        Enable consent in the toolbar to run live viewability checks, signed impressions, and RISC Zero receipt
        previews.
      </div>
    );
  }

  const safeClickUrl = sanitizeExternalUrl(serverCreative?.clickUrl);
  const safeAssetUrl = serverCreative ? resolvePublisherAssetUrl(serverCreative.assetUrl) : "";
  const dwellPct = Math.min(100, Math.round((dwellElapsedMs / Math.max(1, dwellMs)) * 100));

  return (
    <div
      className={`panorama-frame panorama-frame--${filmReel} mx-auto max-w-xl`}
      data-panorama-frame={filmReel}
    >
      <div
        ref={rootRef}
        className="panorama-ad-display relative w-full overflow-hidden rounded-xl border border-[rgba(227,211,255,0.28)] bg-[rgba(16,7,46,0.85)] shadow-[0_12px_40px_rgba(0,0,0,0.35)]"
        data-panorama-surface="display"
        data-panorama-state={state}
      >
      <span className="absolute h-px w-px overflow-hidden whitespace-nowrap">{label}</span>

      {/* Top HUD: live viewability meter + status pill */}
      {!hideHeader ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-black/35 px-3 py-1.5 text-[10.5px]">
            <span className="inline-flex items-center gap-1.5 text-violet-200 whitespace-nowrap">
              <Eye size={12} aria-hidden />
              <span>
                Visible <strong>{visiblePercent}%</strong>{" "}
                <span className="text-violet-300/75">(need ≥{thresholdPercent}%)</span>
              </span>
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-wide whitespace-nowrap ${
                state === "emitted"
                  ? "bg-emerald-500/20 text-emerald-200 border border-emerald-400/40"
                  : state === "error"
                    ? "bg-amber-500/20 text-amber-200 border border-amber-400/40"
                    : state === "cancelled"
                      ? "bg-rose-500/20 text-rose-200 border border-rose-400/40"
                      : state === "watching"
                        ? "bg-violet-500/25 text-violet-100 border border-violet-400/45"
                        : "bg-white/10 text-violet-200/80 border border-white/15"
              }`}
            >
              {state === "emitted" ? (
                <>
                  <CheckCircle2 size={11} aria-hidden /> Verified view
                </>
              ) : state === "error" ? (
                <>
                  <AlertTriangle size={11} aria-hidden /> Receipt ready (local)
                </>
              ) : state === "cancelled" ? (
                "Cancelled — scrolled early"
              ) : state === "watching" ? (
                `Holding ${dwellElapsedMs}/${dwellMs}ms`
              ) : customOverride ? (
                "Custom ad · ready"
              ) : serverCreative && safeAssetUrl ? (
                "Panorama · served"
              ) : (
                "Panorama · ready"
              )}
            </span>
          </div>

          {/* Smooth dwell progress bar */}
          <div className="h-1 w-full bg-white/10" role="progressbar" aria-valuenow={dwellPct} aria-valuemin={0} aria-valuemax={100} aria-label="Viewability dwell progress">
            <div
              className={`h-full transition-[width] duration-75 ${
                state === "emitted"
                  ? "bg-emerald-400"
                  : state === "error"
                    ? "bg-amber-400"
                    : state === "cancelled"
                      ? "bg-rose-400"
                      : "bg-violet-400"
              }`}
              style={{ width: `${state === "emitted" || state === "error" ? 100 : dwellPct}%` }}
            />
          </div>
        </>
      ) : null}

      <div data-panorama-body="true" className="px-4 py-3.5 sm:px-6 sm:py-4">
        {useAdDecision && displayDecisionLoading ? (
          <div className="relative mx-auto w-full max-w-lg">
            <div className="opacity-95">{children}</div>
            <p
              className="pointer-events-none absolute bottom-2 left-2 right-2 rounded-md bg-black/65 px-2 py-1.5 text-center text-[11px] font-medium text-violet-100"
              aria-live="polite"
            >
              Fetching live decision from market-api…
            </p>
          </div>
        ) : !customOverride && serverCreative && safeAssetUrl && !serverImgBroken ? (
          safeClickUrl ? (
            <a
              href={safeClickUrl}
              target="_blank"
              rel="noopener noreferrer sponsored"
              onClick={() => {
                void emitDisplayClick(safeClickUrl, {
                  source: "panorama-display-ad",
                  filmReel,
                  label,
                });
              }}
              className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={safeAssetUrl}
                alt={serverCreative.title || label}
                width={serverCreative.width}
                height={serverCreative.height}
                className="mx-auto block h-auto max-h-[min(80vh,520px)] w-full rounded-lg object-contain bg-white/5"
                loading="eager"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setServerImgBroken(true)}
              />
            </a>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={safeAssetUrl}
              alt={serverCreative.title || label}
              width={serverCreative.width}
              height={serverCreative.height}
              className="mx-auto block h-auto max-h-[min(80vh,520px)] w-full rounded-lg object-contain bg-white/5"
              loading="eager"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setServerImgBroken(true)}
            />
          )
        ) : (
          <div className="mx-auto w-full max-w-lg">
            {children}
            {!customOverride && serverImgBroken ? (
              <p className="mt-2 text-center text-[11px] text-amber-200/90">
                Served creative URL failed to load — showing bundled fallback.
              </p>
            ) : null}
          </div>
        )}
      </div>

      {!hideFooter ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-4 py-2.5 text-[11px] text-violet-200/90">
          <span className="font-mono text-[10px]">
            Correlation{" "}
            {effectiveConfig.correlationId
              ? `${effectiveConfig.correlationId.slice(0, 12)}…`
              : "initializing…"}
            {creativeHash ? ` · sha256:${creativeHash.slice(0, 8)}…` : ""}
          </span>
          <div className="flex items-center gap-2">
            {showReplay && (state === "emitted" || state === "error" || state === "cancelled") ? (
              <button
                type="button"
                onClick={handleReplay}
                className="inline-flex items-center gap-1 rounded-md border border-violet-400/40 bg-violet-500/15 px-2 py-0.5 text-[10px] font-semibold text-violet-100 hover:bg-violet-500/30 transition cursor-pointer"
              >
                <RotateCcw size={11} aria-hidden />
                Replay view check
              </button>
            ) : null}
            <span className="uppercase tracking-wide text-[10px] text-violet-300/80">{state}</span>
          </div>
        </div>
      ) : null}
      </div>
    </div>
  );
}
