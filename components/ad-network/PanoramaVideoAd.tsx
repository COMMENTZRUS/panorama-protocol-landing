"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { usePanoramaAd } from "./PanoramaAdContext";
import type { VideoMilestone } from "@/lib/ad-network/types";

type Source = { src: string; type: string };

type PanoramaVideoAdProps = {
  label: string;
  poster?: string;
  sources: Source[];
  /** Muted required for most autoplay policies. */
  muted?: boolean;
  playsInline?: boolean;
};

const ORDER: VideoMilestone[] = ["q25", "q50", "q75", "complete"];

/**
 * Streaming / in-browser video surface: quartile milestones map to
 * PLAYBACK_QUARTILES_V1 guest tag for RISC Zero–bound journals (simulated here).
 */
export function PanoramaVideoAd({
  label,
  poster,
  sources,
  muted = true,
  playsInline = true,
}: PanoramaVideoAdProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const { emitVideoMilestone, config } = usePanoramaAd();
  const fired = useRef<Set<VideoMilestone>>(new Set());
  const inFlight = useRef<Set<VideoMilestone>>(new Set());
  const [firedMilestones, setFiredMilestones] = useState<VideoMilestone[]>([]);
  const [lastMilestone, setLastMilestone] = useState<string>("—");

  useEffect(() => {
    fired.current.clear();
    inFlight.current.clear();
    setFiredMilestones([]);
    setLastMilestone("—");
  }, [config.consentGranted]);

  const onTime = useCallback(async () => {
    const v = videoRef.current;
    if (!v || !config.consentGranted || !v.duration || !Number.isFinite(v.duration)) return;
    const p = v.currentTime / v.duration;
    const milestones: { m: VideoMilestone; at: number }[] = [
      { m: "q25", at: 0.25 },
      { m: "q50", at: 0.5 },
      { m: "q75", at: 0.75 },
      { m: "complete", at: 0.995 },
    ];
    for (const { m, at } of milestones) {
      if (p >= at && !fired.current.has(m) && !inFlight.current.has(m)) {
        inFlight.current.add(m);
        try {
          const res = await emitVideoMilestone(m, {
            currentTime: v.currentTime,
            duration: v.duration,
            paused: v.paused,
            muted: v.muted,
          });
          // Mark attempted so offline/blocked networks don't re-fire 4x/sec on every timeupdate.
          fired.current.add(m);
          if (res.ok || !config.apiUrl) {
            setFiredMilestones((prev) => (prev.includes(m) ? prev : [...prev, m]));
            setLastMilestone(m);
          }
        } finally {
          inFlight.current.delete(m);
        }
      }
    }
  }, [config.apiUrl, config.consentGranted, emitVideoMilestone]);

  if (!config.consentGranted) {
    return (
      <div className="relative w-full max-w-xl rounded-xl border border-amber-500/40 bg-amber-950/30 p-4 text-sm text-amber-100">
        <strong className="block text-amber-200">Video ads paused</strong>
        Enable consent to emit quartile-bound playback events toward the same verifier + RISC Zero path as display.
      </div>
    );
  }

  return (
    <div
      className="panorama-ad-video relative w-full max-w-xl overflow-hidden rounded-xl border border-[rgba(227,211,255,0.28)] bg-black shadow-[0_12px_40px_rgba(0,0,0,0.45)]"
      data-panorama-surface="video"
    >
      <span className="absolute h-px w-px overflow-hidden whitespace-nowrap">{label}</span>
      <div className="absolute right-2 top-2 z-10 rounded bg-black/55 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-cyan-200">
        Panorama · video · RISC Zero–ready
      </div>
      <video
        ref={videoRef}
        className="aspect-video w-full bg-black object-cover"
        controls
        poster={poster}
        muted={muted}
        playsInline={playsInline}
        preload="metadata"
        onTimeUpdate={() => void onTime()}
      >
        {sources.map((s) => (
          <source key={s.src} src={s.src} type={s.type} />
        ))}
      </video>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-3 py-2 text-[11px] text-cyan-100/90">
        <span>
          Milestones: {ORDER.map((m) => (firedMilestones.includes(m) ? "●" : "○")).join(" ")}
        </span>
        <span>
          Last: <strong>{lastMilestone}</strong> · corr {config.correlationId.slice(0, 10)}…
        </span>
      </div>
    </div>
  );
}
