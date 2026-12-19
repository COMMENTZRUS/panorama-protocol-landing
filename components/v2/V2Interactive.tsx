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
const MAINNET_MARKET_ID = "ANaRsxFPsw6CSfsHw9iAb9qa85fCswDwy2gntK5qEpzA";
const MAINNET_SPLITTER_ID = "BraVN2Vj4poPhZubdhdfdh9WykVZKuwXz4pHFboAjkXZ";

function CopyBadge({ text, label }: { text: string; label?: string }) {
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
      lang: "HTML · 1-Line SDK",
      code: `<!-- Drop into any website, Shopify, WordPress, or Next.js -->
<div id="panorama-slot-hero"></div>
<script>
  window.__PANORAMA_AD__ = {
    apiUrl: "${API_URL}",
    publisherId: "pub_topnews-network_102437",
    placementId: "pub_topnews-network_102437-1200x198-2da7",
    mountId: "panorama-slot-hero",
    width: 1200,
    height: 198,
    filmReel: "${reel}" // "none" | "horizontal" | "vertical"
  };
</script>
<script async src="https://panoramaprotocol.com/embed/panorama-display-loader.js"></script>`,
    },
    api: {
      filename: "decision-and-ingest.sh",
      lang: "HTTP REST API",
      code: `# 1. Request a live signed ad decision (returns short-lived decisionToken)
curl -s "${API_URL}/v1/display/ads?placementId=pub_topnews-network_102437-1200x198-2da7&publisherId=pub_topnews-network_102437"

# 2. Emit viewability-gated impression (>=45% visible for 750ms)
curl -X POST "${API_URL}/ingest/impression" \\
  -H "Content-Type: application/json" \\
  -d '{
    "eventId": "evt_disp_9a7c21f",
    "placementId": "pub_topnews-network_102437-1200x198-2da7",
    "campaignId": "cmp_adv_0e7fbb9d-b",
    "decisionToken": "<server_signed_jwt>",
    "surface": "display",
    "ctx": { "viewabilityThreshold": 0.45, "dwellMs": 750 }
  }'`,
    },
    solana: {
      filename: "solana-mainnet.ts",
      lang: "Anchor / Solana Mainnet-Beta",
      code: `import { PublicKey } from "@solana/web3.js";

// Verified Live Mainnet-Beta Programs (Dec 2026 Post-Audit)
export const PANORAMA_MARKET_PROGRAM_ID = new PublicKey(
  "${MAINNET_MARKET_ID}"
);

export const PANORAMA_SPLITTER_PROGRAM_ID = new PublicKey(
  "${MAINNET_SPLITTER_ID}"
);

// Constant O(1) u128 scaled-accumulator pool & double-hashed Merkle claim
const [epochReceiptPda] = PublicKey.findProgramAddressSync(
  [Buffer.from("epoch_claim"), poolPda.toBuffer(), epochLeBytes, claimant.toBuffer()],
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
    "placementId": "pub_topnews-network_102437-1200x198-2da7",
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
              { id: "embed", label: "⚡ 1-Line Embed" },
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
    proofsVerified: number;
    cluster: string;
    storage: string;
    ready: boolean;
  }>({
    placementsActive: 0,
    campaignsActive: 0,
    eventsTotal: 0,
    proofsVerified: 0,
    cluster: "mainnet-beta",
    storage: "postgres",
    ready: false,
  });

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const [sumRes, healthRes] = await Promise.all([
          fetch(`${API_URL}/v1/status/summary`),
          fetch(`${API_URL}/health`),
        ]);
        const sumJson = sumRes.ok ? await sumRes.json() : null;
        const healthJson = healthRes.ok ? await healthRes.json() : null;
        if (!active) return;
        const totals = sumJson?.data?.totals || {};
        setLive({
          placementsActive: Number(totals.placementsActive ?? 0),
          campaignsActive: Number(totals.campaignsActive ?? 0),
          eventsTotal: Number(totals.eventsTotal ?? totals.impressions ?? totals.events ?? 0),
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
          Storage: {live.storage} · Zero PII On-Chain
        </div>
      </div>

      <div>
        <div className="v2-eyebrow">📈 Verified Telemetry</div>
        <div style={{ fontSize: 22, fontWeight: 800, marginTop: 6, color: "#ffffff" }}>
          {live.ready && live.eventsTotal > 0 ? (
            <>
              {live.eventsTotal.toLocaleString()}{" "}
              <span style={{ fontSize: 13, fontWeight: 500, color: "#a78bfa" }}>verified events</span>
            </>
          ) : (
            <>
              Live Proofs{" "}
              <span style={{ fontSize: 13, fontWeight: 500, color: "#a78bfa" }}>RISC Zero PoI</span>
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
          <CopyBadge text={MAINNET_MARKET_ID} label="ID" />
        </div>
        <a
          href={`https://solscan.io/account/${MAINNET_MARKET_ID}`}
          target="_blank"
          rel="noopener noreferrer"
          style={{ fontSize: 11.5, color: "#a78bfa", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 4, marginTop: 4 }}
        >
          Inspect on Solscan <ExternalLink className="w-3 h-3" />
        </a>
      </div>

      <div>
        <div className="v2-eyebrow">🔀 panorama-splitter Program</div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 7 }}>
          <code className="v2-mono" style={{ fontSize: 12.5, color: "#f5efe2" }}>
            {MAINNET_SPLITTER_ID.slice(0, 8)}…{MAINNET_SPLITTER_ID.slice(-6)}
          </code>
          <CopyBadge text={MAINNET_SPLITTER_ID} label="ID" />
        </div>
        <a
          href={`https://solscan.io/account/${MAINNET_SPLITTER_ID}`}
          target="_blank"
          rel="noopener noreferrer"
          style={{ fontSize: 11.5, color: "#6ee7b7", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 4, marginTop: 4 }}
        >
          Inspect O(1) Vault <ExternalLink className="w-3 h-3" />
        </a>
      </div>
    </div>
  );
}

