"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePanoramaAd } from "./PanoramaAdContext";
import { emitSignedImpression } from "@/lib/ad-network/ingest";
import { newEventId } from "@/lib/ad-network/ids";
import type { VideoMilestone } from "@/lib/ad-network/types";
import { sanitizeExternalUrl, sanitizeMediaUrl } from "@/lib/security";

type Source = { src: string; type: string };

type PlaybackAdSlot = {
  slotId: string;
  slotType: string;
  sortOrder?: number;
  midrollAtPercent?: number | null;
  campaignId: string | null;
  creativeId: string;
  placementId: string | null;
  decisionId?: string | null;
  decisionToken?: string | null;
  creative: {
    title?: string;
    poster?: string;
    sources?: Source[];
    clickUrl?: string;
    durationHintSec?: number | null;
  };
};

type AdPolicy = {
  skipAfterSec: number;
  maxAdDurationSec: number;
  defaultMidrollAtPercent: number;
};

type PlaybackManifest = {
  videoId: string;
  title: string;
  poster?: string | null;
  sources: Source[];
  placementId?: string | null;
  decisionId?: string | null;
  decisionToken?: string | null;
  adPolicy?: AdPolicy;
  adSlots: PlaybackAdSlot[];
};

type Phase = "loading" | "ad" | "content" | "done" | "error";

const MILESTONES: { m: VideoMilestone; at: number }[] = [
  { m: "q25", at: 0.25 },
  { m: "q50", at: 0.5 },
  { m: "q75", at: 0.75 },
  { m: "complete", at: 0.995 },
];

type PanoramaCreatorVideoPlayerProps = {
  videoId: string;
  className?: string;
};

/**
 * YouTube-style creator video: preroll → content (with midroll breaks) → postroll.
 * Ad quartiles emit PLAYBACK_QUARTILES_V1 via the Panorama ingest path.
 */
