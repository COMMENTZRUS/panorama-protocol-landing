"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Bot,
  Check,
  CheckCircle2,
  Code2,
  Database,
  Layers,
  Megaphone,
  Newspaper,
  Radio,
  ShieldCheck,
  Split,
  Video,
} from "lucide-react";
import { HeroCodePreview, InteractiveProofPipeline } from "@/components/v2/V2Interactive";
import { resolveCdnAssetUrl } from "@/lib/cdnAssets";

interface FeaturePillar {
  id: string;
  label: string;
  eyebrow: string;
  title: string;
  summary: string;
  accent: string;
  icon: React.ComponentType<{ className?: string }>;
  bullets: string[];
  kpis: { value: string; label: string }[];
  primaryCta: { label: string; href: string };
  secondaryCta: { label: string; href: string };
  externalLink?: { label: string; href: string };
}

const FEATURE_PILLARS: FeaturePillar[] = [
  {
    id: "ad-network",
    label: "Ad Network & Click Bounties",
    eyebrow: "LIVE DISPLAY, VIDEO, AI CHAT & PAY-PER-CLICK",
    title: "Run Verified Ads or Set a Fixed-Price Click Bounty",
    summary:
      "Serve display banners, video preroll, and AI chat sponsor cards from one lightweight embed — or post a Click Bounty (for example, 500 verified clicks for $250 USDC) where creators and AI agents drive traffic together with bots blocked automatically.",
    accent: "#34d399",
    icon: Radio,
    bullets: [
      "Ads count only after staying at least 45% visible on screen for 0.75 seconds",
      "Fixed-price Click Bounties pay creators, publishers, and agent teams 96.5% per verified click",
      "Paused slots collapse cleanly with zero broken boxes or slow third-party scripts",
    ],
    kpis: [
      { value: "96.5%", label: "Direct payout" },
      { value: "45% / 0.75s", label: "On-screen gate" },
      { value: "30 sec", label: "Bounty launch" },
    ],
    primaryCta: { label: "Start a Click Bounty", href: "/saas/advertiser?tab=bounties" },
    secondaryCta: { label: "Explore Ad Network", href: "/ad-network" },
  },
  {
    id: "human-traffic",
    label: "Verified Human Traffic",
    eyebrow: "ZERO-BIOMETRIC BOT SHIELD · FTDP v3.6.0",
    title: "Stop Paying for Bots — Without Spying on Humans",
    summary:
      "The embed observes coarse local reading pace while a tab is active — zero PII, zero CAPTCHAs, zero eye scans, and zero browser fingerprinting. Batches of 10+ anonymous sessions verify inside RISC Zero HUMAN_TRAFFIC_V1 with FTDP v3.6.0 anti-reconstruction privacy so bot impressions are refunded instead of billed.",
    accent: "#34d399",
    icon: ShieldCheck,
    bullets: [
      "Filters zero-dwell, instant-scroll, low-visibility, and robotic-cadence traffic automatically",
      "Applies k ≥ 10 cohort floors, Edge LDP (edge-ldp-krr), frozen hourly epochs, and zCDP noise",
      "Pre-debited bot impressions return straight to the campaign balance — never billed",
    ],
    kpis: [
      { value: "0 PII", label: "Collected" },
      { value: "k ≥ 10", label: "Cohort floor" },
      { value: "Auto-Refund", label: "Bot impressions" },
    ],
    primaryCta: { label: "How Human Traffic Proof Works", href: "/human-traffic" },
    secondaryCta: { label: "Launch Shielded Campaign", href: "/saas/advertiser?tab=spaces" },
    externalLink: {
      label: "FTDP Anti-Reconstruction Spec",
      href: "https://fairtradedata.org/#data-attacks",
    },
  },
  {
    id: "creator-studio",
    label: "Creator Studio & Attribution",
    eyebrow: "PAID BRIEFS · BYO AI STUDIO · CREATOR_ATTRIBUTION_V1",
    title: "Upfront Brand Pay, Viral Royalties & Fair-Trade Attribution",
    summary:
      "Creators claim paid video briefs (upfront approval pay plus ongoing view royalties), connect 9 BYO AI image and video providers right inside Creator Studio, and prove YouTube, podcast, and newsletter sales lift via browser-hashed FTDP Clean Rooms with zero raw emails shared.",
    accent: "#c084fc",
    icon: Video,
    bullets: [
      "Stop settling for one flat fee on a viral video — keep earning on verified views",
      "Connect OpenAI, Google Imagen/Veo, fal.ai, Runway, Replicate, Luma, Stability, xAI, or custom endpoints",
      "Multi-touch attribution splits ROAS USDC across every assisting creator instead of last-click pixels",
    ],
    kpis: [
      { value: "96.5%", label: "Creator share" },
      { value: "9 Providers", label: "BYO AI Studio" },
      { value: "0 Raw Emails", label: "Salted browser hash" },
    ],
    primaryCta: { label: "Open Creator Studio", href: "/saas/creator" },
    secondaryCta: { label: "Explore Creator Attribution", href: "/for-creators" },
  },
  {
    id: "agentic-commerce",
    label: "Agentic Ad Commerce",
    eyebrow: "AUTONOMOUS CAMPAIGNS · 16 HOSTED MCP TOOLS",
    title: "Plug In AI Campaign Agents With Hard Dollar Limits",
    summary:
      "Run Panorama's free built-in optimizer or connect Claude, ChatGPT, Gemini, Grok, or OpenRouter through 16 hosted MCP tools (/mcp) in Co-Pilot or Autopilot mode — protected by strict 24-hour USDC spend ceilings, a live spend ledger, the A2A Deal Room, and a 1-click Emergency Kill Switch.",
    accent: "#a78bfa",
    icon: Bot,
    bullets: [
      "Zero-install hosted Remote MCP server (/mcp) with scoped pan_agt_ keys and 3 resources",
      "Enforce hard 24-hour dollar limits and inspect every action in the Live Agent Spend Ledger",
      "Negotiate direct placements in the automated Deal Room and verify AI chat sponsor citations",
    ],
    kpis: [
      { value: "16 Tools", label: "Hosted /mcp" },
      { value: "24h Caps", label: "Hard spend ceiling" },
      { value: "1-Click", label: "Global kill switch" },
    ],
    primaryCta: { label: "Explore Agentic Ad Commerce", href: "/agentic-ad-commerce" },
    secondaryCta: { label: "MCP & API Docs", href: "/docs" },
  },
  {
    id: "data-unions",
    label: "FTDP Data Unions",
    eyebrow: "POST-SSL VERIFIED PERMISSION · BUILT INTO ONE SNIPPET",
    title: "Earn From AI Data Queries With Verified Permission Built In",
    summary:
      "Publishers opt into 4 canonical FTDP Data Unions from the exact same ad embed snippet (or standalone ftdp-snippet.js v1.7.0) — backed by Panorama's Verified Permission manifest (/.well-known/ftdp-consent.json), auto-matched regional legal wording (GDPR / CCPA / TCPA / EU AI Act), ZK-Validium proofs, and $0.15–$0.50 USDC per-query payouts (96.5% to verified websites).",
    accent: "#fbbf24",
    icon: Database,
    bullets: [
      "One client snippet powers verified ads, opt-in zero-PII Data Union signals, and Post-SSL permission headers",
      "Auto-matched regional legal wording (2026-04-v1) + Send-Gate TCPA quiet-hours protection built in",
      "Force-revoke consent anytime on Solana L1 with signed 60s sub-processor deletion certificates",
    ],
    kpis: [
      { value: "4 Unions", label: "FTDP v3.6.0" },
      { value: "$0.15–$0.50", label: "Per USDC query" },
      { value: "60s SLA", label: "Signed deletion cert" },
    ],
    primaryCta: { label: "How FTDP × Panorama Works", href: "/ftdp" },
    secondaryCta: { label: "Data Union Overview", href: "/for-data-unions" },
  },
  {
    id: "solana-splits",
    label: "Instant Solana Splits",
    eyebrow: "PROGRAMMABLE PAYOUTS · PERMANENT AUDIT RECEIPTS",
    title: "Automatic Multi-Party Splits & Verifiable Daily Receipts",
    summary:
      "Split incoming ad, Click Bounty, and creator ROAS USDC automatically across publishers, co-hosts, editors, clippers, and syndicates through 7+ Solana split templates — with daily Merkle audit receipts pinned permanently to Arweave and Solana while commercial spend stays private by default.",
    accent: "#60a5fa",
    icon: Split,
    bullets: [
      "Set percentages once — zero spreadsheets, manual wires, or 90-day payment delays",
      "Constant O(1) Solana settlement scales cleanly from 3 partners to thousands of earners",
      "Anyone can double-check their own daily statement offline against Arweave + Solana anchors",
    ],
    kpis: [
      { value: "~0.4s", label: "Solana finality" },
      { value: "7+ Templates", label: "Auto-split pools" },
      { value: "Arweave + SOL", label: "Daily audit proof" },
    ],
    primaryCta: { label: "Open Revenue Splits", href: "/marketplace/splits" },
    secondaryCta: { label: "Watch USDC Flow Playbook", href: "/stablecoin-flows" },
  },
];

