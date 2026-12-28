"use client";

import React, { useEffect, useMemo, useState } from "react";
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
import { resolveCdnAssetUrl } from "@/lib/cdnAssets";
import { getApiBaseUrl } from "@/lib/security";

const DEMO_VIDEO = "https://storage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4";

export default function LiveAdNetworkDemo() {
  const [consentGranted, setConsentGranted] = useState(true);
  const [riscZeroMode, setRiscZeroMode] = useState<"sim" | "exec">("sim");
  const [correlationId, setCorrelationId] = useState("");
  useEffect(() => {
    setCorrelationId(
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `corr_${Date.now().toString(36)}`
    );
  }, []);

  const config: PanoramaAdProviderConfig = useMemo(
    () => ({
      apiUrl: getApiBaseUrl(),
      campaignId: "cmp_panorama_display_network_seed",
      publisherId: "pub_landing_ad_network",
      placementDisplay: "demo-display-stars-leaderboard",
      placementVideo: "demo-video-preroll-streamy",
      correlationId,
      viewerKey: correlationId,
      consentGranted,
      riscZeroMode,
    }),
    [consentGranted, riscZeroMode, correlationId]
  );

  return (
    <PanoramaAdProvider config={config}>
      <section id="panorama-live-ad-network" className="copy mt-6">
        <h3>Interactive sandbox (display · video · dynamic · creator)</h3>
        <p className="docs__prose">
          Turn consent off to pause measurement right away, or keep it on and scroll or press play to watch verified ad
          receipts appear below. (AI chat sponsor ads &amp; Click Bounties live on{" "}
          <Link href="/agentic-ad-commerce" className="underline text-violet-200">
            /agentic-ad-commerce
          </Link>{" "}
          and{" "}
          <Link href="/saas/advertiser?tab=bounties" className="underline text-violet-200">
            Advertiser Studio
          </Link>
          .)
        </p>

        <div className="mb-5 flex flex-wrap items-center gap-4 text-sm">
          <label className="flex cursor-pointer items-center gap-2 text-[#e6dbf5]">
            <input
              type="checkbox"
              checked={consentGranted}
              onChange={(e) => setConsentGranted(e.target.checked)}
              className="h-4 w-4 rounded border-violet-400/50"
            />
            Measurement consent (required to send impressions)
          </label>
          <label className="flex items-center gap-2 text-[#e6dbf5]">
            <span className="text-violet-300/90">Verification mode</span>
            <select
              value={riscZeroMode}
              onChange={(e) => setRiscZeroMode(e.target.value as "sim" | "exec")}
              className="rounded-md border border-violet-400/40 bg-[#1a0d45] px-2 py-1 text-violet-100"
            >
              <option value="sim">Browser Preview (instant summary)</option>
              <option value="exec">Full Server Proof (RISC Zero 3.1)</option>
            </select>
          </label>
          <Link href="/demo" className="text-violet-300 underline text-sm">
            Single-unit walkthrough →
          </Link>
        </div>

        <div className="grid gap-8 lg:grid-cols-3">
          <div>
            <h4 className="mb-3 text-sm font-semibold uppercase tracking-wide text-violet-200">Static display</h4>
            <PanoramaDisplayAd label="Panorama static display ad">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={resolveCdnAssetUrl("/demo/crypto-display-ad-demo.webp")}
                alt="Demo display creative"
                className="mx-auto block max-h-72 w-full rounded-lg object-contain"
                loading="lazy"
              />
            </PanoramaDisplayAd>
          </div>
          <div>
            <h4 className="mb-3 text-sm font-semibold uppercase tracking-wide text-cyan-200">Video preroll</h4>
            <PanoramaVideoAd
              label="Panorama video preroll sample"
              sources={[{ src: DEMO_VIDEO, type: "video/mp4" }]}
              muted
              playsInline
            />
          </div>
          <div>
            <h4 className="mb-3 text-sm font-semibold uppercase tracking-wide text-emerald-200">Dynamic feed card</h4>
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
            Creator-hosted video
          </h4>
          <p className="mb-4 text-sm text-violet-200/80">
            The creator picks which sponsor preroll plays before their video, with automatic view verification and
            96.5% direct payout splits.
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
