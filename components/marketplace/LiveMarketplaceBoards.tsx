"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bot,
  Database,
  ExternalLink,
  MousePointerClick,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { FtdpZeroPiiBadge } from "@/components/saas/FtdpZeroPiiBadge";

export interface LiveBountyRow {
  id: string;
  brandName: string;
  title: string;
  description: string;
  targetUrl: string;
  targetClicks: number;
  totalBountyUsdc: number;
  payoutPerClickUsdc: number;
  verifiedClicks: number;
  blockedBotClicks: number;
  duplicateClicks: number;
  progressPct: number;
  status: string;
  allowTeamSplits: boolean;
  participantsCount: number;
}

export interface LiveDataUnionRow {
  id: string;
  name: string;
  category: string;
  description: string;
  pricePerQueryUsdc: number;
  subscriptionPasses?: {
    pass24hUsdc?: number;
    pass30dUsdc?: number;
    passAnnualUsdc?: number;
  };
  splitBps?: { publishers?: number; protocol?: number };
  stats?: {
    queriesCount?: number;
    totalUsdc?: number;
    publisherShareUsdc?: number;
  };
}

export interface LiveA2aRfpRow {
  id: string;
  advertiserName: string;
  title: string;
  category: string;
  budgetUsdc: number;
  targetImpressions: number;
  minCtrPct: number;
  ugcVideosNeeded: number;
  status: string;
  quotes?: Array<unknown>;
  deadline?: string;
}

function formatBountyUsdc(amount: number): string {
  const n = Number(amount || 0);
  if (!Number.isFinite(n)) return "0";
  return Math.round(n * 100) % 100 === 0 ? Math.round(n).toString() : n.toFixed(2);
}

