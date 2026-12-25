"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Bot,
  CheckCircle2,
  Database,
  Newspaper,
  ShoppingBag,
  Split,
  Users,
  Video,
} from "lucide-react";

type CategoryKey = "all" | "publishers" | "advertisers" | "creators" | "data-ai" | "social";

interface UseCaseItem {
  id: string;
  anchor: string;
  category: Exclude<CategoryKey, "all">;
  badge: string;
  title: string;
  tagline: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
  liveProof?: { label: string; url: string };
  problem: string;
  solution: string;
  flow: string[];
  economics: { label: string; value: string }[];
  cta: { label: string; href: string };
  secondaryCta?: { label: string; href: string };
}

const USE_CASES: UseCaseItem[] = [
  {
    id: "topnews-publishers",
    anchor: "publishers",
    category: "publishers",
    badge: "Publishers & News Media",
    title: "High-Fill Editorial Monetization Without Ad-Tech Bloat",
    tagline: "Keep 96.5% of ad & data revenue (3.5% fee) with 1-snippet embeds + automatic FTDP Data Union opt-in.",
    icon: Newspaper,
    accent: "#34d399",
    liveProof: { label: "Live in production on TopNews.network", url: "https://topnews.network" },
    problem:
      "Independent news sites, crypto media portals, and blogs lose 35–50% of revenue to ad networks, wait 60–90 days for payouts, and suffer broken layouts from third-party script bloat.",
    solution:
      "Drop in Panorama's single lightweight embed (zero second script needed). Set exact pixel dimensions (100–1200 px), pick Clean, Horizontal, or Vertical film-reel framing, control minimum rates, pause/resume live, and opt into 4 canonical FTDP v3.6.0 Data Unions ($0.15–$0.50/query, 96.5% direct payout).",
    flow: [
      "Design custom W×H slot",
      "Paste 1-snippet embed",
      "Auto-serve + opt-in FTDP",
      "Real-screen view check",
      "96.5% Instant Payout",
    ],
    economics: [
      { label: "Publisher Share", value: "96.5% (3.5% fee)" },
      { label: "Data Union Income", value: "$0.15–$0.50 / AI query" },
      { label: "Live Slot Control", value: "Instant Pause / Resize" },
    ],
    cta: { label: "Open Publisher Studio", href: "/saas/publisher" },
    secondaryCta: { label: "Embed Quickstart Guide", href: "/docs#embed-sdk" },
  },
  {
    id: "ecommerce-advertisers",
    anchor: "advertisers",
    category: "advertisers",
    badge: "Ecommerce & D2C Brands",
    title: "Verified Views, Click Bounties, Creator Videos & AI Agents",
    tagline: "Stop paying for hidden ads and bots — pay for proven views, verified clicks, or real sales.",
    icon: ShoppingBag,
    accent: "#60a5fa",
    problem:
      "Brands burn budget on ad impressions that never enter a human screen, while sourcing authentic creator video ads requires slow agencies and manual contracts.",
    solution:
      "Fund fixed-price Click Bounties (X verified clicks for Y USDC), launch security-checked display banners, pay only for verified sales (CPA), post paid creator video briefs, and plug in Co-Pilot or Autopilot AI agents with strict 24-hour dollar caps and a 1-click Kill Switch.",
    flow: [
      "Set Click Bounty or CPM",
      "Security-checked creative",
      "RISC Zero 3.1 verification",
      "Auto-optimize stale ads",
      "Commission creator videos",
    ],
    economics: [
      { label: "Viewability Gate", value: "≥45% / 0.75s On Screen" },
      { label: "Fraud Protection", value: "Single-Use Ad Tickets" },
      { label: "Onboarding", value: "Email or Solana Wallet" },
    ],
    cta: { label: "Open Advertiser Studio", href: "/saas/advertiser" },
    secondaryCta: { label: "Start Click Bounty", href: "/saas/advertiser?tab=bounties" },
  },
  {
    id: "ugc-creators",
    anchor: "creators",
    category: "creators",
    badge: "UGC Creators & Video Networks",
    title: "Paid Brand Briefs, Click Bounties & Built-In AI Studio",
    tagline: "Turn videos, remixes, and promotions into 96.5% instant payouts plus ongoing performance royalties.",
    icon: Video,
    accent: "#a78bfa",
    liveProof: { label: "Live across Streamy.rocks & RateMy.video", url: "https://streamy.rocks" },
    problem:
      "UGC creators get paid a flat one-time fee (or wait months for invoices) even when their video drives millions of views, and editors or clippers rarely get credited automatically.",
    solution:
      "Claim Click Bounties solo or as a creator+agent team (96.5% split), pitch paid brand video briefs, connect 9 BYO AI image/video providers inside Creator Studio, and let your Creator AI Twin draft custom pitches and storyboards in 1 click.",
    flow: [
      "Pick bounty or video brief",
      "Create (or use AI Studio)",
      "Brand approves upfront pay",
      "Watch-time proof (25–100%)",
      "96.5% auto team split",
    ],
    economics: [
      { label: "Upfront + Ongoing", value: "Bounty + Ongoing % Share" },
      { label: "Team Attribution", value: "Editors & Clippers Split" },
      { label: "Payout Cost", value: "Instant Low-Fee Payouts" },
    ],
    cta: { label: "Open Creator Studio", href: "/saas/creator" },
    secondaryCta: { label: "Explore Revenue Splits", href: "/marketplace/splits" },
  },
  {
    id: "comment-social-coops",
    anchor: "social",
    category: "social",
    badge: "Social Apps & Communities",
    title: "Community-Owned Curation & Comment Thread Revenue Pools",
    tagline: "Share 96.5% of verified ad revenue directly with human curators, moderators, and top commenters.",
    icon: Users,
    accent: "#fbbf24",
    liveProof: { label: "Integrated with CommentProtocol.com", url: "https://commentprotocol.com" },
    problem:
      "Social platforms monetize user discussions while giving 0% of ad revenue back to the writers and commenters who keep communities alive.",
    solution:
      "Attach an automatic Comment Thread Pool or Publisher Co-Op Pool to your discussion widget. Verified human contributors earn automatically from ad spend — with anti-spam rules blocking bots and brigading.",
    flow: [
      "Embed discussion + ad slot",
      "Verified human filter",
      "Score real upvotes",
      "Publish payout list",
      "Claim USDC/SOL instantly",
    ],
    economics: [
      { label: "Bot Protection", value: "Verified Human Filter" },
      { label: "Anti-Spam Limits", value: "Per-Person Upvote Caps" },
      { label: "Private Claims", value: "Tamper-Proof Claim Lists" },
    ],
    cta: { label: "Deploy Community Split", href: "/marketplace/splits" },
    secondaryCta: { label: "Comment Protocol Guide", href: "/integrations/comment-protocol" },
  },
  {
    id: "zero-pii-data-unions",
    anchor: "ai-data",
    category: "data-ai",
    badge: "FTDP Data Unions & Privacy",
    title: "4 Canonical Privacy-Safe Data Unions Paying 96.5% to Participating Websites",
    tagline: "Verified B2B websites & Living History App (v3.6.0) users power $0.15–$0.50/query zero-PII feeds.",
    icon: Database,
    accent: "#34d399",
    problem:
      "Web2 data brokers harvest and resell browsing histories secretly, while putting user profiles on public blockchains destroys privacy.",
    solution:
      "Panorama integrates directly with Fair Trade Data Protocol (FTDP v3.6.0) across 4 canonical Data Unions — including du_ai_training_verified ($0.50/query via Living History App v3.6.0 & verified B2B websites) and ftdp-panorama-behavioral-ad-union ($0.25/query). Backed by ZK-Validium zero-PII proofs (Solana + Arweave), Zero-Operator Ed25519 Keycards, Solana L1 force-revoke, and 96.5% participating websites & publishers / 3.5% Fair Trade Data Foundation split.",
    flow: [
      "Opt-in consent (FTDP)",
      "Anonymous trend signals",
      "Anti-bot per-person limits",
      "AI pays $0.15–$0.50/query",
      "96.5% private payout",
    ],
    economics: [
      { label: "Personal Data", value: "Zero (0 Fields)" },
      { label: "Live Data Unions", value: "4 Feeds ($0.15–$0.50)" },
      { label: "Payout Accuracy", value: "Exact Cent-for-Cent" },
    ],
    cta: { label: "FTDP × Panorama Guide", href: "/ftdp" },
    secondaryCta: { label: "Browse Data Unions", href: "/marketplace" },
  },
  {
    id: "ai-buying-agents",
    anchor: "ai-agents",
    category: "data-ai",
    badge: "Autonomous AI Agents",
    title: "16 Hosted MCP Tools, Deal Room & Instant USDC Settlement",
    tagline: "AI-ready ad rails with trust scores, 24-hour dollar caps, and verified delivery receipts.",
    icon: Bot,
    accent: "#a78bfa",
    problem:
      "AI marketing agents cannot reliably verify ad spend inside closed Web2 dashboards or trust self-reported spreadsheets when adjusting budgets in real time.",
    solution:
      "Connect Claude, Cursor, LangGraph, or custom agents to 16 hosted MCP tools (/mcp, 3 resources) and OpenAPI 3.1. Run Co-Pilot or Autopilot mode with a 1-click Kill Switch, buy verified reach/Click Bounties/Data Unions in USDC (x402), negotiate in the Deal Room, check KYA trust ratings, and verify AI chat sponsor citations (AGENT_CITATION_V1).",
    flow: [
      "Connect /mcp (16 tools)",
      "Check KYA trust & inventory",
      "Negotiate or claim bounty",
      "Verify RISC Zero 3.1 proof",
      "Settle USDC automatically",
    ],
    economics: [
      { label: "Hosted MCP", value: "16 Tools · 3 Resources" },
      { label: "Safety Guardrails", value: "24h Cap + Kill Switch" },
      { label: "Auditability", value: "Live End-to-End Receipts" },
    ],
    cta: { label: "Explore Agentic Commerce", href: "/agentic-ad-commerce" },
    secondaryCta: { label: "Open API Playground", href: "/docs#api-playground" },
  },
];

