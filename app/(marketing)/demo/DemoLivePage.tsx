"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  MonitorSmartphone,
  Database,
  ShieldCheck,
  BadgeCheck,
  Coins,
  BrainCircuit,
  ArrowRight,
  Upload,
  Trash2,
  Bot,
  CheckCircle2,
  XCircle,
  Newspaper,
  Sparkles,
  Film,
  ShieldAlert,
  Eye,
  RotateCcw,
  AlertTriangle,
} from "lucide-react";
import {
  PanoramaAdProvider,
  PanoramaDisplayAd,
  PanoramaVideoAd,
  AdNetworkProofStrip,
  DisplayAdAnalyticsLive,
} from "@/components/ad-network";
import {
  ActiveAdBlockerBanner,
  GuidedWalkthroughPlayer,
  Tier2PublishCard,
} from "@/components/marketing/DemoExtras";
import type { PanoramaDisplayStatus, ViewabilityMetrics } from "@/components/ad-network/PanoramaDisplayAd";
import type { PanoramaAdProviderConfig } from "@/lib/ad-network/types";
import { FILM_REEL_OPTIONS, type FilmReelStyle } from "@/lib/embedSnippet";
import { resolveCdnAssetUrl } from "@/lib/cdnAssets";
import { getApiBaseUrl, sanitizeExternalUrl } from "@/lib/security";
import SplitterLiveVisualizer from "@/components/marketplace/SplitterLiveVisualizer";

/** Same landing URL as market-api seed for this demo placement (`cr_demo_adexample_topnews_crypto`). */
const DEMO_DISPLAY_CLICK_URL = "https://topnews.network/crypto";
const DEMO_DENIZEN_CLICK_URL = "https://topnews.network/denizen";
const DEMO_DEGEN_CLICK_URL = "https://topnews.network/degen";
const DENIZEN_AD_IMAGE = resolveCdnAssetUrl("/demo/topnews-denizen.webp");
const DEGEN_AD_IMAGE = resolveCdnAssetUrl("/demo/topnews-degen.webp");

const ALLOWED_IMAGE_MIMES = new Set(["image/png", "image/jpeg", "image/webp"]);
const ALLOWED_VIDEO_MIMES = new Set(["video/mp4", "video/webm"]);
const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB
const MAX_VIDEO_BYTES = 10 * 1024 * 1024; // 10 MB

type CustomCreative = {
  file: File;
  objectUrl: string;
  kind: "image" | "video";
  mime: string;
  fileName: string;
  sizeBytes: number;
  sha256: string;
};

type PublisherFrame = "showcase" | "news" | "stars";
type DisplaySize = "300x250" | "728x90";

type BotSimulationResult = {
  attemptedAt: string;
  visiblePercent: number;
  dwellMs: number;
  reason: string;
  payoutLamports: number;
};

async function computeFileSha256(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** Slot creative: PNG from `public/demo`, with inline SVG if the file is missing or blocked. */
function DemoDisplaySlotCreative() {
  const [pngBroken, setPngBroken] = useState(false);
  if (pngBroken) {
    return (
      <a
        href={DEMO_DISPLAY_CLICK_URL}
        target="_blank"
        rel="noreferrer noopener sponsored"
        className="mx-auto block w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
      >
        <svg
          role="img"
          aria-label="Sponsored crypto: Ostium RWA DEX spotlight on TopNews — Explore Today"
          viewBox="0 0 300 250"
          className="mx-auto h-auto w-full rounded-lg border border-violet-400/35 shadow-sm"
        >
          <defs>
            <linearGradient id="demo-ad-shine" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#7c3aed" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.15" />
            </linearGradient>
          </defs>
          <rect width="300" height="250" fill="url(#demo-ad-shine)" rx="12" />
          <text x="24" y="42" fill="#e9d5ff" fontSize="15" fontFamily="system-ui, sans-serif" fontWeight="600">
            Crypto and RWA
          </text>
          <text x="24" y="68" fill="#c4b5fd" fontSize="11" fontFamily="system-ui, sans-serif">
            Ostium · Blockworks · demo placement
          </text>
          <rect x="24" y="88" width="252" height="126" rx="8" fill="rgba(255,255,255,0.08)" />
          <text x="150" y="156" fill="#a78bfa" fontSize="10" textAnchor="middle" fontFamily="system-ui, sans-serif">
            Fallback (PNG failed to load)
          </text>
          <rect x="24" y="222" width="140" height="20" rx="4" fill="#7c3aed" />
          <text
            x="94"
            y="236"
            fill="#faf5ff"
            fontSize="10"
            textAnchor="middle"
            fontFamily="system-ui, sans-serif"
            fontWeight="600"
          >
            Explore
          </text>
        </svg>
      </a>
    );
  }
  return (
    <a
      href={DEMO_DISPLAY_CLICK_URL}
      target="_blank"
      rel="noreferrer noopener sponsored"
      className="mx-auto block w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={resolveCdnAssetUrl("/demo/adexample.webp")}
        alt="Sponsored crypto: Ostium RWA DEX on TopNews — Explore Today (opens topnews.network/crypto)"
        width={300}
        height={250}
        loading="eager"
        fetchPriority="high"
        decoding="async"
        className="mx-auto h-auto w-full rounded-lg object-contain shadow-sm"
        onError={() => setPngBroken(true)}
      />
    </a>
  );
}

function DemoSideAd({ href, src, alt }: { href: string; src: string; alt: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer noopener sponsored"
      aria-label={alt}
      className="demo-filmreel-slot demo-filmreel-slot--side focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 no-underline"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} loading="lazy" decoding="async" className="h-full w-full object-contain" />
    </a>
  );
}

