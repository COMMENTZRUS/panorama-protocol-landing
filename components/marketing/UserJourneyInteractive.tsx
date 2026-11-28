"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Coins,
  Eye,
  FileCheck2,
  GitBranch,
  Pause,
  Play,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Wallet,
} from "lucide-react";

type PersonaId = "maya" | "devon" | "sora" | "alex";

type Persona = {
  id: PersonaId;
  name: string;
  role: string;
  org: string;
  accentHex: string;
  badgeClass: string;
  sharePct: number;
  summary: string;
  ctaHref: string;
  ctaLabel: string;
};

const PERSONAS: Persona[] = [
  {
    id: "maya",
    name: "Maya",
    role: "Advertiser",
    org: "SolCraft Coffee",
    accentHex: "#fbbf24",
    badgeClass: "border-amber-400/50 bg-amber-500/15 text-amber-200",
    sharePct: 0,
    summary: "Funds a transparent SOL ad campaign and pays only for cryptographically verified human views.",
    ctaHref: "/marketplace",
    ctaLabel: "Browse Ad Placements",
  },
  {
    id: "devon",
    name: "Devon",
    role: "Publisher",
    org: "TopNews Tech Desk",
    accentHex: "#22d3ee",
    badgeClass: "border-cyan-400/50 bg-cyan-500/15 text-cyan-200",
    sharePct: 55,
    summary: "Embeds a single 300×250 Panorama slot + Comment Protocol thread and keeps 55% of net ad spend—paid in seconds.",
    ctaHref: "/ad-network",
    ctaLabel: "Build Publisher Embed",
  },
  {
    id: "sora",
    name: "Sora",
    role: "UGC Creator & Commenter",
    org: "Community Creative Pool",
    accentHex: "#a78bfa",
    badgeClass: "border-violet-400/50 bg-violet-500/15 text-violet-200",
    sharePct: 25,
    summary: "Designed the winning creative banner and wrote the top-upvoted thread comment—earning automatic chained splits.",
    ctaHref: "/demo",
    ctaLabel: "Try BYOA Ad Sandbox",
  },
  {
    id: "alex",
    name: "Alex",
    role: "Opt-In Viewer",
    org: "Verified Viewers Data Union",
    accentHex: "#34d399",
    badgeClass: "border-emerald-400/50 bg-emerald-500/15 text-emerald-200",
    sharePct: 15,
    summary: "Views the ad on-screen without cookies or PII tracking and claims a Zero-PII Data Union dividend via Merkle proof.",
    ctaHref: "/marketplace/splits",
    ctaLabel: "Open Wallet Claim Portal",
  },
];

type JourneyStage = {
  step: number;
  id: string;
  shortTitle: string;
  title: string;
  actor: PersonaId;
  actorLabel: string;
  accentHex: string;
  pillClass: string;
  timing: string;
  surface: string;
  narrative: string;
  whatHappensOnChain: string[];
  artifactTag: string;
  ctaHref: string;
  ctaLabel: string;
};

