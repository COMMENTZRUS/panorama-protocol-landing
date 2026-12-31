"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Cpu,
  ExternalLink,
  Eye,
  Lock,
  ShieldCheck,
  Sparkles,
  Split,
  Terminal,
  Zap,
} from "lucide-react";

const API_URL = "https://panorama-market-api-production.up.railway.app";
const FTDP_NODE_URL = "https://ftdp-node-production.up.railway.app";
const PANORAMA_UNION_ID = "ftdp-panorama-behavioral-ad-union";
const MAINNET_MARKET_ID = "ANaRsxFPsw6CSfsHw9iAb9qa85fCswDwy2gntK5qEpzA";
const MAINNET_SPLITTER_ID = "BraVN2Vj4poPhZubdhdfdh9WykVZKuwXz4pHFboAjkXZ";

function CopyBadge({ text, label, ariaLabel }: { text: string; label?: string; ariaLabel?: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* ignore clipboard error */
    }
  };
  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      aria-label={ariaLabel || (label ? `Copy ${label}` : "Copy code snippet")}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        borderRadius: 8,
        border: "1px solid rgba(167,139,250,0.28)",
        background: copied ? "rgba(16,185,129,0.16)" : "rgba(255,255,255,0.04)",
        color: copied ? "#6ee7b7" : "#dcd4f4",
        padding: "4px 9px",
        fontSize: 11.5,
        fontWeight: 600,
        cursor: "pointer",
      }}
    >
      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
      {copied ? "Copied" : label || "Copy"}
    </button>
  );
}

