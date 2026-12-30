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
    role: "On-chain deployments, offers, grants, settlements & AgentBudgetEscrow",
    mainnet: "ANaRsxFPsw6CSfsHw9iAb9qa85fCswDwy2gntK5qEpzA",
    devnet: "6NSU4y7nZggS6xSj9k6ChFgyU2DyTBZpVCq74wjg2hKY",
  },
  {
    name: "panorama-splitter",
    role: "O(1) u128 SOL/USDC split vaults & SHA-256 Merkle epoch claims",
    mainnet: "BraVN2Vj4poPhZubdhdfdh9WykVZKuwXz4pHFboAjkXZ",
    devnet: "E9q52F6RRPGMb4yatWW1AzyNEiMuB9FhMpDcWvwrQuJf",
  },
  {
    name: "comment-protocol",
    role: "Permissionless on-chain comment threads & community reward pools",
    mainnet: "3ft8KQ6hA98SdfH3j8RDVpfpFCHpzoZn4zsVRUzVaPdY",
    devnet: "6T9t151KH4VKSVhPkmDmPp8vbqBe7Wyd8YEXnNkFZXGA",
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
      { id: "ftdp-data-unions", label: "🔐 FTDP & 4 Data Unions" },
      { id: "siws-auth", label: "🔑 Auth (Privy / SIWS / Keys)" },
      { id: "poi-zkvm", label: "🛡️ Proof of Impression (zkVM)" },
      { id: "audit-receipts", label: "🧾 Daily Audit Receipts" },
      { id: "splitter", label: "🔀 O(1) Revenue Splitter" },
      { id: "click-bounties", label: "🎯 Click Bounties" },
      { id: "creator-gen-ai", label: "🎬 Creator Gen-AI Studio" },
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
    label: "GET /v1/display/ads (Demo Display Slot)",
    desc: "Request a real signed decisionToken + matching Ostium/TopNews 300×250 demo creative and placement config.",
    path: "/v1/display/ads?placementId=demo-page-crypto-display-ostium&publisherId=pub_panorama_marketing_demo",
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
    desc: "List all 4 canonical zero-PII FTDP v3.6.0 Data Union feeds licensed per query via HTTP 402 ($0.15–$0.50 USDC/query; 96.5% verified participating websites & publishers / 3.5% Fair Trade Data Foundation; zero direct consumer USDC payout).",
    path: "/v1/x402/data-unions",
  },
  {
    id: "audit-receipts",
    label: "GET /v1/audit/receipts",
    desc: "List sanitized daily RFC-6962 campaign audit receipts (returns empty list when unauthenticated; never exposes spend salts).",
    path: "/v1/audit/receipts",
  },
  {
    id: "mcp-discover",
    label: "GET /mcp",
    desc: "Inspect Panorama's hosted Streamable-HTTP MCP server manifest (16 tools, 3 resources).",
    path: "/mcp",
  },
  {
    id: "agent-ad",
    label: "GET /v1/agent-ads/decision",
    desc: "Fetch a native zero-PII JSON sponsored card for AI assistants, chatbots, and MCP tools.",
    path: "/v1/agent-ads/decision?surface=docs-playground&topic=crypto",
  },
  {
    id: "creator-gen-providers",
    label: "GET /v1/creator/gen/providers",
    desc: "List all 9 supported BYO generative image & video providers for Creator Studio.",
    path: "/v1/creator/gen/providers",
  },
  {
    id: "a2a-rfps",
    label: "GET /v1/a2a/rfps",
    desc: "Browse open Agent-to-Agent (A2A) campaign RFPs in the automated Deal Room.",
    path: "/v1/a2a/rfps",
  },
  {
    id: "ftdp-compliance",
    label: "GET /v1/x402/ftdp/compliance",
    desc: "Combined 30s-cached FTDP v3.6.0 ZK proof, network health, Solana L1 revocation & Post-SSL manifest status.",
    path: "/v1/x402/ftdp/compliance",
  },
  {
    id: "ftdp-legal-text",
    label: "GET /v1/x402/ftdp/legal-text",
    desc: "Fetch dynamic regional legal consent wording (2026-04-v1; GDPR, CCPA, TCPA, EU AI Act, Global).",
    path: "/v1/x402/ftdp/legal-text?jurisdiction=AUTO",
  },
  {
    id: "ftdp-retargeting-config",
    label: "GET /v1/x402/ftdp/retargeting/config",
    desc: "Inspect FTDP zero-cookie retargeting Ed25519 catalog public key and k >= 20 privacy thresholds.",
    path: "/v1/x402/ftdp/retargeting/config",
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
  { method: "GET", path: "/v1/display/analytics", category: "Delivery", auth: "Public", desc: "Display rollup with impressions, clicks, CTR, proof coverage, campaignRollup, and timeseries." },
  { method: "GET", path: "/v1/display/events", category: "Delivery", auth: "Public", desc: "Cursor-paginated display event explorer filtered by placementId, campaignId, or date window." },
  { method: "POST", path: "/ingestion/events", category: "Delivery", auth: "HMAC-SHA256", desc: "Server-to-server PoI event ingestion signed with x-panorama-signature (5m past / 60s future timestamp window)." },
  { method: "GET", path: "/v1/health/security", category: "Status", auth: "Service / Op", desc: "Service/operator-authenticated security posture diagnostics (auth verification, storage mode, production guards)." },
  { method: "GET / POST", path: "/v1/publishers/spaces", category: "Publishers", auth: "Owner/JWT", desc: "List publisher-owned slots with real effectiveCpm & revenue, or create custom W×H spaces with Clean/Horizontal/Vertical reel." },
  { method: "PATCH / DELETE", path: "/v1/publishers/spaces/:placementId", category: "Publishers", auth: "Owner", desc: "Resize W×H, switch filmReel style, adjust floor CPM, pause/resume (live 204), or delete slot." },
  { method: "GET", path: "/v1/self-serve/placements", category: "Publishers", auth: "Public", desc: "Discover active open publisher ad spaces and dimensions available for bidding." },
  { method: "GET / POST", path: "/v1/advertiser/campaigns", category: "Advertisers", auth: "Owner/JWT", desc: "List advertiser campaigns + CTR or launch a campaign with magic-byte-verified PNG/JPEG/WebP/GIF banner." },
  { method: "PATCH / DELETE", path: "/v1/advertiser/campaigns/:lineItemId", category: "Advertisers", auth: "Owner", desc: "Update CPM bid, budget, pause/resume, or remove campaign & orphaned creative." },
  { method: "POST", path: "/v1/self-serve/ads", category: "Advertisers", auth: "SIWS JWT", desc: "Atomic wallet-authenticated ad launcher targeting '*' or a specific self-serve placement." },
  { method: "GET / POST", path: "/v1/rfv/requests", category: "UGC RFV", auth: "Public/Owner", desc: "List open creator Request-for-Video briefs or publish a paid brand brief with USDC bounty & revShareBps." },
  { method: "PATCH / DELETE", path: "/v1/rfv/requests/:id", category: "UGC RFV", auth: "Owner", desc: "Update, pause, close, or delete a brand-owned Creator RFV brief." },
  { method: "GET", path: "/v1/rfv/submissions", category: "UGC RFV", auth: "Creator/Brand", desc: "List UGC video submissions scoped to a creator account or brand RFV owner." },
  { method: "POST", path: "/v1/rfv/requests/:id/submissions", category: "UGC RFV", auth: "Creator", desc: "Submit UGC video deliverables and pitch notes to an open brand RFV brief." },
  { method: "PATCH", path: "/v1/rfv/submissions/:id", category: "UGC RFV", auth: "RFV Owner", desc: "Brand RFV owner approves, requests revision on, or rejects a UGC video submission." },
  { method: "DELETE", path: "/v1/rfv/submissions/:id", category: "UGC RFV", auth: "Creator", desc: "Creator withdraws an unapproved UGC video submission." },
  { method: "GET", path: "/.well-known/agent.json", category: "Agents", auth: "Public", desc: "Machine-readable A2A Agent Card with Remote MCP URL (16 tools), SDKs, all 6 zkVM guests (incl. HUMAN_TRAFFIC_V1 & CREATOR_ATTRIBUTION_V1), x402, KYA & A2A endpoints." },
  { method: "GET / POST", path: "/mcp", category: "Remote MCP", auth: "Public / Agent Key", desc: "Hosted Streamable-HTTP JSON-RPC 2.0 MCP server (16 tools, 3 resources) — accepts Authorization: Bearer or x-panorama-agent-key." },
  { method: "GET / POST", path: "/v1/campaigns/:id/human-proofs", category: "Human Traffic", auth: "Public / Owner", desc: "Inspect or submit zero-biometric HUMAN_TRAFFIC_V1 cohort proofs (k >= 10, piiFields === 0), blocked-bot counts, spend saved & Arweave/Solscan anchors." },
  { method: "GET / POST", path: "/v1/creator-attribution/campaigns", category: "Creator Attribution", auth: "Owner/JWT", desc: "List or launch zero-PII FTDP Data Clean Room attribution campaigns with per-room hashingSalt, k >= 10 floor, and Solana MultiSplitter pool." },
  { method: "POST", path: "/v1/creator-attribution/campaigns/:id/cohorts", category: "Creator Attribution", auth: "Owner/JWT", desc: "Upload browser-salted SHA-256 subscriber or buyer cohort hashes (0 raw emails transmitted, max 2,000 rows per batch)." },
  { method: "POST", path: "/v1/creator-attribution/campaigns/:id/prove-and-allocate", category: "Creator Attribution", auth: "Owner/JWT", desc: "Run privacy-odometer clean-room lift attribution, queue a CREATOR_ATTRIBUTION_V1 RISC Zero ZK proof, and stage an exact 10000 bps Solana MultiSplitter epoch." },
  { method: "POST", path: "/v1/creator-attribution/simulate", category: "Creator Attribution", auth: "Public", desc: "Interactive 3-creator collective attribution simulator comparing legacy last-click pixel vs. fair-trade multi-touch USDC splits." },
  { method: "GET / POST", path: "/v1/bounties", category: "Click Bounties", auth: "Public / Owner", desc: "List open Click Bounties (X verified clicks for Y USDC) or create a new fixed-budget Click Bounty." },
  { method: "PATCH", path: "/v1/bounties/:id", category: "Click Bounties", auth: "Owner", desc: "Pause, resume, or complete a brand-owned Click Bounty campaign." },
  { method: "POST", path: "/v1/bounties/:id/join", category: "Click Bounties", auth: "Public / Agent", desc: "Claim a tracked Click Bounty link solo (96.5% payout) or as a Creator + AI Agent Team Split totaling 9650 bps." },
  { method: "POST", path: "/v1/bounties/:id/refund", category: "Click Bounties", auth: "Owner/JWT", desc: "Refund remainingUsdc on an expired or cancelled Click Bounty (verified owner only)." },
  { method: "GET", path: "/v1/bounties/r/:linkCode", category: "Click Bounties", auth: "Public", desc: "Verified redirect tracker with bot UA shield, zero-PII 24h salted visitor deduplication, burst cap, and auto-completion at targetClicks." },
  { method: "POST", path: "/v1/x402/bounties/fund", category: "Click Bounties", auth: "HTTP 402 / USDC", desc: "Autonomous agent Click Bounty funding via HTTP 402 Solana USDC transfer + SPL Memo." },
  { method: "GET", path: "/v1/audit/receipts", category: "Audit Receipts", auth: "Owner/JWT", desc: "List sanitized daily RFC-6962 campaign audit receipts with Arweave & Solscan links (never exposes spend salts)." },
  { method: "POST", path: "/v1/audit/receipts/generate", category: "Audit Receipts", auth: "Owner/JWT", desc: "Generate a daily zero-PII RFC-6962 receipt (default salted private spend), pin to Arweave Turbo (< 100 KB free tier) and anchor SPL Memo v2." },
  { method: "POST", path: "/v1/audit/receipts/batch-daily", category: "Audit Receipts", auth: "Service / Op", desc: "Batch-generate daily audit receipts for all campaigns with activity on epochDate (default yesterday UTC)." },
  { method: "GET", path: "/v1/audit/receipts/pending-anchor", category: "Audit Receipts", auth: "Service / Op", desc: "List audit receipts awaiting Arweave pinning or Solana SPL Memo v2 anchoring." },
  { method: "GET", path: "/v1/audit/receipts/:receiptId", category: "Audit Receipts", auth: "Public / Owner", desc: "Fetch sanitized panorama-campaign-receipt.v1 JSON document and permanent Arweave / Solscan anchor URLs." },
  { method: "GET", path: "/v1/audit/receipts/:receiptId/reveal", category: "Audit Receipts", auth: "Owner/JWT", desc: "Download full advertiser spend salt + breakdown OR single-publisher salted RFC-6962 Merkle payout proof." },
  { method: "GET", path: "/v1/audit/receipts/:receiptId/leaf-proof/:eventId", category: "Audit Receipts", auth: "Owner/JWT", desc: "Return the RFC-6962 inclusion proof for a verified impression or click event leaf." },
  { method: "POST", path: "/v1/audit/receipts/:receiptId/mark-anchored", category: "Audit Receipts", auth: "Service / Op", desc: "Record verified Arweave TX ID and/or Solana SPL Memo v2 anchor signature." },
  { method: "GET", path: "/v1/agents/models", category: "Agents", auth: "Public", desc: "List supported built-in Quant & BYO LLM providers (Claude, OpenAI, Gemini, Grok, OpenRouter, Custom) and role templates." },
  { method: "GET / PUT", path: "/v1/agents/tenant-guardrails", category: "Safety", auth: "Owner/JWT", desc: "Read or update hard 24h USDC spend ceilings across all agents for an owner." },
  { method: "GET", path: "/v1/agents/ledger", category: "Safety", auth: "Owner/JWT", desc: "Unified chronological Live Agent Spend Ledger combining autonomous actions, x402 receipts, CPA payouts & kill-switch events." },
  { method: "POST", path: "/v1/agents/kill-switch", category: "Safety", auth: "Owner/JWT", desc: "1-click Global Emergency Kill Switch — immediately pauses or resumes all autonomous agents across API, MCP & Railway worker." },
  { method: "GET", path: "/v1/kya/:actorId", category: "KYA Trust", auth: "Public", desc: "Zero-PII Know-Your-Agent (KYA) cryptographic trust score (0–100), tier & fast-lane privileges." },
  { method: "GET", path: "/v1/agents/:id/reputation", category: "KYA Trust", auth: "Public / Key", desc: "Detailed KYA reputation breakdown and verified action reliability for a specific agent." },
  { method: "GET / POST", path: "/v1/agents", category: "Agents", auth: "Owner/JWT", desc: "List or deploy a role-scoped optimization agent with hard CPM/spend mandate guardrails and AES-256-GCM or ephemeral keys." },
  { method: "PATCH / DELETE", path: "/v1/agents/:id", category: "Agents", auth: "Owner/JWT", desc: "Toggle kill-switch, switch Co-Pilot/Autopilot mode, update guardrails, or delete an agent and revoke its keys." },
  { method: "POST", path: "/v1/agents/:id/run", category: "Agents", auth: "Owner/JWT", desc: "Trigger an optimization run on verified RISC Zero telemetry (proposes in Co-Pilot or executes within guardrails in Autopilot)." },
  { method: "GET", path: "/v1/agents/:id/runs", category: "Agents", auth: "Owner/JWT", desc: "Inspect recent optimization runs, guardrail evaluations, and proposed/executed actions for an agent." },
  { method: "POST", path: "/v1/agents/runs/:runId/actions/:actionId/:verb", category: "Agents", auth: "Owner/JWT", desc: "Approve, reject, or undo an agent action (:verb = approve | reject | rollback)." },
  { method: "POST", path: "/v1/agents/:id/keys", category: "Agents", auth: "Owner/JWT", desc: "Mint scoped pan_agt_... API keys for Hosted Remote MCP (/mcp) or local MCP clients." },
  { method: "DELETE", path: "/v1/agents/:id/keys/:keyId", category: "Agents", auth: "Owner/JWT", desc: "Revoke a scoped pan_agt_... agent API key by keyId." },
  { method: "POST", path: "/v1/agents/:id/webhooks", category: "Agents", auth: "Owner/JWT", desc: "Register an HMAC-SHA256 signed outbound agent webhook." },
  { method: "DELETE", path: "/v1/agents/:id/webhooks/:webhookId", category: "Agents", auth: "Owner/JWT", desc: "Remove a registered outbound agent webhook by webhookId." },
  { method: "GET", path: "/v1/agents/key/whoami", category: "Agents", auth: "Agent Key", desc: "Verify a scoped pan_agt_... key and inspect its role, scopes, and protocol guardrails." },
  { method: "GET", path: "/v1/agents/tools/telemetry", category: "Agents", auth: "Agent Key", desc: "Fetch RISC Zero verified campaign, placement, and RFV telemetry for MCP / external agents." },
  { method: "POST", path: "/v1/agents/tools/execute", category: "Agents", auth: "Agent Key", desc: "Execute a guardrailed MCP optimization tool action (bids, floors, status, film-reel, RFV briefs)." },
  { method: "GET", path: "/v1/agent-ads/decision", category: "Agent Ads", auth: "Public", desc: "Fetch a labeled zero-PII JSON sponsored recommendation card and single-use HMAC decisionToken for AI apps." },
  { method: "POST", path: "/v1/agent-ads/citation-proof", category: "Agent Ads", auth: "decisionToken / Auth", desc: "Queue a zero-PII SHA-256 AGENT_CITATION_V1 proof receipt (pending -> RISC Zero verified) proving a sponsored card rendered in an AI response." },
  { method: "GET", path: "/v1/agent-ads/citations/:id", category: "Agent Ads", auth: "Public", desc: "Inspect an AGENT_CITATION_V1 citation proof receipt and verification status." },
  { method: "POST", path: "/v1/agent-ads/events", category: "Agent Ads", auth: "decisionToken", desc: "Report verified sponsored impression or click delivery from an AI assistant or MCP surface." },
  { method: "POST", path: "/v1/x402/impressions/buy", category: "x402", auth: "HTTP 402 / USDC", desc: "Autonomous impression micro-buying: returns HTTP 402 + X-Payment-Requirements, launches campaign on Solana USDC settlement." },
  { method: "POST", path: "/v1/x402/rfv/fund", category: "x402", auth: "HTTP 402 / USDC", desc: "Autonomous Creator RFV funding: returns HTTP 402 instructions and publishes a funded brief on Solana USDC settlement." },
  { method: "GET", path: "/v1/x402/data-unions", category: "FTDP x402", auth: "Public", desc: "List all 4 canonical zero-PII FTDP v3.6.0 Data Union feeds ($0.15–$0.50 USDC/query + 24h/30d/annual passes; 96.5% verified participating websites & publishers / 3.5% Fair Trade Data Foundation; zero direct consumer USDC payout)." },
  { method: "POST", path: "/v1/x402/data-unions/:id/signals", category: "FTDP x402", auth: "Consent Gated", desc: "Automatic zero-PII signal bridge called by panorama-display-loader.js when FTDP consent is ON (fail-closed on PII)." },
  { method: "GET", path: "/v1/x402/data-unions/:id/query", category: "FTDP x402", auth: "Keycard / x402", desc: "Accepts x-ftdp-capability VIP keycard or x-ftdp-subscription-pass ahead of HTTP 402 ($0.15–$0.50 USDC across 4 canonical unions) — 96.5% participating websites & publishers / 3.5% Fair Trade Data Foundation." },
  { method: "GET", path: "/v1/x402/ftdp/access-issuer", category: "FTDP x402", auth: "Public", desc: "60s-cached proxy returning FTDP Ed25519 capability issuer discovery (ftdp_cap_v1, ftdp-sealed-v1, zero utility tokens)." },
  { method: "GET", path: "/v1/x402/ftdp/solana-grant/:unionId/:buyerPubkey", category: "FTDP x402", auth: "Public", desc: "30s-cached proxy for Solana on-chain AccessGrant companion PDA lookups (supports ?verifyOnChain=true)." },
  { method: "GET", path: "/v1/x402/ftdp/zk-receipt/:unionId", category: "FTDP x402", auth: "Public", desc: "30s-cached proxy returning live FTDP ZK-Validium zero-PII Groth16 proof, Arweave receipt URL & Solscan timestamp." },
  { method: "GET", path: "/v1/x402/ftdp/consent-revocations", category: "FTDP x402", auth: "Public", desc: "30s-cached proxy returning active consentRevocationRoot, revokedCount & Arweave revocation log." },
  { method: "GET", path: "/v1/x402/ftdp/compliance", category: "FTDP x402", auth: "Public", desc: "Combined 30s-cached FTDP v3.6.0 ZK proof, network health, Solana L1 revocation & Post-SSL manifest metadata payload." },
  { method: "GET", path: "/v1/x402/ftdp/legal-text", category: "FTDP Post-SSL", auth: "Public", desc: "5m-cached dynamic regional legal wording proxy (2026-04-v1; GDPR, CCPA, TCPA, EU AI Act, Global; jurisdiction=AUTO)." },
  { method: "GET", path: "/v1/x402/ftdp/manifest/status", category: "FTDP Post-SSL", auth: "Public", desc: "Verify panoramaprotocol.com/.well-known/ftdp-consent.json status against FTDP's remote manifest verifier." },
  { method: "GET", path: "/v1/x402/ftdp/compliance/headers/verify", category: "FTDP Post-SSL", auth: "Public", desc: "Verify incoming Post-SSL X-FTDP-Consent-Proof / X-FTDP-Receipt / X-FTDP-Manifest headers against FTDP." },
  { method: "GET", path: "/v1/x402/ftdp/compliance/epochs/:epochId/verify", category: "FTDP Post-SSL", auth: "Public", desc: "Verify isolated compliance epoch anchor (nullable arweaveUrl/solanaExplorerUrl when anchorStatus=unconfigured + defraSyncStatus)." },
  { method: "GET", path: "/v1/x402/ftdp/compliance/revocations/:revocationProofHash/certificate", category: "FTDP Post-SSL", auth: "Public", desc: "Fetch chain-of-custody cascading deletion certificate and Panorama's local signed ackHash." },
  { method: "POST", path: "/v1/x402/ftdp/compliance/opt-ins", category: "FTDP Post-SSL", auth: "Owner/JWT", desc: "Record zero-PII subjectHash consent opt-in with jurisdiction=AUTO & versioned legal wording snapshot." },
  { method: "POST", path: "/v1/x402/ftdp/compliance/revocations", category: "FTDP Post-SSL", auth: "Owner/JWT", desc: "Record zero-PII subjectHash revocation, suppress locally, and return deletion certificate URL." },
  { method: "POST", path: "/v1/x402/ftdp/compliance/check", category: "FTDP Post-SSL", auth: "Agent/JWT", desc: "Send-Gate check blocking locally/globally revoked subjectHashes and enforcing TCPA quiet hours before email/SMS blasts." },
  { method: "POST", path: "/v1/x402/ftdp/webhooks/compliance", category: "FTDP Post-SSL", auth: "HMAC / Service", desc: "FTDP compliance.revoked sub-processor webhook: erases subjectHash locally and returns signed { ackHash }." },
  { method: "GET", path: "/v1/x402/ftdp/retargeting/config", category: "FTDP Retargeting", auth: "Public", desc: "Cached Ed25519 catalogPubkeyHex, k >= 20 privacy floor, HMAC-SHA256 nullifier config (zero cookies/pixels)." },
  { method: "GET / POST / DELETE", path: "/v1/x402/ftdp/retargeting/offers[/:offerId]", category: "FTDP Retargeting", auth: "Public / Owner", desc: "List Ed25519-verified zero-cookie offers or publish/revoke signed offers via FTDP auth." },
  { method: "GET", path: "/v1/x402/ftdp/retargeting/cohorts", category: "FTDP Retargeting", auth: "Public", desc: "List weekly rotating DP-noised k >= 20 audience intent cohorts." },
  { method: "POST", path: "/v1/x402/ftdp/retargeting/nullifiers", category: "FTDP Retargeting", auth: "Public (60/m)", desc: "Record ZK HMAC-SHA256 weekly frequency-cap nullifier (returns 429 frequency_cap_exceeded when capped)." },
  { method: "GET", path: "/v1/x402/ftdp/retargeting/offers/:offerId/metrics", category: "FTDP Retargeting", auth: "Public / Owner", desc: "Offer reach/clicks/conversions (suppressed below k = 20 for public callers)." },
  { method: "POST", path: "/v1/x402/ftdp/retargeting/lookalikes", category: "FTDP Retargeting", auth: "Owner/JWT", desc: "Clean-room lookalike cohort seed exchange (topK 1..15, rawSeedsStored: false)." },
  { method: "POST / GET", path: "/v1/x402/ftdp/retargeting/suppressions", category: "FTDP Retargeting", auth: "Owner / Public", desc: "Blind 0x<64hex> Already-Bought exclusion filter (emailsStored: false, enforced on /v1/display/ads)." },
  { method: "POST / GET", path: "/v1/x402/ftdp/retargeting/abandonments", category: "FTDP Retargeting", auth: "Public (60/m)", desc: "Cross-merchant warm category abandonment pools (strict allowlist rejecting SKUs/emails/URLs; k >= 20)." },
  { method: "GET", path: "/v1/x402/ftdp/retargeting/context-slot", category: "FTDP Retargeting", auth: "Public", desc: "First-party context-slot auction floor + verified human attention multipliers (deep 1.85x, engaged 1.35x, casual 1.0x; 9650/350 bps)." },
  { method: "GET", path: "/v1/advertiser/hierarchy", category: "Ads Manager", auth: "Owner/JWT", desc: "3-tier Campaigns -> Ad Sets -> Ads grid with period comparison, breakdowns & human-traffic metrics." },
  { method: "POST", path: "/v1/advertiser/campaigns/structured", category: "Ads Manager", auth: "Owner/JWT", desc: "Create a full 3-tier Campaign -> Ad Set -> Ad hierarchy with schedule, UTC dayparting, geo/lang/device & bid strategy." },
  { method: "POST", path: "/v1/advertiser/bulk", category: "Ads Manager", auth: "Owner/JWT", desc: "Bulk pause, resume, duplicate, or bid-adjust campaigns, ad sets, or ads." },
  { method: "PATCH", path: "/v1/advertiser/manager/{campaigns|adsets|ads}/:id", category: "Ads Manager", auth: "Owner/JWT", desc: "Inline slide-over editor supporting live updates or staged drafts (publishImmediately: false)." },
  { method: "GET / POST / DELETE", path: "/v1/advertiser/drafts[/publish|/:id]", category: "Ads Manager", auth: "Owner/JWT", desc: "Inspect, publish, or discard staged Ads Manager Pro draft edits." },
  { method: "GET / POST / DELETE", path: "/v1/advertiser/audiences[/:id]", category: "Ads Manager", auth: "Owner/JWT", desc: "Manage reusable zero-PII Saved Audiences (Data Unions, cohorts, lookalikes, abandonment pools & exclusions)." },
  { method: "GET / POST / DELETE", path: "/v1/advertiser/assets[/upload|/:id]", category: "Ads Manager", auth: "Owner/JWT", desc: "Manage Creative Asset Library items and upload magic-byte-verified PNG/JPEG/WebP/GIF/MP4/WebM files directly." },
  { method: "GET / POST / DELETE", path: "/v1/advertiser/catalogs[/:id|/sync|/generate-ads]", category: "Ads Manager", auth: "Owner/JWT", desc: "Import Shopify/WooCommerce CSV/URL product feeds and auto-generate dynamic shopping ads." },
  { method: "GET / POST / DELETE", path: "/v1/advertiser/experiments[/:id|/record]", category: "Ads Manager", auth: "Owner/JWT", desc: "Run formal 50/50 Audience/Bid split tests & holdout conversion lift studies with two-proportion Z-test p-values." },
  { method: "GET / POST / PATCH / DELETE", path: "/v1/advertiser/rules[/:id|/evaluate|/cron-tick]", category: "Ads Manager", auth: "Owner / Service", desc: "Configure and run 24/7 no-code IF/THEN automated rules with Slack/Discord/Webhook alerts." },
  { method: "GET / POST / DELETE", path: "/v1/advertiser/accounts[/:id/members|/invites]", category: "Ads Manager", auth: "Owner/JWT", desc: "Multi-account agency switcher, strict RBAC roles (admin, media_buyer, creative_editor, read_only_finance) & invite links." },
  { method: "GET", path: "/v1/advertiser/history", category: "Ads Manager", auth: "Owner/JWT", desc: "Chronological Ads Manager change log recording who modified what bid, budget, or status and when." },
  { method: "GET / POST / DELETE", path: "/v1/advertiser/reports/{views|schedules}[/:id|/send-now]", category: "Ads Manager", auth: "Owner/JWT", desc: "Save custom column/breakdown views and schedule automated weekly/monthly client reports with CSV previews." },
  { method: "GET / POST / PUT", path: "/v1/advertiser/billing/{summary|onramp-session|topup|auto-reload}", category: "Ads Manager", auth: "Owner/JWT", desc: "USDC billing summary, hosted Coinbase/Stripe Link checkout sessions (zero Stripe key needed), verified Solana deposits & auto-reload." },
  { method: "GET", path: "/v1/cpa/diagnostics", category: "CPA Outcomes", auth: "Owner/JWT", desc: "Real-time zero-PII Conversion Events Diagnostics stream (latency, HMAC signature errors, duplicate rate)." },
  { method: "POST / GET", path: "/v1/cpa/campaigns", category: "CPA Outcomes", auth: "Owner/JWT", desc: "Launch or list Pay-Per-Outcome (CPA) smart escrow campaigns with 4-way Publisher/Creator/Data Union/Protocol splits." },
  { method: "POST", path: "/v1/cpa/conversions", category: "CPA Outcomes", auth: "HMAC / Solana Tx", desc: "Submit verified conversion proof to atomically release CPA payout splits with replay protection." },
  { method: "GET", path: "/v1/cpa/payouts", category: "CPA Outcomes", auth: "Owner/JWT", desc: "List settled CPA outcome payouts and 4-way split breakdowns." },
  { method: "POST", path: "/v1/campaigns/:id/bandit/variants", category: "Bandit AI", auth: "Owner/JWT", desc: "Register creative variants for Thompson Sampling A/B optimization on a campaign." },
  { method: "POST", path: "/v1/campaigns/:id/bandit/select", category: "Bandit AI", auth: "Owner/JWT", desc: "Select the highest-probability creative variant via Thompson Sampling." },
  { method: "POST", path: "/v1/campaigns/:id/bandit/self-heal", category: "Bandit AI", auth: "Owner/JWT", desc: "Run creative fatigue detection to promote winners, pause losers, and draft refresh RFVs." },
  { method: "POST", path: "/v1/creator/agent-twin/scan", category: "Creator Twins", auth: "Owner/JWT", desc: "Scan open brand RFVs by niche & min bounty, drafting tailored pitches and AI storyboard prompts for 1-click submission." },
  { method: "GET", path: "/v1/creator/agent-twin/proposals", category: "Creator Twins", auth: "Owner/JWT", desc: "List drafted Creator AI Twin pitches waiting for approval." },
  { method: "POST", path: "/v1/creator/agent-twin/proposals/:id/approve", category: "Creator Twins", auth: "Owner/JWT", desc: "Approve and submit a drafted Creator AI Twin pitch to the brand RFV brief." },
  { method: "GET / POST", path: "/v1/a2a/rfps", category: "A2A Deal Room", auth: "Public / Owner", desc: "Broadcast structured Agent-to-Agent campaign RFPs in the automated Deal Room." },
  { method: "POST", path: "/v1/a2a/rfps/:id/quotes", category: "A2A Deal Room", auth: "Owner / Agent", desc: "Submit a Publisher or Creator agent quote to an open A2A RFP." },
  { method: "POST", path: "/v1/a2a/rfps/:id/clear", category: "A2A Deal Room", auth: "Owner/JWT", desc: "Accept winning quote bundle and clear into a Solana split pool." },
  { method: "GET", path: "/v1/creator/gen/providers", category: "Creator AI", auth: "Public", desc: "List all 9 supported BYO generative image & video providers (OpenAI, Google Imagen/Veo, fal.ai, Runway, Replicate, Luma, Stability, xAI, Custom)." },
  { method: "GET / POST", path: "/v1/creator/gen/connections", category: "Creator AI", auth: "Owner/JWT", desc: "List or save creator generative AI provider connections (AES-256-GCM encrypted or ephemeral per-run keys)." },
  { method: "PATCH / DELETE", path: "/v1/creator/gen/connections/:id", category: "Creator AI", auth: "Owner/JWT", desc: "Update default models/keys or disconnect a saved generative AI model connection." },
  { method: "POST", path: "/v1/creator/gen/generate", category: "Creator AI", auth: "Owner/JWT", desc: "Generate an AI image or async video clip (text-to-video or image-to-video) linked to an optional RFV brief." },
  { method: "GET", path: "/v1/creator/gen/generations", category: "Creator AI", auth: "Owner/JWT", desc: "List creator AI media gallery outputs." },
  { method: "DELETE", path: "/v1/creator/gen/generations/:id", category: "Creator AI", auth: "Owner/JWT", desc: "Delete a generated creator AI media asset by id." },
  { method: "POST", path: "/v1/creator/gen/generations/:id/poll", category: "Creator AI", auth: "Owner/JWT", desc: "Poll an async video rendering job until completion and persist the resulting creative asset." },
  { method: "GET / POST", path: "/v1/splits", category: "Splits", auth: "Public/SIWS", desc: "List Solana split pools or deploy a new pool across the 7 supported revenue split engines." },
  { method: "GET", path: "/v1/splits/:id", category: "Splits", auth: "Public", desc: "Inspect a single Solana split pool, member weights, and published epochs." },
  { method: "PUT", path: "/v1/splits/:id/members", category: "Splits", auth: "Pool Owner", desc: "Update split pool member share weights (with optional expiry timestamps)." },
  { method: "PATCH", path: "/v1/splits/:id/placements", category: "Splits", auth: "Pool Owner", desc: "Bind or update publisher placement IDs attached to an active Solana split pool." },
  { method: "POST", path: "/v1/splits/:id/compute-epoch", category: "Splits", auth: "Pool Owner", desc: "Compute deterministic BigInt weights & SHA-256 Merkle root using budgetLamports and engine inputs." },
  { method: "POST", path: "/v1/splits/:id/epochs", category: "Splits", auth: "Pool Owner", desc: "Persist a computed Merkle epoch record for contributor proof lookups." },
  { method: "GET", path: "/v1/splits/:id/epochs/:epochIndex/proof/:wallet", category: "Splits", auth: "Public", desc: "Fetch a contributor's SHA-256 Merkle inclusion proof for on-chain claiming." },
  { method: "POST", path: "/api/solana/rpc", category: "Helius & RPC", auth: "Same-Origin", desc: "Next.js server-side Solana JSON-RPC proxy (strict 16-method allowlist, 32 KB cap, per-IP rate cap; keeps Helius keys out of browsers)." },
  { method: "GET", path: "/api/onchain/market", category: "Helius & RPC", auth: "Public (Cached)", desc: "Short-TTL cached server-side Helius getProgramAccountsV2 indexer serving offers, deployments & access grants." },
  { method: "POST", path: "/api/webhooks/helius/splitter", category: "Helius & RPC", auth: "Bearer Secret", desc: "Fail-closed Helius webhook receiver (HELIUS_WEBHOOK_SECRET) that triggers debounced sync_pool / push_claim keeper runs on vault inflows." },
  { method: "GET / POST", path: "/v1/internal/splitter-keeper/{pending|:id/ack}", category: "Helius & RPC", auth: "Service / Op", desc: "Settlement worker queue endpoints for draining and acknowledging reactive Helius splitter keeper batches." },
  { method: "GET", path: "/proof/status/:eventId", category: "Proofs", auth: "Service/Read", desc: "Inspect RISC Zero proof status (pending/verified) and receipt hash for an event." },
  { method: "GET", path: "/lineage/:eventId", category: "Proofs", auth: "Service/Read", desc: "Inspect complete end-to-end correlation lineage: event → zk proof → Solana settlement intent." },
];

