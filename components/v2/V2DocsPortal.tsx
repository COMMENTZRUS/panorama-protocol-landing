"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Cpu,
  ExternalLink,
  KeyRound,
  Layers,
  Lock,
  Play,
  Search,
  ShieldCheck,
  Split,
  Terminal,
} from "lucide-react";
import { useClipboardCopy } from "@/lib/saasApi";

const API_URL = "https://panorama-market-api-production.up.railway.app";

const CONTRACTS = [
  {
    name: "panorama-market",
    role: "On-chain deployments, offers, grants & renewals",
    mainnet: "ANaRsxFPsw6CSfsHw9iAb9qa85fCswDwy2gntK5qEpzA",
    devnet: "6NSU4y7nZggS6xSj9k6ChFgyU2DyTBZpVCq74wjg2hKY",
  },
  {
    name: "panorama-splitter",
    role: "O(1) u128 SOL/USDC split vaults & Merkle epoch claims",
    mainnet: "BraVN2Vj4poPhZubdhdfdh9WykVZKuwXz4pHFboAjkXZ",
    devnet: "E9q52F6RRPGMb4yatWW1AzyNEiMuB9FhMpDcWvwrQuJf",
  },
];

const SIDEBAR_GROUPS = [
  {
    heading: "🚀 Fundamentals",
    items: [
      { id: "quickstart", label: "⚡ Quickstart (2 min)" },
      { id: "architecture", label: "🏗️ System Architecture" },
      { id: "contracts", label: "☀️ Solana Program IDs" },
    ],
  },
  {
    heading: "🧩 Integration Guides",
    items: [
      { id: "embed-sdk", label: "🎞️ 1-Line Embed SDK" },
      { id: "siws-auth", label: "🔑 SIWS Wallet Auth" },
      { id: "poi-zkvm", label: "🛡️ Proof of Impression (zkVM)" },
      { id: "splitter", label: "🔀 O(1) Revenue Splitter" },
      { id: "agents", label: "🤖 AI Agents, MCP & x402" },
    ],
  },
  {
    heading: "📡 API & Security",
    items: [
      { id: "api-playground", label: "🧪 Live API Playground" },
      { id: "api-reference", label: "📖 REST API Reference" },
      { id: "security", label: "✅ Security & Audit Status" },
    ],
  },
];

const PLAYGROUND_PRESETS = [
  {
    id: "health",
    label: "GET /health",
    desc: "Verify live Solana cluster, storage backend (Postgres), and program readiness.",
    path: "/health",
  },
  {
    id: "status",
    label: "GET /v1/status/summary",
    desc: "Live protocol pipeline counters (impressions, clicks, proofs, settlements).",
    path: "/v1/status/summary",
  },
  {
    id: "decision",
    label: "GET /v1/display/ads (TopNews Reel)",
    desc: "Request a real signed decisionToken + live placement config for TopNews's 1200×198 slot.",
    path: "/v1/display/ads?placementId=pub_topnews-network_102437-1200x198-2da7&publisherId=pub_topnews-network_102437",
  },
  {
    id: "placements",
    label: "GET /v1/self-serve/placements",
    desc: "List all active open publisher ad spaces with custom W×H dimensions & floor CPMs.",
    path: "/v1/self-serve/placements",
  },
  {
    id: "splits",
    label: "GET /v1/splits",
    desc: "Inspect active Solana split pools across UGC, Publisher Co-Op, and Data Union engines.",
    path: "/v1/splits",
  },
  {
    id: "rfv",
    label: "GET /v1/rfv/requests",
    desc: "List open brand Request-for-Video (RFV) briefs for UGC creators.",
    path: "/v1/rfv/requests",
  },
  {
    id: "agent-card",
    label: "GET /.well-known/agent.json",
    desc: "Inspect Panorama's machine-readable A2A Agent Card, MCP tools, and x402 endpoints.",
    path: "/.well-known/agent.json",
  },
  {
    id: "agent-models",
    label: "GET /v1/agents/models",
    desc: "List supported BYO LLM providers (Claude, OpenAI, Gemini, Grok, OpenRouter, Custom) and Panorama Quant.",
    path: "/v1/agents/models",
  },
  {
    id: "bounties",
    label: "GET /v1/bounties",
    desc: "List live fixed-price Click Bounties (X verified clicks for Y USDC) with anti-bot stats & leaderboards.",
    path: "/v1/bounties",
  },
  {
    id: "data-unions",
    label: "GET /v1/x402/data-unions",
    desc: "List zero-PII FTDP Data Union feeds licensed per query via HTTP 402 (96.5% Publishers / 3.5% Protocol).",
    path: "/v1/x402/data-unions",
  },
  {
    id: "mcp-discover",
    label: "GET /mcp",
    desc: "Inspect Panorama's hosted Streamable-HTTP MCP server manifest (15 tools, 3 resources).",
    path: "/mcp",
  },
  {
    id: "agent-ad",
    label: "GET /v1/agent-ads/decision",
    desc: "Fetch a native zero-PII JSON sponsored card for AI assistants, chatbots, and MCP tools.",
    path: "/v1/agent-ads/decision?surface=docs-playground&topic=crypto",
  },
];