export function HeroCodePreview() {
  const [tab, setTab] = useState<"embed" | "api" | "solana" | "zk">("embed");
  const [reel, setReel] = useState<"none" | "horizontal" | "vertical">("horizontal");

  const snippets: Record<typeof tab, { filename: string; lang: string; code: string }> = {
    embed: {
      filename: "index.html",
      lang: "HTML · Drop-In Embed (includes optional FTDP Data Union)",
      code: `<!-- Drop into any website, Shopify, WordPress, or Next.js (zero second script needed) -->
<div id="panorama-slot-hero"></div>
<script>
  window.__PANORAMA_AD__ = {
    apiUrl: "${API_URL}",
    publisherId: "pub_your-site",        // copy your real ID from Publisher Studio
    placementId: "plc_your-slot-hero",   // copy your real slot ID from Publisher Studio
    mountId: "panorama-slot-hero",
    width: 1200,
    height: 198,
    filmReel: "${reel}", // "none" | "horizontal" | "vertical"
    // consentGranted: true, // uncomment only after visitor opts in (FTDP fails closed otherwise)
    ftdpEnabled: true, // optional zero-PII FTDP Data Union trends (96.5% payout)
    ftdpUnionId: "ftdp-panorama-behavioral-ad-union"
  };
</script>
<script async src="https://panoramaprotocol.com/embed/panorama-display-loader.js"></script>`,
    },
    api: {
      filename: "decision-and-ingest.sh",
      lang: "HTTP REST API",
      code: `# 1. Request a live signed ad decision (returns short-lived single-use decisionToken)
curl -s "${API_URL}/v1/display/ads?placementId=plc_your-slot-hero&publisherId=pub_your-site"

# 2. Emit viewability-gated impression (>=45% visible for 750ms)
curl -X POST "${API_URL}/ingest/impression" \\
  -H "Content-Type: application/json" \\
  -d '{
    "eventId": "evt_disp_9a7c21f",
    "placementId": "plc_your-slot-hero",
    "campaignId": "cmp_your_campaign",
    "decisionToken": "<server_signed_jwt>",
    "surface": "display",
    "ctx": { "viewabilityThreshold": 0.45, "dwellMs": 750 }
  }'`,
    },
    solana: {
      filename: "solana-mainnet.ts",
      lang: "Anchor / Solana Mainnet-Beta",
      code: `import { PublicKey } from "@solana/web3.js";

// Live Mainnet-Beta Programs (Internal Security Hardened; Phase 4 External Audit Upcoming)
export const PANORAMA_MARKET_PROGRAM_ID = new PublicKey(
  "${MAINNET_MARKET_ID}"
);

export const PANORAMA_SPLITTER_PROGRAM_ID = new PublicKey(
  "${MAINNET_SPLITTER_ID}"
);

// Constant O(1) u128 scaled-accumulator pool & double-hashed Merkle claim
const [merkleEpochPda] = PublicKey.findProgramAddressSync(
  [Buffer.from("merkle_epoch"), poolPda.toBuffer(), epochLeBytes],
  PANORAMA_SPLITTER_PROGRAM_ID
);

const [epochReceiptPda] = PublicKey.findProgramAddressSync(
  [Buffer.from("epoch_claim"), merkleEpochPda.toBuffer(), claimant.toBuffer()],
  PANORAMA_SPLITTER_PROGRAM_ID
);`,
    },
    zk: {
      filename: "poi-receipt.json",
      lang: "RISC Zero zkVM · VIEWABILITY_V1",
      code: `{
  "guestTag": "VIEWABILITY_V1",
  "prover": "risc0-zkvm",
  "verified": true,
  "journal": {
    "eventId": "evt_disp_9a7c21f",
    "placementId": "plc_your-slot-hero",
    "viewabilityRatio": 0.96,
    "dwellMs": 820,
    "piiStoredOnChain": false
  },
  "settlement": {
    "cluster": "solana:mainnet-beta",
    "programId": "${MAINNET_SPLITTER_ID}",
    "computeComplexity": "O(1)"
  }
}`,
    },
  };

  const active = snippets[tab];

  return (
    <div className="v2-code-frame">
      <div className="v2-code-header" style={{ flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          <span style={{ display: "inline-flex", gap: 5, marginRight: 6 }} aria-hidden="true">
            <span style={{ width: 9, height: 9, borderRadius: 99, background: "#f87171", opacity: 0.7 }} />
            <span style={{ width: 9, height: 9, borderRadius: 99, background: "#fbbf24", opacity: 0.7 }} />
            <span style={{ width: 9, height: 9, borderRadius: 99, background: "#34d399", opacity: 0.7 }} />
          </span>
          {(
            [
              { id: "embed", label: "⚡ Drop-In Embed" },
              { id: "api", label: "🔌 REST API" },
              { id: "solana", label: "☀️ Solana Mainnet" },
              { id: "zk", label: "🛡️ RISC Zero PoI" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              style={{
                borderRadius: 7,
                padding: "5px 10px",
                fontSize: 12,
                fontWeight: 600,
                border: tab === t.id ? "1px solid rgba(167,139,250,0.48)" : "1px solid transparent",
                background: tab === t.id ? "rgba(139,92,246,0.22)" : "transparent",
                color: tab === t.id ? "#ffffff" : "#9c90bf",
                cursor: "pointer",
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
        <CopyBadge text={active.code} />
      </div>

      {tab === "embed" ? (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 8,
            padding: "8px 16px",
            borderBottom: "1px solid rgba(255,255,255,0.06)",
            background: "rgba(139, 92, 246, 0.06)",
            fontSize: 12,
          }}
        >
          <span style={{ color: "#c9bce9" }}>Frame style:</span>
          <div style={{ display: "flex", gap: 6 }}>
            {(["none", "horizontal", "vertical"] as const).map((style) => (
              <button
                key={style}
                type="button"
                onClick={() => setReel(style)}
                style={{
                  borderRadius: 6,
                  padding: "3px 9px",
                  fontSize: 11.5,
                  fontWeight: 600,
                  border: reel === style ? "1px solid #34d399" : "1px solid rgba(255,255,255,0.12)",
                  background: reel === style ? "rgba(16,185,129,0.2)" : "transparent",
                  color: reel === style ? "#86efac" : "#b8aed0",
                  cursor: "pointer",
                }}
              >
                {style === "none" ? "Clean Frame" : style === "horizontal" ? "Horizontal Reel" : "Vertical Reel"}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <pre className="v2-code-pre">{active.code}</pre>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 10,
          padding: "10px 16px",
          borderTop: "1px solid rgba(255,255,255,0.07)",
          background: "rgba(255,255,255,0.02)",
          fontSize: 11.5,
          color: "#9c90bf",
        }}
      >
        <span className="v2-mono">{active.filename} · {active.lang}</span>
        <Link
          href="/docs"
          style={{ color: "#a78bfa", textDecoration: "none", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 4 }}
        >
          Open Full Docs <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}

export function LiveProtocolMetricsBar() {
  const [live, setLive] = useState<{
    placementsActive: number;
    campaignsActive: number;
    eventsTotal: number;
    unionSignals: number;
    proofsVerified: number;
    cluster: string;
    storage: string;
    ready: boolean;
  }>({
    placementsActive: 0,
    campaignsActive: 0,
    eventsTotal: 0,
    unionSignals: 0,
    proofsVerified: 0,
    cluster: "mainnet-beta",
    storage: "postgres",
    ready: false,
  });

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const [sumRes, healthRes, ftdpRes] = await Promise.allSettled([
          fetch(`${API_URL}/v1/status/summary`),
          fetch(`${API_URL}/health`),
          fetch(`${FTDP_NODE_URL}/v1/x402/unions`),
        ]);
        const sumJson =
          sumRes.status === "fulfilled" && sumRes.value.ok ? await sumRes.value.json().catch(() => null) : null;
        const healthJson =
          healthRes.status === "fulfilled" && healthRes.value.ok ? await healthRes.value.json().catch(() => null) : null;
        const ftdpJson =
          ftdpRes.status === "fulfilled" && ftdpRes.value.ok ? await ftdpRes.value.json().catch(() => null) : null;
        if (!active) return;
        const totals = sumJson?.data?.totals || {};
        const unions = Array.isArray(ftdpJson?.data) ? ftdpJson.data : [];
        const panoramaUnion = unions.find((u: { id?: string }) => u?.id === PANORAMA_UNION_ID);
        const unionSignals = Number(panoramaUnion?.stats?.signalCount ?? 0);
        setLive({
          placementsActive: Number(totals.placementsActive ?? 0),
          campaignsActive: Number(totals.campaignsActive ?? 0),
          eventsTotal: Number(totals.eventsTotal ?? totals.impressions ?? totals.events ?? 0),
          unionSignals: Number.isFinite(unionSignals) && unionSignals > 0 ? unionSignals : 0,
          proofsVerified: Number(totals.proofsVerified ?? 0),
          cluster: String(healthJson?.solanaCluster || healthJson?.cluster || "mainnet-beta"),
          storage: String(healthJson?.storage || "postgres"),
          ready: true,
        });
      } catch {
        if (active) setLive((prev) => ({ ...prev, ready: true }));
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const primaryCount = live.unionSignals > 0 ? live.unionSignals : live.eventsTotal;
  const primaryLabel = live.unionSignals > 0 ? "verified signals" : "verified events";

  return (
    <div
      className="v2-card"
      style={{
        padding: "18px 22px",
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
        gap: 18,
      }}
    >
      <div>
        <div className="v2-eyebrow" style={{ color: "#6ee7b7", display: "flex", alignItems: "center", gap: 6 }}>
          <span className="v2-live-dot" /> 🌐 Live Network Status
        </div>
        <div style={{ fontSize: 22, fontWeight: 800, marginTop: 6, color: "#ffffff" }}>
          Solana {live.cluster}
        </div>
        <div className="v2-mono" style={{ fontSize: 11.5, color: "var(--v2-text-dim)", marginTop: 3 }}>
          Status: Live · Zero Personal Data Collected
        </div>
      </div>

      <div>
        <div className="v2-eyebrow">📈 Verified Activity</div>
        <div style={{ fontSize: 22, fontWeight: 800, marginTop: 6, color: "#ffffff" }}>
          {live.ready && primaryCount > 0 ? (
            <>
              {primaryCount.toLocaleString()}{" "}
              <span style={{ fontSize: 13, fontWeight: 500, color: "#a78bfa" }}>{primaryLabel}</span>
            </>
          ) : (
            <>
              Live Proofs{" "}
              <span style={{ fontSize: 13, fontWeight: 500, color: "#a78bfa" }}>Verified Views</span>
            </>
          )}
        </div>
        <div className="v2-mono" style={{ fontSize: 11.5, color: "var(--v2-text-dim)", marginTop: 3 }}>
          {live.ready && live.placementsActive > 0
            ? `${live.placementsActive} active slots · ${live.campaignsActive} live campaigns · ${live.proofsVerified.toLocaleString()} proofs`
            : "TopNews · Streamy · RateMyVideo · CommentProtocol"}
        </div>
      </div>

      <div>
        <div className="v2-eyebrow">⚡ panorama-market Program</div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 7 }}>
          <code className="v2-mono" style={{ fontSize: 12.5, color: "#f5efe2" }}>
            {MAINNET_MARKET_ID.slice(0, 8)}…{MAINNET_MARKET_ID.slice(-6)}
          </code>
          <CopyBadge text={MAINNET_MARKET_ID} label="ID" ariaLabel="Copy panorama-market Solana program ID" />
        </div>
        <a
          href={`https://solscan.io/account/${MAINNET_MARKET_ID}`}
          target="_blank"
          rel="noopener noreferrer"
          style={{ fontSize: 11.5, color: "#a78bfa", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 4, marginTop: 4 }}
        >
          Inspect on Solscan <ExternalLink className="w-3 h-3" aria-hidden="true" />
        </a>
      </div>

      <div>
        <div className="v2-eyebrow">🔀 panorama-splitter Program</div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 7 }}>
          <code className="v2-mono" style={{ fontSize: 12.5, color: "#f5efe2" }}>
            {MAINNET_SPLITTER_ID.slice(0, 8)}…{MAINNET_SPLITTER_ID.slice(-6)}
          </code>
          <CopyBadge text={MAINNET_SPLITTER_ID} label="ID" ariaLabel="Copy panorama-splitter Solana program ID" />
        </div>
        <a
          href={`https://solscan.io/account/${MAINNET_SPLITTER_ID}`}
          target="_blank"
          rel="noopener noreferrer"
          style={{ fontSize: 11.5, color: "#6ee7b7", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 4, marginTop: 4 }}
        >
          Inspect Payout Contract <ExternalLink className="w-3 h-3" />
        </a>
      </div>
    </div>
  );
}

const PIPELINE_STAGES = [
  {
    num: "01",
    title: "🎫 Ad Match & Digital Ticket",
    badge: "GET /v1/display/ads",
    accent: "#a78bfa",
    summary:
      "When a website loads an ad slot, Panorama picks the highest-paying eligible ad and attaches a one-time tamper-proof security ticket.",
    guarantees: [
      "Locks the ticket to that exact website, ad slot, campaign, and creative",
      "Paused slots collapse cleanly with zero broken boxes or empty white space",
      "Frame style (clean, horizontal, or vertical reel) and size update live",
    ],
    payload: `{
  "decisionId": "8f2d6acf-9748-4bc0-b5b0-a8a45fe1f455",
  "campaignId": "cmp_adv_0e7fbb9d-b",
  "bid": 4.5,
  "placement": { "width": 1200, "height": 198, "filmReel": "horizontal" },
  "decisionToken": "eyJhbGciOiJIUzI1NiJ9..."
}`,
  },
  {
    num: "02",
    title: "👁️ Real-Screen View & Click Check",
    badge: "POST /ingest/impression & /click",
    accent: "#60a5fa",
    summary:
      "Hidden ads and fake instant-load clicks are blocked in the browser. An ad must stay at least 45% visible on screen for 0.75 seconds (or pass video watch milestones) to count.",
    guarantees: [
      "One-time anti-replay protection blocks duplicate views and spoofed clicks",
      "Reliable click tracking stays accurate even as visitors open the sponsor page",
      "Zero cookies, zero third-party trackers, and zero personal viewer data",
    ],
    payload: `{
  "eventId": "evt_tn_imp_448a10bc",
  "surface": "display",
  "ctx": {
    "source": "topnews-film-reel",
    "viewabilityThreshold": 0.45,
    "dwellMs": 750,
    "box": { "w": 1200, "h": 198 }
  }
}`,
  },
  {
    num: "03",
    title: "🛡️ Tamper-Proof Receipt (RISC Zero 3.1)",
    badge: "VIEWABILITY_V1 · PLAYBACK_QUARTILES_V1 · DYNAMIC_RENDER_V1 · AGENT_CITATION_V1 · HUMAN_TRAFFIC_V1 · CREATOR_ATTRIBUTION_V1",
    accent: "#34d399",
    summary:
      "Verified views, video watch milestones, dynamic renders, AI chat sponsor citations, human-traffic cohorts, and creator attribution are checked by RISC Zero zkVM 3.1 — then sealed into daily Arweave & Solana receipts.",
    guarantees: [
      "Six live verification circuits for display, video, dynamic ads, AI chat ads, human traffic, and creator attribution",
      "Brands verify real delivery without ever seeing who watched the ad",
      "Daily Merkle receipts pin permanently to Arweave and Solana before payout",
    ],
    payload: `{
  "eventId": "evt_tn_imp_448a10bc",
  "status": "verified",
  "guestTag": "VIEWABILITY_V1",
  "proofHash": "0x9f3b...e24a",
  "verifier": "risc0-zkvm-3.1"
}`,
  },
  {
    num: "04",
    title: "⚡ Instant Automatic Payouts",
    badge: "panorama-market · panorama-splitter",
    accent: "#fbbf24",
    summary:
      "Verified views settle on Solana in under a second. Publishers, creators, click-bounty teams, and opted-in Data Union members receive 96.5% direct in USDC or SOL (3.5% flat protocol fee).",
    guarantees: [
      "Fast, low-fee withdrawals whether a pool has 3 partners or 100,000 contributors",
      "Private claim receipts prevent duplicate withdrawals and keep browsing anonymous",
      "Safety buffer holds funds securely even before every member joins a pool",
    ],
    payload: `{
  "cluster": "mainnet-beta",
  "program": "${MAINNET_SPLITTER_ID}",
  "instruction": "claim_merkle_epoch",
  "leafEncoding": "sha256(domain, pool, epoch, wallet, amount)",
  "settlementTime": "~400ms finality"
}`,
  },
];

export function InteractiveProofPipeline() {
  const [selected, setSelected] = useState(0);
  const stage = PIPELINE_STAGES[selected];

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 10 }}>
        {PIPELINE_STAGES.map((s, idx) => {
          const active = idx === selected;
          return (
            <button
              key={s.num}
              type="button"
              onClick={() => setSelected(idx)}
              style={{
                textAlign: "left",
                borderRadius: 14,
                padding: "14px 16px",
                border: active ? `1px solid ${s.accent}` : "1px solid rgba(243,235,221,0.1)",
                background: active ? "rgba(139,92,246,0.16)" : "rgba(16,9,43,0.65)",
                cursor: "pointer",
                display: "grid",
                gap: 6,
                transition: "all 0.15s ease",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span className="v2-mono" style={{ fontSize: 11.5, fontWeight: 700, color: s.accent }}>
                  STEP {s.num}
                </span>
                {active ? <Zap className="w-3.5 h-3.5" style={{ color: s.accent }} /> : null}
              </div>
              <div style={{ fontSize: 14.5, fontWeight: 700, color: "#ffffff" }}>{s.title}</div>
              <div className="v2-mono" style={{ fontSize: 11, color: "var(--v2-text-dim)" }}>
                {s.badge}
              </div>
            </button>
          );
        })}
      </div>

      <div
        className="v2-card"
        style={{
          padding: 24,
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
          gap: 24,
          alignItems: "center",
        }}
      >
        <div style={{ display: "grid", gap: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <span
              className="v2-mono"
              style={{
                borderRadius: 999,
                padding: "4px 11px",
                fontSize: 11.5,
                fontWeight: 700,
                background: "rgba(139,92,246,0.2)",
                border: `1px solid ${stage.accent}`,
                color: stage.accent,
              }}
            >
              {stage.badge}
            </span>
          </div>
          <h3 style={{ fontSize: 22, fontWeight: 800, color: "#ffffff" }}>
            {stage.num}. {stage.title}
          </h3>
          <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.65, color: "var(--v2-text-muted)" }}>
            {stage.summary}
          </p>
          <div style={{ display: "grid", gap: 8 }}>
            {stage.guarantees.map((g) => (
              <div key={g} style={{ display: "flex", alignItems: "flex-start", gap: 8, fontSize: 13.5, color: "#e8e0fa" }}>
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" style={{ color: stage.accent }} />
                <span>{g}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="v2-code-frame">
          <div className="v2-code-header">
            <span className="v2-mono" style={{ fontSize: 11.5, color: stage.accent }}>
              Verified Stage {stage.num} Artifact
            </span>
            <CopyBadge text={stage.payload} />
          </div>
          <pre className="v2-code-pre">{stage.payload}</pre>
        </div>
      </div>
    </div>
  );
}

const SPLIT_ARCHETYPES = [
  {
    id: "ugc",
    name: "🎬 UGC Creative Pool",
    tag: "Template 1",
    desc: "Distributes campaign payouts across approved video creators based on verified views and clicks.",
    shares: [
      { label: "Top Creator (Verified Views + Clicks)", pct: 54.5, color: "#34d399" },
      { label: "Supporting Creators", pct: 30, color: "#a78bfa" },
      { label: "Publisher Host Site", pct: 12, color: "#60a5fa" },
      { label: "Protocol Fee", pct: 3.5, color: "#fbbf24" },
    ],
    guardrail: "Only verified human views and clicks count; fake bot traffic is excluded automatically.",
  },
  {
    id: "comment",
    name: "💬 Comment Thread Pool",
    tag: "Template 2",
    desc: "Rewards verified human curators and top commenters on CommentProtocol & TopNews threads that keep readers engaged.",
    shares: [
      { label: "Verified Top Commenters", pct: 50, color: "#34d399" },
      { label: "Thread Author / Curator", pct: 29.5, color: "#a78bfa" },
      { label: "Host News Site", pct: 17, color: "#60a5fa" },
      { label: "Protocol Fee", pct: 3.5, color: "#fbbf24" },
    ],
    guardrail: "Verified humans only, with minimum upvote rules and per-person vote caps to stop brigading.",
  },
  {
    id: "remix",
    name: "🎞️ Streamy Remix Chain",
    tag: "Template 3",
    desc: "Splits video ad revenue automatically across the main creator, collaborators, and verified clippers on Streamy.rocks.",
    shares: [
      { label: "Primary Video Creator", pct: 51.5, color: "#34d399" },
      { label: "Collaborators", pct: 23, color: "#a78bfa" },
      { label: "Verified Clippers", pct: 22, color: "#60a5fa" },
      { label: "Protocol Fee", pct: 3.5, color: "#fbbf24" },
    ],
    guardrail: "Clippers earn based strictly on verified video watch-time milestones (25%–100%).",
  },
  {
    id: "coop",
    name: "📰 Publisher Co-Op Syndicate",
    tag: "Template 4",
    desc: "Lets independent newsletters, blogs, and news sites bundle ad space together and split earnings automatically.",
    shares: [
      { label: "Member Publishers (Verified Views)", pct: 86.5, color: "#34d399" },
      { label: "Syndicate Organizer", pct: 10, color: "#a78bfa" },
      { label: "Protocol Fee", pct: 3.5, color: "#fbbf24" },
    ],
    guardrail: "Ownership checks stop slot hijacking; a built-in safety buffer holds early deposits safely.",
  },
  {
    id: "data-union",
    name: "🔐 Custom Community Data Pool (panorama-splitter)",
    tag: "Template 5",
    desc: "Custom panorama-splitter community pool template for opt-in member syndicates. Separate from canonical FTDP B2B Data Union query payouts, which route 96.5% to verified participating websites & publishers / 3.5% to the Fair Trade Data Foundation (zero direct consumer USDC payout).",
    shares: [
      { label: "Custom Pool Members (panorama-splitter)", pct: 76.5, color: "#34d399" },
      { label: "Pool Organizer", pct: 20, color: "#a78bfa" },
      { label: "Protocol Fee", pct: 3.5, color: "#fbbf24" },
    ],
    guardrail: "Custom panorama-splitter pools enforce per-member anti-bot limits and penny-exact math; canonical FTDP B2B query pools pay 96.5% exclusively to verified participating websites & publishers.",
  },
  {
    id: "infra",
    name: "⚙️ Prover & Optimizer Pool",
    tag: "Template 6",
    desc: "Compensates proof generators and yield-routing optimizer agents for every verified payout cycle.",
    shares: [
      { label: "Verification Proof Workers", pct: 60, color: "#34d399" },
      { label: "Yield Optimizer Agents", pct: 36.5, color: "#a78bfa" },
      { label: "Protocol Reserve", pct: 3.5, color: "#fbbf24" },
    ],
    guardrail: "Tied to verified receipts with tamper-proof duplicate-claim protection.",
  },
  {
    id: "referral",
    name: "🤝 Referral Bounties",
    tag: "Template 7",
    desc: "Automatic referral payouts for agencies and partners who bring new websites or brands onto Panorama.",
    shares: [
      { label: "Publisher / Creator Base", pct: 74.5, color: "#34d399" },
      { label: "Active Referrer (25% Hard Cap)", pct: 22, color: "#fbbf24" },
      { label: "Protocol Fee", pct: 3.5, color: "#a78bfa" },
    ],
    guardrail: "Expired referrals stop earning automatically while keeping every dollar already earned safe.",
  },
];

export function InteractiveSplitterExplorer() {
  const [selectedId, setSelectedId] = useState(SPLIT_ARCHETYPES[0].id);
  const current = SPLIT_ARCHETYPES.find((x) => x.id === selectedId) || SPLIT_ARCHETYPES[0];

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {SPLIT_ARCHETYPES.map((item) => {
          const active = item.id === selectedId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedId(item.id)}
              style={{
                borderRadius: 999,
                padding: "7px 14px",
                fontSize: 12.5,
                fontWeight: 600,
                border: active ? "1px solid #34d399" : "1px solid rgba(243,235,221,0.14)",
                background: active ? "rgba(16,185,129,0.18)" : "rgba(17,9,48,0.65)",
                color: active ? "#a7f3d0" : "#c8bee2",
                cursor: "pointer",
              }}
            >
              <span className="v2-mono" style={{ opacity: 0.7, marginRight: 6 }}>{item.tag}</span>
              {item.name}
            </button>
          );
        })}
      </div>

      <div className="v2-card" style={{ padding: 24, display: "grid", gap: 18 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 }}>
          <div style={{ maxWidth: 680 }}>
            <div className="v2-eyebrow" style={{ color: "#6ee7b7" }}>
              {current.tag} · Automatic Solana Revenue-Split Vault
            </div>
            <h3 style={{ fontSize: 22, fontWeight: 800, marginTop: 6 }}>{current.name}</h3>
            <p style={{ margin: "8px 0 0", fontSize: 14.5, lineHeight: 1.6, color: "var(--v2-text-muted)" }}>
              {current.desc}
            </p>
          </div>
          <Link href="/marketplace/splits" className="v2-btn-secondary" style={{ padding: "9px 15px", fontSize: 13 }}>
            <Split className="w-4 h-4 text-emerald-300" />
            Deploy Split Pool →
          </Link>
        </div>

        {/* Stacked proportional bar */}
        <div
          style={{
            height: 14,
            borderRadius: 999,
            overflow: "hidden",
            display: "flex",
            background: "rgba(255,255,255,0.06)",
            border: "1px solid rgba(255,255,255,0.08)",
          }}
        >
          {current.shares.map((s) => (
            <div key={s.label} style={{ width: `${s.pct}%`, background: s.color }} title={`${s.label}: ${s.pct}%`} />
          ))}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 10 }}>
          {current.shares.map((s) => (
            <div
              key={s.label}
              style={{
                borderRadius: 12,
                padding: "12px 14px",
                background: "rgba(7,3,24,0.65)",
                border: "1px solid rgba(255,255,255,0.07)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 12.5, color: "#d7cef0" }}>
                <span style={{ width: 9, height: 9, borderRadius: 99, background: s.color }} />
                <span>{s.label}</span>
              </div>
              <div className="v2-mono" style={{ fontSize: 20, fontWeight: 800, marginTop: 4, color: "#ffffff" }}>
                {s.pct}%
              </div>
            </div>
          ))}
        </div>

        <div
          style={{
            borderRadius: 11,
            padding: "11px 14px",
            background: "rgba(16, 185, 129, 0.08)",
            border: "1px solid rgba(52, 211, 153, 0.24)",
            display: "flex",
            alignItems: "center",
            gap: 10,
            fontSize: 13,
            color: "#c7f9e5",
          }}
        >
          <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-300" />
          <span><strong>On-Chain &amp; Engine Guardrail:</strong> {current.guardrail}</span>
        </div>
      </div>
    </div>
  );
}

export { Activity, Code2, Cpu, Eye, Lock, Sparkles, Terminal };
