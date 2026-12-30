"use client";

import React from "react";
import type { OfferType } from "@/types/offers";

export type OfferTheme = {
  id: string;
  category: string;
  accentHex: string;
  secondaryHex: string;
  cardBorder: string;
  cardBg: string;
  badgeClass: string;
  priceBadgeClass: string;
  ctaClass: string;
  chartKind: "sparkline" | "bars" | "quartiles" | "donut" | "funnel";
  points: number[];
  donutSplits?: Array<{ label: string; pct: number; color: string }>;
  metrics: Array<{ label: string; value: string }>;
};

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Deterministically assigns a vibrant visual palette and tailored SVG data graphic
 * to every marketplace listing based on its partner surface / archetype.
 */
export function resolveOfferTheme(offer: OfferType): OfferTheme {
  const idLower = String(offer.id || "").toLowerCase();
  const srcLower = String(offer.sourceLabel || "").toLowerCase();
  const titleLower = String(offer.title || "").toLowerCase();
  const seed = hashSeed(`${offer.id}:${offer.title}`);

  // 1. Comment Protocol (Emerald / Teal / Cyan)
  if (idLower.includes("commentprotocol") || srcLower.includes("comment")) {
    const isDisplay = idLower.includes("display") || titleLower.includes("300");
    return {
      id: "comment-protocol",
      category: isDisplay ? "Comment Protocol · Display" : "Comment Thread Union",
      accentHex: "#34d399",
      secondaryHex: "#22d3ee",
      cardBorder: "border-emerald-400/35 hover:border-emerald-300/70",
      cardBg: "from-[#0a2629]/95 via-[#11153a]/95 to-[#140b33]/95",
      badgeClass: "border-emerald-400/40 bg-emerald-500/15 text-emerald-200",
      priceBadgeClass: "border-emerald-400/40 bg-emerald-500/20 text-emerald-100",
      ctaClass: "bg-gradient-to-r from-emerald-500 to-teal-500 text-[#051b1a] font-bold hover:from-emerald-400 hover:to-teal-400",
      chartKind: isDisplay ? "bars" : "donut",
      points: [38, 52, 49, 68, 74, 88, 94],
      donutSplits: [
        { label: "Host", pct: 50, color: "#34d399" },
        { label: "Author", pct: 26.5, color: "#22d3ee" },
        { label: "Commenters", pct: 20, color: "#a78bfa" },
        { label: "Protocol Fee", pct: 3.5, color: "#fbbf24" },
      ],
      metrics: isDisplay
        ? [
            { label: "Viewability", value: "94.6%*" },
            { label: "Unit", value: "300×250" },
            { label: "Payout", value: "Solana" },
          ]
        : [
            { label: "Human Score", value: "98.1%*" },
            { label: "Split", value: "50/26.5/20" },
            { label: "Proof", value: "Verified ✓" },
          ],
    };
  }

  // 2. TopNews Network (Amber / Orange / Rose)
  if (idLower.includes("topnews") || srcLower.includes("topnews")) {
    const isDisplay = idLower.includes("display") || titleLower.includes("300");
    return {
      id: "topnews",
      category: isDisplay ? "TopNews · Hero Display" : "TopNews · Discovery Union",
      accentHex: "#fbbf24",
      secondaryHex: "#fb7185",
      cardBorder: "border-amber-400/35 hover:border-amber-300/70",
      cardBg: "from-[#2b1721]/95 via-[#1c1038]/95 to-[#130a30]/95",
      badgeClass: "border-amber-400/40 bg-amber-500/15 text-amber-200",
      priceBadgeClass: "border-amber-400/40 bg-amber-500/20 text-amber-100",
      ctaClass: "bg-gradient-to-r from-amber-400 to-orange-500 text-[#1d0c05] font-bold hover:from-amber-300 hover:to-orange-400",
      chartKind: isDisplay ? "bars" : "sparkline",
      points: [44, 58, 63, 71, 69, 86, 95],
      metrics: isDisplay
        ? [
            { label: "Viewability", value: "92.8%" },
            { label: "Daily Imps", value: "64.2k" },
            { label: "Co-Op", value: "Verified" },
          ]
        : [
            { label: "Feed CTR", value: "3.4%" },
            { label: "Cohorts", value: "Zero-PII" },
            { label: "Latency", value: "390 ms" },
          ],
    };
  }

  // 3. Streamy OS / CTV (Sky / Cyan / Blue)
  if (idLower.includes("streamy") || srcLower.includes("streamy") || titleLower.includes("streaming") || titleLower.includes("ctv")) {
    return {
      id: "streamy-ctv",
      category: "Streamy OS · CTV & Video",
      accentHex: "#38bdf8",
      secondaryHex: "#818cf8",
      cardBorder: "border-sky-400/35 hover:border-sky-300/70",
      cardBg: "from-[#0b1f3d]/95 via-[#13123d]/95 to-[#140a33]/95",
      badgeClass: "border-sky-400/40 bg-sky-500/15 text-sky-200",
      priceBadgeClass: "border-sky-400/40 bg-sky-500/20 text-sky-100",
      ctaClass: "bg-gradient-to-r from-sky-400 to-indigo-500 text-[#041426] font-bold hover:from-sky-300 hover:to-indigo-400",
      chartKind: "quartiles",
      points: [96, 88, 80, 72 + (seed % 7)],
      metrics: [
        { label: "Q4 Watch", value: `${72 + (seed % 7)}%` },
        { label: "Guest", value: "QUARTILE" },
        { label: "Clippers", value: "15% Pool" },
      ],
    };
  }

  // 4. dCommerce / Affiliate (Lime / Emerald / Amber)
  if (titleLower.includes("commerce") || titleLower.includes("affiliate")) {
    return {
      id: "dcommerce",
      category: "dCommerce · Buy-from-Ad",
      accentHex: "#a3e635",
      secondaryHex: "#34d399",
      cardBorder: "border-lime-400/35 hover:border-lime-300/70",
      cardBg: "from-[#12261c]/95 via-[#121638]/95 to-[#130a32]/95",
      badgeClass: "border-lime-400/40 bg-lime-500/15 text-lime-200",
      priceBadgeClass: "border-lime-400/40 bg-lime-500/20 text-lime-100",
      ctaClass: "bg-gradient-to-r from-lime-400 to-emerald-400 text-[#081c0f] font-bold hover:from-lime-300 hover:to-emerald-300",
      chartKind: "funnel",
      points: [100, 62, 34, 19],
      metrics: [
        { label: "Tap→Buy", value: "6.8%" },
        { label: "Ref Cap", value: "≤ 25%" },
        { label: "Settle", value: "Atomic" },
      ],
    };
  }

  // 5. UGC Ad Network & Auction Layers (Fuchsia / Pink / Violet)
  if (srcLower.includes("ugc") || titleLower.includes("ugc") || idLower.startsWith("demo-offer")) {
    const chartKinds: Array<"sparkline" | "bars" | "donut"> = ["sparkline", "bars", "donut"];
    const picked = chartKinds[seed % chartKinds.length];
    return {
      id: "ugc-network",
      category: titleLower.includes("auction")
        ? "zkRTB · Auction Quality"
        : titleLower.includes("livestream")
        ? "UGC · Livestream Intent"
        : "UGC · Creative Ad Graph",
      accentHex: "#f472b6",
      secondaryHex: "#a78bfa",
      cardBorder: "border-pink-400/35 hover:border-pink-300/70",
      cardBg: "from-[#2d103b]/95 via-[#1c0d42]/95 to-[#120a31]/95",
      badgeClass: "border-pink-400/40 bg-pink-500/15 text-pink-200",
      priceBadgeClass: "border-pink-400/40 bg-pink-500/20 text-pink-100",
      ctaClass: "bg-gradient-to-r from-pink-500 to-violet-500 text-white font-bold hover:from-pink-400 hover:to-violet-400",
      chartKind: picked,
      points: [
        30 + (seed % 20),
        48 + (seed % 15),
        42 + (seed % 22),
        67 + (seed % 14),
        78 + (seed % 12),
        84 + (seed % 11),
        92 + (seed % 7),
      ],
      donutSplits: [
        { label: "Creator #1", pct: 52, color: "#f472b6" },
        { label: "Creator #2", pct: 31, color: "#a78bfa" },
        { label: "Creator #3", pct: 17, color: "#38bdf8" },
      ],
      metrics: [
        { label: "Click Wt", value: "5× Imps" },
        { label: "Fraud", value: "0.0% ✓" },
        { label: "Proof", value: "RISC0" },
      ],
    };
  }

  // 6. Live On-Chain Solana Market Offer (Violet / Cyan)
  return {
    id: "onchain-solana",
    category: "Live Solana Market Offer",
    accentHex: "#a78bfa",
    secondaryHex: "#34d399",
    cardBorder: "border-violet-400/45 hover:border-cyan-300/75",
    cardBg: "from-[#1d0f4c]/95 via-[#141442]/95 to-[#0b1b35]/95",
    badgeClass: "border-violet-400/45 bg-violet-500/20 text-violet-100",
    priceBadgeClass: "border-cyan-400/40 bg-cyan-500/20 text-cyan-100",
    ctaClass: "bg-gradient-to-r from-violet-500 to-cyan-500 text-white font-bold hover:from-violet-400 hover:to-cyan-400",
    chartKind: "sparkline",
    points: [42, 55, 61, 70, 79, 88, 96],
    metrics: [
      { label: "Network", value: "Solana" },
      { label: "Access", value: "PDA Grant" },
      { label: "Settle", value: "On-Chain" },
    ],
  };
}