const STAGES: JourneyStage[] = [
  {
    step: 1,
    id: "fund",
    shortTitle: "Campaign Funded",
    title: "Maya books a placement & funds her campaign on Solana",
    actor: "maya",
    actorLabel: "Maya · Advertiser",
    accentHex: "#fbbf24",
    pillClass: "border-amber-400/50 bg-amber-500/20 text-amber-100",
    timing: "T + 0.0s",
    surface: "panorama-market (Mainnet-Beta)",
    narrative:
      "Maya wants real developer & crypto readers for SolCraft Coffee—not invisible bot traffic. She connects Phantom on /marketplace, selects Devon's verified 300×250 slot on TopNews, and signs a single SOL purchase transaction.",
    whatHappensOnChain: [
      "panorama-market (ANaRsx…qEpzA) mints a deterministic AccessGrant PDA for Maya's campaign.",
      "Transparent 2.5% protocol fee routes to the dedicated Mainnet Treasury; 97.5% net budget routes to verified payout escrow.",
      "Zero opaque ad-agency retainers, zero 35–50% DSP/SSP middleman spread.",
    ],
    artifactTag: "AccessGrant PDA · 2.5% Flat Fee",
    ctaHref: "/marketplace",
    ctaLabel: "Inspect Marketplace",
  },
  {
    step: 2,
    id: "serve",
    shortTitle: "Signed Ad Serve",
    title: "Alex loads Devon's article and receives a signed decisionToken",
    actor: "devon",
    actorLabel: "Devon · Publisher + market-api",
    accentHex: "#22d3ee",
    pillClass: "border-cyan-400/50 bg-cyan-500/20 text-cyan-100",
    timing: "T + 0.1s",
    surface: "GET /v1/display/ads · Railway + Neon PG 18",
    narrative:
      "Alex opens Devon's latest Solana article. The lightweight Panorama embed requests an ad from market-api, which selects Sora's moderated creative and attaches a short-lived HMAC-signed decisionToken locked to that exact placement.",
    whatHappensOnChain: [
      "Creative renders inside a strict sandboxed container with referrerpolicy=\"no-referrer\" and zero innerHTML.",
      "No third-party tracking cookies, no device fingerprinting, and no viewer PII are collected.",
      "decisionToken binds placementId, campaignId, creativeId, and publisherId so nobody can forge or replay attribution.",
    ],
    artifactTag: "Signed decisionToken · Zero Cookies",
    ctaHref: "/ad-network",
    ctaLabel: "See Live Ad Formats",
  },
  {
    step: 3,
    id: "viewability",
    shortTitle: "Viewability Gate",
    title: "Browser verifies Alex genuinely saw the ad on-screen",
    actor: "alex",
    actorLabel: "Alex · Opt-In Viewer",
    accentHex: "#34d399",
    pillClass: "border-emerald-400/50 bg-emerald-500/20 text-emerald-100",
    timing: "T + 1.5s",
    surface: "IntersectionObserver · VIEWABILITY_V1",
    narrative:
      "If a bot opens a hidden tab or scrolls past in 80 milliseconds, nothing counts and Maya pays 0 SOL. Because Alex actually reads the page with >= 50% of the banner visible for >= 1,000 ms, the client emits a verified impression telemetry packet.",
    whatHappensOnChain: [
      "Enforces MRC-grade viewability (display >= 50% visible for >= 1s; video tracks 25/50/75/100% quartiles).",
      "Single-use decisionToken is redeemed atomically in Neon Postgres (FOR UPDATE) to block replay.",
      "A correlationId links the impression, proof receipt, and Solana payout end-to-end without storing personal identity.",
    ],
    artifactTag: "VIEWABILITY_V1 · Replay-Protected",
    ctaHref: "/demo",
    ctaLabel: "Test Viewability Live",
  },
  {
    step: 4,
    id: "proof",
    shortTitle: "zkVM Proof",
    title: "RISC Zero verifies the impression math without exposing Alex",
    actor: "maya",
    actorLabel: "proof-worker · RISC Zero zkVM",
    accentHex: "#c084fc",
    pillClass: "border-purple-400/50 bg-purple-500/20 text-purple-100",
    timing: "T + 3.0s",
    surface: "risc0-prover + verifier-api",
    narrative:
      "Panorama's self-hosted open-source RISC Zero prover evaluates the viewability rules inside a zero-knowledge guest program. verifier-api validates the cryptographic receipt and imageId against the canonical eventPayload before queuing settlement.",
    whatHappensOnChain: [
      "Proves viewability thresholds & non-bot timing rules passed without publishing raw browser telemetry or PII.",
      "verifier-api fails closed on invalid imageIds, tampered journals, or simulated seals in production.",
      "Verified proof hash is permanently anchored on-chain inside panorama-market's SettlementRecord PDA.",
    ],
    artifactTag: "RISC Zero Receipt · SettlementRecord PDA",
    ctaHref: "/proof-of-impression",
    ctaLabel: "How PoI Works",
  },
  {
    step: 5,
    id: "split",
    shortTitle: "O(1) Auto-Split",
    title: "panorama-splitter v2 routes SOL across all 4 stakeholders in O(1)",
    actor: "sora",
    actorLabel: "panorama-splitter v2 (Mainnet-Beta)",
    accentHex: "#a78bfa",
    pillClass: "border-violet-400/50 bg-violet-500/20 text-violet-100",
    timing: "T + 3.4s",
    surface: "panorama-splitter (BraVN2…AjkXZ)",
    narrative:
      "Verified net spend enters Devon's Mainnet-Beta SplitPool vault PDA. Using constant-time u128 revenue-per-share accounting (10^18 precision), the contract credits Devon's publisher share, chains Sora's comment-thread child pool, allocates DePIN prover rewards, and reserves a SHA-256 Merkle epoch for Alex's Data Union.",
    whatHappensOnChain: [
      "O(1) math means gas cost stays flat whether a pool has 3 publishers or 30,000 contributors.",
      "push_claim_to_child_pool cascades revenue cleanly from Devon's Publisher Co-Op into Sora's Comment Thread pool.",
      "Strict vault solvency invariant guarantees sum(claimables) + merkle_reserved <= vault balance at every slot.",
    ],
    artifactTag: "u128 O(1) RPS + SHA-256 Merkle Epoch",
    ctaHref: "/demo#splitter-demo",
    ctaLabel: "Watch Live Split Visualizer",
  },
  {
    step: 6,
    id: "claim",
    shortTitle: "Instant Claim",
    title: "Devon, Sora & Alex claim SOL directly to their own wallets",
    actor: "alex",
    actorLabel: "All Contributors · Self-Custodial",
    accentHex: "#34d399",
    pillClass: "border-emerald-400/50 bg-emerald-500/20 text-emerald-100",
    timing: "T + 3.8s",
    surface: "/marketplace/splits · Phantom / Solflare / Backpack",
    narrative:
      "No net-60 invoices, no minimum payout holdbacks, and no retroactive ad-network clawbacks. Devon, Sora, and Alex connect Phantom on /marketplace/splits, verify their SHA-256 Merkle proofs locally in the browser, and sign 1-click self-custodial claims straight from Solana Mainnet-Beta.",
    whatHappensOnChain: [
      "Devon claims continuous MemberShare earnings via claim_member_share directly from the SplitVault PDA.",
      "Alex claims Data Union dividends via claim_merkle_epoch with an EpochClaimReceipt PDA blocking double-claims.",
      "Every lamport settles with ~400ms finality and a public Solana Explorer receipt Maya can audit anytime.",
    ],
    artifactTag: "~400ms Finality · 100% Self-Custodial",
    ctaHref: "/marketplace/splits",
    ctaLabel: "Open Wallet Claim Portal",
  },
];