const PIPELINE_STAGES = [
  {
    num: "01",
    title: "🎫 Signed Ad Decision",
    badge: "GET /v1/display/ads",
    accent: "#a78bfa",
    summary:
      "Publisher slot requests an eligible campaign. market-api evaluates floor CPM, active budget, frequency caps, and allowlists, returning the winning creative plus a short-lived HMAC-signed decisionToken.",
    guarantees: [
      "Server-signed claims bind placementId, publisherId, campaignId, and creativeId",
      "Paused slots return HTTP 204 and collapse cleanly on the publisher site",
      "Dynamic frame style (clean / horizontal / vertical) & dimensions sync live",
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
    title: "👁️ Viewability & Click Gate",
    badge: "POST /ingest/impression & /click",
    accent: "#60a5fa",
    summary:
      "Hidden iframes and instant-fire pixels are rejected at the browser edge. IntersectionObserver enforces >=45% viewport visibility held for 750ms (or video playback quartiles) before redeeming the decisionToken.",
    guarantees: [
      "Single-use JTI replay protection per eventType (:impression & :click)",
      "keepalive: true click telemetry rotates to a fresh token for repeat clicks",
      "Zero cookies, zero third-party ad trackers, zero PII in telemetry context",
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
    title: "🛡️ RISC Zero zkVM Proof",
    badge: "VIEWABILITY_V1 · PLAYBACK_QUARTILES_V1",
    accent: "#34d399",
    summary:
      "Pending events are batched through Panorama's RISC Zero guest programs. The prover verifies viewability and quartile thresholds inside a zkVM and emits a cryptographic receipt anyone can audit.",
    guarantees: [
      "Deterministic guest tags for static display and creator video playback",
      "Advertisers verify delivery math without inspecting raw viewer identity",
      "Proof hash + correlation lineage persisted in PostgreSQL before payout",
    ],
    payload: `{
  "eventId": "evt_tn_imp_448a10bc",
  "status": "verified",
  "guestTag": "VIEWABILITY_V1",
  "proofHash": "0x9f3b...e24a",
  "verifier": "risc0-prover-v1"
}`,
  },
  {
    num: "04",
    title: "⚡ Solana O(1) Settlement",
    badge: "panorama-market · panorama-splitter",
    accent: "#fbbf24",
    summary:
      "Verified outcomes settle directly on Solana Mainnet-Beta. Publishers, UGC creators, co-ops, and opted-in Data Union members claim SOL or SPL USDC from constant-time u128 vaults or Merkle epoch roots.",
    guarantees: [
      "O(1) constant compute per claim regardless of pool participant count",
      "Double-hashed Merkle leaves + user signature required on withdrawal",
      "Zero-share holding buffer prevents lost funds when vaults initialize",
    ],
    payload: `{
  "cluster": "mainnet-beta",
  "program": "${MAINNET_SPLITTER_ID}",
  "instruction": "claim_epoch_merkle",
  "leafEncoding": "keccak256(keccak256(pool, epoch, wallet, lamports))",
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
    tag: "Engine 1",
    desc: "Distributes campaign payouts across approved UGC video creators weighted by verified impressions and clicks.",
    shares: [
      { label: "Top Creator (Verified Views + Clicks)", pct: 55, color: "#34d399" },
      { label: "Supporting Creators", pct: 30, color: "#a78bfa" },
      { label: "Publisher Host Surface", pct: 12, color: "#60a5fa" },
      { label: "Protocol Settlement", pct: 3, color: "#fbbf24" },
    ],
    guardrail: "Only RISC Zero / verified engagement counts; unverified bot clicks are excluded from epoch weights.",
  },
  {
    id: "comment",
    name: "💬 Comment Thread Pool",
    tag: "Engine 2",
    desc: "Rewards human curators and top commenters on CommentProtocol & TopNews threads that drive real reader dwell.",
    shares: [
      { label: "Verified Top Commenters", pct: 50, color: "#34d399" },
      { label: "Thread Author / Curator", pct: 30, color: "#a78bfa" },
      { label: "Host News Category", pct: 17, color: "#60a5fa" },
      { label: "Protocol Settlement", pct: 3, color: "#fbbf24" },
    ],
    guardrail: "Enforces verifiedHuman fail-closed flag, minUpvotes threshold, and per-wallet upvote caps.",
  },
  {
    id: "remix",
    name: "🎞️ Streamy Remix Chain",
    tag: "Engine 3",
    desc: "Splits video ad revenue automatically across the primary creator, collaborators, and verified quartile clippers on Streamy.rocks.",
    shares: [
      { label: "Primary Video Creator", pct: 52, color: "#34d399" },
      { label: "Collaborators", pct: 23, color: "#a78bfa" },
      { label: "Verified Quartile Clippers", pct: 22, color: "#60a5fa" },
      { label: "Protocol Settlement", pct: 3, color: "#fbbf24" },
    ],
    guardrail: "Weights clippers strictly by PLAYBACK_QUARTILES_V1 completion proofs across Streamy playback.",
  },
  {
    id: "coop",
    name: "📰 Publisher Co-Op Syndicate",
    tag: "Engine 4",
    desc: "Lets independent newsletters, blogs, and news sites pool inventory into one unified buy and split SOL/USDC automatically.",
    shares: [
      { label: "Member Publishers (Pro-Rata Views)", pct: 87, color: "#34d399" },
      { label: "Syndicate Operator", pct: 10, color: "#a78bfa" },
      { label: "Protocol Settlement", pct: 3, color: "#fbbf24" },
    ],
    guardrail: "Placement ownership checks prevent hijacking; zero-share holding buffer protects early deposits.",
  },
  {
    id: "data-union",
    name: "🔐 Zero-PII Data Union",
    tag: "Engine 5",
    desc: "Opt-in viewers pool anonymized cohort signals and claim campaign revenue shares via double-hashed Merkle epoch roots.",
    shares: [
      { label: "Opt-In Union Members (Sybil-Capped)", pct: 75, color: "#34d399" },
      { label: "Union Steward / Schema Maintainer", pct: 20, color: "#a78bfa" },
      { label: "Protocol Settlement", pct: 5, color: "#fbbf24" },
    ],
    guardrail: "Per-wallet Sybil cap + bounded valueScore + BigInt floor micro-units guarantee exact lamport conservation.",
  },
  {
    id: "infra",
    name: "⚙️ Prover & Optimizer Pool",
    tag: "Engine 6",
    desc: "Compensates RISC Zero proof-workers and yield-routing optimizer agents per verified epoch.",
    shares: [
      { label: "RISC Zero Proof Workers", pct: 60, color: "#34d399" },
      { label: "Yield Optimizer Agents", pct: 35, color: "#a78bfa" },
      { label: "Reserve", pct: 5, color: "#fbbf24" },
    ],
    guardrail: "Anchored to settled proof receipts with immutable EpochClaimReceipt PDA replay guards.",
  },
  {
    id: "referral",
    name: "🤝 Referral Bounties",
    tag: "Engine 7",
    desc: "Automated on-chain referral attribution for agencies and partners onboarding new publishers or brands.",
    shares: [
      { label: "Publisher / Creator Base", pct: 75, color: "#34d399" },
      { label: "Active Referrer (25% Hard Cap)", pct: 22, color: "#fbbf24" },
      { label: "Protocol Settlement", pct: 3, color: "#a78bfa" },
    ],
    guardrail: "Excludes expired referrals automatically and enforces a protocol-level 25% hard cap.",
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
              {current.tag} · O(1) u128 Solana Splitter Vault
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
                {s.pct}% <span style={{ fontSize: 11.5, fontWeight: 500, color: "var(--v2-text-dim)" }}>({s.pct * 100} bps)</span>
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