const API_ENDPOINTS = [
  { method: "GET", path: "/health", category: "Status", auth: "Public", desc: "Cluster readiness, active Postgres storage, program IDs, and selfServe status." },
  { method: "GET", path: "/openapi.json", category: "Status", auth: "Public", desc: "Machine-readable OpenAPI 3 specification for agents and SDK generation." },
  { method: "GET", path: "/v1/status/summary", category: "Status", auth: "Public", desc: "Sanitized network counters (impressions, clicks, proofs, settlements)." },
  { method: "POST", path: "/market_public/accounts/nonce", category: "Auth", auth: "Public", desc: "Issue a 5-minute single-use SIWS challenge bound to a Base58 Solana wallet." },
  { method: "POST", path: "/market_public/accounts/verify", category: "Auth", auth: "Ed25519", desc: "Verify Ed25519 signature and return a role-scoped bearer JWT." },
  { method: "GET / PUT", path: "/v1/account/profile", category: "Auth", auth: "Owner/JWT", desc: "Read or update Publisher, Advertiser, or Creator profile & Solana payout wallet." },
  { method: "GET", path: "/v1/display/ads", category: "Delivery", auth: "Public", desc: "Run live auction (floor CPM, budget, caps) and return creative, placement config & signed decisionToken. Returns 204 when paused." },
  { method: "POST", path: "/ingest/impression", category: "Delivery", auth: "decisionToken", desc: "Record viewability-gated impression (>=45% / 750ms) with single-use :impression JTI protection." },
  { method: "POST", path: "/ingest/click", category: "Delivery", auth: "decisionToken", desc: "Record verified click (keepalive: true) with single-use :click JTI protection and safe clickUrl validation." },
  { method: "GET / POST", path: "/v1/publishers/spaces", category: "Publishers", auth: "Owner/JWT", desc: "List publisher-owned slots with real effectiveCpm & revenue, or create custom W×H spaces with Clean/Horizontal/Vertical reel." },
  { method: "PATCH / DELETE", path: "/v1/publishers/spaces/:placementId", category: "Publishers", auth: "Owner", desc: "Resize W×H, switch filmReel style, adjust floor CPM, pause/resume (live 204), or delete slot." },
  { method: "GET", path: "/v1/self-serve/placements", category: "Publishers", auth: "Public", desc: "Discover active open publisher ad spaces and dimensions available for bidding." },
  { method: "GET / POST", path: "/v1/advertiser/campaigns", category: "Advertisers", auth: "Owner/JWT", desc: "List advertiser campaigns + CTR or launch a campaign with magic-byte-verified PNG/JPEG/WebP/GIF banner." },
  { method: "PATCH / DELETE", path: "/v1/advertiser/campaigns/:lineItemId", category: "Advertisers", auth: "Owner", desc: "Update CPM bid, budget, pause/resume, or remove campaign & orphaned creative." },
  { method: "POST", path: "/v1/self-serve/ads", category: "Advertisers", auth: "SIWS JWT", desc: "Atomic wallet-authenticated ad launcher targeting '*' or a specific self-serve placement." },
  { method: "GET / POST", path: "/v1/rfv/requests", category: "UGC RFV", auth: "Public/Owner", desc: "List open creator Request-for-Video briefs or publish a paid brand brief with USDC bounty & revShareBps." },
  { method: "GET", path: "/v1/rfv/submissions", category: "UGC RFV", auth: "Creator/Brand", desc: "List UGC video submissions scoped to a creator account or brand RFV owner." },
  { method: "POST", path: "/v1/rfv/requests/:id/submissions", category: "UGC RFV", auth: "Creator", desc: "Submit UGC video deliverables and pitch notes to an open brand RFV brief." },
  { method: "PATCH", path: "/v1/rfv/submissions/:id", category: "UGC RFV", auth: "RFV Owner", desc: "Brand RFV owner approves, requests revision on, or rejects a UGC video submission." },
  { method: "DELETE", path: "/v1/rfv/submissions/:id", category: "UGC RFV", auth: "Creator", desc: "Creator withdraws an unapproved UGC video submission." },
  { method: "GET", path: "/.well-known/agent.json", category: "Agents", auth: "Public", desc: "Machine-readable A2A Agent Card with Remote MCP URL, SDKs, AGENT_CITATION_V1, x402, KYA & A2A endpoints." },
  { method: "GET / POST", path: "/mcp", category: "Remote MCP", auth: "Public / Agent Key", desc: "Hosted Streamable-HTTP JSON-RPC 2.0 MCP server (15 tools, 3 resources) — zero local server install required." },
  { method: "GET / POST", path: "/v1/bounties", category: "Click Bounties", auth: "Public / Owner", desc: "List open Click Bounties (X verified clicks for Y USDC) or create a new fixed-budget Click Bounty." },
  { method: "PATCH", path: "/v1/bounties/:id", category: "Click Bounties", auth: "Owner", desc: "Pause, resume, or complete a brand-owned Click Bounty campaign." },
  { method: "POST", path: "/v1/bounties/:id/join", category: "Click Bounties", auth: "Public / Agent", desc: "Claim a tracked Click Bounty link solo (96.5% payout) or as a Creator + AI Agent Team Split totaling 9650 bps." },
  { method: "GET", path: "/v1/bounties/r/:linkCode", category: "Click Bounties", auth: "Public", desc: "Verified redirect tracker with bot UA shield, zero-PII 24h salted visitor deduplication, burst cap, and auto-completion at targetClicks." },
  { method: "POST", path: "/v1/x402/bounties/fund", category: "Click Bounties", auth: "HTTP 402 / USDC", desc: "Autonomous agent Click Bounty funding via HTTP 402 Solana USDC transfer + SPL Memo." },
  { method: "GET", path: "/v1/agents/models", category: "Agents", auth: "Public", desc: "List supported built-in Quant & BYO LLM providers (Claude, OpenAI, Gemini, Grok, OpenRouter, Custom) and role templates." },
  { method: "GET / PUT", path: "/v1/agents/tenant-guardrails", category: "Safety", auth: "Owner/JWT", desc: "Read or update hard 24h USDC spend ceilings across all agents for an owner." },
  { method: "GET", path: "/v1/agents/ledger", category: "Safety", auth: "Owner/JWT", desc: "Unified chronological Live Agent Spend Ledger combining autonomous actions, x402 receipts, CPA payouts & kill-switch events." },
  { method: "POST", path: "/v1/agents/kill-switch", category: "Safety", auth: "Owner/JWT", desc: "1-click Global Emergency Kill Switch — immediately pauses or resumes all autonomous agents across API, MCP & Railway worker." },
  { method: "GET", path: "/v1/kya/:actorId", category: "KYA Trust", auth: "Public", desc: "Zero-PII Know-Your-Agent (KYA) cryptographic trust score (0–100), tier & fast-lane privileges." },
  { method: "GET / POST", path: "/v1/agents", category: "Agents", auth: "Owner/JWT", desc: "List or deploy a role-scoped optimization agent with hard CPM/spend mandate guardrails and AES-256-GCM or ephemeral keys." },
  { method: "PATCH / DELETE", path: "/v1/agents/:id", category: "Agents", auth: "Owner/JWT", desc: "Toggle kill-switch, switch Co-Pilot/Autopilot mode, update guardrails, or delete an agent and revoke its keys." },
  { method: "POST", path: "/v1/agents/:id/run", category: "Agents", auth: "Owner/JWT", desc: "Trigger an optimization run on verified RISC Zero telemetry (proposes in Co-Pilot or executes within guardrails in Autopilot)." },
  { method: "GET", path: "/v1/agents/:id/runs", category: "Agents", auth: "Owner/JWT", desc: "Inspect recent optimization runs, guardrail evaluations, and proposed/executed actions for an agent." },
  { method: "POST", path: "/v1/agents/runs/:runId/actions/:actionId/:verb", category: "Agents", auth: "Owner/JWT", desc: "Approve, reject, or rollback (1-click Undo) a proposed or executed agent optimization action." },
  { method: "POST", path: "/v1/agents/:id/keys", category: "Agents", auth: "Owner/JWT", desc: "Mint scoped pan_agt_... API keys for Hosted Remote MCP (/mcp) or local MCP clients." },
  { method: "DELETE", path: "/v1/agents/:id/keys/:keyId", category: "Agents", auth: "Owner/JWT", desc: "Revoke a scoped pan_agt_... agent API key by keyId." },
  { method: "POST", path: "/v1/agents/:id/webhooks", category: "Agents", auth: "Owner/JWT", desc: "Register an HMAC-SHA256 signed outbound agent webhook." },
  { method: "DELETE", path: "/v1/agents/:id/webhooks/:webhookId", category: "Agents", auth: "Owner/JWT", desc: "Remove a registered outbound agent webhook by webhookId." },
  { method: "GET", path: "/v1/agents/key/whoami", category: "Agents", auth: "Agent Key", desc: "Verify a scoped pan_agt_... key and inspect its role, scopes, and protocol guardrails." },
  { method: "GET", path: "/v1/agents/tools/telemetry", category: "Agents", auth: "Agent Key", desc: "Fetch RISC Zero verified campaign, placement, and RFV telemetry for MCP / external agents." },
  { method: "POST", path: "/v1/agents/tools/execute", category: "Agents", auth: "Agent Key", desc: "Execute a guardrailed MCP optimization tool action (bids, floors, status, film-reel, RFV briefs)." },
  { method: "GET", path: "/v1/agent-ads/decision", category: "Agent Ads", auth: "Public", desc: "Fetch a labeled zero-PII JSON sponsored recommendation card and single-use HMAC decisionToken for AI apps." },
  { method: "POST", path: "/v1/agent-ads/citation-proof", category: "Agent Ads", auth: "decisionToken / Auth", desc: "Queue a zero-PII SHA-256 AGENT_CITATION_V1 proof receipt (pending -> RISC Zero verified) proving a sponsored card rendered in an AI response." },
  { method: "POST", path: "/v1/agent-ads/events", category: "Agent Ads", auth: "decisionToken", desc: "Report verified sponsored impression or click delivery from an AI assistant or MCP surface." },
  { method: "POST", path: "/v1/x402/impressions/buy", category: "x402", auth: "HTTP 402 / USDC", desc: "Autonomous impression micro-buying: returns HTTP 402 + X-Payment-Requirements, launches campaign on Solana USDC settlement." },
  { method: "POST", path: "/v1/x402/rfv/fund", category: "x402", auth: "HTTP 402 / USDC", desc: "Autonomous Creator RFV funding: returns HTTP 402 instructions and publishes a funded brief on Solana USDC settlement." },
  { method: "GET", path: "/v1/x402/data-unions", category: "FTDP x402", auth: "Public", desc: "List zero-PII FTDP Data Union feeds licensed per query (96.5% Publishers / 3.5% Protocol)." },
  { method: "POST", path: "/v1/x402/data-unions/:id/signals", category: "FTDP x402", auth: "Consent Gated", desc: "Automatic zero-PII signal bridge called by panorama-display-loader.js when FTDP consent is ON (fail-closed on PII)." },
  { method: "GET", path: "/v1/x402/data-unions/:id/query", category: "FTDP x402", auth: "HTTP 402 / USDC", desc: "Pay-per-query ($0.01–$0.05 USDC, incl. du_ai_training_verified & ftdp-panorama-behavioral-ad-union) zero-PII Data Union trends backed by FTDP_CONSENT_V1 receipts (96.5% to contributors)." },
  { method: "POST / GET", path: "/v1/cpa/campaigns", category: "CPA Outcomes", auth: "Owner/JWT", desc: "Launch or list Pay-Per-Outcome (CPA) smart escrow campaigns with 4-way Publisher/Creator/Data Union/Protocol splits." },
  { method: "POST", path: "/v1/cpa/conversions", category: "CPA Outcomes", auth: "HMAC / Solana Tx", desc: "Submit verified conversion proof to atomically release CPA payout splits with replay protection." },
  { method: "POST", path: "/v1/campaigns/:id/bandit/self-heal", category: "Bandit AI", auth: "Owner/JWT", desc: "Run Thompson Sampling creative evaluation + fatigue detection to promote winners, pause losers, and draft refresh RFVs." },
  { method: "POST", path: "/v1/creator/agent-twin/scan", category: "Creator Twins", auth: "Owner/JWT", desc: "Scan open brand RFVs by niche & min bounty, drafting tailored pitches and AI storyboard prompts for 1-click submission." },
  { method: "GET / POST", path: "/v1/a2a/rfps", category: "A2A Deal Room", auth: "Public / Owner", desc: "Broadcast structured Agent-to-Agent campaign RFPs, collect Publisher/Creator quotes, and clear into Solana Split Vaults." },
  { method: "GET", path: "/v1/creator/gen/providers", category: "Creator AI", auth: "Public", desc: "List supported BYO generative image & video providers (OpenAI, Google Imagen/Veo, fal.ai, Runway, Replicate, Luma, Stability, xAI, Custom)." },
  { method: "GET / POST", path: "/v1/creator/gen/connections", category: "Creator AI", auth: "Owner/JWT", desc: "List or save creator generative AI provider connections (AES-256-GCM encrypted or ephemeral per-run keys)." },
  { method: "PATCH / DELETE", path: "/v1/creator/gen/connections/:id", category: "Creator AI", auth: "Owner/JWT", desc: "Update default models/keys or disconnect a saved generative AI model connection." },
  { method: "POST", path: "/v1/creator/gen/generate", category: "Creator AI", auth: "Owner/JWT", desc: "Generate an AI image or async video clip (text-to-video or image-to-video) linked to an optional RFV brief." },
  { method: "GET", path: "/v1/creator/gen/generations", category: "Creator AI", auth: "Owner/JWT", desc: "List creator AI media gallery outputs." },
  { method: "DELETE", path: "/v1/creator/gen/generations/:id", category: "Creator AI", auth: "Owner/JWT", desc: "Delete a generated creator AI media asset by id." },
  { method: "POST", path: "/v1/creator/gen/generations/:id/poll", category: "Creator AI", auth: "Owner/JWT", desc: "Poll an async video rendering job until completion and persist the resulting creative asset." },
  { method: "GET / POST", path: "/v1/splits", category: "Splits", auth: "Public/SIWS", desc: "List Solana split pools or deploy a new pool across the 7 supported revenue split engines." },
  { method: "POST", path: "/v1/splits/:id/compute-epoch", category: "Splits", auth: "Pool Owner", desc: "Compute verifiable Merkle epoch weights (BigInt micro-units, Sybil caps) for on-chain claiming." },
  { method: "GET", path: "/proof/status/:eventId", category: "Proofs", auth: "Service/Read", desc: "Inspect RISC Zero proof status (pending/verified) and receipt hash for an event." },
  { method: "GET", path: "/lineage/:eventId", category: "Proofs", auth: "Service/Read", desc: "Inspect complete end-to-end correlation lineage: event → zk proof → Solana settlement intent." },
];