function StageIcon({ id }: { id: string }) {
  switch (id) {
    case "fund":
      return <Coins size={15} />;
    case "serve":
      return <Sparkles size={15} />;
    case "viewability":
      return <Eye size={15} />;
    case "proof":
      return <ShieldCheck size={15} />;
    case "split":
      return <GitBranch size={15} />;
    default:
      return <Wallet size={15} />;
  }
}

export default function UserJourneyInteractive() {
  const [activeStep, setActiveStep] = useState<number>(1);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [campaignSol, setCampaignSol] = useState<number>(10);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setActiveStep((prev) => (prev >= STAGES.length ? 1 : prev + 1));
    }, 4500);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  const current = STAGES[activeStep - 1] ?? STAGES[0];
  const protocolFee = campaignSol * 0.025;
  const netPool = campaignSol - protocolFee;
  const devonSol = netPool * 0.55;
  const soraSol = netPool * 0.25;
  const alexUnionSol = netPool * 0.15;
  const infraSol = netPool * 0.05;

  const formatSol = (v: number) => (v >= 10 ? v.toFixed(2) : v.toFixed(4));

  return (
    <section aria-label="Interactive Panorama User Journey" className="mx-auto my-8 max-w-6xl px-4 space-y-6">
      {/* Main Interactive Walkthrough Card */}
      <div className="rounded-2xl border border-violet-400/35 bg-gradient-to-br from-[#190b42]/95 via-[#11133d]/95 to-[#0a1f36]/95 p-5 sm:p-7 shadow-2xl shadow-violet-950/60 space-y-6">
        {/* Top Controls Row */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/45 bg-emerald-500/15 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-emerald-200">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              End-to-End Solana Mainnet-Beta Walkthrough
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
              Follow {campaignSol} SOL From Ad Booking to Instant Multi-Party Payouts
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-violet-400/45 bg-violet-500/20 px-3.5 py-2 text-xs font-bold text-violet-100 hover:bg-violet-500/30 cursor-pointer transition"
            >
              {isPlaying ? <Pause size={14} /> : <Play size={14} />}
              {isPlaying ? "Pause Tour" : "Auto-Play Tour"}
            </button>
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setActiveStep((s) => (s <= 1 ? STAGES.length : s - 1));
              }}
              className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10 cursor-pointer transition"
            >
              ← Prev
            </button>
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setActiveStep((s) => (s >= STAGES.length ? 1 : s + 1));
              }}
              className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10 cursor-pointer transition"
            >
              Next →
            </button>
          </div>
        </div>

        {/* Live Budget Slider + Instant Breakdown Strip */}
        <div className="rounded-xl border border-white/10 bg-black/30 p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-4 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-violet-200">Maya&apos;s Campaign Budget</span>
              <span className="font-mono font-extrabold text-amber-300 text-sm">{campaignSol} SOL</span>
            </div>
            <input
              type="range"
              min={1}
              max={100}
              step={1}
              value={campaignSol}
              onChange={(e) => setCampaignSol(Number(e.target.value))}
              aria-label="Campaign budget in SOL"
              className="w-full accent-violet-400 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] font-mono text-slate-400">
              <span>1 SOL Pilot</span>
              <span>2.5% Protocol Fee ({formatSol(protocolFee)} SOL)</span>
              <span>100 SOL Flight</span>
            </div>
          </div>

          <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-lg border border-cyan-400/30 bg-cyan-950/30 px-3 py-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">Devon · Publisher (55%)</div>
              <div className="font-mono text-sm font-extrabold text-white mt-0.5">{formatSol(devonSol)} SOL</div>
            </div>
            <div className="rounded-lg border border-violet-400/30 bg-violet-950/30 px-3 py-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-violet-300">Sora · Creator (25%)</div>
              <div className="font-mono text-sm font-extrabold text-white mt-0.5">{formatSol(soraSol)} SOL</div>
            </div>
            <div className="rounded-lg border border-emerald-400/30 bg-emerald-950/30 px-3 py-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">Alex · Data Union (15%)</div>
              <div className="font-mono text-sm font-extrabold text-white mt-0.5">{formatSol(alexUnionSol)} SOL</div>
            </div>
            <div className="rounded-lg border border-pink-400/30 bg-pink-950/30 px-3 py-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-pink-300">Prover / Ref (5%)</div>
              <div className="font-mono text-sm font-extrabold text-white mt-0.5">{formatSol(infraSol)} SOL</div>
            </div>
          </div>
        </div>

        {/* Interactive SVG Pipeline Graphic */}
        <div className="hidden md:block rounded-xl border border-white/10 bg-[#0d0826]/80 px-4 py-4">
          <svg
            viewBox="0 0 1080 124"
            className="w-full h-auto overflow-visible"
            role="img"
            aria-label="6-step Panorama Protocol value and verification flow"
          >
            <defs>
              <linearGradient id="uj-track-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#fbbf24" />
                <stop offset="22%" stopColor="#22d3ee" />
                <stop offset="45%" stopColor="#34d399" />
                <stop offset="66%" stopColor="#c084fc" />
                <stop offset="84%" stopColor="#a78bfa" />
                <stop offset="100%" stopColor="#34d399" />
              </linearGradient>
            </defs>

            {/* Base pipeline rail */}
            <line x1="80" y1="48" x2="1000" y2="48" stroke="rgba(255,255,255,0.12)" strokeWidth="5" strokeLinecap="round" />

            {/* Active progress beam */}
            <line
              x1="80"
              y1="48"
              x2={80 + (activeStep - 1) * 184}
              y2="48"
              stroke="url(#uj-track-grad)"
              strokeWidth="6"
              strokeLinecap="round"
            />

            {/* 6 Interactive Nodes */}
            {STAGES.map((stage, idx) => {
              const cx = 80 + idx * 184;
              const isActive = stage.step === activeStep;
              const isCompleted = stage.step < activeStep;
              return (
                <g
                  key={stage.id}
                  style={{ cursor: "pointer" }}
                  onClick={() => {
                    setIsPlaying(false);
                    setActiveStep(stage.step);
                  }}
                >
                  {isActive && (
                    <circle cx={cx} cy={48} r={28} fill={stage.accentHex} fillOpacity={0.2} />
                  )}
                  <circle
                    cx={cx}
                    cy={48}
                    r={isActive ? 20 : 16}
                    fill={isActive || isCompleted ? "#140b35" : "#0b0720"}
                    stroke={isActive || isCompleted ? stage.accentHex : "rgba(255,255,255,0.28)"}
                    strokeWidth={isActive ? 3.5 : 2.2}
                  />
                  <text
                    x={cx}
                    y={53}
                    textAnchor="middle"
                    fill={isActive || isCompleted ? "#ffffff" : "#94a3b8"}
                    fontSize="13"
                    fontWeight="800"
                    fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                  >
                    {isCompleted ? "✓" : stage.step}
                  </text>
                  <text
                    x={cx}
                    y={88}
                    textAnchor="middle"
                    fill={isActive ? "#ffffff" : "#cbd5e1"}
                    fontSize="12"
                    fontWeight={isActive ? "800" : "600"}
                  >
                    {stage.shortTitle}
                  </text>
                  <text
                    x={cx}
                    y={106}
                    textAnchor="middle"
                    fill={stage.accentHex}
                    fontSize="10"
                    fontWeight="700"
                    fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                  >
                    {stage.timing}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Step Selector Pills (Mobile + Desktop Quick Jump) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {STAGES.map((stage) => {
            const isActive = stage.step === activeStep;
            const isDone = stage.step < activeStep;
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setActiveStep(stage.step);
                }}
                className={`rounded-xl border px-3 py-2.5 text-left transition cursor-pointer ${
                  isActive
                    ? "border-violet-300/70 bg-violet-500/25 shadow-lg shadow-violet-900/40"
                    : isDone
                      ? "border-emerald-400/35 bg-emerald-950/20 hover:bg-emerald-950/35"
                      : "border-white/10 bg-white/[0.03] hover:bg-white/[0.08]"
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-[10px] font-mono uppercase tracking-wider">
                  <span style={{ color: stage.accentHex }} className="font-bold">
                    Step {stage.step}
                  </span>
                  <span className="text-slate-400">{stage.timing}</span>
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-xs font-bold text-white">
                  <span style={{ color: stage.accentHex }}>
                    <StageIcon id={stage.id} />
                  </span>
                  <span className="truncate">{stage.shortTitle}</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Stage Deep-Dive Detail Card */}
        <div
          className="rounded-2xl border p-5 sm:p-6 bg-black/35 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
          style={{ borderColor: `${current.accentHex}66` }}
        >
          <div className="lg:col-span-7 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${current.pillClass}`}>
                <StageIcon id={current.id} />
                Step {current.step} of {STAGES.length} · {current.actorLabel}
              </span>
              <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[11px] font-mono text-slate-300">
                {current.surface}
              </span>
            </div>

            <h3 className="text-lg sm:text-xl font-extrabold text-white leading-snug">
              {current.title}
            </h3>

            <p className="text-sm text-slate-200 leading-relaxed">{current.narrative}</p>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <Link
                href={current.ctaHref}
                className="inline-flex items-center gap-1.5 rounded-xl bg-violet-500 px-4 py-2 text-xs font-bold text-white no-underline hover:bg-violet-400 transition"
              >
                {current.ctaLabel} <ArrowRight size={13} />
              </Link>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] font-mono text-violet-200">
                <FileCheck2 size={13} className="text-emerald-300" />
                {current.artifactTag}
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl border border-white/10 bg-[#130a32]/85 p-4 space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-violet-300 flex items-center gap-1.5">
              <CheckCircle2 size={14} className="text-emerald-300" />
              Under the Hood (Verifiable Guarantee)
            </div>
            <ul className="space-y-2 text-xs text-slate-200 list-none pl-0 m-0">
              {current.whatHappensOnChain.map((line, i) => (
                <li key={i} className="flex items-start gap-2 leading-relaxed">
                  <span
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: current.accentHex }}
                  />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Meet the 4 Stakeholders in This Journey */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {PERSONAS.map((person) => {
          const isFeatured = current.actor === person.id;
          return (
            <div
              key={person.id}
              className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 transition ${
                isFeatured
                  ? "border-violet-300/70 bg-gradient-to-b from-violet-950/70 to-[#12092e]/95 shadow-xl shadow-violet-950/50"
                  : "border-white/12 bg-[#140b30]/80"
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${person.badgeClass}`}>
                    <UserCheck size={11} />
                    {person.role}
                  </span>
                  {person.sharePct > 0 ? (
                    <span className="font-mono text-xs font-extrabold text-white">
                      {person.sharePct}% Split
                    </span>
                  ) : (
                    <span className="font-mono text-xs font-extrabold text-amber-300">
                      Funds {campaignSol} SOL
                    </span>
                  )}
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-white m-0">{person.name}</h3>
                  <div className="text-[11px] font-mono text-violet-300">{person.org}</div>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed m-0">{person.summary}</p>
              </div>

              <Link
                href={person.ctaHref}
                className="inline-flex items-center justify-between rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-bold text-violet-100 no-underline hover:bg-white/10 transition"
              >
                <span>{person.ctaLabel}</span>
                <ArrowRight size={13} />
              </Link>
            </div>
          );
        })}
      </div>
    </section>
  );
}