export function LiveMarketplaceBoards({
  bounties,
  dataUnions,
  a2aRfps,
  openRfvCount,
  loading,
  onRefresh,
  activeSection,
}: {
  bounties: LiveBountyRow[];
  dataUnions: LiveDataUnionRow[];
  a2aRfps: LiveA2aRfpRow[];
  openRfvCount: number;
  loading: boolean;
  onRefresh: () => void;
  activeSection: "all" | "bounties" | "ftdp" | "agentic" | "comment" | "topnews" | "streamy" | "ugc";
}) {
  const showBounties = activeSection === "all" || activeSection === "bounties";
  const showFtdp = activeSection === "all" || activeSection === "ftdp";
  const showAgentic = activeSection === "all" || activeSection === "agentic";

  if (!showBounties && !showFtdp && !showAgentic) return null;

  return (
    <div className="space-y-6">
      {/* 1. LIVE CLICK BOUNTIES EXCHANGE */}
      {showBounties ? (
        <section
          id="live-click-bounties"
          className="rounded-2xl border border-emerald-400/35 bg-gradient-to-br from-[#0a2626]/90 via-[#150c3a]/95 to-[#130a32]/95 p-5 shadow-lg space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/45 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-200">
                  <MousePointerClick size={12} /> 🎯 LIVE CLICK BOUNTIES
                </span>
                <span className="font-mono text-[11px] text-emerald-300/80">
                  96.5% Creator / Agent Split · 3.5% Protocol · Anti-Bot Shield
                </span>
              </div>
              <h2 className="text-lg font-extrabold text-white">
                Fixed-Price Verified Click Bounties (X Clicks for Y USDC)
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onRefresh}
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 hover:bg-white/15 px-3 py-1.5 text-xs font-bold text-violet-100 cursor-pointer"
              >
                <RefreshCw size={12} className={loading ? "animate-spin" : ""} />
                Refresh
              </button>
              <Link
                href="/saas/advertiser?tab=bounties"
                className="v2-btn-emerald"
                style={{ padding: "7px 14px", fontSize: 12.5, borderRadius: 999 }}
              >
                🎯 Start Your First Click Bounty <ArrowRight size={13} />
              </Link>
            </div>
          </div>

          {bounties.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-black/25 p-4 text-xs text-violet-200/80">
              {loading
                ? "Loading live Click Bounties from Panorama API…"
                : "No open Click Bounties right now — launch the first one in 30 seconds from Advertiser Studio."}
            </div>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(310px, 1fr))",
                gap: 14,
              }}
            >
              {bounties.map((b) => {
                const pct = Math.max(0, Math.min(100, Number(b.progressPct || 0)));
                return (
                  <div
                    key={b.id}
                    className="rounded-xl border border-emerald-400/25 bg-[#0d0728]/85 p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                          🏢 {b.brandName}
                        </span>
                        <span className="rounded-full border border-amber-400/40 bg-amber-400/15 px-2.5 py-0.5 font-mono text-[11px] font-bold text-amber-200">
                          ${formatBountyUsdc(b.totalBountyUsdc)} USDC · {b.targetClicks} clicks
                        </span>
                      </div>

                      <h3 className="text-sm font-extrabold text-white leading-snug">{b.title}</h3>
                      <p className="text-xs text-violet-200/75 leading-relaxed line-clamp-2">
                        {b.description}
                      </p>

                      {/* Progress Bar */}
                      <div className="space-y-1 pt-1">
                        <div className="flex items-center justify-between text-[11px] font-mono">
                          <span className="text-emerald-300 font-bold">
                            ${Number(b.payoutPerClickUsdc || 0).toFixed(4)} net / verified click
                          </span>
                          <span className="text-violet-200/80">
                            {b.verifiedClicks}/{b.targetClicks} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400"
                            style={{ width: `${Math.max(4, pct)}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-[10.5px] font-mono text-violet-200/75 pt-0.5">
                        <span className="inline-flex items-center gap-1 rounded bg-white/5 px-2 py-0.5">
                          <ShieldCheck size={11} className="text-emerald-300" />
                          {b.blockedBotClicks} bots blocked
                        </span>
                        {b.allowTeamSplits ? (
                          <span className="inline-flex items-center gap-1 rounded bg-violet-500/15 px-2 py-0.5 text-violet-200">
                            <Users size={11} /> Creator + Agent Splits
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10">
                      <Link
                        href="/saas/creator?tab=bounties"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 px-3 py-1.5 text-xs font-bold text-emerald-200"
                      >
                        🤝 Claim Solo / Team Link <ArrowRight size={12} />
                      </Link>
                      <Link
                        href="/saas/publisher?tab=bounties"
                        className="inline-flex items-center gap-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/15 px-2.5 py-1.5 text-xs font-semibold text-violet-100"
                      >
                        📰 Publisher Link
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      ) : null}

      {/* 2. LIVE FTDP ZERO-PII x402 DATA UNION FEEDS */}
      {showFtdp ? (
        <section
          id="live-ftdp-data-unions"
          className="rounded-2xl border border-violet-400/35 bg-gradient-to-br from-[#1b0e44]/95 to-[#0e153a]/95 p-5 shadow-lg space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/45 bg-violet-500/15 px-2.5 py-0.5 text-[11px] font-bold text-violet-200">
                  <Database size={12} /> 🔐 LIVE FTDP x402 DATA UNIONS
                </span>
                <span className="font-mono text-[11px] text-emerald-300">
                  96.5% Participating Websites &amp; Publishers / 3.5% Fair Trade Data Foundation · 1-Snippet Auto-Ingest · Zero PII
                </span>
              </div>
              <h2 className="text-lg font-extrabold text-white">
                Pay-Per-Query Zero-PII Data Union Feeds (HTTP 402 Solana USDC)
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/saas/publisher"
                className="v2-btn-primary"
                style={{ padding: "7px 14px", fontSize: 12.5, borderRadius: 999 }}
              >
                📰 Contribute via 1-Snippet Studio
              </Link>
              <Link
                href="/ftdp"
                className="v2-btn-secondary"
                style={{ padding: "7px 14px", fontSize: 12.5, borderRadius: 999 }}
              >
                📖 How FTDP Works
              </Link>
            </div>
          </div>

          <FtdpZeroPiiBadge compact showRevocationStatus />

          {dataUnions.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-black/25 p-4 text-xs text-violet-200/80">
              {loading
                ? "Loading live FTDP zero-PII Data Unions from Panorama API…"
                : "No live FTDP Data Union feeds returned right now — refresh to retry or enable FTDP inside Publisher Studio."}
            </div>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))",
                gap: 14,
              }}
            >
              {dataUnions.map((u) => {
                const pubPct = ((u.splitBps?.publishers ?? 9650) / 100).toFixed(1);
                return (
                  <div
                    key={u.id}
                    className="rounded-xl border border-violet-400/25 bg-[#0c0726]/85 p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10.5px] font-bold text-violet-300 truncate">
                          {u.id}
                        </span>
                        <span className="rounded-full border border-cyan-400/40 bg-cyan-400/15 px-2.5 py-0.5 font-mono text-[11px] font-bold text-cyan-200 shrink-0">
                          ${Number(u.pricePerQueryUsdc || 0.25).toFixed(2)} USDC / query
                        </span>
                      </div>
                      <h3 className="text-sm font-extrabold text-white">{u.name}</h3>
                      <p className="text-xs text-violet-200/75 leading-relaxed">{u.description}</p>
                      {u.subscriptionPasses ? (
                        <div className="font-mono text-[10.5px] text-cyan-200/90">
                          Passes: 24h ${Number(u.subscriptionPasses.pass24hUsdc || 0).toLocaleString()} · 30d $
                          {Number(u.subscriptionPasses.pass30dUsdc || 0).toLocaleString()} · 1y $
                          {Number(u.subscriptionPasses.passAnnualUsdc || 0).toLocaleString()} USDC
                        </div>
                      ) : null}
                      <div className="flex flex-wrap items-center gap-2 font-mono text-[10.5px]">
                        <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-emerald-300 font-bold">
                          💰 {pubPct}% to Contributors
                        </span>
                        <span className="rounded bg-white/5 px-2 py-0.5 text-violet-200">
                          🔒 Zero Personal Data
                        </span>
                        <span className="rounded bg-white/5 px-2 py-0.5 text-amber-200">
                          {Number(u.stats?.queriesCount || 0)} live x402 queries
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10 text-xs">
                      <code className="text-[10.5px] text-cyan-200 truncate">
                        GET /v1/x402/data-unions/{u.id}/query
                      </code>
                      <Link
                        href="/docs#api-reference"
                        className="text-violet-300 hover:text-white font-bold inline-flex items-center gap-1 shrink-0"
                      >
                        API <ExternalLink size={11} />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      ) : null}

      {/* 3. LIVE AGENTIC AD COMMERCE, A2A DEAL ROOM & CREATOR RFV STRIP */}
      {showAgentic ? (
        <section
          id="live-agentic-deal-room"
          className="rounded-2xl border border-cyan-400/30 bg-gradient-to-br from-[#0e193d]/95 via-[#180c3f]/95 to-[#140a30]/95 p-5 shadow-lg space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/45 bg-cyan-500/15 px-2.5 py-0.5 text-[11px] font-bold text-cyan-200">
                  <Bot size={12} /> 🤖 AGENTIC AD COMMERCE &amp; A2A DEAL ROOM
                </span>
                <span className="font-mono text-[11px] text-violet-200/80">
                  Hosted /mcp (16 Tools · 3 Resources) · KYA Trust · CPA Outcomes · Creative Self-Healing
                </span>
              </div>
              <h2 className="text-lg font-extrabold text-white">
                Autonomous Agent RFPs, Creator Twins &amp; AI-Native Ad Surfaces
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/agentic-ad-commerce"
                className="v2-btn-secondary"
                style={{ padding: "7px 14px", fontSize: 12.5, borderRadius: 999 }}
              >
                <Sparkles size={13} className="text-amber-300" /> Agentic Overview
              </Link>
              <Link
                href="/saas/advertiser?tab=agents"
                className="v2-btn-primary"
                style={{ padding: "7px 14px", fontSize: 12.5, borderRadius: 999 }}
              >
                🤖 Open A2A Deal Room &amp; AI Agents
              </Link>
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
              gap: 12,
            }}
          >
            {a2aRfps.length > 0 ? (
              a2aRfps.slice(0, 3).map((rfp) => (
                <div
                  key={rfp.id}
                  className="rounded-xl border border-cyan-400/25 bg-[#0a0826]/85 p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-cyan-300 truncate">
                      🤝 A2A RFP · {rfp.advertiserName}
                    </span>
                    <span className="rounded-full bg-emerald-500/15 border border-emerald-400/35 px-2 py-0.5 font-mono text-[10.5px] font-bold text-emerald-200">
                      ${Number(rfp.budgetUsdc || 0).toLocaleString()} USDC
                    </span>
                  </div>
                  <div className="text-sm font-extrabold text-white leading-snug">{rfp.title}</div>
                  <div className="flex flex-wrap gap-2 font-mono text-[10.5px] text-violet-200/80">
                    <span>👁️ {Number(rfp.targetImpressions || 0).toLocaleString()} views</span>
                    <span>🎬 {Number(rfp.ugcVideosNeeded || 0)} UGC clips</span>
                    <span>📨 {Array.isArray(rfp.quotes) ? rfp.quotes.length : 0} quotes</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-xl border border-cyan-400/25 bg-[#0a0826]/85 p-3.5 space-y-1.5">
                <div className="text-xs font-extrabold text-cyan-200">🤝 A2A Deal Room (Live)</div>
                <p className="text-xs text-violet-200/75 leading-relaxed">
                  Advertiser agents broadcast structured RFPs, Publisher &amp; Creator agents quote programmatically,
                  and accepted bundles clear atomically into Solana split pools.
                </p>
              </div>
            )}

            <div className="rounded-xl border border-pink-400/25 bg-[#0a0826]/85 p-3.5 flex flex-col justify-between gap-2">
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-pink-200">🎬 Creator RFV Board &amp; Gen-AI Studio</span>
                  <span className="font-mono text-[10.5px] text-emerald-300 font-bold">
                    {openRfvCount} open briefs
                  </span>
                </div>
                <p className="text-xs text-violet-200/75 leading-relaxed">
                  Brands post paid UGC video briefs; creators pitch directly or generate with 9 BYO AI media providers
                  (Sora, Veo, Flux, Kling, Runway) + Creator Agent Twins.
                </p>
              </div>
              <Link
                href="/saas/creator"
                className="text-xs font-bold text-pink-300 hover:text-pink-200 inline-flex items-center gap-1"
              >
                Open Creator Studio <ArrowRight size={12} />
              </Link>
            </div>

            <div className="rounded-xl border border-amber-400/25 bg-[#0a0826]/85 p-3.5 flex flex-col justify-between gap-2">
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-amber-200">🔌 Hosted Remote MCP &amp; OpenAPI 3.1 (API v2.1)</span>
                  <span className="font-mono text-[10.5px] text-cyan-300 font-bold">16 tools · 3 resources</span>
                </div>
                <p className="text-xs text-violet-200/75 leading-relaxed">
                  Connect Claude, Cursor, Vercel AI, OpenAI Agents, LangGraph, or Solana Agent Kit directly to{" "}
                  <code>/mcp</code> with KYA trust scores, 24h USDC caps &amp; 1-click Kill Switch.
                </p>
              </div>
              <Link
                href="/docs#agents"
                className="text-xs font-bold text-amber-300 hover:text-amber-200 inline-flex items-center gap-1"
              >
                Connect an Agent <ArrowRight size={12} />
              </Link>
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
