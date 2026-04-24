"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  PanoramaAdProvider,
  PanoramaDisplayAd,
  PanoramaVideoAd,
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
      campaignId: "cmp_panorama_ad_network_demo",
      publisherId: "pub_landing_ad_network",
      placementDisplay: "demo-display-stars-leaderboard",
      placementVideo: "demo-video-stream-preroll",
      correlationId,
      consentGranted,
      riscZeroMode,
    }),
    [consentGranted, riscZeroMode, correlationId]
  );

  return (
    <PanoramaAdProvider config={config}>
      <section id="panorama-live-ad-network" className="copy mt-6">
        <h3>Live components (display + video)</h3>
        <p className="docs__prose">
          These are the production-shaped React primitives wired to the same config you would pass from a publisher app.
          They POST signed impressions to <code>/ingest/impression</code> when consent is on and{" "}
          <code>NEXT_PUBLIC_API_URL</code> points at a running market-api. The strip below shows the{" "}
          <strong>journal digest</strong> (sim) and receipt fields your prover lane should align with; for a
          display-only hero, use{" "}
          <Link href="/demo" className="underline">
            /demo
          </Link>
          .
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
        </div>

        <div className="grid gap-8 lg:grid-cols-2">
          <div>
            <h4 className="mb-3 text-sm font-semibold uppercase tracking-wide text-violet-200">Static display</h4>
            <PanoramaDisplayAd label="Panorama demo display advertisement">
              <img
                src="/demo/crypto-display-ad-demo.png"
                alt="Demo display creative"
                className="mx-auto block max-h-72 w-full rounded-lg object-contain"
                loading="lazy"
              />
            </PanoramaDisplayAd>
          </div>
          <div>
            <h4 className="mb-3 text-sm font-semibold uppercase tracking-wide text-cyan-200">Streaming-style video</h4>
            <PanoramaVideoAd
              label="Panorama demo streaming preroll sample"
              sources={[{ src: DEMO_VIDEO, type: "video/mp4" }]}
              muted
              playsInline
            />
          </div>
        </div>

        <div className="mt-8">
          <AdNetworkProofStrip />
        </div>
      </section>
    </PanoramaAdProvider>
  );
}
