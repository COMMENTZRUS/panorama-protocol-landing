"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Rocket,
  ShieldCheck,
  Sparkles,
  Tv,
  ExternalLink,
  Layers,
} from "lucide-react";

type PhaseState = "done" | "current" | "next" | "future";

type RoadmapPhase = {
  id: string;
  phaseNum: string;
  label: string;
  title: string;
  state: PhaseState;
  pct: number;
  accentHex: string;
  secondaryHex: string;
  ringClass: string;
  badgeClass: string;
  summary: string;
  highlights: string[];
  ctaHref?: string;
  ctaLabel?: string;
};

const PHASES: RoadmapPhase[] = [
  {
    id: "phase-1",
    phaseNum: "PHASE 1",
    label: "Live Now",
    title: "Ad Units & Proof Loop",
    state: "done",
    pct: 100,
    accentHex: "#34d399",
    secondaryHex: "#10b981",
    ringClass: "border-emerald-400/50 bg-emerald-950/30",
    badgeClass: "border-emerald-400/45 bg-emerald-500/20 text-emerald-200",
    summary:
      "Four viewability-gated ad formats, signed decision tokens, live partner embeds, and RISC Zero digest previews running in production.",
    highlights: [
      "Display, Video Preroll, Dynamic Feed & Creator Video units live on /demo",
      "Comment Protocol & TopNews 300×250 partner placements wired end-to-end",
      "Signed decisionToken + live analytics rollup on panoramaprotocol.com",
    ],
    ctaHref: "/demo",
    ctaLabel: "Open Live Ad Demo",
  },
  {
    id: "phase-2",
    phaseNum: "PHASE 2",
    label: "Live Now",
    title: "Pure Solana & 7-Pool Splitter",
    state: "done",
    pct: 100,
    accentHex: "#22d3ee",
    secondaryHex: "#38bdf8",
    ringClass: "border-cyan-400/50 bg-cyan-950/30",
    badgeClass: "border-cyan-400/45 bg-cyan-500/20 text-cyan-200",
    summary:
      "Full pure-Solana stack shipped across the marketplace, 3 Anchor programs, 7-archetype O(1) Revenue Splitter, animated visualizer, and Wallet Claim Portal.",
    highlights: [
      "100% pure Solana frontend (Phantom / Solflare / Backpack + SIWS Ed25519)",
      "7-Archetype Split Hub, Animated Donut/Pipe Visualizer & On-Chain Claim Portal",
      "Redesigned Solana Marketplace with bespoke SVG data charts & RTB scoreboard",
    ],
    ctaHref: "/marketplace/splits",
    ctaLabel: "Open 7-Archetype Split Hub",
  },
  {
    id: "phase-3",
    phaseNum: "PHASE 3",
    label: "Completed",
    title: "Hardening & Devnet E2E",
    state: "done",
    pct: 100,
    accentHex: "#34d399",
    secondaryHex: "#10b981",
    ringClass: "border-emerald-400/50 bg-emerald-950/30",
    badgeClass: "border-emerald-400/45 bg-emerald-500/20 text-emerald-200",
    summary:
      "Three internal adversarial security audits completed (42/42 fixed), 5/5 live Devnet validator E2E assertions passed, and durable Neon Postgres 18 deployed.",
    highlights: [
      "42 / 42 internal audit findings remediated across contracts, API & UI",
      "5 / 5 live validator-confirmed Devnet E2E assertions passed on v2 splitter",
      "Durable Neon Postgres 18 (REQUIRE_POSTGRES=1) + Railway market-api live",
    ],
    ctaHref: "/marketplace/protocol-status",
    ctaLabel: "View Protocol Status",
  },
  {
    id: "phase-4",
    phaseNum: "PHASE 4",
    label: "You Are Here",
    title: "Guarded Mainnet-Beta Live",
    state: "current",
    pct: 75,
    accentHex: "#fbbf24",
    secondaryHex: "#f59e0b",
    ringClass: "border-amber-400/75 bg-amber-950/30 shadow-lg shadow-amber-500/20",
    badgeClass: "border-amber-400/60 bg-amber-500/25 text-amber-100",
    summary:
      "All 3 Solana Anchor programs (panorama-splitter, panorama-market, comment-protocol) are live on Solana Mainnet-Beta with Helius RPC, Neon Postgres 18, and dedicated Treasury.",
    highlights: [
      "All 3 Anchor programs live & initialized on Solana Mainnet-Beta (BraVN2… / ANaRsx… / 3ft8KQ…)",
      "Active next: Squads v4 hardware multisig handover & independent external audit",
      "Active next: Standalone @panorama-protocol/ad-sdk npm package & RISC Zero exec batches",
    ],
    ctaHref: "/marketplace/splits",
    ctaLabel: "Explore Mainnet Split Hub",
  },
  {
    id: "phase-5",
    phaseNum: "PHASE 5",
    label: "Next Horizon",
    title: "CTV, Flight Ops & zkRTB",
    state: "next",
    pct: 15,
    accentHex: "#a78bfa",
    secondaryHex: "#8b5cf6",
    ringClass: "border-violet-400/40 bg-violet-950/25",
    badgeClass: "border-violet-400/45 bg-violet-500/20 text-violet-200",
    summary:
      "Big-screen Connected TV / SSAI quartile verification, advertiser flight finance dashboards, passkey fiat onboarding, and blind zkRTB auctions.",
    highlights: [
      "CTV & SSAI reference players signing PLAYBACK_QUARTILES_V1 receipts",
      "Campaign Flight Dashboard with spend pacing & CSV/Parquet finance exports",
      "Zero-knowledge blind cohort bidding (zkRTB) settling into O(1) SplitPools",
    ],
    ctaHref: "/data-unions",
    ctaLabel: "Explore Data Unions",
  },
];