const AUDIT_CHECKS = [
  { id: "AgentBudgetEscrow", scope: "panorama-market (Solana)", status: "Verified", detail: "Per-tx & 24h delegated agent spend caps, explicit owner revocation, and non-custodial escrow withdrawal enforced on-chain." },
  { id: "Finding #5", scope: "Zero-Share Pool Safety", status: "Verified", detail: "Funds arriving when a split pool has zero active shares are held in PoolUnallocated and released pro rata without loss." },
  { id: "SPL Balance Delta", scope: "panorama-splitter (Solana)", status: "Verified", detail: "create_merkle_epoch and SPL transfers verify post-transfer token balance deltas to defend against fee-on-transfer mints." },
  { id: "Finding #7 & #8", scope: "panorama-market (Solana)", status: "Verified", detail: "Explicit deployment owner with transfer_deployment_owner & set_deployment_active; grant renewals validate exact market & offer ownership." },
  { id: "Merkle & Claims", scope: "panorama-splitter (Solana)", status: "Verified", detail: "Domain-separated SHA-256 leaves (panorama-splitter-leaf-v1) & sorted internal nodes (panorama-splitter-node-v1), claimant signature required, and EpochClaimReceipt PDA discriminator/length anti-griefing checks." },
  { id: "API & Embed", scope: "market-api, SDKs & Loader", status: "Verified", detail: "270+ automated API, SDK, MCP, Anchor/Rust contract, audit-receipt & frontend security regression tests (zero innerHTML, pinned asset origins, Privy ES256 JWKS auth, single-use JTI tokens, magic-byte upload checks)." },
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
                aria-label="Filter documentation sections"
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
              In plain English: Panorama lets websites, videos, and AI apps show ads that prove real human views without
              tracking visitors — and pays out <strong>96.5% automatically</strong> in USDC/SOL on Solana (3.5% flat
              fee). Below you&apos;ll find copy-paste snippets for the 1-line embed (with optional FTDP Data Unions),
              Privy &amp; wallet auth, RISC Zero 3.1 proofs (6 zkVM guests), Click Bounties, Creator Gen-AI Studio, and Hosted Remote
              MCP (16 tools, 3 resources).
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 12 }}>
              {[
                { title: "1. Publishers", desc: "Add 1 script tag, choose Clean / Horizontal / Vertical film reel, opt into FTDP Data Unions, and earn 96.5%.", href: "#embed-sdk", accent: "#34d399" },
                { title: "2. Advertisers & Agents", desc: "Bid on slots, launch Click Bounties, connect AI agents via Hosted MCP (/mcp), and audit zkVM receipts.", href: "#agents", accent: "#60a5fa" },
                { title: "3. Solana Builders", desc: "Integrate panorama-market, panorama-splitter & comment-protocol PDAs for automatic payouts and Data Unions.", href: "#contracts", accent: "#a78bfa" },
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
    filmReel: "horizontal", // "none" | "horizontal" | "vertical"
    // GDPR/FTDP explicit opt-in: pass consentGranted: true or set window.__FTDP_CONSENT__ = true only after visitor consent
    ftdpEnabled: true,
    ftdpUnionId: "ftdp-panorama-behavioral-ad-union",
    ftdpCategory: "crypto"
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
// data.placement returns { id, width, height, filmReel, floorOverride, lifecycleStatus, ftdpEnabled, ftdpUnionId, category }`,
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
              In plain English: a real ad renders on a website, video, or AI assistant → the browser proves a human saw
              it without sending personal data → RISC Zero 3.1 math verifies the event → Solana splits 96.5% directly to
              earners (3.5% flat protocol fee).
            </p>

            <div className="v2-card" style={{ padding: 20, overflowX: "auto" }}>
              <svg viewBox="0 0 880 232" width="100%" style={{ minWidth: 640, display: "block" }} role="img" aria-label="Panorama Protocol Architecture Diagram">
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

                {/* Box 1: Publisher Browser / Video / AI App */}
                <rect x="10" y="20" width="180" height="190" rx="14" fill="url(#archBox)" stroke="#a78bfa" strokeOpacity="0.55" />
                <text x="26" y="48" fill="#a78bfa" fontSize="10" fontFamily="monospace" fontWeight="700">01 · EDGE CLIENT</text>
                <text x="26" y="70" fill="#ffffff" fontSize="13.5" fontWeight="700">Web · Video · AI Apps</text>
                <text x="26" y="95" fill="#b8aed0" fontSize="11">1-Line Embed + FTDP</text>
                <text x="26" y="114" fill="#b8aed0" fontSize="11">IO &gt;=45% · 750ms dwell</text>
                <text x="26" y="133" fill="#b8aed0" fontSize="11">AI Sponsor Cards</text>
                <text x="26" y="152" fill="#b8aed0" fontSize="11">Salted Clean-Room Hash</text>
                <text x="26" y="171" fill="#6ee7b7" fontSize="11">keepalive /ingest/click</text>

                {/* Arrow 1 -> 2 */}
                <line x1="190" y1="115" x2="232" y2="115" stroke="#a78bfa" strokeWidth="2" markerEnd="url(#arrowViolet)" />

                {/* Box 2: market-api */}
                <rect x="236" y="20" width="192" height="190" rx="14" fill="url(#archBox)" stroke="#60a5fa" strokeOpacity="0.55" />
                <text x="252" y="48" fill="#60a5fa" fontSize="10" fontFamily="monospace" fontWeight="700">02 · AD SERVER &amp; MCP</text>
                <text x="252" y="70" fill="#ffffff" fontSize="13.5" fontWeight="700">panorama-market-api</text>
                <text x="252" y="95" fill="#b8aed0" fontSize="11">Auction + Floor CPM</text>
                <text x="252" y="114" fill="#b8aed0" fontSize="11">Signed JTI decisionToken</text>
                <text x="252" y="133" fill="#b8aed0" fontSize="11">Privy ES256 · SIWS · /mcp</text>
                <text x="252" y="152" fill="#b8aed0" fontSize="11">FTDP Clean Rooms · x402</text>
                <text x="252" y="171" fill="#93c5fd" fontSize="11">Neon Postgres + R2</text>

                {/* Arrow 2 -> 3 */}
                <line x1="428" y1="115" x2="470" y2="115" stroke="#34d399" strokeWidth="2" markerEnd="url(#arrowMint)" />

                {/* Box 3: RISC Zero Prover */}
                <rect x="474" y="20" width="180" height="190" rx="14" fill="url(#archBox)" stroke="#34d399" strokeOpacity="0.65" />
                <text x="490" y="44" fill="#34d399" fontSize="10" fontFamily="monospace" fontWeight="700">03 · ZK VERIFIER 3.1</text>
                <text x="490" y="65" fill="#ffffff" fontSize="13.5" fontWeight="700">RISC Zero zkVM (6)</text>
                <text x="490" y="86" fill="#b8aed0" fontSize="10.2">VIEWABILITY_V1</text>
                <text x="490" y="102" fill="#b8aed0" fontSize="10.2">PLAYBACK_QUARTILES_V1</text>
                <text x="490" y="118" fill="#b8aed0" fontSize="10.2">DYNAMIC_RENDER_V1</text>
                <text x="490" y="134" fill="#b8aed0" fontSize="10.2">AGENT_CITATION_V1</text>
                <text x="490" y="150" fill="#b8aed0" fontSize="10.2">HUMAN_TRAFFIC_V1</text>
                <text x="490" y="166" fill="#b8aed0" fontSize="10.2">CREATOR_ATTRIBUTION_V1</text>
                <text x="490" y="188" fill="#6ee7b7" fontSize="10.5">Zero PII Receipt Hash</text>

                {/* Arrow 3 -> 4 */}
                <line x1="654" y1="115" x2="696" y2="115" stroke="#34d399" strokeWidth="2" markerEnd="url(#arrowMint)" />

                {/* Box 4: Solana Mainnet */}
                <rect x="700" y="20" width="170" height="190" rx="14" fill="url(#archBox)" stroke="#fbbf24" strokeOpacity="0.65" />
                <text x="716" y="48" fill="#fbbf24" fontSize="10" fontFamily="monospace" fontWeight="700">04 · SETTLEMENT</text>
                <text x="716" y="70" fill="#ffffff" fontSize="13.5" fontWeight="700">Solana Mainnet</text>
                <text x="716" y="95" fill="#b8aed0" fontSize="11">panorama-market</text>
                <text x="716" y="114" fill="#b8aed0" fontSize="11">panorama-splitter O(1)</text>
                <text x="716" y="133" fill="#b8aed0" fontSize="11">96.5% Direct · 3.5% Fee</text>
                <text x="716" y="152" fill="#b8aed0" fontSize="11">Arweave + SPL Memo v2</text>
                <text x="716" y="171" fill="#fde68a" fontSize="11">SOL / USDC Claims</text>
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

            <div
              className="v2-card"
              style={{
                padding: 18,
                display: "grid",
                gap: 8,
                borderColor: "rgba(96, 165, 250, 0.3)",
                background: "rgba(59, 130, 246, 0.06)",
              }}
            >
              <div style={{ fontSize: 14, fontWeight: 800, color: "#93c5fd" }}>
                ⚡ Helius Server-Side RPC Proxy, Dynamic Priority Fees &amp; Reactive Keeper
              </div>
              <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6, color: "var(--v2-text-muted)" }}>
                In plain English: your Helius API key never touches the browser. On{" "}
                <code className="v2-mono">panoramaprotocol.com</code>, configure{" "}
                <code className="v2-mono" style={{ color: "#6ee7b7" }}>SOLANA_RPC_URL</code> server-side only (never in{" "}
                <code className="v2-mono">NEXT_PUBLIC_SOLANA_RPC_URL</code>). Browser tabs talk to our allowlisted{" "}
                <code className="v2-mono">/api/solana/rpc</code> proxy and cached{" "}
                <code className="v2-mono">/api/onchain/market</code> (<code className="v2-mono">getProgramAccountsV2</code>)
                indexer using HTTP polling. On the backend, settlement workers and{" "}
                <code className="v2-mono">@panorama-protocol/x402-client</code> estimate live Helius priority fees,
                support optional Helius Sender fast-landing, and trigger instant split-vault syncs via{" "}
                <code className="v2-mono">POST /api/webhooks/helius/splitter</code>.
              </p>
            </div>
          </section>

          {/* 1-LINE EMBED SDK */}
          <section id="embed-sdk" className="v2-docs-section" style={{ display: "grid", gap: 16 }}>
            <div className="v2-eyebrow">Publisher Integration</div>
            <h2 style={{ fontSize: 26, fontWeight: 800 }}>1-Line Embed SDK &amp; Live Dashboard Controls</h2>
            <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.65, color: "var(--v2-text-muted)" }}>
              Drop one lightweight script (<code className="v2-mono" style={{ color: "#e5dcff" }}>panorama-display-loader.js</code>)
              onto any site — it uses zero <code className="v2-mono">innerHTML</code>, pins creative asset origins, sets{" "}
              <code className="v2-mono">referrerpolicy=&quot;no-referrer&quot;</code>, tracks clicks with{" "}
              <code className="v2-mono">keepalive: true</code>, syncs size/frame/pause status live from Publisher Studio,
              and can emit opt-in zero-PII FTDP Data Union signals with zero second script.
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
              {[
                { title: "Dynamic Frame Styles", desc: "Switch between Clean (none), Horizontal Film Reel, or Vertical Film Reel in your Publisher Studio." },
                { title: "Live Pause Collapse", desc: "Pausing a slot makes /v1/display/ads return HTTP 204 — the loader immediately hides the slot with zero layout gap." },
                { title: "CSP Allowlist", desc: "If your site sets Content-Security-Policy, allow panoramaprotocol.com in script-src & img-src, and panorama-market-api-production.up.railway.app in connect-src & img-src." },
              ].map((x) => (
                <div key={x.title} className="v2-card" style={{ padding: 16 }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: "#ffffff", marginBottom: 5 }}>{x.title}</div>
                  <div style={{ fontSize: 13, lineHeight: 1.55, color: "var(--v2-text-muted)" }}>{x.desc}</div>
                </div>
              ))}
            </div>

            <div className="v2-table-wrap">
              <table className="v2-table">
                <caption className="sr-only">Panorama display embed loader configuration keys</caption>
                <thead>
                  <tr>
                    <th scope="col">Config Key (<code>window.__PANORAMA_AD__</code>)</th>
                    <th scope="col">Required</th>
                    <th scope="col">Default / Values</th>
                    <th scope="col">Purpose</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ["apiUrl", "Yes", "https://panorama-market-api-production.up.railway.app", "Panorama API origin for ad decisions, events & FTDP signals."],
                    ["publisherId", "Yes", "pub_...", "Your Publisher Studio account ID."],
                    ["placementId", "Yes", "slot_...", "Specific ad slot ID to render."],
                    ["mountId", "No", "Falls back to [data-panorama-root]", "DOM element ID where the ad frame mounts."],
                    ["assetOrigin", "No", "https://panoramaprotocol.com", "Pinned origin allowed for static creative assets."],
                    ["width / height", "No", "1–2000 px", "Override rendered slot dimensions (synced live from Studio)."],
                    ["filmReel", "No", '"none" | "horizontal" | "vertical"', "Optional multi-card film-reel frame layout."],
                    ["correlationId", "No", "Auto UUID", "Optional request correlation ID for lineage tracing."],
                    ["consentGranted", "No", "false (fail-closed for FTDP)", "Fail-closed default for FTDP signals: omit to render ads with FTDP off, pass true after visitor opt-in consent to allow FTDP signals, or false to pause ad rendering too."],
                    ["ftdpEnabled", "No", "false (fail-closed)", "Explicit publisher opt-in to emit zero-PII aggregate page-category signals to FTDP (requires consentGranted: true or window.__FTDP_CONSENT__ = true)."],
                    ["ftdpUnionId", "No", '"ftdp-panorama-behavioral-ad-union"', "Target FTDP Data Union ID for 96.5% query revenue share."],
                    ["ftdpCategory", "No", '"web3"', "Anonymous page-category tag (never full URLs or cookies)."],
                    ["ftdpRetargeting", "No", "false (opt-in)", "Enable zero-cookie FTDP first-party context-slot scoring, human attention tiers & blind suppression filtering."],
                    ["window.__FTDP_CONSENT__", "No", "Global flag (unset)", "Set true after visitor consent to enable FTDP signals, or false anywhere on the page to globally block FTDP signals."],
                  ].map(([key, req, def, desc]) => (
                    <tr key={key}>
                      <td><code className="v2-mono" style={{ fontSize: 12, color: "#6ee7b7" }}>{key}</code></td>
                      <td style={{ fontSize: 12.5, color: "#fde68a" }}>{req}</td>
                      <td><code className="v2-mono" style={{ fontSize: 11.5, color: "#dcd4f4" }}>{def}</code></td>
                      <td style={{ fontSize: 12.5, color: "var(--v2-text-muted)" }}>{desc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* FTDP 1-SNIPPET & 4 CANONICAL DATA UNIONS */}
          <section id="ftdp-data-unions" className="v2-docs-section" style={{ display: "grid", gap: 16 }}>
            <div className="v2-eyebrow" style={{ color: "#c084fc" }}>Zero-PII Data Monetization · Living History v3.6.0</div>
            <h2 style={{ fontSize: 26, fontWeight: 800 }}>FTDP v3.6.0 ZK-Validium Integration &amp; 4 Canonical Data Unions</h2>
            <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.65, color: "var(--v2-text-muted)" }}>
              In plain English: verified participating websites &amp; publishers keep <strong>96.5%</strong> whenever AI
              agents or brands buy anonymous, aggregate trend queries (<code>$0.15–$0.50 USDC</code> each, or{" "}
              <code>24h / 30d / annual</code> passes), or present a delegated Ed25519 VIP keycard (
              <code>x-ftdp-capability: ftdp_cap_v1.&lt;payload&gt;.&lt;sig&gt;</code>) ahead of HTTP 402 invoicing — with{" "}
              <strong>3.5%</strong> going to the Fair Trade Data Foundation. Users stay in control through the{" "}
              <strong>Living History App (v3.6.0)</strong> (under <strong>Settings → Opt-In Consent</strong>, with Quiet
              OfferBox in the small gift box icon in the bottom-right corner) and can force-revoke consent directly on
              Solana L1 at any time (<code>POST /v1/consent/force-revoke/prepare</code> &amp; <code>/ingest</code>)
              with cascading sub-processor deletion certificates. Panorama also publishes{" "}
              <code>/.well-known/ftdp-consent.json</code> (<code>ftdp-consent-manifest.v1</code>), propagates Post-SSL
              headers (<code>X-FTDP-Consent-Proof</code>, <code>X-FTDP-Receipt</code>, <code>X-FTDP-Manifest</code>),
              serves versioned regional legal wording (<code>2026-04-v1</code>), and enforces Send-Gate quiet hours via{" "}
              <code>POST /v1/x402/ftdp/compliance/check</code>. Advertisers and agencies sharing private audience
              cohorts can also use zero-operator X25519 Sealed Envelopes (
              <code>ftdp-sealed-v1</code>, <code>/v1/access/envelopes</code>) directly on FTDP via{" "}
              <code>@ftdp/sdk</code> — zero server plaintext and zero external utility tokens (no Lit Protocol or
              SourceHub dependency). Panorama&apos;s single ad embed forwards strictly 6 zero-PII fields (
              <code>unionId</code>, <code>publisherId</code>, <code>category</code>, <code>engagementBucket</code>,{" "}
              <code>consentGranted: true</code>, <code>piiFields: 0</code>) to <code>FTDP_API_BASE_URL</code> using
              authenticated <code>x-ftdp-agent-key</code> (<code>ftdp_agt_...</code>) or <code>x-ftdp-api-key</code> —
              never unauthenticated <code>x-ftdp-actor-id</code>.
            </p>
            <div className="v2-table-wrap">
              <table className="v2-table">
                <caption className="sr-only">Canonical FTDP Data Union feeds, pricing, and revenue splits</caption>
                <thead>
                  <tr>
                    <th scope="col">Data Union ID</th>
                    <th scope="col">Price / Query (USDC)</th>
                    <th scope="col">Passes (24h / 30d / 1y)</th>
                    <th scope="col">Split (B2B Websites / Foundation)</th>
                    <th scope="col">Focus / Source</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ["ftdp-panorama-behavioral-ad-union", "$0.25", "$20 / $225 / $2,250", "96.5% / 3.5%", "Zero-PII behavioral ad-relevance & CTR cohort trends (ZK-Validium Groth16; legacy aliases: split_du_verified_viewers, du_web3_ctr_benchmarks)."],
                    ["du_ai_training_verified", "$0.50", "$40 / $450 / $4,500", "96.5% / 3.5%", "Living History App (v3.6.0) & verified B2B websites for AI training / RAG."],
                    ["du_topnews_crypto_pulse", "$0.15", "$12 / $135 / $1,350", "96.5% / 3.5%", "Real-time crypto news viewability & category trends."],
                    ["du_ugc_creator_trends", "$0.20", "$16 / $180 / $1,800", "96.5% / 3.5%", "Short-form creator video engagement & hook trends."],
                  ].map(([id, price, passes, split, desc]) => (
                    <tr key={id}>
                      <td><code className="v2-mono" style={{ fontSize: 12, color: "#6ee7b7" }}>{id}</code></td>
                      <td><code className="v2-mono" style={{ fontSize: 12, color: "#93c5fd" }}>{price}</code></td>
                      <td><code className="v2-mono" style={{ fontSize: 11.5, color: "#c4b5fd" }}>{passes}</code></td>
                      <td style={{ fontSize: 12.5, color: "#fde68a" }}>{split}</td>
                      <td style={{ fontSize: 12.5, color: "var(--v2-text-muted)" }}>{desc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <CodeTabs
              tabs={[
                {
                  id: "ftdp-snippet-v17",
                  label: "FTDP Website Snippet (v1.7.0)",
                  filename: "ftdp-snippet.html",
                  code: `<!-- Standalone FTDP v1.7.0 website snippet (optional; Panorama's ad embed already includes zero-PII signals) -->
<!-- Zero-PII default: keep "forms" and "cookies" false unless your privacy notice and consent banner explicitly cover them -->
<script
  src="https://fairtradedata.org/sdk/ftdp-snippet.js"
  data-union="ftdp-panorama-behavioral-ad-union"
  data-auto-capture='{"pageViews":true,"clicks":true,"scrollDepth":true,"forms":false,"cookies":false}'
  async
></script>`,
                },
                {
                  id: "ftdp-post-ssl",
                  label: "Post-SSL, Legal Text & Send-Gate",
                  filename: "ftdp-compliance-backbone.sh",
                  code: `# 1. Verify panoramaprotocol.com/.well-known/ftdp-consent.json (Verified Permission padlock)
curl -X POST "https://ftdp-node-production.up.railway.app/v1/compliance/manifest/verify" \\
  -H "Content-Type: application/json" \\
  -d '{ "domain": "panoramaprotocol.com" }'

# 2. Fetch dynamic regional legal wording (2026-04-v1, edge geo auto-tagged)
curl "${API_URL}/v1/x402/ftdp/legal-text?jurisdiction=AUTO"

# 3. Verify incoming Post-SSL consent headers & isolated compliance epochs (nullable anchors when unconfigured)
curl "${API_URL}/v1/x402/ftdp/compliance/headers/verify" \\
  -H "X-FTDP-Consent-Proof: 0x<64-hex>"
curl "${API_URL}/v1/x402/ftdp/compliance/epochs/<epochId>/verify"

# 4. Pre-send Send-Gate check (blocks locally suppressed & FTDP revoked hashes + enforces TCPA quiet hours)
curl -X POST "${API_URL}/v1/x402/ftdp/compliance/check" \\
  -H "Authorization: Bearer <TOKEN>" \\
  -H "Content-Type: application/json" \\
  -d '{ "subjectHash": "0x<salted-sha256>", "channel": "sms", "purpose": "product_updates" }'

# 5. Chain-of-custody cascading deletion certificate (populated by compliance.revoked webhook acks)
curl "${API_URL}/v1/x402/ftdp/compliance/revocations/0x<revocationProofHash>/certificate"`,
                },
                {
                  id: "ftdp-retargeting",
                  label: "Zero-Cookie Retargeting & Context-Slots",
                  filename: "ftdp-retargeting.sh",
                  code: `# 1. Fetch FTDP Offer Catalog Ed25519 pubkey & k=20 config (zero PII, zero cookies, zero pixels)
curl "${API_URL}/v1/x402/ftdp/retargeting/config"

# 2. List Ed25519-verified offers, weekly rotating k>=20 cohorts & warm abandonment pools
curl "${API_URL}/v1/x402/ftdp/retargeting/offers?unionId=ftdp-panorama-behavioral-ad-union&topic=crypto"
curl "${API_URL}/v1/x402/ftdp/retargeting/cohorts?unionId=ftdp-panorama-behavioral-ad-union"
curl "${API_URL}/v1/x402/ftdp/retargeting/abandonments?category=crypto"

# 3. Evaluate First-Party Context-Slot + Verified Human Attention Tiers (deep 1.85x / engaged 1.35x / casual 1.0x / low_confidence 0.5x)
curl "${API_URL}/v1/x402/ftdp/retargeting/context-slot?topic=crypto&unionId=ftdp-panorama-behavioral-ad-union&dwellSeconds=80&scrollPct=75&interactions=3"

# 4. Upload browser-hashed "Already Bought" blind suppressions (0x<64hex> only; emailsStored: false)
curl -X POST "${API_URL}/v1/x402/ftdp/retargeting/suppressions" \\
  -H "Authorization: Bearer <TOKEN>" \\
  -H "Content-Type: application/json" \\
  -d '{ "domain": "brand.com", "suppressedHashes": ["0x<64hex>"], "ttlHours": 168 }'

# 5. Submit HMAC-SHA256 ZK frequency-cap nullifier (60/min IP cap; returns 429 frequency_cap_exceeded when capped)
curl -X POST "${API_URL}/v1/x402/ftdp/retargeting/nullifiers" \\
  -H "Content-Type: application/json" \\
  -d '{ "offerId": "rto_example_01", "nullifierHash": "0x<64hex>", "eventType": "impression" }'`,
                },
                {
                  id: "ftdp-zk-compliance",
                  label: "ZK Proof & Revocations",
                  filename: "ftdp-compliance.sh",
                  code: `# Combined 30s-cached compliance payload via Panorama API (CORS-safe for browsers)
curl "${API_URL}/v1/x402/ftdp/compliance?unionId=ftdp-panorama-behavioral-ad-union"

# Direct FTDP node endpoints (FTDP_API_BASE_URL, default https://ftdp-node-production.up.railway.app)
curl "https://ftdp-node-production.up.railway.app/v1/zk/receipts/ftdp-panorama-behavioral-ad-union"
curl "https://ftdp-node-production.up.railway.app/v1/consent/revocations"`,
                },
                {
                  id: "ftdp-vault-key",
                  label: "Optional User Vault Key",
                  filename: "ftdp-records-vault.sh",
                  code: `# Optional: when storing user PII in FTDP POST /v1/records with zero-knowledge-to-operator encryption,
# pass a user-held 32+ char x-ftdp-user-vault-key header (v1-client: AES-256-GCM envelope).
curl -X POST "https://ftdp-node-production.up.railway.app/v1/records" \\
  -H "x-ftdp-agent-key: ftdp_agt_..." \\
  -H "x-ftdp-user-vault-key: <USER_HELD_32_PLUS_CHAR_KEY>" \\
  -H "Content-Type: application/json" \\
  -d '{ "unionId": "ftdp-panorama-behavioral-ad-union", "payload": { ... } }'`,
                },
              ]}
            />
            <p style={{ margin: 0, fontSize: 13, color: "var(--v2-text-dim)" }}>
              Sister FTDP Node (ZK-Validium &amp; Living History v3.6.0 · Edge LDP · 8-tool Hosted Remote MCP):{" "}
              <code className="v2-mono" style={{ color: "#c4b5fd" }}>https://ftdp-node-production.up.railway.app/mcp</code>{" "}
              · Agent Card: <code className="v2-mono" style={{ color: "#c4b5fd" }}>/.well-known/agent.json</code>
            </p>
          </section>

          {/* AUTH (PRIVY / SIWS / AGENT KEYS) */}
          <section id="siws-auth" className="v2-docs-section" style={{ display: "grid", gap: 16 }}>
            <div className="v2-eyebrow">Authentication</div>
            <h2 style={{ fontSize: 26, fontWeight: 800 }}>Auth: Privy ES256, SIWS Wallet &amp; Agent Keys</h2>
            <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.65, color: "var(--v2-text-muted)" }}>
              Pick the login method that matches what you&apos;re building:
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 12 }}>
              {[
                { title: "Web App Users → Privy JWT", desc: "Email or wallet login in Publisher / Advertiser / Creator Studio. Sends Authorization: Bearer <privy_es256_jwt> (auto-verified via Privy JWKS)." },
                { title: "Scripts & Wallets → SIWS Ed25519", desc: "Sign a 1-time message with Phantom, Solflare, or a Keypair to exchange for a role-scoped HS256 JWT (default role: viewer)." },
                { title: "AI Agents & MCP → pan_agt_ Key", desc: "Mint scoped keys in /saas → AI Agents. Accepted via Authorization: Bearer pan_agt_... or x-panorama-agent-key." },
              ].map((item) => (
                <div key={item.title} className="v2-card" style={{ padding: 15 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 700, color: "#ffffff", marginBottom: 4 }}>{item.title}</div>
                  <div style={{ fontSize: 12.5, lineHeight: 1.5, color: "var(--v2-text-muted)" }}>{item.desc}</div>
                </div>
              ))}
            </div>

            <CodeTabs
              tabs={[
                {
                  id: "ts",
                  label: "TypeScript (Ed25519 SIWS)",
                  filename: "siws-login.ts",
                  code: `import bs58 from "bs58";

const DOMAIN = "panoramaprotocol.com";
const ROLE = "self_serve"; // production requires "Role: <role>" for non-viewer roles
const walletAddr = wallet.publicKey.toBase58();

// 1. Request single-use 5-minute nonce (returns { account_address, nonce, cluster, expires_at })
const nonceRes = await fetch("${API_URL}/market_public/accounts/nonce", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    data: {
      type: "market_accounts",
      attributes: { account_address: walletAddr },
    },
  }),
});
const { data: { attributes: { nonce, cluster } } } = await nonceRes.json();

// 2. Construct canonical SIWS message matching AUTH_ALLOWED_SIWS_DOMAINS + Role binding
const message = [
  \`\${DOMAIN} wants you to sign in with your Solana account:\`,
  walletAddr,
  "",
  "Sign in to Panorama Protocol",
  \`URI: https://\${DOMAIN}\`,
  "Version: 1",
  \`Chain ID: \${cluster || "mainnet-beta"}\`,
  \`Nonce: \${nonce}\`,
  \`Role: \${ROLE}\`,
  \`Issued At: \${new Date().toISOString()}\`,
].join("\\n");

const sigBytes = await wallet.signMessage(new TextEncoder().encode(message));

// 3. Exchange signature for role-scoped bearer JWT
const verifyRes = await fetch("${API_URL}/market_public/accounts/verify", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    data: {
      type: "market_accounts",
      attributes: {
        account_address: walletAddr,
        message,
        signature: bs58.encode(sigBytes),
        requested_role: ROLE,
      },
    },
  }),
});
const { data: { attributes: { access_token } } } = await verifyRes.json();`,
                },
                {
                  id: "privy",
                  label: "Privy ES256 JWT",
                  filename: "privy-auth.ts",
                  code: `// Browser Studios verify Privy ES256 JWTs automatically against auth.privy.io JWKS
const accessToken = await privy.getAccessToken();
const identityToken = await privy.getIdentityToken();

const res = await fetch("${API_URL}/v1/publishers/spaces", {
  headers: {
    Authorization: \`Bearer \${accessToken}\`,
    ...(identityToken ? { "x-privy-id-token": identityToken } : {}),
  },
});`,
                },
              ]}
            />
          </section>

          {/* PROOF OF IMPRESSION */}
          <section id="poi-zkvm" className="v2-docs-section" style={{ display: "grid", gap: 16 }}>
            <div className="v2-eyebrow" style={{ color: "#6ee7b7" }}>Verifiable Compute</div>
            <h2 style={{ fontSize: 26, fontWeight: 800 }}>Proof of Impression (RISC Zero zkVM 3.1)</h2>
            <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.65, color: "var(--v2-text-muted)" }}>
              Why it matters: advertisers shouldn&apos;t pay for bots or hidden pixels, and readers shouldn&apos;t be
              tracked. Each ad decision issues a short-lived HMAC-signed{" "}
              <code className="v2-mono" style={{ color: "#e5dcff" }}>decisionToken</code> (unique{" "}
              <code className="v2-mono">jti</code>) allowing at most one{" "}
              <code className="v2-mono">:impression</code> and one <code className="v2-mono">:click</code> redemption
              before zero-knowledge math proves the event across 6 specialized zkVM guests:
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
              <div className="v2-card" style={{ padding: 18 }}>
                <div className="v2-mono" style={{ fontSize: 12, fontWeight: 700, color: "#6ee7b7" }}>VIEWABILITY_V1</div>
                <p style={{ margin: "6px 0 0", fontSize: 13.5, lineHeight: 1.55, color: "var(--v2-text-muted)" }}>
                  Static display ads (<code>adType: &quot;static&quot;</code>). Verifies &gt;=45% visible on screen for
                  &gt;=750ms dwell before approving payout eligibility.
                </p>
              </div>
              <div className="v2-card" style={{ padding: 18 }}>
                <div className="v2-mono" style={{ fontSize: 12, fontWeight: 700, color: "#a78bfa" }}>PLAYBACK_QUARTILES_V1</div>
                <p style={{ margin: "6px 0 0", fontSize: 13.5, lineHeight: 1.55, color: "var(--v2-text-muted)" }}>
                  Creator video ads (Streamy.rocks, RateMy.video). Verifies genuine 25%–100% playback quartiles for
                  creator &amp; clipper attribution.
                </p>
              </div>
              <div className="v2-card" style={{ padding: 18 }}>
                <div className="v2-mono" style={{ fontSize: 12, fontWeight: 700, color: "#fbbf24" }}>DYNAMIC_RENDER_V1</div>
                <p style={{ margin: "6px 0 0", fontSize: 13.5, lineHeight: 1.55, color: "var(--v2-text-muted)" }}>
                  Interactive &amp; dynamic display creatives (<code>adType: &quot;dynamic&quot;</code>). Proves the
                  live template rendered cleanly within viewability policy.
                </p>
              </div>
              <div className="v2-card" style={{ padding: 18 }}>
                <div className="v2-mono" style={{ fontSize: 12, fontWeight: 700, color: "#60a5fa" }}>AGENT_CITATION_V1</div>
                <p style={{ margin: "6px 0 0", fontSize: 13.5, lineHeight: 1.55, color: "var(--v2-text-muted)" }}>
                  AI chat, search, and MCP assistant surfaces. Commits a zero-PII SHA-256 citation receipt proving a
                  labeled sponsor card rendered without ever sending user prompts.
                </p>
              </div>
              <div className="v2-card" style={{ padding: 18 }}>
                <div className="v2-mono" style={{ fontSize: 12, fontWeight: 700, color: "#34d399" }}>HUMAN_TRAFFIC_V1</div>
                <p style={{ margin: "6px 0 0", fontSize: 13.5, lineHeight: 1.55, color: "var(--v2-text-muted)" }}>
                  Zero-biometric human traffic cohorts (<code>k &gt;= 10</code>, <code>piiFields === 0</code>). Filters
                  bot traffic without CAPTCHAs, eye scans, or browser fingerprinting and refunds blocked bot spend.
                </p>
              </div>
              <div className="v2-card" style={{ padding: 18 }}>
                <div className="v2-mono" style={{ fontSize: 12, fontWeight: 700, color: "#f472b6" }}>CREATOR_ATTRIBUTION_V1</div>
                <p style={{ margin: "6px 0 0", fontSize: 13.5, lineHeight: 1.55, color: "var(--v2-text-muted)" }}>
                  Multi-touch creator, podcast &amp; newsletter ROAS attribution inside FTDP Data Clean Rooms (browser-salted
                  SHA-256 hashes, 0 raw emails, <code>k &gt;= 10</code>, exact 10000 bps Solana splits).
                </p>
              </div>
            </div>
          </section>

          {/* DAILY AUDIT RECEIPTS */}
          <section id="audit-receipts" className="v2-docs-section" style={{ display: "grid", gap: 16 }}>
            <div className="v2-eyebrow" style={{ color: "#93c5fd" }}>Independent Auditability</div>
            <h2 style={{ fontSize: 26, fontWeight: 800 }}>Daily Campaign Audit Receipts (Arweave + Solana)</h2>
            <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.65, color: "var(--v2-text-muted)" }}>
              In plain English: think of a Daily Audit Receipt like a{" "}
              <strong style={{ color: "#ffffff" }}>sealed daily bank statement</strong> you can double-check yourself
              without trusting Panorama&apos;s database — and without showing competitors what you spent or earned. You
              can also generate receipts, open permanent links, and download Reveal JSON files directly inside{" "}
              <Link href="/saas/advertiser?tab=audit" style={{ color: "#93c5fd" }}>Advertiser Studio</Link> and{" "}
              <Link href="/saas/publisher?tab=audit" style={{ color: "#6ee7b7" }}>Publisher Studio</Link>.
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
              <div className="v2-card" style={{ padding: 18 }}>
                <div style={{ fontSize: 13.5, fontWeight: 700, color: "#6ee7b7" }}>1. Daily Fingerprint (RFC-6962 SHA-256)</div>
                <p style={{ margin: "6px 0 0", fontSize: 13, lineHeight: 1.55, color: "var(--v2-text-muted)" }}>
                  Batches every verified impression and click for a UTC day into one tamper-evident Merkle root with
                  strictly zero PII (rejects 16 forbidden PII keys; never stores IPs, cookies, or fraud heuristics).
                </p>
              </div>
              <div className="v2-card" style={{ padding: 18 }}>
                <div style={{ fontSize: 13.5, fontWeight: 700, color: "#93c5fd" }}>2. Permanent Public Anchor</div>
                <p style={{ margin: "6px 0 0", fontSize: 13, lineHeight: 1.55, color: "var(--v2-text-muted)" }}>
                  Pinned permanently to Arweave via ArDrive Turbo (Solana Ed25519 ANS-104, <code>&lt; 100 KB</code> free
                  tier) and stamped on Solana with SPL Memo v2 (<code>panorama-audit.v1</code>).
                </p>
              </div>
              <div className="v2-card" style={{ padding: 18 }}>
                <div style={{ fontSize: 13.5, fontWeight: 700, color: "#c4b5fd" }}>3. Private Spend by Default (salted)</div>
                <p style={{ margin: "6px 0 0", fontSize: 13, lineHeight: 1.55, color: "var(--v2-text-muted)" }}>
                  Exact dollar totals stay hidden behind a secret 32-byte salt (<code>spendCommitment</code>).
                  Advertisers download the full Reveal JSON; publishers receive only their own row plus a Merkle proof
                  against <code>publisherPayoutMerkleRoot</code>.
                </p>
              </div>
            </div>
            <CodeTabs
              tabs={[
                {
                  id: "gen-receipt",
                  label: "Generate Receipt",
                  filename: "generate-receipt.sh",
                  code: `# Generate a daily zero-PII receipt (salted private spend by default)
curl -X POST "${API_URL}/v1/audit/receipts/generate" \\
  -H "Authorization: Bearer <PRIVY_OR_SIWS_JWT>" \\
  -H "Content-Type: application/json" \\
  -d '{
    "campaignId": "camp_demo_01",
    "epochDate": "2026-12-21",
    "spendPrivacyMode": "salted"
  }'`,
                },
                {
                  id: "reveal-leaf",
                  label: "Reveal & Leaf Proof",
                  filename: "reveal-and-leaf.sh",
                  code: `# 1. Download owner-only reveal JSON (advertiser: full salt+breakdown; publisher: own Merkle proof only)
curl -H "Authorization: Bearer <PRIVY_OR_SIWS_JWT>" \\
  "${API_URL}/v1/audit/receipts/<receiptId>/reveal" \\
  -o panorama-reveal-<receiptId>.json

# 2. Prove a single verified impression or click is included in the daily RFC-6962 Merkle root
curl -H "Authorization: Bearer <PRIVY_OR_SIWS_JWT>" \\
  "${API_URL}/v1/audit/receipts/<receiptId>/leaf-proof/<eventId>"`,
                },
                {
                  id: "verify-cli",
                  label: "Offline Verifier CLI",
                  filename: "verify-offline.sh",
                  code: `# Run the built-in zero-dependency cryptographic self-test (31 checks)
node scripts/verify-campaign.mjs --self-test

# Independently verify from a Solana SPL Memo v2 TX -> Arweave receipt -> Reveal JSON
node scripts/verify-campaign.mjs \\
  --tx <SOLANA_MEMO_TX> \\
  --reveal panorama-reveal-<receiptId>.json`,
                },
              ]}
            />
          </section>

          {/* O(1) SPLITTER */}
          <section id="splitter" className="v2-docs-section" style={{ display: "grid", gap: 16 }}>
            <div className="v2-eyebrow">Solana Smart Contracts</div>
            <h2 style={{ fontSize: 26, fontWeight: 800 }}>O(1) Revenue Splitter &amp; Merkle Epoch Claims</h2>
            <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.65, color: "var(--v2-text-muted)" }}>
              In plain English: money lands in one shared Solana vault and splits to 2 or 20,000 wallets for the same
              tiny fraction-of-a-cent fee — no spreadsheets or 60-day invoices. Technically,{" "}
              <code className="v2-mono" style={{ color: "#6ee7b7" }}>panorama-splitter</code> pairs continuous
              scaled-accumulator <code className="v2-mono">u128</code> vaults with{" "}
              <strong>domain-separated SHA-256 Merkle epochs</strong> for dynamic contributor pools (UGC, Comment
              Threads, Streamy Remixes, and Zero-PII Data Unions).
            </p>
            <CodeTabs
              tabs={[
                {
                  id: "epoch",
                  label: "Compute Merkle Epoch",
                  filename: "compute-epoch.sh",
                  code: `# Compute deterministic BigInt weights & SHA-256 Merkle root for an epoch
# Uses budgetLamports (not totalLamports) + engine-specific inputs; dryRun: true previews only
curl -X POST "${API_URL}/v1/splits/<poolId>/compute-epoch" \\
  -H "Authorization: Bearer <POOL_OWNER_SIWS_JWT>" \\
  -H "Content-Type: application/json" \\
  -d '{
    "engine": "data_union",
    "epochIndex": 1,
    "poolPda": "<SPLITTER_POOL_PDA>",
    "budgetLamports": "5000000000",
    "contributions": [
      { "payoutWallet": "<FRESH_PAYOUT_WALLET_1>", "verifiedProofCount": 12 },
      { "payoutWallet": "<FRESH_PAYOUT_WALLET_2>", "verifiedProofCount": 8 }
    ],
    "dryRun": true
  }'`,
                },
                {
                  id: "leaf",
                  label: "SHA-256 Merkle Leaf Spec",
                  filename: "merkle-leaf.rs",
                  code: `// Actual on-chain logic in programs/panorama-splitter/src/lib.rs
// Domain-separated SHA-256 prevents second-preimage attacks between leaves & nodes
use anchor_lang::solana_program::hash::hashv;

const MERKLE_LEAF_DOMAIN: &[u8] = b"panorama-splitter-leaf-v1";
const MERKLE_NODE_DOMAIN: &[u8] = b"panorama-splitter-node-v1";

pub fn compute_merkle_leaf(
    pool: &Pubkey,
    epoch_index: u64,
    claimant: &Pubkey,
    amount: u64,
) -> [u8; 32] {
    hashv(&[
        MERKLE_LEAF_DOMAIN,
        pool.as_ref(),
        &epoch_index.to_le_bytes(),
        claimant.as_ref(),
        &amount.to_le_bytes(),
    ])
    .to_bytes()
}

pub fn compute_merkle_node(a: &[u8; 32], b: &[u8; 32]) -> [u8; 32] {
    let (left, right) = if a <= b { (a, b) } else { (b, a) };
    hashv(&[MERKLE_NODE_DOMAIN, left, right]).to_bytes()
}`,
                },
              ]}
            />
          </section>

          {/* CLICK BOUNTIES */}
          <section id="click-bounties" className="v2-docs-section" style={{ display: "grid", gap: 16 }}>
            <div className="v2-eyebrow" style={{ color: "#6ee7b7" }}>Performance Campaigns</div>
            <h2 style={{ fontSize: 26, fontWeight: 800 }}>Click Bounties (Solo or Creator + Agent Splits)</h2>
            <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.65, color: "var(--v2-text-muted)" }}>
              In plain English: a brand locks USDC for <strong>X verified human clicks for Y dollars</strong>. Creators,
              publishers, and AI agents claim a tracked link solo (<strong>96.5%</strong> payout) or split earnings
              together (<code>teamMembers</code> summing to <code>9650 bps</code>; <code>350 bps / 3.5%</code> flat
              protocol fee). Redirects run through <code className="v2-mono">GET /v1/bounties/r/:linkCode</code> with
              anti-bot filtering (<code>standard</code> or <code>strict</code>), 24h zero-PII deduplication, and
              automatic completion at <code>targetClicks</code>. Autonomous agents can also fund bounties directly via{" "}
              <code className="v2-mono">POST /v1/x402/bounties/fund</code>.
            </p>
          </section>

          {/* CREATOR GEN-AI STUDIO */}
          <section id="creator-gen-ai" className="v2-docs-section" style={{ display: "grid", gap: 16 }}>
            <div className="v2-eyebrow" style={{ color: "#f472b6" }}>Creator Tooling</div>
            <h2 style={{ fontSize: 26, fontWeight: 800 }}>Creator Generative AI Studio (9 BYO Providers)</h2>
            <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.65, color: "var(--v2-text-muted)" }}>
              Creators can bring their own API keys for <strong>9 image &amp; video providers</strong> (
              <code>openai</code>, <code>google-gemini</code>, <code>fal</code>, <code>runway</code>,{" "}
              <code>replicate</code>, <code>luma</code>, <code>xai</code>, <code>stability</code>, or any HTTPS{" "}
              <code>custom</code> endpoint). Keys are encrypted at rest with AES-256-GCM (or sent ephemerally per run).
              Generate images synchronously or kick off async video renders via{" "}
              <code className="v2-mono">POST /v1/creator/gen/generate</code>, poll completion via{" "}
              <code className="v2-mono">POST /v1/creator/gen/generations/:id/poll</code>, and attach finished assets
              straight to paid Creator RFV briefs.
            </p>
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
                <div className="v2-eyebrow">Full OpenAPI 3.1 Spec · 243 Paths · 290 Ops · v2.2.0</div>
                <h2 style={{ fontSize: 26, fontWeight: 800, marginTop: 4 }}>
                  Highlighted Core REST Endpoints ({API_ENDPOINTS.length} of 243 Paths)
                </h2>
                <p style={{ marginTop: 8, fontSize: 13.5, color: "#c4bbd9", lineHeight: 1.55 }}>
                  Verify any daily Arweave + Solana SPL Memo v2 campaign receipt offline without trusting Panorama&apos;s database using our zero-dependency CLI:{" "}
                  <code className="v2-mono">node scripts/verify-campaign.mjs --tx &lt;SOLANA_MEMO_TX&gt; --reveal &lt;reveal.json&gt;</code>
                </p>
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
                aria-label="Search API endpoints"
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
                <caption className="sr-only">Panorama Protocol REST API endpoints</caption>
                <thead>
                  <tr>
                    <th scope="col">Method</th>
                    <th scope="col">Endpoint</th>
                    <th scope="col">Auth</th>
                    <th scope="col">Behavior</th>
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
              In plain English: plug in our free built-in optimizer or your own AI assistant (Claude, OpenAI, Gemini,
              Grok, OpenRouter, or custom) to manage campaigns under strict 24-hour dollar caps and a 1-click Kill
              Switch. Connect any MCP client straight to our hosted{" "}
              <code className="v2-mono" style={{ color: "#6ee7b7" }}>/mcp</code> server (16 tools, 3 resources), earn
              from native zero-PII ads inside AI chat apps, or buy ad slots and Data Union queries autonomously using
              HTTP <code className="v2-mono">402</code> (<code className="v2-mono">x402</code>) Solana USDC.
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
                  filename: "ai-sponsor-widget.ts",
                  code: `import { fetchAndVerifySponsorCard } from "@panorama-protocol/agent-sponsor";

// Computes sha256(sha256(responseText) | adId | nonce) locally — never sends user prompts!
const { ad, markdown, citationProof } = await fetchAndVerifySponsorCard({
  surface: "my-ai-assistant",
  topic: "solana",
  responseText: assistantAnswer,
  format: "markdown",
});

// Append \`markdown\` to your reply (or inspect the React reference card in
// components/v2/PanoramaAgentSponsor.tsx inside the open-source landing repo).`,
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
    // GDPR/FTDP explicit opt-in: pass consentGranted: true or set window.__FTDP_CONSENT__ = true only after visitor consent
    ftdpEnabled: true,
    ftdpUnionId: "ftdp-panorama-behavioral-ad-union",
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
            <div className="v2-eyebrow" style={{ color: "#6ee7b7" }}>Internal Security Hardening</div>
            <h2 style={{ fontSize: 26, fontWeight: 800 }}>Security Architecture &amp; Internal Security Hardening</h2>
            <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.65, color: "var(--v2-text-muted)" }}>
              All findings from our internal security reviews were remediated, covered with regression tests, and
              verified across our Solana Anchor programs, <code>market-api</code>, SDKs, MCP server, and embed loader
              (Phase 4 independent external audit upcoming).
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
