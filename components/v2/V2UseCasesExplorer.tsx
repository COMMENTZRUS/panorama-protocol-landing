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
    tagline: "Keep 95–97% of ad revenue with 1-line custom-sized display & film-reel slots.",
    icon: Newspaper,
    accent: "#34d399",
    liveProof: { label: "Live in production on TopNews.network", url: "https://topnews.network" },
    problem:
      "Independent news sites, crypto media portals, and blogs lose 35–50% of revenue to ad networks, wait 60–90 days for payouts, and suffer broken layouts from third-party script bloat.",
    solution:
      "Drop in Panorama's zero-dependency loader (or React component). Configure exact pixel dimensions (100–1200 px), pick Clean, Horizontal Film Reel, or Vertical Film Reel framing, set a minimum Floor CPM, and pause/resume any slot live from your dashboard.",
    flow: [
      "Create custom W×H slot",
      "Paste 1-line embed",
      "GET /v1/display/ads",
      "Viewability + Click Proof",
      "Direct SOL / USDC Payout",
    ],
    economics: [
      { label: "Publisher Share", value: "95–97%" },
      { label: "Live Slot Control", value: "Instant Pause / Resize" },
      { label: "Settlement", value: "Solana Mainnet (~400ms)" },
    ],
    cta: { label: "Open Publisher Studio", href: "/saas/publisher" },
    secondaryCta: { label: "1-Line Embed Docs", href: "/docs#embed-sdk" },
  },
  {
    id: "ecommerce-advertisers",
    anchor: "advertisers",
    category: "advertisers",
    badge: "Ecommerce & D2C Brands",
    title: "Verifiable Display Buying + Creator Video Pipeline in One Console",
    tagline: "Stop paying for invisible iframes and bots — buy proven attention and commission UGC ads.",
    icon: ShoppingBag,
    accent: "#60a5fa",
    problem:
      "Brands burn budget on programmatic impressions that never enter a human viewport, while sourcing authentic UGC video creatives from creators requires slow agencies and manual contracts.",
    solution:
      "Browse open publisher inventory with exact pixel dimensions and floor CPMs, upload magic-byte-verified banners, track live impressions & CTR, and click Request Video Ad (RFV) to post paid video briefs directly to Panorama's creator database.",
    flow: [
      "Pick Live Ad Spaces",
      "Set CPM Bid & Budget",
      "RISC Zero Verifies Views",
      "Live CTR & Click Analytics",
      "Commission UGC Video RFVs",
    ],
    economics: [
      { label: "Viewability Gate", value: ">=45% / 750ms Dwell" },
      { label: "Bot & Replay Guard", value: "Single-Use JTI Tokens" },
      { label: "Onboarding", value: "Email or Solana Wallet" },
    ],
    cta: { label: "Open Advertiser Console", href: "/saas/advertiser" },
    secondaryCta: { label: "Test Your Ad Live", href: "/demo" },
  },
  {
    id: "ugc-creators",
    anchor: "creators",
    category: "creators",
    badge: "UGC Creators & Video Networks",
    title: "Paid Brand Briefs + Ongoing On-Chain Performance Royalties",
    tagline: "Turn viral video edits and remixes into instant bounties plus automated Solana split streams.",
    icon: Video,
    accent: "#a78bfa",
    liveProof: { label: "Live across Streamy.rocks & RateMy.video", url: "https://streamy.rocks" },
    problem:
      "UGC creators get paid a flat one-time fee (or wait weeks for invoices) even when their creative drives millions of impressions, and remix collaborators rarely get credited or paid.",
    solution:
      "Creators browse open brand Request-for-Video (RFV) briefs, submit deliverables, earn approval bounties, and plug into Panorama's UGC Creative Pool & Streamy Remix Chain split engines weighted by PLAYBACK_QUARTILES_V1 completion proofs.",
    flow: [
      "Browse Brand RFV Briefs",
      "Submit Video Creative",
      "Brand Approves Bounty",
      "PLAYBACK_QUARTILES_V1 Proof",
      "Claim SOL/USDC Split",
    ],
    economics: [
      { label: "Upfront + Ongoing", value: "Bounty + Rev Share BPS" },
      { label: "Remix Attribution", value: "Primary + Clippers Split" },
      { label: "Claim Complexity", value: "O(1) Solana Compute" },
    ],
    cta: { label: "Open Creator RFV Hub", href: "/saas/creator" },
    secondaryCta: { label: "Explore Split Engines", href: "/marketplace/splits" },
  },
  {
    id: "comment-social-coops",
    anchor: "social",
    category: "social",
    badge: "Social Apps & Communities",
    title: "Community-Owned Curation & Comment Thread Revenue Pools",
    tagline: "Share ad revenue directly with human curators, moderators, and top commenters.",
    icon: Users,
    accent: "#fbbf24",
    liveProof: { label: "Integrated with CommentProtocol.com", url: "https://commentprotocol.com" },
    problem:
      "Social platforms monetize user-generated discussions while giving 0% of ad revenue back to the curators and commenters who keep communities active.",
    solution:
      "Attach a Panorama Comment Thread Pool (Engine 2) or Publisher Co-Op Syndicate (Engine 4) to your discussion widget. Human-verified contributors with real upvotes automatically share verified ad spend via on-chain Merkle epochs.",
    flow: [
      "Embed Discussion + Ad Slot",
      "Human Verification Gate",
      "Epoch Weighting Engine",
      "Publish Merkle Root",
      "Contributors Claim On-Chain",
    ],
    economics: [
      { label: "Bot Protection", value: "Fail-Closed verifiedHuman" },
      { label: "Sybil Defense", value: "Per-Wallet Upvote Caps" },
      { label: "Double-Hashed Leaf", value: "Audit-Hardened Merkle" },
    ],
    cta: { label: "Deploy Community Split", href: "/marketplace/splits" },
    secondaryCta: { label: "Comment Protocol Guide", href: "/integrations/comment-protocol" },
  },
  {
    id: "zero-pii-data-unions",
    anchor: "ai-data",
    category: "data-ai",
    badge: "Data Unions & Privacy Cohorts",
    title: "Opt-In Zero-PII Data Unions With Unlinkable Merkle Payouts",
    tagline: "Let audiences monetize cohort intent without surrendering personal identities on-chain.",
    icon: Database,
    accent: "#34d399",
    problem:
      "Web2 data brokers harvest and resell user browsing histories secretly, while putting user profiles on public blockchains destroys privacy.",
    solution:
      "Panorama's Data Union engine (Engine 5) keeps raw PII completely off-chain. Opt-in participants contribute privacy-safe cohort signals, bounded value scores prevent gaming, and epoch payouts conserve every lamport via BigInt micro-unit accounting.",
    flow: [
      "Opt-In Cohort Enrollment",
      "Bounded valueScore",
      "Sybil-Capped Weighting",
      "On-Chain Access Grant",
      "Unlinkable Merkle Claim",
    ],
    economics: [
      { label: "PII On-Chain", value: "0 Bytes" },
      { label: "Access Control", value: "panorama-market Anchor PDA" },
      { label: "Conservation", value: "Exact BigInt Lamports" },
    ],
    cta: { label: "Explore Data Marketplace", href: "/marketplace" },
    secondaryCta: { label: "Data Unions Overview", href: "/data-unions" },
  },
  {
    id: "ai-buying-agents",
    anchor: "ai-agents",
    category: "data-ai",
    badge: "Autonomous AI Agents",
    title: "Machine-Readable Ad Exchange for Software Media Buyers",
    tagline: "OpenAPI 3 endpoints, SIWS Ed25519 auth, and cryptographic receipts AI agents can trust.",
    icon: Bot,
    accent: "#a78bfa",
    problem:
      "Autonomous AI marketing agents cannot reliably verify spend inside closed Web2 dashboards or trust self-reported ad-network CSV exports when optimizing budgets in real time.",
    solution:
      "AI agents authenticate via Sign-In With Solana (SIWS), discover open placements via /v1/self-serve/placements, launch or re-bid campaigns over clean REST JSON, and verify every settled dollar against RISC Zero PoI hashes and Solana transaction signatures.",
    flow: [
      "SIWS Ed25519 Auth",
      "Query Open Inventory",
      "Programmatic Bid / Creative",
      "Inspect /lineage/:eventId",
      "Rebalance on zk Proofs",
    ],
    economics: [
      { label: "Spec", value: "GET /openapi.json" },
      { label: "Auth", value: "Ed25519 SIWS JWT" },
      { label: "Auditability", value: "Full Correlation Lineage" },
    ],
    cta: { label: "Open API Playground", href: "/docs#api-playground" },
    secondaryCta: { label: "SIWS Auth Guide", href: "/docs#siws-auth" },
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
