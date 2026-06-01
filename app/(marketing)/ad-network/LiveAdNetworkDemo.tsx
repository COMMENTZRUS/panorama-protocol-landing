"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  PanoramaAdProvider,
  PanoramaDisplayAd,
  PanoramaVideoAd,
  PanoramaCreatorVideoPlayer,
  PanoramaDynamicAd,
  AdNetworkProofStrip,
} from "@/components/ad-network";
import type { PanoramaAdProviderConfig } from "@/lib/ad-network/types";

const DEMO_VIDEO = "https://storage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4";

export default function LiveAdNetworkDemo() {
  const [consentGranted, setConsentGranted] = useState(true);
  const [riscZeroMode, setRiscZeroMode] = useState<"sim" | "exec">("sim");
  const correlationId = useMemo(() => {
    if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
    return `corr_${Date.now().toString(36)}`;
  }, []);

  const config: PanoramaAdProviderConfig = useMemo(
    () => ({
      apiUrl: process.env.NEXT_PUBLIC_API_URL || "http://localhost:4010",
      campaignId: "cmp_panorama_display_network_seed",
      publisherId: "pub_landing_ad_network",
      placementDisplay: "demo-display-stars-leaderboard",
      placementVideo: "demo-video-preroll-streamy",
      correlationId,
      viewerKey: correlationId,
      ...(process.env.NEXT_PUBLIC_PANORAMA_DISPLAY_ADS_KEY
        ? { displayAdsApiKey: process.env.NEXT_PUBLIC_PANORAMA_DISPLAY_ADS_KEY }
        : {}),
      consentGranted,
      riscZeroMode,
    }),
    [consentGranted, riscZeroMode, correlationId]
  );

  return (
    <PanoramaAdProvider config={config}>
      <section id="panorama-live-ad-network" className="copy mt-6">
        <h3>Live components (static · video · dynamic)</h3>
        <p className="docs__prose">
          All three canonical ad types from the protocol taxonomy. Each emits signed impressions to{" "}
          <code>/ingest/impression</code> with the matching proof guest tag when consent is on.
        </p>

        <div className="mb-5 flex flex-wrap items-center gap-4 text-sm">
          <label className="flex cursor-pointer items-center gap-2 text-[#e6dbf5]">
            <input
              type="checkbox"
              checked={consentGranted}
              onChange={(e) => setConsentGranted(e.target.checked)}
              className="h-4 w-4 rounded border-violet-400/50"
            />
            Measurement consent (required for emits)
          </label>
          <label className="flex items-center gap-2 text-[#e6dbf5]">
            <span className="text-violet-300/90">RISC Zero</span>
            <select
              value={riscZeroMode}
              onChange={(e) => setRiscZeroMode(e.target.value as "sim" | "exec")}
              className="rounded-md border border-violet-400/40 bg-[#1a0d45] px-2 py-1 text-violet-100"
            >
              <option value="sim">sim (journal digest here)</option>
              <option value="exec">exec (prover service — not run client-side)</option>
            </select>
          </label>
          <Link href="/demo" className="text-violet-300 underline text-sm">
            Film-reel demo →
          </Link>
        </div>

        <div className="grid gap-8 lg:grid-cols-3">
          <div>
            <h4 className="mb-3 text-sm font-semibold uppercase tracking-wide text-violet-200">Static</h4>
            <PanoramaDisplayAd label="Panorama static display ad">
              <img
                src="/demo/crypto-display-ad-demo.png"
                alt="Demo display creative"
                className="mx-auto block max-h-72 w-full rounded-lg object-contain"
                loading="lazy"
              />
            </PanoramaDisplayAd>
          </div>
          <div>
            <h4 className="mb-3 text-sm font-semibold uppercase tracking-wide text-cyan-200">Video</h4>
            <PanoramaVideoAd
              label="Panorama video preroll sample"
              sources={[{ src: DEMO_VIDEO, type: "video/mp4" }]}
              muted
              playsInline
            />
          </div>
          <div>
            <h4 className="mb-3 text-sm font-semibold uppercase tracking-wide text-emerald-200">Dynamic</h4>
            <PanoramaDynamicAd
              placementId="demo-dynamic-feed-card"
              label="Panorama dynamic feed card"
              viewabilityThreshold={0.45}
              dwellMs={750}
            />
          </div>
        </div>

        <div className="mt-8">
          <h4 className="mb-3 text-sm font-semibold uppercase tracking-wide text-fuchsia-200">
            Creator video (YouTube-style)
          </h4>
          <p className="mb-4 text-sm text-violet-200/80">
            Creators host content and pick which preroll creative plays — not an auction default. Playback
            manifest from <code>/v1/creator-videos/:id/playback</code>.
          </p>
          <PanoramaCreatorVideoPlayer videoId="cv_demo_streamy_bunny" />
        </div>

        <div className="mt-8">
          <AdNetworkProofStrip />
        </div>
      </section>
    </PanoramaAdProvider>
  );
}