const pipeline = [
  {
    id: "01",
    title: "Your ad slot",
    caption: "Checks consent and real screen visibility (≥45% for 0.75s), then sends a signed view event.",
    Icon: MonitorSmartphone,
  },
  {
    id: "02",
    title: "API safety check",
    caption: "Checks the signed ad ticket, blocks replays, and tags the event with a private tracking ID.",
    Icon: Database,
  },
  {
    id: "03",
    title: "RISC Zero 3.1 proof",
    caption:
      "Proves VIEWABILITY_V1, PLAYBACK_QUARTILES_V1, DYNAMIC_RENDER_V1, or AGENT_CITATION_V1 (instant preview here; Rust prover live).",
    Icon: ShieldCheck,
  },
  {
    id: "04",
    title: "Verifier check",
    caption: "Confirms the math receipt and payout rules match before any money moves.",
    Icon: BadgeCheck,
  },
  {
    id: "05",
    title: "Solana payout",
    caption: "Sends 96.5% straight to earners (3.5% fee) and updates your AI agent & FTDP reports.",
    Icon: Coins,
    ExtraIcon: BrainCircuit,
  },
];

export default function DemoLivePage() {
  const apiUrl = useMemo(() => getApiBaseUrl(), []);
  const [consentGranted, setConsentGranted] = useState(true);
  const [riscZeroMode, setRiscZeroMode] = useState<"sim" | "exec">("sim");
  const [publisherFrame, setPublisherFrame] = useState<PublisherFrame>("showcase");
  const [filmReel, setFilmReel] = useState<FilmReelStyle>("horizontal");
  const [displaySize, setDisplaySize] = useState<DisplaySize>("300x250");

  // BYOA state (client-side only — never uploaded to server)
  const [customCreative, setCustomCreative] = useState<CustomCreative | null>(null);
  const [customTitle, setCustomTitle] = useState("My Test Campaign");
  const [customClickUrl, setCustomClickUrl] = useState("https://panoramaprotocol.com");
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Viewability + bot fraud comparison state
  const [lastViewMetrics, setLastViewMetrics] = useState<ViewabilityMetrics | null>(null);
  const [botResult, setBotResult] = useState<BotSimulationResult | null>(null);
  const filmReelRef = useRef<HTMLDivElement | null>(null);
  const [reelStatus, setReelStatus] = useState<PanoramaDisplayStatus>({
    state: "idle",
    visiblePercent: 0,
    dwellElapsedMs: 0,
    dwellMs: 750,
    thresholdPercent: 45,
  });
  const [reelReplayNonce, setReelReplayNonce] = useState(0);

  const reelExtraContext = useMemo(
    () => ({
      reelUnitCount: 3,
      filmReelStyle: filmReel,
      verifiedReelSlots: [
        {
          position: "left",
          slotId: "demo-filmreel-topnews-denizen",
          label: "Top News Denizen",
          clickUrl: DEMO_DENIZEN_CLICK_URL,
        },
        {
          position: "center",
          slotId: "demo-page-crypto-display-ostium",
          label: "Top News Crypto · Ostium",
          clickUrl: DEMO_DISPLAY_CLICK_URL,
        },
        {
          position: "right",
          slotId: "demo-filmreel-topnews-degen",
          label: "Top News Degen",
          clickUrl: DEMO_DEGEN_CLICK_URL,
        },
      ],
    }),
    [filmReel]
  );

  const [correlationId, setCorrelationId] = useState("");
  useEffect(() => {
    setCorrelationId(
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `corr_${Date.now().toString(36)}`
    );
  }, []);

  // Revoke object URL on replacement or unmount
  useEffect(() => {
    return () => {
      if (customCreative?.objectUrl) {
        URL.revokeObjectURL(customCreative.objectUrl);
      }
    };
  }, [customCreative]);

  const handleFile = useCallback(async (file: File | null) => {
    setUploadError(null);
    if (!file) return;

    if (file.type === "image/svg+xml" || file.name.toLowerCase().endsWith(".svg")) {
      setUploadError("SVG uploads are blocked for XSS safety. Please use PNG, JPG, WebP, MP4, or WebM.");
      return;
    }

    const isImg = ALLOWED_IMAGE_MIMES.has(file.type);
    const isVid = ALLOWED_VIDEO_MIMES.has(file.type);
    if (!isImg && !isVid) {
      setUploadError("Unsupported file type. Upload a PNG, JPG, WebP image (≤ 2 MB) or MP4/WebM video (≤ 10 MB).");
      return;
    }

    if (isImg && file.size > MAX_IMAGE_BYTES) {
      setUploadError("Image is larger than 2 MB. Please compress or pick a smaller banner.");
      return;
    }
    if (isVid && file.size > MAX_VIDEO_BYTES) {
      setUploadError("Video is larger than 10 MB. Please pick a shorter preroll clip.");
      return;
    }

    try {
      const sha256 = await computeFileSha256(file);
      const objectUrl = URL.createObjectURL(file);
      setCustomCreative({
        file,
        objectUrl,
        kind: isImg ? "image" : "video",
        mime: file.type,
        fileName: file.name,
        sizeBytes: file.size,
        sha256,
      });
      setLastViewMetrics(null);
    } catch {
      setUploadError("Could not read file in your browser. Please try another file.");
    }
  }, []);

  const clearCustomCreative = useCallback(() => {
    setCustomCreative(null);
    setUploadError(null);
    setLastViewMetrics(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, []);

  const triggerBotSimulation = useCallback((mode: "hidden_pixel" | "mechanical_scroll" = "hidden_pixel") => {
    if (mode === "mechanical_scroll") {
      setBotResult({
        attemptedAt: new Date().toLocaleTimeString(),
        visiblePercent: 62,
        dwellMs: 180,
        reason:
          "HUMAN_TRAFFIC_V1 & VIEWABILITY_V1 rejected: mechanical linear scroll cadence + sub-threshold dwell (180 ms < 750 ms).",
        payoutLamports: 0,
      });
      return;
    }
    setBotResult({
      attemptedAt: new Date().toLocaleTimeString(),
      visiblePercent: 0,
      dwellMs: 0,
      reason: "VIEWABILITY_V1 policy rejected: visible 0% < 45% required, dwell 0 ms < 750 ms required.",
      payoutLamports: 0,
    });
  }, []);

  const safeCustomClickUrl = sanitizeExternalUrl(customClickUrl);
  const clickUrlInvalid = Boolean(customClickUrl.trim()) && !safeCustomClickUrl;

  const config: PanoramaAdProviderConfig = useMemo(
    () => ({
      apiUrl,
      campaignId: customCreative ? "cmp_byoa_client_sandbox" : "cmp_panorama_display_network_seed",
      publisherId: "pub_panorama_marketing_demo",
      placementDisplay:
        publisherFrame === "stars"
          ? "catalog-commentprotocol-stars-hero-display-300x250"
          : publisherFrame === "news"
            ? "catalog-topnews-network-display-300x250"
            : "demo-page-crypto-display-ostium",
      placementVideo: "demo-video-preroll-streamy",
      correlationId,
      consentGranted,
      riscZeroMode,
      useAdDecision: !customCreative,
    }),
    [apiUrl, consentGranted, riscZeroMode, correlationId, customCreative, publisherFrame]
  );

  // The active ad slot element (either custom uploaded image/video or default live banner)
  const renderAdSlot = () => {
    if (customCreative?.kind === "video") {
      return (
        <div className="w-full max-w-xl mx-auto">
          <PanoramaVideoAd
            label={customTitle || "Uploaded video preroll preview"}
            sources={[{ src: customCreative.objectUrl, type: customCreative.mime }]}
            muted
            playsInline
          />
        </div>
      );
    }

    const customImageBody = customCreative ? (
      safeCustomClickUrl ? (
        <a
          href={safeCustomClickUrl}
          target="_blank"
          rel="noreferrer noopener sponsored"
          className="mx-auto block w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={customCreative.objectUrl}
            alt={customTitle || customCreative.fileName}
            className={`mx-auto block w-full rounded-lg object-contain shadow-sm ${
              displaySize === "728x90" ? "max-h-[110px]" : "max-h-[320px]"
            }`}
          />
          {customTitle ? (
            <span className="mt-2 block text-center text-xs font-medium text-violet-100/90">
              {customTitle} · <span className="underline text-violet-300">{safeCustomClickUrl.replace(/^https?:\/\//, "")}</span>
            </span>
          ) : null}
        </a>
      ) : (
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={customCreative.objectUrl}
            alt={customTitle || customCreative.fileName}
            className={`mx-auto block w-full rounded-lg object-contain shadow-sm ${
              displaySize === "728x90" ? "max-h-[110px]" : "max-h-[320px]"
            }`}
          />
          {customTitle ? (
            <span className="mt-2 block text-center text-xs font-medium text-violet-100/90">{customTitle}</span>
          ) : null}
        </div>
      )
    ) : (
      <DemoDisplaySlotCreative />
    );

    const isShowcaseReel = publisherFrame === "showcase" && !customCreative;
    return (
      <PanoramaDisplayAd
        label={customCreative ? customTitle || customCreative.fileName : "Live Panorama demo: TopNews 3-ad film reel"}
        viewabilityThreshold={0.45}
        dwellMs={750}
        creativeHash={customCreative?.sha256}
        customOverride={Boolean(customCreative)}
        hideHeader={isShowcaseReel}
        hideFooter={isShowcaseReel}
        observeRef={isShowcaseReel ? filmReelRef : undefined}
        extraContext={isShowcaseReel ? reelExtraContext : undefined}
        replayNonce={isShowcaseReel ? reelReplayNonce : 0}
        onStatusChange={isShowcaseReel ? setReelStatus : undefined}
        filmReel={isShowcaseReel ? "none" : filmReel}
        onEmitComplete={setLastViewMetrics}
      >
        {customImageBody}
      </PanoramaDisplayAd>
    );
  };

  return (
    <div className="page demo-v3-page">
      <section className="hero">
        <p className="eyebrow">🧪 Interactive Proof of Impression Sandbox</p>
        <h1>Test a Live Ad—or Drop In Your Own 🚀</h1>
        <h2>
          Scroll the ad unit into view to watch the live viewability meter, simulate a bot pixel getting blocked, or
          upload your own banner/video to see how Panorama verifies it locally.
        </h2>
      </section>

      <ActiveAdBlockerBanner />

      <PanoramaAdProvider config={config}>
        <section className="copy demo-v3-live-ad-card" aria-label="Live display ad demo">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <div>
              <h2 className="demo-v3-live-ad__title">Live verifiable unit &amp; viewability meter</h2>
              <p className="text-[11px] text-violet-200/85 m-0">
                Watch the visibility % meter and 750 ms dwell bar fill up—scroll away early to cancel, or trigger a
                bot-pixel rejection below.
              </p>
            </div>
            {/* Publisher Context Switcher */}
            <div className="flex flex-wrap gap-1" role="group" aria-label="Publisher preview layout">
              <button
                type="button"
                onClick={() => setPublisherFrame("showcase")}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold cursor-pointer transition ${
                  publisherFrame === "showcase"
                    ? "bg-violet-400 text-[#14072c]"
                    : "border border-violet-400/35 bg-black/25 text-violet-200 hover:bg-violet-500/20"
                }`}
              >
                <Film size={11} aria-hidden /> Showcase
              </button>
              <button
                type="button"
                onClick={() => setPublisherFrame("news")}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold cursor-pointer transition ${
                  publisherFrame === "news"
                    ? "bg-violet-400 text-[#14072c]"
                    : "border border-violet-400/35 bg-black/25 text-violet-200 hover:bg-violet-500/20"
                }`}
              >
                <Newspaper size={11} aria-hidden /> News Article
              </button>
              <button
                type="button"
                onClick={() => setPublisherFrame("stars")}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold cursor-pointer transition ${
                  publisherFrame === "stars"
                    ? "bg-violet-400 text-[#14072c]"
                    : "border border-violet-400/35 bg-black/25 text-violet-200 hover:bg-violet-500/20"
                }`}
              >
                <Sparkles size={11} aria-hidden /> Starfield Hero
              </button>
            </div>
          </div>

          {/* Demo controls + Film Reel style selector + Bot fraud simulator buttons */}
          <div className="mb-3.5 flex flex-wrap items-center gap-x-3.5 gap-y-2 text-[11px] border-y border-white/10 py-2">
            <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Display film reel style">
              <span className="text-[11px] font-medium text-violet-300/90 mr-0.5">Ad frame:</span>
              {FILM_REEL_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setFilmReel(opt.value)}
                  title={opt.description}
                  className={`rounded-md px-2 py-0.5 text-[11px] font-semibold cursor-pointer transition ${
                    filmReel === opt.value
                      ? "bg-emerald-400 text-[#0c1a14]"
                      : "border border-violet-400/35 bg-black/25 text-violet-200 hover:bg-violet-500/20"
                  }`}
                >
                  {opt.shortLabel}
                </button>
              ))}
            </div>
            <label className="flex cursor-pointer items-center gap-1.5 text-[#e6dbf5] text-[11px]">
              <input
                type="checkbox"
                checked={consentGranted}
                onChange={(e) => setConsentGranted(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-violet-400/50"
              />
              Allow measurement
            </label>
            <label className="flex items-center gap-1.5 text-[#e6dbf5] text-[11px]">
              <span className="text-violet-300/90">RISC Zero</span>
              <select
                value={riscZeroMode}
                onChange={(e) => setRiscZeroMode(e.target.value as "sim" | "exec")}
                className="rounded-md border border-violet-400/40 bg-[#1a0d45] px-2 py-0.5 text-[11px] text-violet-100"
              >
                <option value="sim">Browser Preview — instant local receipt</option>
                <option value="exec">Full Server Proof — RISC Zero 3.1 prover</option>
              </select>
            </label>
            <button
              type="button"
              onClick={() => triggerBotSimulation("hidden_pixel")}
              className="inline-flex items-center gap-1 rounded-md border border-rose-400/45 bg-rose-500/15 px-2 py-0.5 text-[11px] font-semibold text-rose-100 hover:bg-rose-500/25 transition cursor-pointer"
            >
              <Bot size={12} aria-hidden />
              Simulate bot / hidden pixel (0 ms)
            </button>
            <button
              type="button"
              onClick={() => triggerBotSimulation("mechanical_scroll")}
              className="inline-flex items-center gap-1 rounded-md border border-amber-400/45 bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-100 hover:bg-amber-500/25 transition cursor-pointer"
            >
              <Bot size={12} aria-hidden />
              Simulate scroll-bot
            </button>
            <a href="#byoa-upload" className="text-violet-300 underline text-[11px] ml-auto">
              Upload your own ad ↓
            </a>
          </div>

          {/* Publisher Frame Wrapper */}
          <div className="mx-auto flex w-full flex-col items-center gap-4">
            {publisherFrame === "showcase" ? (
              customCreative ? (
                <div className={`w-full mx-auto ${displaySize === "728x90" ? "max-w-xl" : "max-w-sm"}`}>
                  {renderAdSlot()}
                </div>
              ) : (
                <div className="w-full space-y-2">
                  {/* External Proof-of-Impression HUD covering all 3 ads in the film reel */}
                  <div className="demo-filmreel-poi-bar overflow-hidden rounded-lg border border-violet-300/25 bg-[#12082d]/90">
                    <div className="flex flex-wrap items-center justify-between gap-1.5 px-2.5 py-1.5 text-[10px]">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-violet-100">
                          <Eye size={11} className="text-violet-300" aria-hidden />
                          <span>
                            Visible <strong>{consentGranted ? reelStatus.visiblePercent : 0}%</strong>{" "}
                            <span className="text-violet-300/75">(need ≥{reelStatus.thresholdPercent}%)</span>
                          </span>
                        </span>
                        <div className="hidden sm:flex items-center gap-1 text-[9.5px]">
                          {["Denizen", "Crypto · Ostium", "Degen"].map((slotName) => {
                            const verified = consentGranted && (reelStatus.state === "emitted" || reelStatus.state === "error");
                            const watching = consentGranted && reelStatus.state === "watching";
                            return (
                              <span
                                key={slotName}
                                className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-medium ${
                                  verified
                                    ? "border-emerald-400/35 bg-emerald-500/12 text-emerald-200"
                                    : watching
                                      ? "border-violet-400/35 bg-violet-500/15 text-violet-100"
                                      : "border-white/10 bg-white/5 text-violet-200/70"
                                }`}
                              >
                                <span
                                  className={`h-1.5 w-1.5 rounded-full ${
                                    verified ? "bg-emerald-400" : watching ? "bg-violet-400 animate-pulse" : "bg-violet-300/40"
                                  }`}
                                  aria-hidden
                                />
                                {slotName}
                              </span>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {consentGranted &&
                        (reelStatus.state === "emitted" || reelStatus.state === "error" || reelStatus.state === "cancelled") ? (
                          <button
                            type="button"
                            onClick={() => setReelReplayNonce((n) => n + 1)}
                            className="inline-flex items-center gap-1 rounded border border-violet-400/40 bg-violet-500/15 px-1.5 py-0.5 text-[9.5px] font-semibold text-violet-100 hover:bg-violet-500/30 transition cursor-pointer"
                          >
                            <RotateCcw size={9} aria-hidden />
                            Replay 3-ad check
                          </button>
                        ) : null}

                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-wide ${
                            !consentGranted
                              ? "border border-amber-400/40 bg-amber-500/20 text-amber-200"
                              : reelStatus.state === "emitted"
                                ? "border border-emerald-400/40 bg-emerald-500/20 text-emerald-200"
                                : reelStatus.state === "error"
                                  ? "border border-amber-400/40 bg-amber-500/20 text-amber-200"
                                  : reelStatus.state === "cancelled"
                                    ? "border border-rose-400/40 bg-rose-500/20 text-rose-200"
                                    : reelStatus.state === "watching"
                                      ? "border border-violet-400/45 bg-violet-500/25 text-violet-100"
                                      : "border border-white/15 bg-white/10 text-violet-200/80"
                          }`}
                        >
                          {!consentGranted ? (
                            "Measurement paused"
                          ) : reelStatus.state === "emitted" ? (
                            <>
                              <CheckCircle2 size={11} aria-hidden /> Verified view · 3 ads
                            </>
                          ) : reelStatus.state === "error" ? (
                            <>
                              <AlertTriangle size={11} aria-hidden /> 3-ad receipt ready (local)
                            </>
                          ) : reelStatus.state === "cancelled" ? (
                            "Cancelled — scrolled early"
                          ) : reelStatus.state === "watching" ? (
                            `Verifying 3 ads · ${reelStatus.dwellElapsedMs}/${reelStatus.dwellMs}ms`
                          ) : (
                            "Proof of Impression · 3 ads ready"
                          )}
                        </span>
                      </div>
                    </div>

                    <div
                      className="h-[3px] w-full bg-white/10"
                      role="progressbar"
                      aria-valuenow={
                        !consentGranted
                          ? 0
                          : reelStatus.state === "emitted" || reelStatus.state === "error"
                            ? 100
                            : Math.min(100, Math.round((reelStatus.dwellElapsedMs / Math.max(1, reelStatus.dwellMs)) * 100))
                      }
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label="3-ad film reel viewability dwell progress"
                    >
                      <div
                        className={`h-full transition-[width] duration-75 ${
                          !consentGranted
                            ? "bg-amber-400/50"
                            : reelStatus.state === "emitted"
                              ? "bg-emerald-400"
                              : reelStatus.state === "error"
                                ? "bg-amber-400"
                                : reelStatus.state === "cancelled"
                                  ? "bg-rose-400"
                                  : "bg-violet-400"
                        }`}
                        style={{
                          width: `${
                            !consentGranted
                              ? 0
                              : reelStatus.state === "emitted" || reelStatus.state === "error"
                                ? 100
                                : Math.min(100, Math.round((reelStatus.dwellElapsedMs / Math.max(1, reelStatus.dwellMs)) * 100))
                          }%`,
                        }}
                      />
                    </div>
                  </div>

                  <div
                    ref={filmReelRef}
                    className={`demo-filmreel demo-filmreel--${filmReel}`}
                    data-film-reel={filmReel}
                    aria-label="Live display showcase"
                  >
                    <div className="demo-filmreel-track">
                      <DemoSideAd
                        href={DEMO_DENIZEN_CLICK_URL}
                        src={DENIZEN_AD_IMAGE}
                        alt="Top News Denizen ad creative"
                      />
                      <div className="demo-filmreel-slot demo-filmreel-slot--center">{renderAdSlot()}</div>
                      <DemoSideAd
                        href={DEMO_DEGEN_CLICK_URL}
                        src={DEGEN_AD_IMAGE}
                        alt="Top News Degen ad creative"
                      />
                    </div>
                  </div>
                </div>
              )
            ) : publisherFrame === "news" ? (
              <div className="w-full rounded-2xl border border-white/15 bg-[#0e0626] p-5 text-left">
                <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-2 text-xs text-violet-300/80">
                  <strong className="tracking-wide uppercase text-violet-100">TopNews Network · Preview</strong>
                  <span>Editorial Sidebar Placement</span>
                </div>
                <div className="grid gap-6 md:grid-cols-5 items-start">
                  <div className="md:col-span-3 space-y-2.5 text-sm text-violet-100/85">
                    <h3 className="text-lg font-bold text-white leading-snug">
                      Why Independent Publishers Are Replacing Blind Tracking Pixels With Cryptographic Receipts
                    </h3>
                    <p className="text-xs text-violet-300/75">By Editorial Desk · 3 min read</p>
                    <p className="text-xs leading-relaxed">
                      For twenty years, digital publishers have handed half of every advertising dollar to opaque ad
                      exchanges while still absorbing surprise clawbacks weeks later. By checking viewability directly in
                      the browser and binding each view to a zero-knowledge receipt, independent media sites can prove
                      human attention without selling reader identities.
                    </p>
                    <p className="text-xs leading-relaxed text-violet-200/75">
                      Notice how the sponsored unit in the sidebar waits until at least 45% of the frame sits on screen
                      for 750 ms before counting a single impression.
                    </p>
                  </div>
                  <div className="md:col-span-2">{renderAdSlot()}</div>
                </div>
              </div>
            ) : (
              <div
                className="w-full rounded-2xl border border-[rgba(241,230,210,0.22)] overflow-hidden p-5"
                style={{
                  background: "radial-gradient(circle at 50% 0%, #2a1f52 0%, #0f0828 55%, #050210 100%)",
                }}
              >
                <div className="text-center mb-4">
                  <p className="text-[11px] uppercase tracking-widest text-violet-300/80">Comment Protocol · Preview</p>
                  <h3 className="text-lg font-bold text-[#f3ebdd] mt-1">&quot;Under the Stars&quot; Hero Placement</h3>
                </div>
                <div className="mx-auto max-w-md">{renderAdSlot()}</div>
              </div>
            )}

            {/* Bot vs. Human Live Comparison Card */}
            {botResult ? (
              <div className="grid w-full gap-4 md:grid-cols-2" role="region" aria-label="Bot vs human comparison">
                <div className="rounded-xl border border-rose-400/45 bg-rose-950/30 p-4 text-xs text-rose-100">
                  <div className="mb-1.5 flex items-center gap-2 font-semibold text-sm text-rose-200">
                    <XCircle size={16} aria-hidden />
                    Bot / Hidden Pixel Attempt — REJECTED
                  </div>
                  <p className="text-rose-200/90 mb-2">{botResult.reason}</p>
                  <div className="flex flex-wrap gap-3 font-mono text-[11px] text-rose-200/80">
                    <span>Visible: {botResult.visiblePercent}%</span>
                    <span>Dwell: {botResult.dwellMs} ms</span>
                    <span>Settlement: $0.00 (0 SOL)</span>
                    <span>At: {botResult.attemptedAt}</span>
                  </div>
                </div>
                <div className="rounded-xl border border-emerald-400/45 bg-emerald-950/25 p-4 text-xs text-emerald-100">
                  <div className="mb-1.5 flex items-center gap-2 font-semibold text-sm text-emerald-200">
                    <CheckCircle2 size={16} aria-hidden />
                    Your Human View — {lastViewMetrics ? "VERIFIED" : "WAITING FOR VIEWABILITY"}
                  </div>
                  <p className="text-emerald-200/90 mb-2">
                    {lastViewMetrics
                      ? `Passed VIEWABILITY_V1 (${lastViewMetrics.visiblePercent}% visible for ${lastViewMetrics.dwellMs} ms) — eligible for verifier & Solana settlement.`
                      : "Keep the ad unit above in view for 750 ms to verify a real human impression."}
                  </p>
                  <div className="flex flex-wrap gap-3 font-mono text-[11px] text-emerald-200/80">
                    <span>Visible: {lastViewMetrics ? `${lastViewMetrics.visiblePercent}%` : "…"}</span>
                    <span>Dwell: {lastViewMetrics ? `${lastViewMetrics.dwellMs} ms` : "…"}</span>
                    <span>PII Stored: 0 fields</span>
                  </div>
                </div>
              </div>
            ) : null}

            {/* Two-Column Privacy Receipt */}
            <AdNetworkProofStrip
              creativeSha256={customCreative?.sha256}
              creativeLabel={customCreative?.fileName}
              lastViewMetrics={lastViewMetrics}
            />

            <p className="w-full rounded-lg border border-white/10 bg-black/25 px-3.5 py-2 text-[11px] text-violet-200/80 flex items-center gap-2">
              <ShieldAlert size={14} className="shrink-0 text-violet-300" aria-hidden />
              <span>
                Using an ad blocker (like Brave Shields or uBlock Origin)? It may block live{" "}
                <code>/ingest/impression</code> POSTs, while the viewability meter and local RISC Zero receipt above
                still run cleanly in your browser.
              </span>
            </p>
          </div>

          <div
            className="demo-v3-inline-compare mx-auto mt-10 max-w-4xl border-t border-white/12 pt-10"
            aria-label="Traditional ad networks versus Panorama"
          >
            <h2 className="demo-v3-compare__title">Traditional Web2 ad networks vs. Panorama</h2>
            <p id="demo-compare-intro" className="docs__prose mb-5 max-w-none">
              What changes when ad serving, viewability checks, and settlement run on open APIs and Solana instead of a
              closed ad exchange.
            </p>
            <div className="demo-v3-compare-scroll">
              <table className="demo-v3-compare-table" aria-describedby="demo-compare-intro">
                <caption className="sr-only">Comparison of traditional Web2 ad networks versus Panorama on Solana</caption>
                <thead>
                  <tr>
                    <th scope="col">Step</th>
                    <th scope="col">Typical Web2 ad stack</th>
                    <th scope="col">Panorama on Solana</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th scope="row">Picking the ad</th>
                    <td>Hidden inside a closed exchange; publishers only see summary numbers after the fact.</td>
                    <td>
                      <code>GET /v1/display/ads</code> returns the campaign, creative, and a signed{" "}
                      <code>decisionToken</code> you can log and verify.
                    </td>
                  </tr>
                  <tr>
                    <th scope="row">Counting a view</th>
                    <td>Fires a tracking pixel on page load; fraud disputes drag on for weeks over spreadsheets.</td>
                    <td>
                      Waits for real screen visibility and sends a signed event verified by <strong>RISC Zero</strong>{" "}
                      (Proof of Impression).
                    </td>
                  </tr>
                  <tr>
                    <th scope="row">Viewer privacy</th>
                    <td>Cross-site cookies and device graphs follow people across the web without clear opt-in.</td>
                    <td>
                      Consent-gated measurement with PII-free <code>correlationId</code>s—no personal user profiles in
                      proofs or on-chain.
                    </td>
                  </tr>
                  <tr>
                    <th scope="row">Getting paid</th>
                    <td>Net-30 to net-90 invoices with 30%–50% lost to ad-tech middlemen and surprise clawbacks.</td>
                    <td>
                      <strong>96.5% goes directly to earners</strong> (3.5% protocol fee) via automatic Solana payouts
                      tied straight to verified delivery.
                    </td>
                  </tr>
                  <tr>
                    <th scope="row">Integrating a site</th>
                    <td>Proprietary scripts and lock-in contracts make switching networks painful.</td>
                    <td>
                      One drop-in snippet from <strong>Publisher Studio</strong> handles ads, Proof of Impression, and
                      optional zero-PII FTDP Data Union signals — no second script needed.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </PanoramaAdProvider>

      {/* Bring Your Own Ad (BYOA) Upload Panel */}
      <section
        id="byoa-upload"
        className="copy demo-v3-section-pad mx-auto w-full"
        aria-label="Upload your own ad to test"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <div>
            <h2 className="text-[15px] font-semibold text-[#f2e8ff]">Test your own ad (runs 100% in your browser)</h2>
            <p className="text-[11px] text-violet-200/80">
              Drop a PNG, JPG, WebP (≤ 2 MB) or MP4/WebM clip (≤ 10 MB). Your file never leaves your device—we compute
              its SHA-256 hash locally and bind it straight into the Proof of Impression unit above.
            </p>
          </div>
          {customCreative ? (
            <button
              type="button"
              onClick={clearCustomCreative}
              className="inline-flex items-center gap-1 rounded-md border border-rose-400/40 bg-rose-500/15 px-2.5 py-1 text-[11px] font-semibold text-rose-100 hover:bg-rose-500/25 cursor-pointer"
            >
              <Trash2 size={12} aria-hidden />
              Back to default ad
            </button>
          ) : null}
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const file = e.dataTransfer.files?.[0] ?? null;
              void handleFile(file);
            }}
            className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-3.5 text-center transition ${
              isDragging
                ? "border-violet-300 bg-violet-500/20"
                : "border-violet-400/35 bg-black/25 hover:border-violet-300/60"
            }`}
          >
            <Upload size={18} className="mb-1.5 text-violet-300" aria-hidden />
            <p className="text-xs font-medium text-violet-100">
              {customCreative ? `Loaded: ${customCreative.fileName}` : "Drag & drop your banner or video here"}
            </p>
            <p className="mt-1 text-[11px] text-violet-300/80">
              {customCreative
                ? `${(customCreative.sizeBytes / 1024).toFixed(1)} KB · sha256:${customCreative.sha256.slice(0, 14)}…`
                : "PNG, JPG, WebP (max 2 MB) or MP4, WebM (max 10 MB) · SVG blocked for safety"}
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,video/mp4,video/webm"
              onChange={(e) => void handleFile(e.target.files?.[0] ?? null)}
              className="sr-only"
              id="byoa-file-input"
            />
            <label
              htmlFor="byoa-file-input"
              className="mt-3 inline-block cursor-pointer rounded-lg bg-violet-400 px-3.5 py-1.5 text-xs font-bold text-[#14072c] hover:bg-violet-300 transition"
            >
              {customCreative ? "Choose different file" : "Browse files"}
            </label>
            {uploadError ? (
              <p className="mt-2 text-xs text-rose-300" role="alert">
                {uploadError}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col justify-between gap-3 rounded-xl border border-white/10 bg-black/20 p-4 text-xs">
            <label className="block">
              <span className="mb-1 block text-violet-200 font-medium">Ad title / caption</span>
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                maxLength={80}
                placeholder="Acme Protocol — Trade Faster"
                className="w-full rounded-lg border border-violet-400/35 bg-[#120733] px-3 py-1.5 text-violet-100 placeholder:text-violet-300/40"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-violet-200 font-medium">Click-through URL (HTTPS only)</span>
              <input
                type="url"
                value={customClickUrl}
                onChange={(e) => setCustomClickUrl(e.target.value)}
                placeholder="https://yoursite.com"
                className={`w-full rounded-lg border bg-[#120733] px-3 py-1.5 text-violet-100 placeholder:text-violet-300/40 ${
                  clickUrlInvalid ? "border-rose-400" : "border-violet-400/35"
                }`}
              />
              {clickUrlInvalid ? (
                <span className="mt-1 block text-[11px] text-rose-300">Must be a valid https:// URL.</span>
              ) : null}
            </label>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-violet-200 font-medium">Banner shape</span>
              <div className="flex gap-1.5">
                {(["300x250", "728x90"] as DisplaySize[]).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setDisplaySize(sz)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition ${
                      displaySize === sz
                        ? "bg-violet-400 text-[#14072c]"
                        : "border border-violet-400/35 bg-transparent text-violet-200 hover:bg-violet-500/20"
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <Tier2PublishCard
          file={customCreative?.file ?? null}
          creativeSha256={customCreative?.sha256}
          title={customTitle}
          clickUrl={customClickUrl}
          placementId={config.placementDisplay}
        />
      </section>

      <GuidedWalkthroughPlayer />

      <section className="copy demo-v3-section-pad mx-auto max-w-4xl" aria-label="Partner live placements">
        <h2 className="text-lg font-semibold text-[#f2e8ff] mb-2">Partner placements on the same API</h2>
        <p className="docs__prose mb-4">
          These partner slots are already wired in <code>market-api</code>. When{" "}
          <a href="https://commentprotocol.com" target="_blank" rel="noopener noreferrer">
            commentprotocol.com
          </a>{" "}
          or{" "}
          <a href="https://topnews.network" target="_blank" rel="noopener noreferrer">
            topnews.network
          </a>{" "}
          loads these placement IDs, their impressions roll straight into the live analytics board below.
        </p>
        <div className="demo-partner-cards">
          <article className="demo-partner-card">
            <h3>Comment Protocol · 300×250 &quot;Under the Stars&quot;</h3>
            <p>Ready-to-drop iframe embed and marketplace listing for the Comment Protocol hero starfield slot.</p>
            <div className="demo-partner-card__meta">
              <strong>placementId</strong>{" "}
              <code className="demo-analytics__code">catalog-commentprotocol-stars-hero-display-300x250</code>
            </div>
            <div className="demo-partner-card__actions">
              <Link href="/integrations/comment-protocol">Integration guide</Link>
              <a href="/embed/commentprotocol-stars-panorama.html" target="_blank" rel="noopener noreferrer">
                Embed HTML
              </a>
              <Link href="/marketplace?placement=catalog-commentprotocol-stars-hero-display-300x250">Marketplace</Link>
            </div>
          </article>
          <article className="demo-partner-card">
            <h3>TopNews Network · 300×250 Display</h3>
            <p>
              Standard 300×250 display inventory—reserve the slot in the marketplace and track verified impressions live.
            </p>
            <div className="demo-partner-card__meta">
              <strong>placementId</strong>{" "}
              <code className="demo-analytics__code">catalog-topnews-network-display-300x250</code>
            </div>
            <div className="demo-partner-card__actions">
              <a href="https://topnews.network" target="_blank" rel="noopener noreferrer">
                Live site
              </a>
              <Link href="/marketplace?placement=catalog-topnews-network-display-300x250">Marketplace</Link>
            </div>
          </article>
        </div>
      </section>

      <DisplayAdAnalyticsLive apiUrl={apiUrl} pollMs={30000} title="Live display tracking & analytics" />

      <section className="demo-v3-stage mx-auto mt-10 max-w-5xl" aria-label="Backend verification pipeline">
        <header className="demo-v3-header">
          <p>What happens behind the scenes after your view counts</p>
          <span>your ad slot → API safety check → RISC Zero 3.1 proof → verifier check → Solana payout</span>
        </header>
        <div className="demo-v3-pipeline" role="list">
          {pipeline.map((step, idx) => (
            <div key={step.id} className="demo-v3-segment-wrap">
              <article role="listitem" className="demo-v3-segment" style={{ animationDelay: `${idx * 0.2}s` }}>
                <p className="demo-v3-step-id">{step.id}</p>
                <h3>{step.title}</h3>
                <div className="demo-v3-icon-wrap">
                  <step.Icon size={36} strokeWidth={2.1} />
                  {step.ExtraIcon ? <step.ExtraIcon size={30} strokeWidth={2.1} /> : null}
                </div>
                <p>{step.caption}</p>
              </article>
              {idx < pipeline.length - 1 ? (
                <div className="demo-v3-arrow" aria-hidden="true">
                  <ArrowRight size={20} />
                </div>
              ) : null}
            </div>
          ))}
        </div>
        <div className="demo-v3-trustline">
          <strong>Privacy boundary:</strong> Zero personal viewer info enters the proof — only anonymous, policy-safe
          delivery fields reach RISC Zero 3.1 and Solana.
        </div>
      </section>

      <section
        id="splitter-demo"
        className="mx-auto mt-6 w-full px-1"
        aria-label="Real-time Solana revenue splitter visual demo"
      >
        <div className="mb-3 text-center space-y-1">
          <p className="text-[10.5px] font-bold uppercase tracking-widest text-emerald-300">
            Live Settlement &amp; Payout Demo
          </p>
          <h2 className="text-lg sm:text-xl font-bold text-[#f2e8ff]">
            Watch verified ad revenue split in real time on Solana
          </h2>
          <p className="mx-auto max-w-xl text-xs text-violet-200/85">
            Switch across all 7 Panorama payout split templates below — drop live SOL/USDC batches, watch the pie chart
            and revenue pipes update instantly, test referral time limits, or preview privacy-safe Data Union claims.
          </p>
        </div>
        <SplitterLiveVisualizer showStandaloneCta />
      </section>

      <section className="cta">
        <Link href="/saas/publisher">Open Publisher Studio →</Link>
        <Link className="cta__secondary" href="/saas/advertiser">
          Open Advertiser Studio
        </Link>
        <Link className="cta__secondary" href="/saas/creator">
          Open Creator Studio
        </Link>
        <Link className="cta__secondary" href="/marketplace">
          Browse Marketplace
        </Link>
      </section>
    </div>
  );
}