const AUDIT_CHECKS = [
  { id: "Finding #1 & #2", scope: "EVM Config & Escrow", status: "Verified", detail: "Rejects duplicate deployment bindings, requires current-deployment admin approval for key moves, enforces registered beneficiary & balance-delta fee-on-transfer checks." },
  { id: "Finding #5", scope: "Zero-Share Pool Safety", status: "Verified", detail: "Funds arriving when a split pool has zero shares are held in a dedicated buffer and released pro rata without loss." },
  { id: "Finding #6", scope: "Market Recipient Checks", status: "Verified", detail: "Enforces caller membership in recipient deployment and reverts on conflicting active grants." },
  { id: "Finding #7 & #8", scope: "panorama-market (Solana)", status: "Verified", detail: "Explicit deployment owner with transfer_deployment_owner & set_deployment_active; grant renewals validate exact market & offer ownership." },
  { id: "Merkle & Claims", scope: "panorama-splitter (Solana)", status: "Verified", detail: "Double-hashed Merkle leaves, claimant signature required on withdrawal, and EpochClaimReceipt PDA discriminator/length anti-griefing checks." },
  { id: "API & Embed", scope: "market-api & Loader", status: "Verified", detail: "206+ automated API, SDK, MCP, smart-contract & frontend security regression tests: zero innerHTML, pinned asset origins, Privy ES256 JWKS auth, single-use JTI tokens, magic-byte upload checks." },
];

