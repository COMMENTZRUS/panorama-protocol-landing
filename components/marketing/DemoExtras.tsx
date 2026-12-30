"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  ShieldAlert,
  X,
  Rocket,
  CheckCircle2,
  Lock,
  Loader2,
} from "lucide-react";
import { apiClient, getApiAuthSession } from "@/lib/apiClient";
import { sanitizeExternalUrl } from "@/lib/security";

/** Active DOM bait probe to detect ad blockers and show a helpful dismissible tip. */
export function ActiveAdBlockerBanner() {
  const [detected, setDetected] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (typeof document === "undefined" || typeof window === "undefined") return;
    const bait = document.createElement("div");
    bait.className = "adsbox ad-banner pub_300x250 text-ad";
    bait.setAttribute("aria-hidden", "true");
    bait.style.position = "absolute";
    bait.style.left = "-9999px";
    bait.style.width = "10px";
    bait.style.height = "10px";
    document.body.appendChild(bait);

    const timer = window.setTimeout(() => {
      const style = window.getComputedStyle(bait);
      const hidden =
        bait.offsetHeight === 0 ||
        bait.offsetParent === null ||
        style.display === "none" ||
        style.visibility === "hidden";
      if (hidden) setDetected(true);
      bait.remove();
    }, 120);

    return () => {
      window.clearTimeout(timer);
      bait.remove();
    };
  }, []);

  if (!detected || dismissed) return null;

  return (
    <div
      role="status"
      className="mx-auto mb-5 max-w-4xl flex items-start justify-between gap-3 rounded-xl border border-amber-400/45 bg-amber-950/35 px-4 py-3 text-xs text-amber-100"
    >
      <div className="flex items-start gap-2.5">
        <ShieldAlert size={16} className="mt-0.5 shrink-0 text-amber-300" aria-hidden />
        <div>
          <strong className="text-amber-200">Ad blocker detected:</strong> Your browser extension or shield may block
          live <code>/ingest/impression</code> requests or partner images. You can still test the local viewability
          meter, upload your own banner, simulate bot rejection, and watch the guided walkthrough below.
        </div>
      </div>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss ad blocker notice"
        className="rounded p-1 text-amber-200 hover:bg-amber-400/20 cursor-pointer"
      >
        <X size={14} />
      </button>
    </div>
  );
}

const WALKTHROUGH_STEPS = [
  {
    step: "01",
    label: "Ad Decision",
    duration: "0:00 – 0:12",
    headline: "Browser requests an ad and gets a signed decisionToken",
    summary:
      "The page calls GET /v1/display/ads with its placementId. market-api picks the winning campaign and returns the creative URL plus a cryptographic decisionToken that binds any future impression back to this exact serve.",
    highlight: "GET /v1/display/ads → decisionId + signed decisionToken",
  },
  {
    step: "02",
    label: "Viewability Gate",
    duration: "0:12 – 0:24",
    headline: "No pixel fires on page load — Panorama waits for real attention",
    summary:
      "Hidden iframes and instant-load bots fail immediately. PanoramaDisplayAd watches IntersectionObserver until at least 45% of the ad stays on screen for 750 ms (or a video hits its playback quartile).",
    highlight: "visible >= 45% AND dwell >= 750ms → PASS (0ms bot → REJECTED)",
  },
  {
    step: "03",
    label: "Signed Ingest",
    duration: "0:24 – 0:36",
    headline: "One PII-free event posts with a traceable correlationId",
    summary:
      "Once viewability passes (and only if viewer consent is on), the browser sends one signed payload to POST /ingest/impression carrying the decisionToken, creative SHA-256, and correlationId—with zero cookies, IP addresses, or wallet identity.",
    highlight: "POST /ingest/impression → 0 PII fields stored",
  },
  {
    step: "04",
    label: "RISC Zero + Verifier",
    duration: "0:36 – 0:48",
    headline: "Math proves the delivery rules ran honestly",
    summary:
      "proof-worker runs VIEWABILITY_V1 (or PLAYBACK_QUARTILES_V1) through risc0-prover, generating a compact cryptographic receipt. verifier-api checks the receipt against allowed image IDs and replay policies.",
    highlight: "risc0-prover (:4020) → verifier-api (:4011) → VERIFIED",
  },
  {
    step: "05",
    label: "Solana Settlement",
    duration: "0:48 – 1:00",
    headline: "Verified outcomes trigger transparent Solana payout records",
    summary:
      "Only passing batches create settlement intents recorded by panorama-market on Solana—eliminating net-90 black boxes and surprise clawbacks for publishers and creators.",
    highlight: "panorama-market (Solana) → verifiable settlement receipt",
  },
];