const FILTERS: { key: CategoryKey; label: string }[] = [
  { key: "all", label: "✨ All Use Cases (6)" },
  { key: "publishers", label: "📰 Publishers & Media" },
  { key: "advertisers", label: "🛍️ Ecommerce & Brands" },
  { key: "creators", label: "🎬 UGC Creators" },
  { key: "social", label: "💬 Social & Communities" },
  { key: "data-ai", label: "🤖 Data Unions & AI Agents" },
];

export function V2UseCasesExplorer() {
  const [filter, setFilter] = useState<CategoryKey>("all");
  const visible = filter === "all" ? USE_CASES : USE_CASES.filter((u) => u.category === filter);

  return (
    <div style={{ display: "grid", gap: 28 }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {FILTERS.map((f) => {
          const active = filter === f.key;
          return (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              style={{
                borderRadius: 999,
                padding: "8px 15px",
                fontSize: 13,
                fontWeight: 600,
                border: active ? "1px solid #a78bfa" : "1px solid rgba(243,235,221,0.14)",
                background: active ? "rgba(139,92,246,0.22)" : "rgba(17,9,48,0.6)",
                color: active ? "#ffffff" : "#c8bee2",
                cursor: "pointer",
              }}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      <div style={{ display: "grid", gap: 22 }}>
        {visible.map((u) => {
          const Icon = u.icon;
          return (
            <article
              key={u.id}
              id={u.anchor}
              className="v2-card v2-docs-section"
              style={{ padding: 28, display: "grid", gap: 20 }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 14 }}>
                <div style={{ display: "flex", alignItems: "flex-start", gap: 14, maxWidth: 760 }}>
                  <div
                    style={{
                      width: 46,
                      height: 46,
                      borderRadius: 12,
                      display: "grid",
                      placeItems: "center",
                      flexShrink: 0,
                      background: "rgba(139,92,246,0.16)",
                      border: `1px solid ${u.accent}66`,
                      color: u.accent,
                    }}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div style={{ display: "grid", gap: 5 }}>
                    <div className="v2-eyebrow" style={{ color: u.accent }}>{u.badge}</div>
                    <h2 style={{ fontSize: "clamp(1.3rem, 2.2vw, 1.75rem)", fontWeight: 800, lineHeight: 1.2 }}>
                      {u.title}
                    </h2>
                    <p style={{ margin: 0, fontSize: 15, color: "#ded6f5" }}>{u.tagline}</p>
                  </div>
                </div>

                {u.liveProof ? (
                  <a
                    href={u.liveProof.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="v2-pill v2-pill--emerald"
                    style={{ textDecoration: "none" }}
                  >
                    <span className="v2-live-dot" />
                    {u.liveProof.label}
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                ) : null}
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 16 }}>
                <div
                  style={{
                    borderRadius: 13,
                    padding: 16,
                    background: "rgba(255,255,255,0.025)",
                    border: "1px solid rgba(255,255,255,0.07)",
                  }}
                >
                  <div className="v2-eyebrow" style={{ color: "#fca5a5", marginBottom: 6 }}>The Status Quo Problem</div>
                  <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6, color: "var(--v2-text-muted)" }}>{u.problem}</p>
                </div>
                <div
                  style={{
                    borderRadius: 13,
                    padding: 16,
                    background: "rgba(16, 185, 129, 0.06)",
                    border: "1px solid rgba(52, 211, 153, 0.22)",
                  }}
                >
                  <div className="v2-eyebrow" style={{ color: "#6ee7b7", marginBottom: 6 }}>How Panorama Solves It</div>
                  <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6, color: "#e6e0f8" }}>{u.solution}</p>
                </div>
              </div>

              {/* Architecture flow */}
              <div style={{ display: "grid", gap: 8 }}>
                <div className="v2-eyebrow">Live Protocol Flow</div>
                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
                  {u.flow.map((step, i) => (
                    <React.Fragment key={step}>
                      <span
                        className="v2-mono"
                        style={{
                          borderRadius: 8,
                          padding: "6px 11px",
                          fontSize: 12,
                          background: "rgba(8, 4, 28, 0.85)",
                          border: "1px solid rgba(167,139,250,0.26)",
                          color: "#ede7fc",
                        }}
                      >
                        <strong style={{ color: u.accent, marginRight: 5 }}>0{i + 1}</strong>
                        {step}
                      </span>
                      {i < u.flow.length - 1 ? <ArrowRight className="w-3.5 h-3.5 text-violet-400" /> : null}
                    </React.Fragment>
                  ))}
                </div>
              </div>

              {/* Metrics + CTAs */}
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 16,
                  paddingTop: 14,
                  borderTop: "1px solid rgba(255,255,255,0.07)",
                }}
              >
                <div style={{ display: "flex", flexWrap: "wrap", gap: 20 }}>
                  {u.economics.map((e) => (
                    <div key={e.label}>
                      <div style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--v2-text-dim)" }}>
                        {e.label}
                      </div>
                      <div style={{ fontSize: 14, fontWeight: 700, color: "#ffffff", marginTop: 2, display: "inline-flex", alignItems: "center", gap: 5 }}>
                        <CheckCircle2 className="w-3.5 h-3.5" style={{ color: u.accent }} />
                        {e.value}
                      </div>
                    </div>
                  ))}
                </div>

                <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                  {u.secondaryCta ? (
                    <Link href={u.secondaryCta.href} className="v2-btn-secondary" style={{ padding: "9px 15px", fontSize: 13 }}>
                      {u.secondaryCta.label}
                    </Link>
                  ) : null}
                  <Link href={u.cta.href} className="v2-btn-primary" style={{ padding: "9px 16px", fontSize: 13 }}>
                    {u.cta.label}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

export { Split };