function CopyBtn({ text, label }: { text: string; label?: string }) {
  const { isCopied, copy } = useClipboardCopy(1800);
  const copied = isCopied("btn");
  return (
    <button
      type="button"
      onClick={() => void copy(text, "btn")}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 5,
        borderRadius: 7,
        border: "1px solid rgba(167,139,250,0.28)",
        background: copied ? "rgba(16,185,129,0.18)" : "rgba(255,255,255,0.04)",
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

function CodeTabs({
  tabs,
}: {
  tabs: { id: string; label: string; filename: string; code: string }[];
}) {
  const [activeId, setActiveId] = useState(tabs[0].id);
  const current = tabs.find((t) => t.id === activeId) || tabs[0];
  return (
    <div className="v2-code-frame">
      <div className="v2-code-header" style={{ flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveId(t.id)}
              style={{
                borderRadius: 7,
                padding: "4px 10px",
                fontSize: 12,
                fontWeight: 600,
                border: t.id === activeId ? "1px solid rgba(167,139,250,0.45)" : "1px solid transparent",
                background: t.id === activeId ? "rgba(139,92,246,0.22)" : "transparent",
                color: t.id === activeId ? "#ffffff" : "#9c90bf",
                cursor: "pointer",
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span className="v2-mono" style={{ fontSize: 11, color: "var(--v2-text-dim)" }}>{current.filename}</span>
          <CopyBtn text={current.code} />
        </div>
      </div>
      <pre className="v2-code-pre">{current.code}</pre>
    </div>
  );
}

function MethodPill({ method }: { method: string }) {
  const m = method.toUpperCase();
  const color = m.startsWith("GET")
    ? { bg: "rgba(52, 211, 153, 0.14)", border: "rgba(52, 211, 153, 0.35)", text: "#6ee7b7" }
    : m.startsWith("POST")
      ? { bg: "rgba(96, 165, 250, 0.14)", border: "rgba(96, 165, 250, 0.35)", text: "#93c5fd" }
      : m.startsWith("PATCH") || m.startsWith("PUT")
        ? { bg: "rgba(251, 191, 36, 0.14)", border: "rgba(251, 191, 36, 0.35)", text: "#fde68a" }
        : { bg: "rgba(248, 113, 113, 0.14)", border: "rgba(248, 113, 113, 0.35)", text: "#fca5a5" };

  return (
    <span
      className="v2-mono"
      style={{
        display: "inline-block",
        borderRadius: 6,
        padding: "3px 7px",
        fontSize: 11,
        fontWeight: 700,
        background: color.bg,
        border: `1px solid ${color.border}`,
        color: color.text,
        whiteSpace: "nowrap",
      }}
    >
      {method}
    </span>
  );
}

export function V2DocsPortal() {
  const [navSearch, setNavSearch] = useState("");
  const [apiCat, setApiCat] = useState("All");
  const [apiSearch, setApiSearch] = useState("");

  // Live API Playground state
  const [presetId, setPresetId] = useState(PLAYGROUND_PRESETS[2].id);
  const [pgLoading, setPgLoading] = useState(false);
  const [pgResult, setPgResult] = useState<{ status: number; ms: number; body: string } | null>(null);
  const [pgError, setPgError] = useState<string | null>(null);

  const selectedPreset = PLAYGROUND_PRESETS.find((p) => p.id === presetId) || PLAYGROUND_PRESETS[0];

  const runLiveRequest = async () => {
    setPgLoading(true);
    setPgError(null);
    const start = performance.now();
    try {
      const res = await fetch(`${API_URL}${selectedPreset.path}`);
      const elapsed = Math.round(performance.now() - start);
      const text = await res.text();
      let formatted = text;
      try {
        formatted = JSON.stringify(JSON.parse(text), null, 2);
      } catch {
        /* keep raw text */
      }
      setPgResult({ status: res.status, ms: elapsed, body: formatted });
    } catch (err) {
      setPgError(err instanceof Error ? err.message : String(err));
    } finally {
      setPgLoading(false);
    }
  };

  const categories = useMemo(() => ["All", ...Array.from(new Set(API_ENDPOINTS.map((e) => e.category)))], []);

  const filteredEndpoints = useMemo(() => {
    const q = apiSearch.trim().toLowerCase();
    return API_ENDPOINTS.filter((e) => {
      if (apiCat !== "All" && e.category !== apiCat) return false;
      if (!q) return true;
      return (
        e.path.toLowerCase().includes(q) ||
        e.method.toLowerCase().includes(q) ||
        e.desc.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q)
      );
    });
  }, [apiCat, apiSearch]);

  const filteredSidebar = useMemo(() => {
    const q = navSearch.trim().toLowerCase();
    if (!q) return SIDEBAR_GROUPS;
    return SIDEBAR_GROUPS.map((g) => ({
      ...g,
      items: g.items.filter((i) => i.label.toLowerCase().includes(q) || i.id.includes(q)),
    })).filter((g) => g.items.length > 0);
  }, [navSearch]);

  return (
    <div className="v2-container" style={{ paddingTop: 40 }}>
      <div className="v2-docs-layout">
        {/* LEFT STICKY SIDEBAR */}
        <aside className="v2-docs-sidebar" aria-label="Documentation navigation">
          <div style={{ display: "grid", gap: 18 }}>
            <div style={{ position: "relative" }}>
              <Search
                className="w-4 h-4"
                style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "#8c81ad" }}
              />
              <input
                type="search"
                value={navSearch}
                onChange={(e) => setNavSearch(e.target.value)}
                placeholder="Filter docs sections…"
                style={{
                  width: "100%",
                  borderRadius: 10,
                  border: "1px solid rgba(243,235,221,0.14)",
                  background: "rgba(14,7,41,0.85)",
                  color: "#ffffff",
                  padding: "9px 12px 9px 34px",
                  fontSize: 13,
                  outline: "none",
                }}
              />
            </div>

            {filteredSidebar.map((group) => (
              <div key={group.heading} style={{ display: "grid", gap: 6 }}>
                <div className="v2-eyebrow" style={{ fontSize: 10.5, paddingLeft: 8, color: "#8c81ad" }}>
                  {group.heading}
                </div>
                {group.items.map((item) => (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    className="v2-nav-link"
                    style={{ fontSize: 13.5, padding: "6px 10px" }}
                  >
                    {item.label}
                  </a>
                ))}
              </div>
            ))}

            <div
              className="v2-card"
              style={{ padding: 14, display: "grid", gap: 8, borderColor: "rgba(52,211,153,0.28)" }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 12, fontWeight: 700, color: "#6ee7b7" }}>
                <span className="v2-live-dot" /> Mainnet-Beta Ready
              </div>
              <div className="v2-mono" style={{ fontSize: 11, color: "var(--v2-text-dim)", wordBreak: "break-all" }}>
                {API_URL.replace("https://", "")}
              </div>
              <a
                href={`${API_URL}/openapi.json`}
                target="_blank"
                rel="noopener noreferrer"
                style={{ fontSize: 12, color: "#a78bfa", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 4, fontWeight: 600 }}
              >
                OpenAPI 3 Spec <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </aside>

        {/* CENTER CONTENT */}
        <div style={{ display: "grid", gap: 56, minWidth: 0 }}>
          {/* DOCS HEADER */}
          <section id="quickstart" className="v2-docs-section" style={{ display: "grid", gap: 18 }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              <span className="v2-pill v2-pill--emerald">
                <BookOpen className="w-3.5 h-3.5" /> Developer Documentation
              </span>
              <span className="v2-pill">Solana Mainnet-Beta</span>
              <span className="v2-pill v2-pill--amber">OpenAPI 3 · Anchor · RISC Zero</span>
            </div>

            <h1 style={{ fontSize: "clamp(2rem, 4vw, 3.1rem)", fontWeight: 800, letterSpacing: "-0.03em", lineHeight: 1.08 }}>
              Build on Panorama Protocol
            </h1>

            <p style={{ margin: 0, fontSize: 16, lineHeight: 1.65, color: "var(--v2-text-muted)" }}>
              Everything you need to embed verifiable ad slots, authenticate wallets via Sign-In With Solana (SIWS),
              verify RISC Zero Proof-of-Impression receipts, and route automated SOL/USDC revenue splits on Solana Mainnet.
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
              {[
                { title: "1. Publishers", desc: "Add 1 script tag, choose Clean / Horizontal / Vertical film reel, and earn verified CPM.", href: "#embed-sdk", accent: "#34d399" },
                { title: "2. Advertisers & Agents", desc: "Query open placements, bid via REST or SIWS JWT, and audit zkVM delivery proofs.", href: "#api-playground", accent: "#60a5fa" },
                { title: "3. Solana Builders", desc: "Integrate panorama-market & panorama-splitter PDAs for O(1) payouts and Data Unions.", href: "#contracts", accent: "#a78bfa" },
              ].map((c) => (
                <a
                  key={c.title}
                  href={c.href}
                  className="v2-card v2-card--interactive"
                  style={{ padding: 16, textDecoration: "none", display: "grid", gap: 6 }}
                >
                  <div style={{ fontSize: 14, fontWeight: 700, color: c.accent }}>{c.title}</div>
                  <div style={{ fontSize: 12.5, lineHeight: 1.5, color: "var(--v2-text-muted)" }}>{c.desc}</div>
                </a>
              ))}
            </div>

            <CodeTabs
              tabs={[
                {
                  id: "html",
                  label: "1-Line HTML Embed",
                  filename: "publisher-slot.html",
                  code: `<div id="panorama-slot-main"></div>
<script>
  window.__PANORAMA_AD__ = {
    apiUrl: "${API_URL}",
    assetOrigin: "https://panoramaprotocol.com",
    publisherId: "pub_your-site",
    placementId: "pub_your-site-728x90-hero",
    mountId: "panorama-slot-main",
    width: 728,
    height: 90,
    filmReel: "horizontal" // "none" | "horizontal" | "vertical"
  };
</script>
<script async src="https://panoramaprotocol.com/embed/panorama-display-loader.js"></script>`,
                },
                {
                  id: "react",
                  label: "React / Next.js",
                  filename: "PanoramaSlot.tsx",
                  code: `// Fetch live decision + track viewability & keepalive clicks
const res = await fetch(
  \`${API_URL}/v1/display/ads?placementId=\${placementId}&publisherId=\${publisherId}\`
);
if (res.status === 204) return null; // Slot paused or below floor CPM

const { data } = await res.json();
// data.decisionToken authorizes 1 /ingest/impression AND 1 /ingest/click
// data.placement returns live { width, height, filmReel, floorOverride }`,
                },
                {
                  id: "curl",
                  label: "cURL Quick Check",
                  filename: "quickstart.sh",
                  code: `# Verify live Mainnet market-api health
curl -s "${API_URL}/health" | jq .

# Fetch active open ad spaces across all publishers
curl -s "${API_URL}/v1/self-serve/placements" | jq '.data[:3]'`,
                },
              ]}
            />
          </section>

          {/* ARCHITECTURE DIAGRAM */}
          <section id="architecture" className="v2-docs-section" style={{ display: "grid", gap: 16 }}>
            <div className="v2-eyebrow">Architecture</div>
            <h2 style={{ fontSize: 26, fontWeight: 800 }}>End-to-End Protocol Data Flow</h2>
            <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.65, color: "var(--v2-text-muted)" }}>
              Panorama separates untrusted browser telemetry from on-chain settlement using server-signed{" "}
              <code className="v2-mono" style={{ color: "#e5dcff" }}>decisionToken</code> claims, viewability dwell gates,
              RISC Zero zkVM guest proofs, and constant-time Solana settlement vaults.
            </p>

            <div className="v2-card" style={{ padding: 20, overflowX: "auto" }}>
              <svg viewBox="0 0 880 210" width="100%" style={{ minWidth: 640, display: "block" }} role="img" aria-label="Panorama Protocol Architecture Diagram">
                <defs>
                  <linearGradient id="archBox" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#1b1046" />
                    <stop offset="100%" stopColor="#0d0628" />
                  </linearGradient>
                  <marker id="arrowViolet" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#a78bfa" />
                  </marker>
                  <marker id="arrowMint" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#34d399" />
                  </marker>
                </defs>

                {/* Box 1: Publisher Browser */}
                <rect x="10" y="34" width="180" height="132" rx="14" fill="url(#archBox)" stroke="#a78bfa" strokeOpacity="0.55" />
                <text x="26" y="60" fill="#a78bfa" fontSize="10" fontFamily="monospace" fontWeight="700">01 · EDGE CLIENT</text>
                <text x="26" y="83" fill="#ffffff" fontSize="14" fontWeight="700">Publisher Surface</text>
                <text x="26" y="106" fill="#b8aed0" fontSize="11">TopNews / 1-Line Embed</text>
                <text x="26" y="124" fill="#b8aed0" fontSize="11">IO &gt;=45% · 750ms dwell</text>
                <text x="26" y="142" fill="#6ee7b7" fontSize="11">keepalive /ingest/click</text>

                {/* Arrow 1 -> 2 */}
                <line x1="190" y1="100" x2="232" y2="100" stroke="#a78bfa" strokeWidth="2" markerEnd="url(#arrowViolet)" />

                {/* Box 2: market-api */}
                <rect x="236" y="34" width="192" height="132" rx="14" fill="url(#archBox)" stroke="#60a5fa" strokeOpacity="0.55" />
                <text x="252" y="60" fill="#60a5fa" fontSize="10" fontFamily="monospace" fontWeight="700">02 · AD SERVER &amp; API</text>
                <text x="252" y="83" fill="#ffffff" fontSize="14" fontWeight="700">panorama-market-api</text>
                <text x="252" y="106" fill="#b8aed0" fontSize="11">Auction + Floor CPM</text>
                <text x="252" y="124" fill="#b8aed0" fontSize="11">Signed JTI decisionToken</text>
                <text x="252" y="142" fill="#93c5fd" fontSize="11">Neon Postgres + SIWS JWT</text>

                {/* Arrow 2 -> 3 */}
                <line x1="428" y1="100" x2="470" y2="100" stroke="#34d399" strokeWidth="2" markerEnd="url(#arrowMint)" />

                {/* Box 3: RISC Zero Prover */}
                <rect x="474" y="34" width="180" height="132" rx="14" fill="url(#archBox)" stroke="#34d399" strokeOpacity="0.65" />
                <text x="490" y="60" fill="#34d399" fontSize="10" fontFamily="monospace" fontWeight="700">03 · ZK VERIFIER</text>
                <text x="490" y="83" fill="#ffffff" fontSize="14" fontWeight="700">RISC Zero zkVM</text>
                <text x="490" y="106" fill="#b8aed0" fontSize="11">VIEWABILITY_V1</text>
                <text x="490" y="124" fill="#b8aed0" fontSize="11">PLAYBACK_QUARTILES_V1</text>
                <text x="490" y="142" fill="#6ee7b7" fontSize="11">Zero PII Receipt Hash</text>

                {/* Arrow 3 -> 4 */}
                <line x1="654" y1="100" x2="696" y2="100" stroke="#34d399" strokeWidth="2" markerEnd="url(#arrowMint)" />

                {/* Box 4: Solana Mainnet */}
                <rect x="700" y="34" width="170" height="132" rx="14" fill="url(#archBox)" stroke="#fbbf24" strokeOpacity="0.65" />
                <text x="716" y="60" fill="#fbbf24" fontSize="10" fontFamily="monospace" fontWeight="700">04 · SETTLEMENT</text>
                <text x="716" y="83" fill="#ffffff" fontSize="14" fontWeight="700">Solana Mainnet</text>
                <text x="716" y="106" fill="#b8aed0" fontSize="11">panorama-market</text>
                <text x="716" y="124" fill="#b8aed0" fontSize="11">panorama-splitter O(1)</text>
                <text x="716" y="142" fill="#fde68a" fontSize="11">SOL / USDC Claims</text>
              </svg>
            </div>
          </section>

          {/* SOLANA CONTRACTS */}
          <section id="contracts" className="v2-docs-section" style={{ display: "grid", gap: 16 }}>
            <div className="v2-eyebrow" style={{ color: "#6ee7b7" }}>On-Chain Deployment Registry</div>
            <h2 style={{ fontSize: 26, fontWeight: 800 }}>Solana Mainnet &amp; Devnet Program Addresses</h2>
            <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.65, color: "var(--v2-text-muted)" }}>
              All production traffic settles on <strong>Solana Mainnet-Beta</strong>. Devnet addresses are provided for
              staging and automated Anchor integration tests.
            </p>

            <div style={{ display: "grid", gap: 14 }}>
              {CONTRACTS.map((c) => (
                <div key={c.name} className="v2-card" style={{ padding: 20, display: "grid", gap: 14 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                    <div>
                      <code className="v2-mono" style={{ fontSize: 16, fontWeight: 800, color: "#ffffff" }}>{c.name}</code>
                      <div style={{ fontSize: 13, color: "var(--v2-text-muted)", marginTop: 2 }}>{c.role}</div>
                    </div>
                    <span className="v2-pill v2-pill--emerald">Anchor · Rust</span>
                  </div>

                  <div style={{ display: "grid", gap: 8 }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        flexWrap: "wrap",
                        gap: 8,
                        padding: "10px 12px",
                        borderRadius: 10,
                        background: "rgba(16,185,129,0.08)",
                        border: "1px solid rgba(52,211,153,0.24)",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                        <span className="v2-mono" style={{ fontSize: 11, fontWeight: 700, color: "#6ee7b7" }}>MAINNET-BETA</span>
                        <code className="v2-mono" style={{ fontSize: 12.5, color: "#ffffff", wordBreak: "break-all" }}>{c.mainnet}</code>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <CopyBtn text={c.mainnet} />
                        <a
                          href={`https://solscan.io/account/${c.mainnet}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ color: "#6ee7b7", fontSize: 12, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 4, fontWeight: 600 }}
                        >
                          Solscan <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        flexWrap: "wrap",
                        gap: 8,
                        padding: "10px 12px",
                        borderRadius: 10,
                        background: "rgba(255,255,255,0.025)",
                        border: "1px solid rgba(255,255,255,0.08)",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                        <span className="v2-mono" style={{ fontSize: 11, fontWeight: 700, color: "#a78bfa" }}>DEVNET</span>
                        <code className="v2-mono" style={{ fontSize: 12.5, color: "#dcd4f4", wordBreak: "break-all" }}>{c.devnet}</code>
                      </div>
                      <CopyBtn text={c.devnet} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 1-LINE EMBED SDK */}
          <section id="embed-sdk" className="v2-docs-section" style={{ display: "grid", gap: 16 }}>
            <div className="v2-eyebrow">Publisher Integration</div>
            <h2 style={{ fontSize: 26, fontWeight: 800 }}>1-Line Embed SDK &amp; Live Dashboard Controls</h2>
            <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.65, color: "var(--v2-text-muted)" }}>
              The Panorama display loader (<code className="v2-mono" style={{ color: "#e5dcff" }}>panorama-display-loader.js</code>)
              uses zero <code className="v2-mono">innerHTML</code>, pins creative asset origins, sets{" "}
              <code className="v2-mono">referrerpolicy=&quot;no-referrer&quot;</code>, tracks clicks with{" "}
              <code className="v2-mono">keepalive: true</code>, and syncs live slot dimensions, frame style, and pause status
              directly from your Publisher Dashboard without re-pasting HTML.
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
              {[
                { title: "Dynamic Frame Styles", desc: "Switch between Clean (none), Horizontal Film Reel, or Vertical Film Reel in your Publisher Studio." },
                { title: "Live Pause Collapse", desc: "Pausing a slot makes /v1/display/ads return HTTP 204 — the loader immediately hides the slot with zero layout gap." },
                { title: "CSP Allowlist", desc: "If your site sets Content-Security-Policy, add panorama-market-api-production.up.railway.app to connect-src." },
              ].map((x) => (
                <div key={x.title} className="v2-card" style={{ padding: 16 }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: "#ffffff", marginBottom: 5 }}>{x.title}</div>
                  <div style={{ fontSize: 13, lineHeight: 1.55, color: "var(--v2-text-muted)" }}>{x.desc}</div>
                </div>
              ))}
            </div>
          </section>

          {/* SIWS AUTH */}
          <section id="siws-auth" className="v2-docs-section" style={{ display: "grid", gap: 16 }}>
            <div className="v2-eyebrow">Authentication</div>
            <h2 style={{ fontSize: 26, fontWeight: 800 }}>Sign-In With Solana (SIWS) Wallet Auth</h2>
            <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.65, color: "var(--v2-text-muted)" }}>
              Browser studios authenticate via Privy Email + Embedded/External Solana Wallets using automatic Privy ES256
              JWKS JWT verification (<code>Authorization: Bearer &lt;privy_jwt&gt;</code>), while programmatic scripts,
              MCP clients (<code>pan_agt_...</code>), and wallet-native apps authenticate directly using Ed25519 SIWS signatures.
            </p>

            <CodeTabs
              tabs={[
                {
                  id: "ts",
                  label: "TypeScript (Ed25519 SIWS)",
                  filename: "siws-login.ts",
                  code: `import bs58 from "bs58";

// 1. Request single-use 5-minute nonce bound to Base58 Solana public key (JSON:API envelope)
const nonceRes = await fetch("${API_URL}/market_public/accounts/nonce", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    data: {
      type: "market_accounts",
      attributes: { account_address: wallet.publicKey.toBase58() },
    },
  }),
});
const { data: { attributes: nonceAttrs } } = await nonceRes.json();
const nonce = nonceAttrs.nonce;
const message = nonceAttrs.message || \`Sign in to Panorama Protocol\\nWallet: \${wallet.publicKey.toBase58()}\\nNonce: \${nonce}\`;

// 2. Sign message with Phantom / Solflare / Keypair Ed25519
const sigBytes = await wallet.signMessage(new TextEncoder().encode(message));

// 3. Exchange signature for scoped bearer JWT
const verifyRes = await fetch("${API_URL}/market_public/accounts/verify", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    data: {
      type: "market_accounts",
      attributes: {
        account_address: wallet.publicKey.toBase58(),
        message,
        signature: bs58.encode(sigBytes),
        requested_role: "self_serve",
      },
    },
  }),
});
const { data: { attributes: { access_token } } } = await verifyRes.json();`,
                },
              ]}
            />
          </section>

          {/* PROOF OF IMPRESSION */}
          <section id="poi-zkvm" className="v2-docs-section" style={{ display: "grid", gap: 16 }}>
            <div className="v2-eyebrow" style={{ color: "#6ee7b7" }}>Verifiable Compute</div>
            <h2 style={{ fontSize: 26, fontWeight: 800 }}>Proof-of-Impression (RISC Zero zkVM)</h2>
            <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.65, color: "var(--v2-text-muted)" }}>
              Each ad decision issues a short-lived HMAC-signed <code className="v2-mono" style={{ color: "#e5dcff" }}>decisionToken</code>{" "}
              carrying a unique <code className="v2-mono">jti</code>. One token permits at most one{" "}
              <code className="v2-mono">:impression</code> and one <code className="v2-mono">:click</code> redemption — preventing
              replay inflation before events enter the RISC Zero prover queue.
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12 }}>
              <div className="v2-card" style={{ padding: 18 }}>
                <div className="v2-mono" style={{ fontSize: 12, fontWeight: 700, color: "#6ee7b7" }}>VIEWABILITY_V1</div>
                <p style={{ margin: "6px 0 0", fontSize: 13.5, lineHeight: 1.55, color: "var(--v2-text-muted)" }}>
                  Static &amp; dynamic display surfaces. Verifies intersection ratio &gt;=45% held for &gt;=750ms dwell before approving settlement eligibility.
                </p>
              </div>
              <div className="v2-card" style={{ padding: 18 }}>
                <div className="v2-mono" style={{ fontSize: 12, fontWeight: 700, color: "#a78bfa" }}>PLAYBACK_QUARTILES_V1</div>
                <p style={{ margin: "6px 0 0", fontSize: 13.5, lineHeight: 1.55, color: "var(--v2-text-muted)" }}>
                  Creator video surfaces (Streamy.rocks, RateMy.video). Verifies authentic video quartile milestones for creator &amp; clipper attribution.
                </p>
              </div>
              <div className="v2-card" style={{ padding: 18 }}>
                <div className="v2-mono" style={{ fontSize: 12, fontWeight: 700, color: "#60a5fa" }}>AGENT_CITATION_V1</div>
                <p style={{ margin: "6px 0 0", fontSize: 13.5, lineHeight: 1.55, color: "var(--v2-text-muted)" }}>
                  AI chat, search, and MCP assistant surfaces. Commits a zero-PII SHA-256 citation receipt proving a labeled sponsor card rendered without ever sending user prompts.
                </p>
              </div>
            </div>
          </section>

          {/* O(1) SPLITTER */}
          <section id="splitter" className="v2-docs-section" style={{ display: "grid", gap: 16 }}>
            <div className="v2-eyebrow">Solana Smart Contracts</div>
            <h2 style={{ fontSize: 26, fontWeight: 800 }}>O(1) Revenue Splitter &amp; Merkle Epoch Claims</h2>
            <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.65, color: "var(--v2-text-muted)" }}>
              <code className="v2-mono" style={{ color: "#6ee7b7" }}>panorama-splitter</code> supports both continuous
              scaled-accumulator u128 vaults (constant O(1) claim cost regardless of member count) and double-hashed Merkle
              epoch claims for dynamic contributor pools (UGC, Comment Threads, Streamy Remixes, and Zero-PII Data Unions).
            </p>
            <CodeTabs
              tabs={[
                {
                  id: "epoch",
                  label: "Compute Merkle Epoch",
                  filename: "compute-epoch.sh",
                  code: `# Compute deterministic BigInt micro-unit weights & Merkle root for an epoch
curl -X POST "${API_URL}/v1/splits/<poolId>/compute-epoch" \\
  -H "Authorization: Bearer <POOL_OWNER_SIWS_JWT>" \\
  -H "Content-Type: application/json" \\
  -d '{
    "epochIndex": 1,
    "poolPda": "<SPLITTER_POOL_PDA>",
    "totalLamports": "5000000000",
    "dryRun": false
  }'`,
                },
                {
                  id: "leaf",
                  label: "Double-Hashed Leaf Spec",
                  filename: "merkle-leaf.rs",
                  code: `// Audit-hardened double-hashed Merkle leaf prevents second-preimage attacks
// Claimant MUST sign the claim transaction; EpochClaimReceipt PDA prevents replay
let inner = keccak::hashv(&[
    pool.key().as_ref(),
    &epoch_id.to_le_bytes(),
    claimant.key().as_ref(),
    &amount_lamports.to_le_bytes(),
]);
let leaf = keccak::hash(inner.as_ref());`,
                },
              ]}
            />
          </section>

          {/* LIVE INTERACTIVE API PLAYGROUND */}
          <section id="api-playground" className="v2-docs-section" style={{ display: "grid", gap: 16 }}>
            <div className="v2-eyebrow" style={{ color: "#6ee7b7" }}>Interactive Sandbox</div>
            <h2 style={{ fontSize: 26, fontWeight: 800 }}>Live Production API Playground</h2>
            <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.65, color: "var(--v2-text-muted)" }}>
              Execute real read requests directly against <code className="v2-mono" style={{ color: "#e5dcff" }}>{API_URL}</code>{" "}
              and inspect the live JSON responses and latency.
            </p>

            <div className="v2-card" style={{ padding: 20, display: "grid", gap: 14 }}>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {PLAYGROUND_PRESETS.map((p) => {
                  const active = p.id === presetId;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setPresetId(p.id);
                        setPgResult(null);
                        setPgError(null);
                      }}
                      className="v2-mono"
                      style={{
                        borderRadius: 8,
                        padding: "6px 11px",
                        fontSize: 11.5,
                        fontWeight: 700,
                        border: active ? "1px solid #34d399" : "1px solid rgba(255,255,255,0.12)",
                        background: active ? "rgba(16,185,129,0.18)" : "rgba(7,3,24,0.7)",
                        color: active ? "#86efac" : "#c8bee2",
                        cursor: "pointer",
                      }}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 10,
                  padding: "10px 14px",
                  borderRadius: 10,
                  background: "#08041c",
                  border: "1px solid rgba(167,139,250,0.22)",
                }}
              >
                <div style={{ display: "grid", gap: 2, minWidth: 0 }}>
                  <code className="v2-mono" style={{ fontSize: 12, color: "#e5dcff", wordBreak: "break-all" }}>
                    GET {API_URL}{selectedPreset.path}
                  </code>
                  <span style={{ fontSize: 12, color: "var(--v2-text-dim)" }}>{selectedPreset.desc}</span>
                </div>
                <button
                  type="button"
                  onClick={() => void runLiveRequest()}
                  disabled={pgLoading}
                  className="v2-btn-emerald"
                  style={{ padding: "8px 15px", fontSize: 13, flexShrink: 0 }}
                >
                  <Play className="w-3.5 h-3.5" />
                  {pgLoading ? "Sending…" : "Send Live Request"}
                </button>
              </div>

              {pgError ? (
                <div style={{ color: "#fca5a5", fontSize: 13 }}>Request failed: {pgError}</div>
              ) : null}

              {pgResult ? (
                <div className="v2-code-frame">
                  <div className="v2-code-header">
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span
                        className="v2-mono"
                        style={{
                          fontSize: 11.5,
                          fontWeight: 700,
                          color: pgResult.status >= 200 && pgResult.status < 300 ? "#6ee7b7" : "#fbbf24",
                        }}
                      >
                        HTTP {pgResult.status}
                      </span>
                      <span className="v2-mono" style={{ fontSize: 11.5, color: "var(--v2-text-dim)" }}>
                        {pgResult.ms} ms
                      </span>
                    </div>
                    <CopyBtn text={pgResult.body} label="Copy JSON" />
                  </div>
                  <pre className="v2-code-pre" style={{ maxHeight: 360 }}>{pgResult.body}</pre>
                </div>
              ) : null}
            </div>
          </section>

          {/* FULL REST API REFERENCE */}
          <span id="api" />
          <section id="api-reference" className="v2-docs-section" style={{ display: "grid", gap: 16 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
              <div>
                <div className="v2-eyebrow">HTTP Reference · OpenAPI 3.1 (60 Paths)</div>
                <h2 style={{ fontSize: 26, fontWeight: 800, marginTop: 4 }}>Complete REST API Reference ({API_ENDPOINTS.length} Endpoints)</h2>
              </div>
              <a
                href={`${API_URL}/openapi.json`}
                target="_blank"
                rel="noopener noreferrer"
                className="v2-btn-secondary"
                style={{ padding: "7px 13px", fontSize: 12.5 }}
              >
                Open Raw OpenAPI JSON <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setApiCat(cat)}
                    style={{
                      borderRadius: 999,
                      padding: "5px 12px",
                      fontSize: 12,
                      fontWeight: 600,
                      border: apiCat === cat ? "1px solid #a78bfa" : "1px solid rgba(255,255,255,0.12)",
                      background: apiCat === cat ? "rgba(139,92,246,0.22)" : "transparent",
                      color: apiCat === cat ? "#ffffff" : "#b8aed0",
                      cursor: "pointer",
                    }}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <input
                type="search"
                value={apiSearch}
                onChange={(e) => setApiSearch(e.target.value)}
                placeholder="Search endpoints…"
                style={{
                  borderRadius: 9,
                  border: "1px solid rgba(243,235,221,0.14)",
                  background: "rgba(14,7,41,0.85)",
                  color: "#ffffff",
                  padding: "7px 12px",
                  fontSize: 12.5,
                  minWidth: 200,
                }}
              />
            </div>

            <div className="v2-table-wrap">
              <table className="v2-table">
                <thead>
                  <tr>
                    <th>Method</th>
                    <th>Endpoint</th>
                    <th>Auth</th>
                    <th>Behavior</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredEndpoints.map((ep) => (
                    <tr key={`${ep.method}-${ep.path}`}>
                      <td><MethodPill method={ep.method} /></td>
                      <td>
                        <code className="v2-mono" style={{ fontSize: 12, color: "#ffffff" }}>{ep.path}</code>
                      </td>
                      <td>
                        <span className="v2-mono" style={{ fontSize: 11, color: "#a78bfa" }}>{ep.auth}</span>
                      </td>
                      <td style={{ color: "var(--v2-text-muted)", fontSize: 13 }}>{ep.desc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* AI AGENTS, MCP & X402 AGENTIC AD COMMERCE */}
          <section id="agents" className="v2-docs-section" style={{ display: "grid", gap: 16 }}>
            <div className="v2-eyebrow" style={{ color: "#c084fc" }}>🤖 Agentic Ad Commerce</div>
            <h2 style={{ fontSize: 26, fontWeight: 800 }}>AI Agents, MCP Server, Native Agent Ads &amp; x402</h2>
            <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.65, color: "var(--v2-text-muted)" }}>
              Panorama is built from the ground up for autonomous ad commerce. Advertisers, publishers, and creators can
              deploy built-in or Bring-Your-Own-Model agents (Claude, OpenAI, Gemini, Grok, OpenRouter, or custom
              endpoints) directly inside <Link href="/saas" style={{ color: "#a78bfa" }}>/saas</Link> with hard
              protocol-enforced CPM/spend guardrails, connect external agents via our official{" "}
              <code className="v2-mono" style={{ color: "#6ee7b7" }}>@panorama-protocol/mcp-server</code>, monetize AI
              apps with zero-PII native ads, or transact autonomously via HTTP <code className="v2-mono">402</code>{" "}
              (<code className="v2-mono">x402</code>) Solana USDC micro-buying.
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 12 }}>
              {[
                {
                  title: "🔍 Machine Discovery",
                  desc: "Serve /.well-known/agent.json (A2A Agent Card) and /llms.txt so autonomous buying agents discover inventory and Solana programs instantly.",
                },
                {
                  title: "🔑 Scoped Keys & Mandates",
                  desc: "Mint pan_agt_... keys scoped to read:analytics, write:bids, write:status, write:floors, or write:rfv — clamped to hard CPM & spend caps.",
                },
                {
                  title: "💬 Native Agent-Surface Ads",
                  desc: "AI assistants call GET /v1/agent-ads/decision for labeled sponsored: true JSON cards and redeem HMAC tokens via POST /v1/agent-ads/events.",
                },
                {
                  title: "💸 x402 Solana USDC",
                  desc: "POST /v1/x402/impressions/buy and /v1/x402/rfv/fund return HTTP 402 payment instructions and settle live campaigns on signed Solana USDC transfer.",
                },
              ].map((card) => (
                <div key={card.title} className="v2-card" style={{ padding: 16 }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: "#ffffff", marginBottom: 5 }}>{card.title}</div>
                  <div style={{ fontSize: 13, lineHeight: 1.55, color: "var(--v2-text-muted)" }}>{card.desc}</div>
                </div>
              ))}
            </div>

            <CodeTabs
              tabs={[
                {
                  id: "mcp",
                  label: "Hosted Remote MCP (/mcp)",
                  filename: "mcp_client_config.json",
                  code: `{
  "mcpServers": {
    "panorama-protocol-remote": {
      "url": "${API_URL}/mcp",
      "headers": {
        "Authorization": "Bearer pan_agt_YOUR_SCOPED_KEY"
      }
    }
  }
}`,
                },
                {
                  id: "x402-client",
                  label: "10-Line x402 Auto-Pay SDK",
                  filename: "x402-agent-buy.ts",
                  code: `import { createX402Fetch, createSolanaWeb3Signer } from "@panorama-protocol/x402-client";
import * as web3 from "@solana/web3.js";

const x402Fetch = createX402Fetch({
  signer: createSolanaWeb3Signer({ web3, connection, keypair }),
  maxUsdcPerRequest: 10, // hard safety cap per call
});

// Automatically catches HTTP 402 -> signs Solana USDC + SPL Memo -> retries
const feed = await x402Fetch("${API_URL}/v1/x402/data-unions/du_topnews_crypto_pulse/query").then((r) => r.json());`,
                },
                {
                  id: "agent-ad",
                  label: "AI Sponsor + AGENT_CITATION_V1",
                  filename: "ai-sponsor-widget.tsx",
                  code: `import { PanoramaAgentSponsor } from "@/components/v2/PanoramaAgentSponsor";

// Renders a labeled zero-PII sponsored card and commits a SHA-256 AGENT_CITATION_V1
// proof receipt without ever sending the user's prompt:
export function ChatAnswerFooter() {
  return <PanoramaAgentSponsor surface="my-ai-assistant" topic="solana" variant="card" />;
}`,
                },
                {
                  id: "click-bounties",
                  label: "Click Bounties (Creator + Agent Split)",
                  filename: "click-bounty-team.ts",
                  code: `// 1. Brand posts a Click Bounty (500 verified clicks for $250 USDC = $0.50/click)
const bounty = await fetch("${API_URL}/v1/bounties", {
  method: "POST",
  headers: {
    "content-type": "application/json",
    "authorization": "Bearer <PRIVY_OR_SIWS_JWT>",
    "x-panorama-owner-key": "<OWNER_WALLET_OR_KEY>"
  },
  body: JSON.stringify({
    brandName: "Acme DeFi",
    title: "Drive 500 verified clicks to Acme Launch",
    targetUrl: "https://acme.example/launch",
    targetClicks: 500,
    totalBountyUsdc: 250,
    botShieldMode: "strict"
  })
}).then((r) => r.json());

// 2. Creator + AI Agent claim a tracked link with automatic 60/40 team split (96.5% net / 3.5% protocol)
const link = await fetch(\`${API_URL}/v1/bounties/\${bounty.data.id}/join\`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({
    handle: "@maya_ugc",
    role: "creator",
    teamMembers: [
      { handle: "@maya_ugc", role: "creator", shareBps: 5790 },
      { handle: "agent_promo_bot", role: "agent", shareBps: 3860 }
    ]
  })
}).then((r) => r.json());
console.log("Share this verified link:", link.data.trackingUrl);`,
                },
                {
                  id: "ftdp-single-snippet",
                  label: "1-Snippet Ads + FTDP Data Union",
                  filename: "publisher-embed.html",
                  code: `<!-- One single snippet powers BOTH RISC Zero verified ads AND FTDP Data Union 96.5% earnings -->
<div id="panorama-slot-hero"></div>
<script>
  window.__PANORAMA_AD__ = {
    apiUrl: "${API_URL}",
    publisherId: "pub_yoursite",
    placementId: "slot_hero",
    mountId: "panorama-slot-hero",
    filmReel: "horizontal",
    ftdpEnabled: true,
    ftdpUnionId: "du_topnews_crypto_pulse",
    ftdpCategory: "crypto"
  };
</script>
<script async src="https://panoramaprotocol.com/embed/panorama-display-loader.js"></script>`,
                },
              ]}
            />
          </section>

          {/* SECURITY & AUDIT */}
          <section id="security" className="v2-docs-section" style={{ display: "grid", gap: 16 }}>
            <div className="v2-eyebrow" style={{ color: "#6ee7b7" }}>Audits &amp; Hardening</div>
            <h2 style={{ fontSize: 26, fontWeight: 800 }}>Security Architecture &amp; Post-Audit Verification</h2>
            <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.65, color: "var(--v2-text-muted)" }}>
              All findings from the external smart contract and protocol security review were remediated, covered with
              regression tests, and verified across EVM, Solana Anchor, market-api, and the embed loader.
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 12 }}>
              {AUDIT_CHECKS.map((item) => (
                <div key={item.id} className="v2-card" style={{ padding: 18, display: "grid", gap: 8 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <span className="v2-mono" style={{ fontSize: 11.5, fontWeight: 700, color: "#a78bfa" }}>{item.id}</span>
                    <span style={{ fontSize: 11, fontWeight: 700, color: "#6ee7b7", display: "inline-flex", alignItems: "center", gap: 4 }}>
                      <CheckCircle2 className="w-3.5 h-3.5" /> {item.status}
                    </span>
                  </div>
                  <div style={{ fontSize: 14.5, fontWeight: 700, color: "#ffffff" }}>{item.scope}</div>
                  <p style={{ margin: 0, fontSize: 13, lineHeight: 1.55, color: "var(--v2-text-muted)" }}>{item.detail}</p>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* RIGHT STICKY TOC */}
        <aside className="v2-docs-toc" aria-label="On this page">
          <div style={{ display: "grid", gap: 14 }}>
            <div className="v2-eyebrow" style={{ color: "#f5efe2" }}>On This Page</div>
            <div style={{ display: "grid", gap: 6, borderLeft: "1px solid rgba(255,255,255,0.1)", paddingLeft: 12 }}>
              {SIDEBAR_GROUPS.flatMap((g) => g.items).map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  style={{ fontSize: 12.5, color: "var(--v2-text-dim)", textDecoration: "none", lineHeight: 1.5 }}
                >
                  {item.label}
                </a>
              ))}
            </div>

            <div className="v2-card" style={{ padding: 14, display: "grid", gap: 10 }}>
              <div style={{ fontSize: 12.5, fontWeight: 700, color: "#ffffff" }}>Launch a Workspace</div>
              <p style={{ margin: 0, fontSize: 12, color: "var(--v2-text-muted)", lineHeight: 1.5 }}>
                Skip manual API calls — manage ad spaces, campaigns, and Creator RFVs visually.
              </p>
              <Link href="/saas/signup" className="v2-btn-primary" style={{ padding: "8px 12px", fontSize: 12.5 }}>
                Start Today <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

export { Code2, Cpu, KeyRound, Layers, Lock, ShieldCheck, Split, Terminal };