export function PanoramaCreatorVideoPlayer({ videoId, className = "" }: PanoramaCreatorVideoPlayerProps) {
  const { effectiveConfig, recordEmit } = usePanoramaAd();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const adStartedAt = useRef<number>(0);
  const fired = useRef<Set<string>>(new Set());
  const inFlight = useRef<Set<string>>(new Set());
  const playedSlotIds = useRef<Set<string>>(new Set());
  const contentResumeAt = useRef(0);

  const [manifest, setManifest] = useState<PlaybackManifest | null>(null);
  const [phase, setPhase] = useState<Phase>("loading");
  const [error, setError] = useState<string | null>(null);
  const [activeSlot, setActiveSlot] = useState<PlaybackAdSlot | null>(null);
  const [lastMilestone, setLastMilestone] = useState("—");
  const [firedMilestones, setFiredMilestones] = useState<VideoMilestone[]>([]);
  const [adElapsedSec, setAdElapsedSec] = useState(0);

  const adPolicy = manifest?.adPolicy || {
    skipAfterSec: 5,
    maxAdDurationSec: 120,
    defaultMidrollAtPercent: 0.5,
  };

  const slotsByType = useMemo(() => {
    const slots = manifest?.adSlots || [];
    return {
      preroll: slots.filter((s) => s.slotType === "preroll").sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
      midroll: slots.filter((s) => s.slotType === "midroll").sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
      postroll: slots.filter((s) => s.slotType === "postroll").sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
    };
  }, [manifest]);

  const startAd = useCallback((slot: PlaybackAdSlot) => {
    fired.current.clear();
    inFlight.current.clear();
    setFiredMilestones([]);
    setLastMilestone("—");
    adStartedAt.current = Date.now();
    setAdElapsedSec(0);
    setActiveSlot(slot);
    setPhase("ad");
  }, []);

  const startContent = useCallback((resumeAt = 0) => {
    contentResumeAt.current = resumeAt;
    setActiveSlot(null);
    setPhase("content");
    fired.current.clear();
    inFlight.current.clear();
    setFiredMilestones([]);
    setLastMilestone("—");
  }, []);

  useEffect(() => {
    let cancelled = false;
    setPhase("loading");
    setError(null);
    setManifest(null);
    playedSlotIds.current.clear();

    const safeBase = sanitizeExternalUrl(effectiveConfig.apiUrl);
    if (!safeBase) {
      setError("Playback API URL is not configured");
      setPhase("error");
      return;
    }
    const base = safeBase.replace(/\/$/, "");
    void (async () => {
      try {
        const res = await fetch(`${base}/v1/creator-videos/${encodeURIComponent(videoId)}/playback`);
        if (cancelled) return;
        if (!res.ok) {
          const text = await res.text();
          setError(`Playback ${res.status}: ${text.slice(0, 120)}`);
          setPhase("error");
          return;
        }
        const json = (await res.json()) as { data?: PlaybackManifest };
        const data = json?.data;
        if (!data?.sources?.length) {
          setError("No content sources in playback manifest");
          setPhase("error");
          return;
        }
        setManifest(data);
        const firstPreroll = (data.adSlots || []).find((s) => s.slotType === "preroll");
        if (firstPreroll) {
          startAd(firstPreroll);
        } else {
          startContent(0);
        }
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : String(e));
          setPhase("error");
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [videoId, effectiveConfig.apiUrl, startAd, startContent]);

  const emitSlotMilestone = useCallback(
    async (slot: PlaybackAdSlot, milestone: VideoMilestone, ctx: Record<string, unknown>) => {
      if (!effectiveConfig.consentGranted) return { ok: false };
      const key = `${slot.slotId}:${milestone}`;
      if (fired.current.has(key) || inFlight.current.has(key)) return { ok: true };
      inFlight.current.add(key);
      try {
        const eventId = newEventId("evt_creator_video");
        const placementId =
          slot.placementId || effectiveConfig.placementVideo || manifest?.placementId || "creator-video";
        const decisionId = slot.decisionId || manifest?.decisionId || undefined;
        const decisionToken = slot.decisionToken || manifest?.decisionToken || undefined;
        const result = await emitSignedImpression({
          apiUrl: effectiveConfig.apiUrl,
          body: {
            eventId,
            placementId,
            campaignId: slot.campaignId || effectiveConfig.campaignId || "",
            creativeId: slot.creativeId,
            adType: "video",
            quartile: milestone,
            ...(decisionId ? { decisionId } : {}),
            ...(decisionToken ? { decisionToken } : {}),
            schemaVersion: 1,
            publisherId: effectiveConfig.publisherId,
            ...(effectiveConfig.viewerKey ? { viewerKey: effectiveConfig.viewerKey } : {}),
          },
          telemetry: {
            correlationId: effectiveConfig.correlationId,
            publisherId: effectiveConfig.publisherId,
            adType: "video",
            surface: "video",
            context: {
              ...ctx,
              milestone,
              quartile: milestone,
              creatorVideoId: manifest?.videoId,
              slotId: slot.slotId,
              slotType: slot.slotType,
            },
          },
          riscZeroMode: effectiveConfig.riscZeroMode,
        });
        fired.current.add(key);
        if (result.ok) {
          setLastMilestone(milestone);
          setFiredMilestones((prev) => (prev.includes(milestone) ? prev : [...prev, milestone]));
        }
        recordEmit(result);
        return result;
      } finally {
        inFlight.current.delete(key);
      }
    },
    [effectiveConfig, manifest, recordEmit]
  );

  const finishAd = useCallback(() => {
    if (!activeSlot) return;
    playedSlotIds.current.add(activeSlot.slotId);

    if (activeSlot.slotType === "preroll") {
      startContent(0);
      return;
    }
    if (activeSlot.slotType === "midroll") {
      startContent(contentResumeAt.current);
      return;
    }
    if (activeSlot.slotType === "postroll") {
      setPhase("done");
      setActiveSlot(null);
    }
  }, [activeSlot, startContent]);

  const onAdTime = useCallback(async () => {
    const v = videoRef.current;
    if (!v || !activeSlot || phase !== "ad" || !effectiveConfig.consentGranted) return;

    const elapsed = (Date.now() - adStartedAt.current) / 1000;
    setAdElapsedSec(elapsed);
    if (adPolicy.maxAdDurationSec > 0 && elapsed >= adPolicy.maxAdDurationSec) {
      finishAd();
      return;
    }

    if (!v.duration || !Number.isFinite(v.duration)) return;
    const p = v.currentTime / v.duration;
    for (const { m, at } of MILESTONES) {
      if (p >= at) {
        await emitSlotMilestone(activeSlot, m, {
          currentTime: v.currentTime,
          duration: v.duration,
          paused: v.paused,
          muted: v.muted,
        });
      }
    }
  }, [activeSlot, phase, effectiveConfig.consentGranted, adPolicy.maxAdDurationSec, emitSlotMilestone, finishAd]);

  const onContentTime = useCallback(() => {
    const v = videoRef.current;
    if (!v || phase !== "content" || !manifest || !v.duration || !Number.isFinite(v.duration)) return;
    const progress = v.currentTime / v.duration;
    for (const slot of slotsByType.midroll) {
      if (playedSlotIds.current.has(slot.slotId)) continue;
      const at =
        slot.midrollAtPercent ?? adPolicy.defaultMidrollAtPercent ?? 0.5;
      if (progress >= at) {
        contentResumeAt.current = v.currentTime;
        v.pause();
        startAd(slot);
        break;
      }
    }
  }, [phase, manifest, slotsByType.midroll, adPolicy.defaultMidrollAtPercent, startAd]);

  const onVideoEnded = useCallback(() => {
    if (phase === "ad") {
      finishAd();
      return;
    }
    if (phase === "content") {
      const nextPostroll = slotsByType.postroll.find((s) => !playedSlotIds.current.has(s.slotId));
      if (nextPostroll) {
        startAd(nextPostroll);
      } else {
        setPhase("done");
      }
    }
  }, [phase, finishAd, slotsByType.postroll, startAd]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v || phase !== "content") return;
    if (contentResumeAt.current > 0) {
      v.currentTime = contentResumeAt.current;
      contentResumeAt.current = 0;
    }
    void v.play().catch(() => undefined);
  }, [phase, activeSlot?.slotId]);

  const skipAd = useCallback(() => {
    if (phase !== "ad") return;
    finishAd();
  }, [phase, finishAd]);

  const canSkip = phase === "ad" && adElapsedSec >= adPolicy.skipAfterSec;

  if (!effectiveConfig.consentGranted) {
    return (
      <div className="rounded-xl border border-amber-500/40 bg-amber-950/30 p-4 text-sm text-amber-100">
        Enable measurement consent to play creator video with verified ad slots.
      </div>
    );
  }

  if (phase === "loading") {
    return (
      <div className={`rounded-xl border border-violet-400/30 bg-[#1a0d45]/60 p-6 text-sm text-violet-200 ${className}`}>
        Loading creator playback manifest…
      </div>
    );
  }

  if (phase === "error" || !manifest) {
    return (
      <div className={`rounded-xl border border-red-500/40 bg-red-950/30 p-4 text-sm text-red-100 ${className}`}>
        {error || "Playback unavailable"}
      </div>
    );
  }

  if (phase === "done") {
    return (
      <div className={`rounded-xl border border-violet-400/30 bg-[#1a0d45]/60 p-6 text-sm text-violet-100 ${className}`}>
        Finished: <strong>{manifest.title}</strong>
      </div>
    );
  }

  const isAd = phase === "ad" && activeSlot;
  const rawSources = isAd && activeSlot.creative?.sources?.length
    ? activeSlot.creative.sources
    : manifest.sources;
  const activeSources = rawSources
    .map((s) => ({ ...s, src: sanitizeMediaUrl(s.src) || "" }))
    .filter((s) => Boolean(s.src));
  const rawPoster = isAd
    ? activeSlot.creative?.poster || manifest.poster
    : manifest.poster;
  const activePoster = sanitizeMediaUrl(rawPoster);
  const label = isAd
    ? `Ad · ${activeSlot.creative?.title || activeSlot.slotType}`
    : manifest.title;

  return (
    <div
      className={`panorama-creator-video relative w-full max-w-2xl overflow-hidden rounded-xl border border-[rgba(227,211,255,0.28)] bg-black shadow-[0_12px_40px_rgba(0,0,0,0.45)] ${className}`}
      data-panorama-surface="creator-video"
      data-phase={phase}
      data-slot-type={activeSlot?.slotType || "content"}
    >
      <div
        className={`absolute left-2 top-2 z-10 rounded px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white ${
          isAd ? "bg-amber-600/90" : "bg-violet-700/90"
        }`}
      >
        {label}
      </div>
      <video
        key={`${phase}-${activeSlot?.slotId || "content"}-${activeSources[0]?.src}`}
        ref={videoRef}
        className="aspect-video w-full bg-black object-contain"
        controls
        autoPlay
        poster={activePoster || undefined}
        muted={isAd ? true : undefined}
        playsInline
        preload="metadata"
        onTimeUpdate={() => {
          if (phase === "ad") void onAdTime();
          if (phase === "content") onContentTime();
        }}
        onEnded={onVideoEnded}
      >
        {activeSources.map((s) => (
          <source key={s.src} src={s.src} type={s.type} />
        ))}
      </video>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-3 py-2 text-[11px] text-violet-100/90">
        <span>
          {isAd
            ? `${activeSlot.slotType} · milestones ${MILESTONES.map(({ m }) => (firedMilestones.includes(m) ? "●" : "○")).join(" ")}`
            : `Content · midrolls at ${slotsByType.midroll.map((s) => `${Math.round((s.midrollAtPercent ?? adPolicy.defaultMidrollAtPercent) * 100)}%`).join(", ") || "none"}`}
        </span>
        <span className="flex items-center gap-2">
          {isAd && canSkip && (
            <button
              type="button"
              onClick={skipAd}
              className="rounded border border-white/20 px-2 py-0.5 text-[10px] uppercase hover:bg-white/10"
            >
              Skip ad
            </button>
          )}
          <span>
            Last: <strong>{lastMilestone}</strong>
          </span>
        </span>
      </div>
    </div>
  );
}