export default function OfferDataGraphic({
  offer,
  theme,
}: {
  offer: OfferType;
  theme: OfferTheme;
}) {
  const gradId = `grad-${String(offer.id || "x").replace(/[^a-zA-Z0-9_-]/g, "")}`;

  return (
    <div className="w-full rounded-xl border border-white/10 bg-black/30 p-3 space-y-2.5 overflow-hidden">
      {/* Top Category Pill + Live Signal Dot */}
      <div className="flex items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${theme.badgeClass}`}
        >
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: theme.accentHex }}
          />
          {theme.category}
        </span>
        <span className="font-mono text-[10px] text-slate-300/80">
          {offer.purchaseOnChain === false || offer.id?.startsWith("demo-")
            ? "ILLUSTRATIVE DEMO"
            : "ON-CHAIN"}
        </span>
      </div>

      {/* Bespoke Inline SVG Data Graphic */}
      <div className="h-[74px] w-full flex items-center justify-center">
        {theme.chartKind === "sparkline" && (
          <svg
            viewBox="0 0 260 68"
            className="w-full h-full overflow-visible"
            role="img"
            aria-label={`${theme.category} velocity sparkline`}
          >
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={theme.accentHex} stopOpacity="0.45" />
                <stop offset="100%" stopColor={theme.secondaryHex} stopOpacity="0.02" />
              </linearGradient>
            </defs>
            {/* Subtle horizontal reference lines */}
            <line x1="0" y1="18" x2="260" y2="18" stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
            <line x1="0" y1="42" x2="260" y2="42" stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
            {(() => {
              const pts = theme.points;
              const step = 248 / Math.max(1, pts.length - 1);
              const coords = pts.map((v, i) => ({
                x: 6 + i * step,
                y: 62 - (Math.max(10, Math.min(100, v)) / 100) * 52,
              }));
              const lineD = coords.map((c, i) => `${i === 0 ? "M" : "L"} ${c.x} ${c.y}`).join(" ");
              const areaD = `${lineD} L ${coords[coords.length - 1].x} 64 L ${coords[0].x} 64 Z`;
              return (
                <>
                  <path d={areaD} fill={`url(#${gradId})`} />
                  <path
                    d={lineD}
                    fill="none"
                    stroke={theme.accentHex}
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {coords.map((c, idx) => (
                    <circle
                      key={idx}
                      cx={c.x}
                      cy={c.y}
                      r={idx === coords.length - 1 ? 3.8 : 2.2}
                      fill={idx === coords.length - 1 ? "#ffffff" : theme.secondaryHex}
                      stroke={theme.accentHex}
                      strokeWidth="1.4"
                    />
                  ))}
                </>
              );
            })()}
          </svg>
        )}

        {theme.chartKind === "bars" && (
          <svg
            viewBox="0 0 260 68"
            className="w-full h-full"
            role="img"
            aria-label={`${theme.category} daily verified delivery bars`}
          >
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={theme.accentHex} stopOpacity="0.95" />
                <stop offset="100%" stopColor={theme.secondaryHex} stopOpacity="0.35" />
              </linearGradient>
            </defs>
            {theme.points.map((v, i) => {
              const barW = 24;
              const gap = 12;
              const x = 10 + i * (barW + gap);
              const h = Math.max(10, (v / 100) * 52);
              const y = 60 - h;
              const days = ["M", "T", "W", "T", "F", "S", "S"];
              return (
                <g key={i}>
                  <rect x={x} y={8} width={barW} height={52} rx={5} fill="rgba(255,255,255,0.04)" />
                  <rect x={x} y={y} width={barW} height={h} rx={5} fill={`url(#${gradId})`} />
                  <text
                    x={x + barW / 2}
                    y={67}
                    textAnchor="middle"
                    fill="rgba(226,232,240,0.65)"
                    fontSize="7.5"
                    fontFamily="monospace"
                  >
                    {days[i % 7]}
                  </text>
                </g>
              );
            })}
          </svg>
        )}

        {theme.chartKind === "quartiles" && (
          <div className="w-full space-y-1.5 px-1">
            {["Q1 · 25%", "Q2 · 50%", "Q3 · 75%", "Q4 · 100%"].map((lbl, idx) => {
              const val = theme.points[idx] ?? 75;
              return (
                <div key={lbl} className="flex items-center gap-2 text-[10px] font-mono">
                  <span className="w-16 text-sky-200/80 shrink-0">{lbl}</span>
                  <div className="flex-1 h-2 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${val}%`,
                        background: `linear-gradient(90deg, ${theme.accentHex}, ${theme.secondaryHex})`,
                      }}
                    />
                  </div>
                  <span className="w-8 text-right text-white font-bold">{val}%</span>
                </div>
              );
            })}
          </div>
        )}

        {theme.chartKind === "donut" && theme.donutSplits && (
          <div className="w-full flex items-center justify-between gap-3 px-1">
            <svg viewBox="0 0 72 72" className="w-16 h-16 -rotate-90 shrink-0" role="img" aria-label="Revenue split donut">
              <circle cx="36" cy="36" r="25" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="9" />
              {(() => {
                const circ = 2 * Math.PI * 25;
                let acc = 0;
                return theme.donutSplits.map((s) => {
                  const len = (s.pct / 100) * circ;
                  const off = -((acc / 100) * circ);
                  acc += s.pct;
                  return (
                    <circle
                      key={s.label}
                      cx="36"
                      cy="36"
                      r="25"
                      fill="none"
                      stroke={s.color}
                      strokeWidth="9"
                      strokeDasharray={`${Math.max(0, len - 1.5)} ${circ}`}
                      strokeDashoffset={off}
                    />
                  );
                });
              })()}
            </svg>
            <div className="flex-1 grid grid-cols-2 gap-x-2 gap-y-1 text-[10px]">
              {theme.donutSplits.map((s) => (
                <div key={s.label} className="flex items-center gap-1.5 min-w-0">
                  <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                  <span className="truncate text-slate-200">{s.label}</span>
                  <span className="font-mono font-bold text-white ml-auto">{s.pct}%</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {theme.chartKind === "funnel" && (
          <div className="w-full space-y-1.5 px-1">
            {[
              { lbl: "Verified View", pct: theme.points[0] ?? 100 },
              { lbl: "Product Tap", pct: theme.points[1] ?? 62 },
              { lbl: "Wallet Checkout", pct: theme.points[2] ?? 34 },
              { lbl: "Split Settled", pct: theme.points[3] ?? 19 },
            ].map((step) => (
              <div key={step.lbl} className="flex items-center gap-2 text-[10px]">
                <span className="w-24 text-lime-200/85 truncate shrink-0">{step.lbl}</span>
                <div className="flex-1 h-2 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${step.pct}%`,
                      background: `linear-gradient(90deg, ${theme.accentHex}, ${theme.secondaryHex})`,
                    }}
                  />
                </div>
                <span className="w-8 text-right font-mono font-bold text-white">{step.pct}%</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Micro-KPI Strip */}
      <div className="grid grid-cols-3 gap-1.5 pt-1 border-t border-white/10">
        {theme.metrics.map((m) => (
          <div key={m.label} className="rounded-lg bg-white/[0.04] px-2 py-1 text-center">
            <div className="text-[9px] uppercase tracking-wider text-slate-400">{m.label}</div>
            <div className="font-mono text-[11px] font-bold text-white">{m.value}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
