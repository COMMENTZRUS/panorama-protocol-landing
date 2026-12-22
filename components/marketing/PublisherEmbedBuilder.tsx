"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Check, Code2, Copy } from "lucide-react";
import {
  buildEmbedSnippet,
  FILM_REEL_OPTIONS,
  sanitizeEmbedId,
  type FilmReelStyle,
} from "@/lib/embedSnippet";

type EmbedFormat = "display-300x250" | "display-728x90" | "video-preroll" | "dynamic-card";
type EmbedMode = "loader" | "iframe" | "react";

const DEFAULT_PUBLIC_API_URL = "https://panorama-market-api-production.up.railway.app";

const FORMAT_META: Record<EmbedFormat, { label: string; w: number; h: number; component: string }> = {
  "display-300x250": { label: "300×250 Display", w: 300, h: 250, component: "PanoramaDisplayAd" },
  "display-728x90": { label: "728×90 Leaderboard", w: 728, h: 90, component: "PanoramaDisplayAd" },
  "video-preroll": { label: "Video Preroll", w: 640, h: 360, component: "PanoramaVideoAd" },
  "dynamic-card": { label: "Dynamic Feed Card", w: 360, h: 280, component: "PanoramaDynamicAd" },
};

/** 30-second self-serve snippet generator for publishers. */
export function PublisherEmbedBuilder() {
  const [format, setFormat] = useState<EmbedFormat>("display-300x250");
  const [filmReel, setFilmReel] = useState<FilmReelStyle>("none");
  const [mode, setMode] = useState<EmbedMode>("loader");
  const [placementInput, setPlacementInput] = useState("pub_my_site-banner-1");
  const [publisherInput, setPublisherInput] = useState("pub_my_site");
  const [ftdpEnabled, setFtdpEnabled] = useState(false);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const placementId = sanitizeEmbedId(placementInput, "pub_my_site-banner-1", true);
  const publisherId = sanitizeEmbedId(publisherInput, "pub_my_site", true);
  const meta = FORMAT_META[format];

  const snippet = useMemo(() => {
    if (mode === "loader") {
      return buildEmbedSnippet({
        publisherId,
        placementId,
        apiUrl: DEFAULT_PUBLIC_API_URL,
        width: meta.w,
        height: meta.h,
        filmReel,
        ftdpEnabled,
      });
    }

    if (mode === "iframe") {
      return `<iframe
  title="Panorama verified ad — ${placementId}"
  src="https://panoramaprotocol.com/embed/commentprotocol-stars-panorama.html?placementId=${encodeURIComponent(
    placementId
  )}&publisherId=${encodeURIComponent(publisherId)}"
  width="${meta.w}"
  height="${meta.h}"
  style="border:0;border-radius:12px;max-width:100%;"
  loading="lazy"
  sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
></iframe>`;
    }

    if (format === "video-preroll") {
      return `import { PanoramaAdProvider, PanoramaVideoAd } from "@/components/ad-network";

export function MyVideoSlot() {
  return (
    <PanoramaAdProvider
      config={{
        apiUrl: process.env.NEXT_PUBLIC_API_URL || "",
        publisherId: "${publisherId}",
        campaignId: "cmp_panorama_display_network_seed",
        placementDisplay: "${placementId}",
        placementVideo: "${placementId}",
        correlationId: crypto.randomUUID(),
        consentGranted: true,
        riscZeroMode: "sim",
      }}
    >
      <PanoramaVideoAd
        label="${placementId}"
        sources={[{ src: "https://your-cdn.example/preroll.mp4", type: "video/mp4" }]}
        muted
        playsInline
      />
    </PanoramaAdProvider>
  );
}`;
    }

    if (format === "dynamic-card") {
      return `import { PanoramaAdProvider, PanoramaDynamicAd } from "@/components/ad-network";

export function MyFeedCard() {
  return (
    <PanoramaAdProvider
      config={{
        apiUrl: process.env.NEXT_PUBLIC_API_URL || "",
        publisherId: "${publisherId}",
        campaignId: "cmp_panorama_display_network_seed",
        placementDisplay: "${placementId}",
        placementVideo: "${placementId}",
        correlationId: crypto.randomUUID(),
        consentGranted: true,
        riscZeroMode: "sim",
      }}
    >
      <PanoramaDynamicAd
        placementId="${placementId}"
        label="Sponsored feed card"
        viewabilityThreshold={0.45}
        dwellMs={750}
      />
    </PanoramaAdProvider>
  );
}`;
    }

    return `import { PanoramaAdProvider, PanoramaDisplayAd } from "@/components/ad-network";

export function MyBannerSlot() {
  return (
    <PanoramaAdProvider
      config={{
        apiUrl: process.env.NEXT_PUBLIC_API_URL || "",
        publisherId: "${publisherId}",
        campaignId: "cmp_panorama_display_network_seed",
        placementDisplay: "${placementId}",
        placementVideo: "${placementId}",
        correlationId: crypto.randomUUID(),
        consentGranted: true,
        riscZeroMode: "sim",
      }}
    >
      <PanoramaDisplayAd
        label="Panorama ${meta.label}"
        viewabilityThreshold={0.45}
        dwellMs={750}
        filmReel="${filmReel}"
      >
        <div style={{ width: ${meta.w}, height: ${meta.h} }}>Fallback creative</div>
      </PanoramaDisplayAd>
    </PanoramaAdProvider>
  );
}`;
  }, [filmReel, format, ftdpEnabled, meta.h, meta.label, meta.w, mode, placementId, publisherId]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="copy" aria-label="Publisher embed snippet builder">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-violet-300 flex items-center gap-1.5">
            <Code2 size={13} aria-hidden /> 30-second self-serve publisher setup
          </p>
          <h3 className="mt-0.5">Generate your embed snippet</h3>
          <p className="mt-1 text-xs text-violet-200/80">
            Want a live Mainnet-Beta Publisher ID &amp; active ad slot immediately?{" "}
            <Link href="/marketplace/self-serve" className="underline text-emerald-300 font-semibold">
              Self-register with your Solana wallet →
            </Link>
          </p>
        </div>
        <div className="flex gap-1.5" role="group" aria-label="Snippet language">
          <button
            type="button"
            onClick={() => setMode("loader")}
            className={`rounded-lg px-3 py-1 text-xs font-semibold cursor-pointer transition ${
              mode === "loader"
                ? "bg-violet-400 text-[#14072c]"
                : "border border-violet-400/35 bg-black/25 text-violet-200 hover:bg-violet-500/20"
            }`}
          >
            Live JS Loader
          </button>
          <button
            type="button"
            onClick={() => setMode("iframe")}
            className={`rounded-lg px-3 py-1 text-xs font-semibold cursor-pointer transition ${
              mode === "iframe"
                ? "bg-violet-400 text-[#14072c]"
                : "border border-violet-400/35 bg-black/25 text-violet-200 hover:bg-violet-500/20"
            }`}
          >
            Static Badge Preview &lt;iframe&gt;
          </button>
          <button
            type="button"
            onClick={() => setMode("react")}
            className={`rounded-lg px-3 py-1 text-xs font-semibold cursor-pointer transition ${
              mode === "react"
                ? "bg-violet-400 text-[#14072c]"
                : "border border-violet-400/35 bg-black/25 text-violet-200 hover:bg-violet-500/20"
            }`}
          >
            React / Next.js
          </button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs mb-4">
        <label className="block">
          <span className="mb-1 block text-violet-200 font-medium">Ad format</span>
          <select
            value={format}
            onChange={(e) => setFormat(e.target.value as EmbedFormat)}
            className="w-full rounded-lg border border-violet-400/35 bg-[#120733] px-3 py-2 text-violet-100"
          >
            {(Object.keys(FORMAT_META) as EmbedFormat[]).map((k) => (
              <option key={k} value={k}>
                {FORMAT_META[k].label}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-violet-200 font-medium">Display frame style</span>
          <select
            value={filmReel}
            onChange={(e) => setFilmReel(e.target.value as FilmReelStyle)}
            className="w-full rounded-lg border border-violet-400/35 bg-[#120733] px-3 py-2 text-violet-100"
          >
            {FILM_REEL_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-violet-200 font-medium">Placement ID</span>
          <input
            type="text"
            value={placementInput}
            onChange={(e) => setPlacementInput(e.target.value)}
            maxLength={64}
            className="w-full rounded-lg border border-violet-400/35 bg-[#120733] px-3 py-2 font-mono text-violet-100"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-violet-200 font-medium">Publisher ID</span>
          <input
            type="text"
            value={publisherInput}
            onChange={(e) => setPublisherInput(e.target.value)}
            maxLength={64}
            className="w-full rounded-lg border border-violet-400/35 bg-[#120733] px-3 py-2 font-mono text-violet-100"
          />
        </label>
      </div>

      {mode === "loader" ? (
        <label className="mb-4 flex items-start gap-2 rounded-lg border border-violet-400/25 bg-[#120733]/70 px-3 py-2 text-xs text-violet-100 cursor-pointer">
          <input
            type="checkbox"
            checked={ftdpEnabled}
            onChange={(e) => setFtdpEnabled(e.target.checked)}
            className="mt-0.5 accent-emerald-400"
          />
          <span>
            <strong>Optional opt-in:</strong> enable zero-PII FTDP Data Union signals (defaults to{" "}
            <code>false</code>; only emits when your page also grants consent via{" "}
            <code>consentGranted: true</code> or <code>window.__FTDP_CONSENT__ = true</code>).
          </span>
        </label>
      ) : null}

      {mode === "iframe" ? (
        <p className="mb-4 rounded-lg border border-amber-400/35 bg-amber-500/10 px-3 py-2 text-xs text-amber-100">
          This iframe loads a static preview badge (<code>script-src &apos;none&apos;</code>) — it does not serve
          dynamic per-placement ads or Proof-of-Impression receipts. Use <strong>Live JS Loader</strong> for live ad
          delivery.
        </p>
      ) : null}

      <div className="relative">
        <pre className="docs__flow pr-24" style={{ fontSize: "0.78rem" }}>
          {snippet}
        </pre>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-md border border-violet-400/40 bg-[#1a0d45] px-2.5 py-1 text-xs font-semibold text-violet-100 hover:bg-violet-500/30 transition cursor-pointer"
        >
          {copied ? <Check size={13} aria-hidden /> : <Copy size={13} aria-hidden />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
    </section>
  );
}