/** Interactive 60-second animated walkthrough of the entire Proof of Impression loop. */
export function GuidedWalkthroughPlayer() {
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setIdx((cur) => (cur + 1) % WALKTHROUGH_STEPS.length);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [playing]);

  const current = WALKTHROUGH_STEPS[idx];
  const progressPct = Math.round(((idx + 1) / WALKTHROUGH_STEPS.length) * 100);

  return (
    <section
      className="copy demo-v3-section-pad mx-auto max-w-4xl"
      aria-label="60-second guided walkthrough"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-violet-300">
            60-second interactive tour
          </p>
          <h2 className="text-lg font-semibold text-[#f2e8ff]">
            Walk through the entire Proof of Impression loop
          </h2>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setIdx((c) => (c - 1 + WALKTHROUGH_STEPS.length) % WALKTHROUGH_STEPS.length);
            }}
            className="rounded-lg border border-violet-400/35 bg-black/25 p-1.5 text-violet-200 hover:bg-violet-500/20 cursor-pointer"
            aria-label="Previous walkthrough step"
          >
            <SkipBack size={14} />
          </button>
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-violet-400 px-3 py-1.5 text-xs font-bold text-[#14072c] hover:bg-violet-300 cursor-pointer transition"
          >
            {playing ? <Pause size={13} aria-hidden /> : <Play size={13} aria-hidden />}
            {playing ? "Pause tour" : "Play walkthrough"}
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setIdx((c) => (c + 1) % WALKTHROUGH_STEPS.length);
            }}
            className="rounded-lg border border-violet-400/35 bg-black/25 p-1.5 text-violet-200 hover:bg-violet-500/20 cursor-pointer"
            aria-label="Next walkthrough step"
          >
            <SkipForward size={14} />
          </button>
        </div>
      </div>

      {/* Step selector pills */}
      <div className="mb-3 grid grid-cols-2 sm:grid-cols-5 gap-1.5">
        {WALKTHROUGH_STEPS.map((s, i) => (
          <button
            key={s.step}
            type="button"
            onClick={() => {
              setPlaying(false);
              setIdx(i);
            }}
            className={`rounded-lg px-2 py-1.5 text-left text-[11px] font-semibold transition cursor-pointer ${
              i === idx
                ? "bg-violet-500/35 text-white border border-violet-300/60"
                : "bg-black/25 text-violet-300/75 border border-white/10 hover:bg-violet-500/15"
            }`}
          >
            <span className="font-mono text-[10px] block opacity-75">{s.step}</span>
            <span className="truncate block">{s.label}</span>
          </button>
        ))}
      </div>

      <div className="h-1 w-full rounded-full bg-white/10 overflow-hidden mb-4">
        <div className="h-full bg-violet-400 transition-all duration-300" style={{ width: `${progressPct}%` }} />
      </div>

      <div className="rounded-xl border border-violet-400/30 bg-[#120733]/90 p-4">
        <div className="flex items-center justify-between text-[11px] text-violet-300/80 mb-1 font-mono">
          <span>
            Step {current.step} of 0{WALKTHROUGH_STEPS.length} · {current.label}
          </span>
          <span>{current.duration}</span>
        </div>
        <h3 className="text-base font-bold text-white mb-1.5">{current.headline}</h3>
        <p className="text-xs leading-relaxed text-violet-100/85 mb-3">{current.summary}</p>
        <div className="rounded-lg border border-emerald-400/25 bg-black/40 px-3 py-2 font-mono text-[11px] text-emerald-200">
          {current.highlight}
        </div>
      </div>
    </section>
  );
}