function PhaseIcon({ id }: { id: string }) {
  switch (id) {
    case "phase-1":
      return <CheckCircle2 size={15} />;
    case "phase-2":
      return <Layers size={15} />;
    case "phase-3":
      return <ShieldCheck size={15} />;
    case "phase-4":
      return <Rocket size={15} />;
    default:
      return <Tv size={15} />;
  }
}

export interface RoadmapStatusCounts {
  liveNow: number;
  implemented: number;
  inProgress: number;
  upcoming: number;
  research: number;
}

export default function RoadmapGraphic({ counts }: { counts: RoadmapStatusCounts }) {
  const [selectedId, setSelectedId] = useState<string>("phase-4");
  const activePhase = PHASES.find((p) => p.id === selectedId) ?? PHASES[3];

  const totalItems = Math.max(
    1,
    counts.liveNow + counts.implemented + counts.inProgress + counts.upcoming + counts.research
  );
  const shippedPct = Math.round(((counts.liveNow + counts.implemented) / totalItems) * 100);

  const segments = [
    { label: "Live Now", count: counts.liveNow, color: "#34d399", text: "text-emerald-300" },
    { label: "Implemented", count: counts.implemented, color: "#22d3ee", text: "text-cyan-300" },
    { label: "In Progress", count: counts.inProgress, color: "#fbbf24", text: "text-amber-300" },
    { label: "Upcoming", count: counts.upcoming, color: "#a78bfa", text: "text-violet-300" },
    { label: "Research", count: counts.research, color: "#f472b6", text: "text-pink-300" },
  ];

  return (
    <section
      aria-label="Visual Panorama Protocol Roadmap"
      className="mx-auto my-8 max-w-6xl px-4"
    >
      <div className="rounded-2xl border border-violet-400/35 bg-gradient-to-br from-[#190b42]/95 via-[#11133d]/95 to-[#0a1f36]/95 p-5 sm:p-7 shadow-2xl shadow-violet-950/60 space-y-6">
        {/* Top Banner: Current Milestone + Audit Score */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/50 bg-amber-500/15 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-amber-200">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-400" />
              </span>
              Current Position · Phase 4 — Guarded Solana Mainnet-Beta LIVE
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
              Visual Protocol Trajectory
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="rounded-xl border border-emerald-400/35 bg-emerald-950/35 px-3.5 py-2 text-right">
              <div className="text-[10px] uppercase tracking-wider text-emerald-300 font-bold">
                Shipped / Built
              </div>
              <div className="text-lg font-extrabold text-white tabular-nums">
                {shippedPct}%{" "}
                <span className="text-xs font-mono text-emerald-300">
                  ({counts.liveNow + counts.implemented}/{totalItems})
                </span>
              </div>
            </div>
            <div className="rounded-xl border border-cyan-400/35 bg-cyan-950/35 px-3.5 py-2 text-right">
              <div className="text-[10px] uppercase tracking-wider text-cyan-300 font-bold">
                Internal Security Reviews (3×)
              </div>
              <div className="text-lg font-extrabold text-white tabular-nums">
                42 / 42 <span className="text-xs font-mono text-cyan-300">Fixed ✓</span>
              </div>
            </div>
          </div>
        </div>

        {/* Stacked Delivery Breakdown Progress Bar */}
        <div className="rounded-xl border border-white/10 bg-black/30 p-3.5 space-y-2.5">
          <div className="h-3 w-full rounded-full bg-white/10 overflow-hidden flex">
            {segments.map((seg) =>
              seg.count > 0 ? (
                <div
                  key={seg.label}
                  style={{
                    width: `${(seg.count / totalItems) * 100}%`,
                    backgroundColor: seg.color,
                  }}
                  title={`${seg.label}: ${seg.count}`}
                  className="h-full transition-all duration-500 border-r border-black/30 last:border-r-0"
                />
              ) : null
            )}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            {segments.map((seg) => (
              <div key={seg.label} className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: seg.color }} />
                <span className="text-slate-300">{seg.label}:</span>
                <span className={`font-mono font-bold ${seg.text}`}>{seg.count}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Glowing SVG Progress Spine (Desktop) */}
        <div className="hidden lg:block px-6 -mb-3">
          <svg viewBox="0 0 1000 44" className="w-full h-11 overflow-visible" aria-hidden="true">
            <defs>
              <linearGradient id="roadmap-spine-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#34d399" />
                <stop offset="35%" stopColor="#22d3ee" />
                <stop offset="56%" stopColor="#fbbf24" />
                <stop offset="78%" stopColor="#a78bfa" />
                <stop offset="100%" stopColor="#f472b6" />
              </linearGradient>
            </defs>
            {/* Background track */}
            <line x1="60" y1="22" x2="940" y2="22" stroke="rgba(255,255,255,0.12)" strokeWidth="4" strokeLinecap="round" />
            {/* Completed / active gradient track up to Phase 4 */}
            <line x1="60" y1="22" x2="735" y2="22" stroke="url(#roadmap-spine-grad)" strokeWidth="5" strokeLinecap="round" />
            {/* Dashed future path */}
            <line x1="735" y1="22" x2="940" y2="22" stroke="url(#roadmap-spine-grad)" strokeWidth="3" strokeDasharray="7 7" strokeOpacity="0.6" />

            {/* 5 Milestone Nodes */}
            {PHASES.map((phase, idx) => {
              const cx = 60 + idx * 220;
              const isSelected = phase.id === selectedId;
              const isCurrent = phase.state === "current";
              return (
                <g
                  key={phase.id}
                  style={{ cursor: "pointer" }}
                  onClick={() => setSelectedId(phase.id)}
                >
                  {isCurrent && (
                    <circle cx={cx} cy={22} r={18} fill={phase.accentHex} fillOpacity={0.22} />
                  )}
                  <circle
                    cx={cx}
                    cy={22}
                    r={isSelected ? 12 : 9.5}
                    fill={phase.state === "done" || isCurrent ? phase.accentHex : "#160d38"}
                    stroke={phase.accentHex}
                    strokeWidth={isSelected ? 3.5 : 2.5}
                  />
                  {phase.state === "done" && (
                    <path
                      d={`M ${cx - 4} 22 L ${cx - 1} 25 L ${cx + 4.5} 19`}
                      fill="none"
                      stroke="#061b17"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}
                  {isCurrent && (
                    <circle cx={cx} cy={22} r={4} fill="#140836" />
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* 5 Interactive Phase Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {PHASES.map((phase) => {
            const isSelected = phase.id === selectedId;
            return (
              <button
                key={phase.id}
                type="button"
                onClick={() => setSelectedId(phase.id)}
                className={`text-left rounded-xl border p-3.5 transition-all cursor-pointer space-y-2.5 ${
                  phase.ringClass
                } ${
                  isSelected
                    ? "ring-2 ring-white/80 -translate-y-0.5"
                    : "opacity-85 hover:opacity-100 hover:-translate-y-0.5"
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="font-mono text-[10px] font-bold text-slate-300">
                    {phase.phaseNum}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${phase.badgeClass}`}
                  >
                    <PhaseIcon id={phase.id} />
                    {phase.label}
                  </span>
                </div>

                <div className="text-sm font-bold text-white leading-snug">
                  {phase.title}
                </div>

                {/* Mini phase progress bar */}
                <div className="space-y-1">
                  <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${phase.pct}%`,
                        background: `linear-gradient(90deg, ${phase.accentHex}, ${phase.secondaryHex})`,
                      }}
                    />
                  </div>
                  <div className="flex justify-between font-mono text-[10px] text-slate-300">
                    <span>{phase.state === "done" ? "Complete" : phase.state === "current" ? "Active" : "Queued"}</span>
                    <span className="text-white font-bold">{phase.pct}%</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Phase Deep-Dive Spotlight */}
        <div className="rounded-xl border border-white/15 bg-black/35 p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: activePhase.accentHex }}
              />
              <span className="font-mono text-xs font-bold uppercase text-slate-300">
                {activePhase.phaseNum} Spotlight
              </span>
              <span className="text-base font-extrabold text-white">
                {activePhase.title}
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${activePhase.badgeClass}`}
              >
                {activePhase.label} · {activePhase.pct}%
              </span>
            </div>
            <p className="text-xs sm:text-sm text-violet-100/90 leading-relaxed">
              {activePhase.summary}
            </p>
            <ul className="space-y-1 pt-1">
              {activePhase.highlights.map((h) => (
                <li key={h} className="text-xs text-slate-200 flex items-start gap-2">
                  <Sparkles
                    size={12}
                    className="mt-0.5 shrink-0"
                    style={{ color: activePhase.accentHex }}
                  />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          </div>

          {activePhase.ctaHref && (
            <Link
              href={activePhase.ctaHref}
              className="shrink-0 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 hover:bg-white/20 px-4 py-2 text-xs font-bold text-white transition self-start md:self-center"
            >
              {activePhase.ctaLabel} <ExternalLink size={12} />
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
