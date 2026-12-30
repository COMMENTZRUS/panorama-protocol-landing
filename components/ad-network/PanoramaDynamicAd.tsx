"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { usePanoramaAd } from "./PanoramaAdContext";
import { emitSignedImpression } from "@/lib/ad-network/ingest";
import { newEventId } from "@/lib/ad-network/ids";
import { resolveCdnAssetUrl } from "@/lib/cdnAssets";
import { sanitizeExternalUrl } from "@/lib/security";

type PanoramaDynamicAdProps = {
  placementId: string;
  label: string;
  viewabilityThreshold?: number;
  dwellMs?: number;
};

/**
 * Dynamic native/feed ad slot: viewability-gated impression emitter with strict URL sanitization.
 */
export function PanoramaDynamicAd({
  placementId,
  label,
  viewabilityThreshold = 0.45,
  dwellMs = 750,
}: PanoramaDynamicAdProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const { effectiveConfig, displayDecision, resolvePublisherAssetUrl, recordEmit } = usePanoramaAd();
  const [state, setState] = useState<"idle" | "watching" | "emitted" | "error">("idle");
  const [remoteImgBroken, setRemoteImgBroken] = useState(false);
  const [fallbackImgBroken, setFallbackImgBroken] = useState(false);
  const dwellTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const emitted = useRef(false);

  useEffect(() => {
    setRemoteImgBroken(false);
  }, [displayDecision?.creative?.assetUrl]);

  useEffect(() => {
    emitted.current = false;
    setState("idle");
  }, [effectiveConfig.consentGranted, placementId]);

  const clearDwell = () => {
    if (dwellTimer.current) {
      clearTimeout(dwellTimer.current);
      dwellTimer.current = null;
    }
  };

  const runEmit = useCallback(async () => {
    if (emitted.current || !effectiveConfig.consentGranted) return;
    emitted.current = true;
    setState("emitted");
    const rect = rootRef.current?.getBoundingClientRect();
    const result = await emitSignedImpression({
      apiUrl: effectiveConfig.apiUrl,
      body: {
        eventId: newEventId("evt_dynamic"),
        placementId,
        campaignId: effectiveConfig.campaignId,
        adType: "dynamic",
        ...(displayDecision?.decisionId ? { decisionId: displayDecision.decisionId } : {}),
        ...(displayDecision?.decisionToken ? { decisionToken: displayDecision.decisionToken } : {}),
        ...(displayDecision?.creativeId ? { creativeId: displayDecision.creativeId } : {}),
      },
      telemetry: {
        correlationId: effectiveConfig.correlationId,
        publisherId: effectiveConfig.publisherId,
        surface: "dynamic",
        adType: "dynamic",
        context: {
          viewabilityThreshold,
          dwellMs,
          box: rect
            ? { w: Math.round(rect.width), h: Math.round(rect.height), top: Math.round(rect.top) }
            : null,
        },
      },
      riscZeroMode: effectiveConfig.riscZeroMode,
    });
    recordEmit(result);
    if (!result.ok) setState("error");
  }, [effectiveConfig, placementId, displayDecision, viewabilityThreshold, dwellMs, recordEmit]);

  useEffect(() => {
    const el = rootRef.current;
    if (!el || !effectiveConfig.consentGranted) return;

    const io = new IntersectionObserver(
      (entries) => {
        if (emitted.current) return;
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
  }, [effectiveConfig.consentGranted, viewabilityThreshold, dwellMs, runEmit]);

  if (!effectiveConfig.consentGranted) {
    return (
      <div className="relative w-full max-w-xl rounded-xl border border-amber-500/40 bg-amber-950/30 p-4 text-sm text-amber-100">
        <strong className="block text-amber-200">Dynamic ads paused</strong>
        Enable consent in the demo toolbar to render dynamic placements and emit viewability telemetry.
      </div>
    );
  }

  const safeClickUrl = sanitizeExternalUrl(displayDecision?.creative?.clickUrl);
  const resolvedRemoteImg = displayDecision?.creative?.assetUrl
    ? resolvePublisherAssetUrl(displayDecision.creative.assetUrl).trim()
    : "";
  const fallbackImgUrl = resolveCdnAssetUrl("/demo/adexample.webp").trim();
  const safeImgUrl =
    !remoteImgBroken && resolvedRemoteImg
      ? resolvedRemoteImg
      : !fallbackImgBroken && fallbackImgUrl
        ? fallbackImgUrl
        : "";
  const safeImgAlt =
    (displayDecision?.creative?.title || "").trim() ||
    (label || "").trim() ||
    "Panorama sponsored feed creative";

  return (
    <div
      ref={rootRef}
      className="panorama-ad-dynamic relative w-full max-w-xl overflow-hidden rounded-xl border border-emerald-400/30 bg-[rgba(10,22,40,0.85)] shadow-[0_12px_40px_rgba(0,0,0,0.35)]"
      data-panorama-surface="dynamic"
      data-panorama-state={state}
    >
      <span className="absolute h-px w-px overflow-hidden whitespace-nowrap">{label}</span>
      <div className="absolute right-2 top-2 z-10 rounded bg-black/55 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-200">
        Panorama · dynamic
      </div>
      <div className="px-5 pb-4 pt-10">
        {safeImgUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={safeImgUrl}
            alt={safeImgAlt}
            className="mx-auto block max-h-56 w-full rounded-lg object-contain bg-white/5"
            loading="eager"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => {
              if (!remoteImgBroken && resolvedRemoteImg && safeImgUrl === resolvedRemoteImg) {
                setRemoteImgBroken(true);
              } else {
                setFallbackImgBroken(true);
              }
            }}
          />
        ) : null}
        <p className="mt-3 text-xs text-emerald-100/90">
          Placement <code>{placementId}</code> · campaign <code>{effectiveConfig.campaignId}</code>
        </p>
        {safeClickUrl ? (
          <a
            href={safeClickUrl}
            target="_blank"
            rel="noopener noreferrer sponsored"
            className="mt-2 inline-block text-xs font-semibold text-emerald-300 underline"
          >
            Learn more
          </a>
        ) : null}
      </div>
      <div className="flex items-center justify-between border-t border-white/10 px-4 py-2 text-[11px] text-emerald-200/85">
        <span>Correlation {effectiveConfig.correlationId.slice(0, 12)}…</span>
        <span className="uppercase tracking-wide">{state}</span>
      </div>
    </div>
  );
}