type Tier2PublishProps = {
  file: File | null;
  creativeSha256?: string;
  title: string;
  clickUrl: string;
  placementId: string;
};

async function fileToBase64(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

/** Tier 2: Submit uploaded creative to market-api moderation queue (SIWS-authenticated). */
export function Tier2PublishCard({ file, creativeSha256, title, clickUrl, placementId }: Tier2PublishProps) {
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ id: string; status: string; sha256: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const session = getApiAuthSession();
  const isSignedIn = Boolean(session.accessToken);
  const safeClick = sanitizeExternalUrl(clickUrl);

  const handleSubmit = async () => {
    setError(null);
    setResult(null);
    if (!file) {
      setError("Upload an image or video in the sandbox above first.");
      return;
    }
    if (!safeClick) {
      setError("Enter a valid https:// click-through URL above before submitting.");
      return;
    }
    if (!isSignedIn) {
      setError("Sign in with your Solana wallet in /marketplace first so your submission is tied to your wallet.");
      return;
    }
    setSubmitting(true);
    try {
      const dataBase64 = await fileToBase64(file);
      const res = await apiClient.post("/v1/display/submissions", {
        title: title.trim() || file.name,
        clickUrl: safeClick,
        placementId,
        mimeType: file.type,
        filename: file.name,
        dataBase64,
        creativeSha256,
      });
      const data = res.data?.data;
      setResult({
        id: data?.id || "sub_queued",
        status: data?.status || "pending_review",
        sha256: data?.sha256 || creativeSha256 || "",
      });
    } catch (e: any) {
      const msg = e?.response?.data?.error || e?.message || "Submission failed";
      setError(`Could not submit to market-api: ${msg}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mt-4 rounded-xl border border-violet-400/30 bg-[#120733]/75 p-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 font-semibold text-sm text-violet-100">
          <Rocket size={15} className="text-violet-300" aria-hidden />
          Tier 2: Publish this ad to live Solana inventory
        </div>
        <span className="inline-flex items-center gap-1 rounded-full border border-violet-400/35 bg-violet-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-violet-200">
          <Lock size={10} aria-hidden />
          SIWS + Moderation Queue
        </span>
      </div>
      <p className="text-violet-200/80 mb-3 leading-relaxed">
        Ready for other visitors to see your test ad? Submit it to <code>POST /v1/display/submissions</code>. Every
        submission passes server-side magic-byte validation (zero SVG) and lands in <code>pending_review</code> until
        approved—preventing unmoderated or malicious banners from serving on partner sites.
      </p>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => void handleSubmit()}
          disabled={submitting || !file || !isSignedIn}
          className="inline-flex items-center gap-1.5 rounded-lg bg-violet-400 px-3.5 py-1.5 text-xs font-bold text-[#14072c] hover:bg-violet-300 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition"
        >
          {submitting ? <Loader2 size={13} className="animate-spin" aria-hidden /> : <Rocket size={13} aria-hidden />}
          {submitting ? "Submitting…" : "Submit for moderation review"}
        </button>

        {!isSignedIn ? (
          <Link
            href="/marketplace"
            className="text-xs font-semibold text-violet-200 underline hover:text-white"
          >
            Sign in with Solana wallet in Marketplace first →
          </Link>
        ) : (
          <span className="font-mono text-[11px] text-emerald-300">
            Signed in{session.accountAddress ? ` (${session.accountAddress.slice(0, 6)}…)` : ""}
          </span>
        )}
      </div>

      {result ? (
        <div className="mt-3 flex items-start gap-2 rounded-lg border border-emerald-400/40 bg-emerald-950/30 p-3 text-emerald-100">
          <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-emerald-300" aria-hidden />
          <div>
            <strong>Submitted for review!</strong> ID <code className="font-mono">{result.id}</code> · status{" "}
            <code className="font-mono">{result.status}</code>. Once approved by an operator, it rotates into{" "}
            <code>{placementId}</code>.
          </div>
        </div>
      ) : null}

      {error ? (
        <p className="mt-2.5 text-rose-300" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