export function HomeFeatureSuite() {
  const [activeId, setActiveId] = useState(FEATURE_PILLARS[0].id);
  const active = FEATURE_PILLARS.find((p) => p.id === activeId) || FEATURE_PILLARS[0];
  const ActiveIcon = active.icon;

  return (
    <section id="feature-suite" style={{ paddingTop: 56, paddingBottom: 16 }}>
      <div className="v2-container" style={{ display: "grid", gap: 22 }}>
        <div style={{ maxWidth: 700, display: "grid", gap: 8 }}>
          <div className="v2-eyebrow" style={{ color: "#6ee7b7" }}>Platform Suite</div>
          <h2 style={{ margin: 0, fontSize: "clamp(1.75rem, 3.2vw, 2.45rem)", fontWeight: 800, lineHeight: 1.15 }}>
            Web2 Adtech Rebuilt in One Open Protocol
          </h2>
          <p style={{ margin: 0, fontSize: 15, lineHeight: 1.6, color: "var(--v2-text-muted)" }}>
            Select a pillar below to explore how verified delivery, bot defense, creators, AI agents, Data Unions, and
            Solana payouts fit together.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Panorama feature suite"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 172px), 1fr))",
            gap: 8,
          }}
        >
          {FEATURE_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            const selected = pillar.id === active.id;
            return (
              <button
                key={pillar.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveId(pillar.id)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  textAlign: "left",
                  borderRadius: 12,
                  padding: "11px 13px",
                  border: selected ? `1px solid ${pillar.accent}` : "1px solid rgba(243,235,221,0.1)",
                  background: selected ? "rgba(139,92,246,0.18)" : "rgba(16,9,43,0.62)",
                  color: selected ? "#ffffff" : "#b8aed0",
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: "pointer",
                  transition: "all 0.15s ease",
                }}
              >
                <span
                  style={{
                    color: selected ? pillar.accent : "#8c81ad",
                    display: "inline-flex",
                    flexShrink: 0,
                  }}
                >
                  <Icon className="w-4 h-4" />
                </span>
                <span style={{ lineHeight: 1.25 }}>{pillar.label}</span>
              </button>
            );
          })}
        </div>

        <div
          className="v2-card"
          role="tabpanel"
          style={{
            padding: 28,
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))",
            gap: 28,
            alignItems: "center",
            borderColor: `${active.accent}44`,
            background:
              "linear-gradient(145deg, rgba(22, 12, 58, 0.92), rgba(11, 5, 34, 0.94))",
          }}
        >
          <div style={{ display: "grid", gap: 14 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  display: "grid",
                  placeItems: "center",
                  background: "rgba(139,92,246,0.16)",
                  border: `1px solid ${active.accent}55`,
                  color: active.accent,
                  flexShrink: 0,
                }}
              >
                <ActiveIcon className="w-4 h-4" />
              </span>
              <span className="v2-eyebrow" style={{ color: active.accent, margin: 0 }}>
                {active.eyebrow}
              </span>
            </div>

            <h3 style={{ margin: 0, fontSize: "clamp(1.4rem, 2.5vw, 1.9rem)", fontWeight: 800, color: "#ffffff", lineHeight: 1.2 }}>
              {active.title}
            </h3>

            <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.65, color: "var(--v2-text-muted)" }}>
              {active.summary}
            </p>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, paddingTop: 4, alignItems: "center" }}>
              <Link href={active.primaryCta.href} className="v2-btn-emerald">
                {active.primaryCta.label}
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link href={active.secondaryCta.href} className="v2-btn-secondary">
                {active.secondaryCta.label}
              </Link>
            </div>

            {active.externalLink ? (
              <a
                href={active.externalLink.href}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  color: "#fcd34d",
                  fontSize: 12.5,
                  fontWeight: 600,
                  textDecoration: "none",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                  width: "fit-content",
                }}
              >
                {active.externalLink.label}
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            ) : null}
          </div>

          <div style={{ display: "grid", gap: 18 }}>
            <div style={{ display: "grid", gap: 10 }}>
              {active.bullets.map((bullet) => (
                <div
                  key={bullet}
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 10,
                    fontSize: 13.8,
                    lineHeight: 1.5,
                    color: "#e8e0fa",
                  }}
                >
                  <CheckCircle2
                    className="w-4 h-4 shrink-0 mt-0.5"
                    style={{ color: active.accent }}
                  />
                  <span>{bullet}</span>
                </div>
              ))}
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 110px), 1fr))",
                gap: 10,
                paddingTop: 6,
              }}
            >
              {active.kpis.map((kpi) => (
                <div
                  key={kpi.label}
                  style={{
                    padding: "13px 14px",
                    borderRadius: 12,
                    background: "rgba(255,255,255,0.03)",
                    border: "1px solid rgba(243,235,221,0.1)",
                    display: "grid",
                    gap: 3,
                  }}
                >
                  <span style={{ fontSize: 15.5, fontWeight: 800, color: "#ffffff" }}>{kpi.value}</span>
                  <span className="v2-mono" style={{ fontSize: 10.5, color: "var(--v2-text-dim)" }}>
                    {kpi.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

type RoleId = "publishers" | "advertisers" | "creators" | "data-ai";

interface RoleSpec {
  id: RoleId;
  label: string;
  eyebrow: string;
  title: string;
  body: string;
  accent: string;
  icon: React.ComponentType<{ className?: string }>;
  points: string[];
  studioCta: { label: string; href: string };
  guideCta: { label: string; href: string };
  summaryCardTitle?: string;
  summaryItems?: { title: string; detail: string }[];
  hasCreatorVideo?: boolean;
}

const ROLE_SPECS: RoleSpec[] = [
  {
    id: "publishers",
    label: "Publishers",
    eyebrow: "FOR WEBSITES, NEWSLETTERS & MEDIA NETWORKS",
    title: "Keep 96.5% From One Lightweight Embed",
    body: "Legacy ad networks siphon 30%–50%, bloat page speed, and take up to 90 days to pay. Panorama lets you drop in one snippet, keep control over slot sizes and floor prices, and optionally earn extra zero-PII FTDP Data Union income from the exact same script.",
    accent: "#34d399",
    icon: Newspaper,
    points: [
      "Custom 100–1200px dimensions with clean, horizontal, or vertical film-reel frames",
      "Pause, resume, or update floor prices live from Publisher Studio",
      "Automatic opt-in FTDP v3.6.0 data earnings ($0.15–$0.50/query) with zero second script",
    ],
    studioCta: { label: "Open Publisher Studio", href: "/saas/publisher" },
    guideCta: { label: "Publisher Guide", href: "/for-publishers" },
    summaryCardTitle: "1-Snippet Publisher Control Panel",
    summaryItems: [
      { title: "Custom W×H + Film Reel", detail: "Fits any blog, news portal, Shopify, or Next.js layout cleanly." },
      { title: "96.5% Direct Payout", detail: "Flat 3.5% fee with instant USDC or SOL withdrawals on Solana." },
      { title: "Built-In FTDP Data Union", detail: "Opt in once from the same script to earn on zero-PII AI queries." },
      { title: "Live Pause & Floor Control", detail: "Adjust pricing or pause placements anytime — zero code redeploy." },
    ],
  },
  {
    id: "advertisers",
    label: "Advertisers",
    eyebrow: "FOR BRANDS, ECOMMERCE & GROWTH TEAMS",
    title: "Pay Only for Real Human Views, Clicks & Sales",
    body: "Stop losing up to 40% of ad spend to hidden iframes, click-farms, and black-box spreadsheets. Turn on Zero-Biometric Bot Shield, launch fixed-price Click Bounties, post paid creator video briefs, and automate optimization with hard 24-hour dollar limits.",
    accent: "#60a5fa",
    icon: Megaphone,
    points: [
      "Bot-rejected impressions are excluded and refunded automatically — never billed",
      "Fixed-price Click Bounties pay only when verified human clicks land",
      "Audit daily receipts permanently on Arweave + Solana with private spend totals",
    ],
    studioCta: { label: "Open Advertiser Studio", href: "/saas/advertiser" },
    guideCta: { label: "Advertiser Guide", href: "/for-advertisers" },
    summaryCardTitle: "Brand Campaign Protection Stack",
    summaryItems: [
      { title: "Verified Human Traffic Only", detail: "HUMAN_TRAFFIC_V1 blocks bots with zero CAPTCHAs or eye scans." },
      { title: "Fixed-Price Click Bounties", detail: "Fund X verified clicks for Y USDC in under 30 seconds." },
      { title: "Paid Creator Video Briefs", detail: "Commission authentic UGC clips with transparent upfront + view splits." },
      { title: "AI Agents w/ 24h Spend Caps", detail: "Co-Pilot or Autopilot mode backed by a 1-click Kill Switch." },
    ],
  },
  {
    id: "creators",
    label: "UGC Creators",
    eyebrow: "FOR FILMMAKERS, PODCASTERS, WRITERS & CLIPPERS",
    title: "Upfront Brand Pay Plus Ongoing Royalties — No Middlemen",
    body: "Creators bring the audience and build the trust — yet black box ad networks and shady data brokers keep nearly half the money, lock you into flat one-time brand deals, and make you wait months for a wire. Sign in with email and keep 96.5% automatically.",
    accent: "#c084fc",
    icon: Video,
    points: [
      "Earn upfront on approval plus ongoing payouts as verified views roll in",
      "Split automatically with co-hosts, editors, and clippers — zero invoicing",
      "Prove podcast, YouTube, and Substack ROI with zero raw emails shared",
    ],
    studioCta: { label: "Open Creator Studio", href: "/saas/creator" },
    guideCta: { label: "Creator Guide", href: "/for-creators" },
    hasCreatorVideo: true,
  },
  {
    id: "data-ai",
    label: "Data Unions & AI",
    eyebrow: "FOR COLLECTIVES, AI APPS & AGENT BUILDERS",
    title: "Zero-PII Intelligence & Autonomous Agent Commerce",
    body: "Pool anonymous, consent-gated trends across 4 canonical FTDP v3.6.0 Data Unions — or connect AI assistants via 16 hosted MCP tools to buy verified reach, negotiate direct deals, and pay per query in USDC with zero personal profiles.",
    accent: "#fbbf24",
    icon: Database,
    points: [
      "96.5% of Data Union query revenue goes to verified participating websites (3.5% foundation)",
      "Permissionless Solana L1 consent revocation excludes revoked hashes automatically",
      "Built-in OpenAPI 3.1, agent.json manifest, and hosted /mcp server with scoped keys",
    ],
    studioCta: { label: "Explore Agentic Commerce", href: "/agentic-ad-commerce" },
    guideCta: { label: "Data Unions Guide", href: "/for-data-unions" },
    summaryCardTitle: "Privacy-Safe Data & Agent Surface",
    summaryItems: [
      { title: "4 Canonical FTDP v3.6.0 Unions", detail: "Behavioral ads, AI training, news pulse, and UGC creator trends." },
      { title: "Zero PII · k ≥ 10 · zCDP", detail: "Anti-reconstruction differential privacy on Source DefraDB." },
      { title: "16 Hosted MCP Tools (/mcp)", detail: "Plug in Claude, Cursor, LangGraph, or custom buying agents." },
      { title: "x402 Per-Query USDC Settlement", detail: "Atomic pay-per-query feeds ($0.15–$0.50) or VIP keycards." },
    ],
  },
];

const QUICK_ROLE_LINKS = [
  { label: "Publishers", desc: "1-snippet setup & 96.5% share", href: "/for-publishers", accent: "#34d399" },
  { label: "Advertisers", desc: "Bot shield & Click Bounties", href: "/for-advertisers", accent: "#60a5fa" },
  { label: "UGC Creators", desc: "Briefs, AI Studio & attribution", href: "/for-creators", accent: "#c084fc" },
  { label: "Data Unions", desc: "4 zero-PII FTDP v3.6.0 feeds", href: "/for-data-unions", accent: "#fbbf24" },
];

export function HomeRoleShowcase() {
  const [roleId, setRoleId] = useState<RoleId>("publishers");
  const active = ROLE_SPECS.find((r) => r.id === roleId) || ROLE_SPECS[0];

  return (
    <section id="solutions" style={{ paddingTop: 64, paddingBottom: 16 }}>
      <div className="v2-container" style={{ display: "grid", gap: 22 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 14 }}>
          <div style={{ maxWidth: 680, display: "grid", gap: 8 }}>
            <div className="v2-eyebrow" style={{ color: "#c084fc" }}>Built for Every Role</div>
            <h2 style={{ margin: 0, fontSize: "clamp(1.75rem, 3.2vw, 2.45rem)", fontWeight: 800, lineHeight: 1.15 }}>
              Built for Every Side of the Open Web
            </h2>
            <p style={{ margin: 0, fontSize: 15, lineHeight: 1.6, color: "var(--v2-text-muted)" }}>
              Pick your role to see the plain-English workflow and jump directly into your workspace.
            </p>
          </div>
          <Link href="/use-cases" className="v2-btn-secondary" style={{ padding: "9px 15px", fontSize: 13 }}>
            Explore All Use Cases <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div
          role="tablist"
          aria-label="Audience roles"
          style={{ display: "flex", flexWrap: "wrap", gap: 8 }}
        >
          {ROLE_SPECS.map((role) => {
            const Icon = role.icon;
            const selected = role.id === active.id;
            return (
              <button
                key={role.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setRoleId(role.id)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 7,
                  borderRadius: 999,
                  padding: "9px 16px",
                  border: selected ? `1px solid ${role.accent}` : "1px solid rgba(243,235,221,0.12)",
                  background: selected ? "rgba(139,92,246,0.2)" : "rgba(16,9,43,0.62)",
                  color: selected ? "#ffffff" : "#b8aed0",
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: "pointer",
                  transition: "all 0.15s ease",
                }}
              >
                <span style={{ color: selected ? role.accent : "#8c81ad", display: "inline-flex" }}>
                  <Icon className="w-4 h-4" />
                </span>
                {role.label}
              </button>
            );
          })}
        </div>

        <div
          className="v2-card"
          role="tabpanel"
          style={{
            padding: 28,
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))",
            gap: 28,
            alignItems: "center",
            borderColor: `${active.accent}44`,
          }}
        >
          <div style={{ display: "grid", gap: 14 }}>
            <div className="v2-eyebrow" style={{ color: active.accent, margin: 0 }}>{active.eyebrow}</div>
            <h3 style={{ margin: 0, fontSize: "clamp(1.4rem, 2.5vw, 1.9rem)", fontWeight: 800, color: "#ffffff", lineHeight: 1.2 }}>
              {active.title}
            </h3>
            <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.65, color: "var(--v2-text-muted)" }}>
              {active.body}
            </p>
            <div style={{ display: "grid", gap: 8 }}>
              {active.points.map((pt) => (
                <div key={pt} style={{ display: "flex", alignItems: "flex-start", gap: 9, fontSize: 13.6, color: "#e8e0fa" }}>
                  <Check className="w-4 h-4 shrink-0 mt-0.5" style={{ color: active.accent }} />
                  <span>{pt}</span>
                </div>
              ))}
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, paddingTop: 4 }}>
              <Link href={active.studioCta.href} className="v2-btn-primary">
                {active.studioCta.label}
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link href={active.guideCta.href} className="v2-btn-secondary">
                {active.guideCta.label}
              </Link>
            </div>
          </div>

          <div>
            {active.hasCreatorVideo ? (
              <div
                style={{
                  padding: 8,
                  borderRadius: 18,
                  border: "1px solid rgba(192, 132, 252, 0.42)",
                  background: "linear-gradient(135deg, rgba(46, 14, 72, 0.9), rgba(20, 12, 62, 0.96))",
                }}
              >
                <video
                  autoPlay
                  loop
                  muted
                  playsInline
                  poster={resolveCdnAssetUrl("/media/panorama-creator-deal-poster.webp")}
                  aria-label="Animated 3D comparison between the Old Creator Deal (30 to 50 percent lost to middlemen, flat fee, 90-day wait, creepy tracking) and the Panorama Deal (upfront plus viral royalties, automatic team splits for editors and clippers, zero PII and email login)"
                  style={{
                    width: "100%",
                    height: "auto",
                    borderRadius: 12,
                    display: "block",
                    background: "#16093b",
                  }}
                >
                  <source src={resolveCdnAssetUrl("/media/panorama-creator-deal.mp4")} type="video/mp4" />
                </video>
              </div>
            ) : (
              <div style={{ display: "grid", gap: 10 }}>
                <div className="v2-eyebrow" style={{ color: "#dcd4f4", marginBottom: 2 }}>
                  {active.summaryCardTitle}
                </div>
                {(active.summaryItems || []).map((item) => (
                  <div
                    key={item.title}
                    style={{
                      padding: "14px 16px",
                      borderRadius: 12,
                      background: "rgba(255,255,255,0.03)",
                      border: "1px solid rgba(243,235,221,0.09)",
                      display: "grid",
                      gap: 4,
                    }}
                  >
                    <div style={{ fontSize: 14, fontWeight: 700, color: "#ffffff" }}>{item.title}</div>
                    <div style={{ fontSize: 13, lineHeight: 1.5, color: "var(--v2-text-muted)" }}>{item.detail}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
            gap: 12,
          }}
        >
          {QUICK_ROLE_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="v2-card v2-card--interactive"
              style={{
                padding: "14px 16px",
                textDecoration: "none",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
              }}
            >
              <span style={{ display: "grid", gap: 2 }}>
                <span style={{ fontSize: 14, fontWeight: 700, color: "#ffffff" }}>{item.label}</span>
                <span style={{ fontSize: 12, color: "var(--v2-text-muted)" }}>{item.desc}</span>
              </span>
              <span style={{ color: item.accent, display: "inline-flex", flexShrink: 0 }}>
                <ArrowRight className="w-4 h-4" />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

type HowItWorksTab = "flow" | "pipeline" | "code";

export function HomeHowItWorksTabs() {
  const [tab, setTab] = useState<HowItWorksTab>("flow");

  return (
    <section id="how-it-works" style={{ paddingTop: 64, paddingBottom: 16 }}>
      <div className="v2-container" style={{ display: "grid", gap: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 14 }}>
          <div style={{ maxWidth: 680, display: "grid", gap: 8 }}>
            <div className="v2-eyebrow" style={{ color: "#6ee7b7" }}>How It Works</div>
            <h2 style={{ margin: 0, fontSize: "clamp(1.75rem, 3.2vw, 2.45rem)", fontWeight: 800, lineHeight: 1.15 }}>
              How Money &amp; Verification Work Under the Hood
            </h2>
            <p style={{ margin: 0, fontSize: 15, lineHeight: 1.6, color: "var(--v2-text-muted)" }}>
              Switch views to watch stablecoin payouts flow, step through the 4-stage proof pipeline, or copy the
              developer quickstart.
            </p>
          </div>

          <div role="tablist" aria-label="How Panorama works views" style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {(
              [
                { id: "flow", label: "Visual USDC Flow", icon: Layers },
                { id: "pipeline", label: "4-Step Proof Pipeline", icon: ShieldCheck },
                { id: "code", label: "Developer Quickstart", icon: Code2 },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              const selected = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setTab(t.id)}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 7,
                    borderRadius: 10,
                    padding: "9px 14px",
                    border: selected ? "1px solid #34d399" : "1px solid rgba(243,235,221,0.12)",
                    background: selected ? "rgba(16,185,129,0.16)" : "rgba(16,9,43,0.62)",
                    color: selected ? "#86efac" : "#b8aed0",
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  <Icon className="w-4 h-4" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        <div role="tabpanel">
          {tab === "flow" ? (
            <div style={{ display: "grid", gap: 14 }}>
              <div
                className="v2-card"
                style={{
                  padding: 10,
                  borderRadius: 22,
                  borderColor: "rgba(167, 139, 250, 0.45)",
                  background: "linear-gradient(155deg, rgba(36, 16, 94, 0.9), rgba(16, 8, 46, 0.96))",
                  boxShadow: "0 20px 56px rgba(6, 2, 22, 0.55)",
                }}
              >
                <video
                  autoPlay
                  loop
                  muted
                  playsInline
                  poster={resolveCdnAssetUrl("/media/panorama-master-flow-poster.webp")}
                  aria-label="Animated 3D diagram showing how USDC flows through Panorama Protocol across Publishers, UGC Creators, FTDP Data Unions, Click Bounties, Brands, and AI Agents"
                  style={{
                    width: "100%",
                    height: "auto",
                    borderRadius: 15,
                    display: "block",
                    background: "#16093b",
                  }}
                >
                  <source src={resolveCdnAssetUrl("/media/panorama-master-flow.mp4")} type="video/mp4" />
                </video>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 12,
                }}
              >
                <span style={{ fontSize: 13, color: "var(--v2-text-muted)", lineHeight: 1.5, maxWidth: 680 }}>
                  Live Mainnet-Beta payout split: <strong style={{ color: "#86efac" }}>96.5% direct</strong> ·{" "}
                  <strong style={{ color: "#dcd4f4" }}>3.5% flat protocol fee</strong> (subject to a 10% on-chain hard
                  cap in{" "}
                  <Link href="/terms#settlement" style={{ color: "#a78bfa" }}>
                    Terms §5
                  </Link>
                  ; Phase 4 Squads v4 multisig handover scheduled).
                </span>
                <Link href="/stablecoin-flows" className="v2-btn-secondary" style={{ padding: "8px 14px", fontSize: 13 }}>
                  Full 6-Slide Animated Playbook <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ) : tab === "pipeline" ? (
            <InteractiveProofPipeline />
          ) : (
            <div style={{ display: "grid", gap: 14 }}>
              <HeroCodePreview />
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
                <span style={{ fontSize: 13.5, color: "var(--v2-text-muted)" }}>
                  Copy the single HTML embed, REST API call, Solana Mainnet IDs, or RISC Zero receipt format.
                </span>
                <Link href="/docs" className="v2-btn-secondary" style={{ padding: "8px 14px", fontSize: 13 }}>
                  Open Full Developer Docs <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Hybrid Ad-Network-as-a-Service Spotlight */}
        <div
          className="v2-card"
          style={{
            marginTop: 22,
            padding: "20px 24px",
            borderColor: "rgba(167, 139, 250, 0.38)",
            background: "linear-gradient(135deg, rgba(139, 92, 246, 0.16), rgba(16, 185, 129, 0.12))",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 16,
          }}
        >
          <div style={{ display: "grid", gap: 4, maxWidth: 660 }}>
            <span style={{ fontSize: 11.5, fontWeight: 800, color: "#6ee7b7", textTransform: "uppercase", letterSpacing: "0.06em" }}>
              New · Hybrid Open + White-Label Rails
            </span>
            <strong style={{ fontSize: 18, color: "#ffffff" }}>
              Build Your Own Ad Network in Minutes with Panorama
            </strong>
            <span style={{ fontSize: 13.5, color: "#dfd7f7", lineHeight: 1.5 }}>
              Set your custom operator fee (0%–25%) on top of our 3.5% flat base, keep slots full with Panorama Open
              Backfill, and automate 3-way Solana USDC payouts.
            </span>
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <Link href="/build-your-own-ad-network" className="v2-btn-primary" style={{ padding: "9px 15px", fontSize: 13 }}>
              See How It Works <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
            <Link href="/saas/network" className="v2-btn-secondary" style={{ padding: "9px 15px", fontSize: 13 }}>
              Launch Studio
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
