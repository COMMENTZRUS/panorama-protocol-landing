/**
 * Delivery ledger for /roadmap.
 * Status values: "Live Now" | "In progress" | "Upcoming" | "Research"
 */

export const deliveryLabels = [
  {
    status: "Live Now",
    meaning:
      "Running publicly on panoramaprotocol.com and Solana Mainnet-Beta today — ready for anyone to use right now.",
  },
  {
    status: "In progress",
    meaning:
      "Actively underway during our Guarded Mainnet-Beta rollout (third-party formal audit, multisig handover, and SDK packaging).",
  },
  {
    status: "Upcoming",
    meaning:
      "Planned next as Panorama expands into Connected TV, fiat card checkout, and finance exports.",
  },
  {
    status: "Research",
    meaning:
      "Early privacy-preserving bidding and protocol design before committing to a release date.",
  },
];

export const roadmapLedger = [
  {
    id: "studios-onboarding",
    title: "Self-serve studios, Click Bounties & creator tools",
    blurb:
      "Everything publishers, brands, and UGC creators need to launch, earn 96.5% direct, and get started with just an email or Solana wallet.",
    rows: [
      {
        status: "Live Now",
        deliverable: "3 Self-Serve Studios (Publisher, Advertiser & Creator Studio)",
        detail:
          "Sign in with email (automatic embedded payout wallet) or Phantom, Solflare, or Backpack — zero sales calls, minimum budgets, or crypto setup needed.",
      },
      {
        status: "Live Now",
        deliverable: "1-snippet website ad embed with built-in FTDP Data Union opt-in",
        detail:
          "Drop one lightweight script onto any website for custom-sized ads (Clean, Horizontal, or Vertical reels), instant pause/resume, and optional zero-PII FTDP Data Union earnings — no second script required.",
      },
      {
        status: "Live Now",
        deliverable: "Click Bounties (X verified clicks for Y USDC)",
        detail:
          "Brands fund fixed-price Click Bounties in seconds; creators, websites, and AI agents claim tracked links solo or with automatic team splits — bot-shielded, 96.5% direct payout (3.5% fee).",
      },
      {
        status: "Live Now",
        deliverable: "Paid Creator Video Briefs (RFV), Generative AI Studio & Creator AI Twins",
        detail:
          "Brands post upfront + royalty video briefs. Creators bring their own AI image/video providers (OpenAI, Google Imagen/Veo, fal.ai, Runway, Replicate, Luma, Stability, xAI, or custom) and let AI Twins draft pitches in 1 click.",
      },
      {
        status: "Live Now",
        deliverable: "Four verified ad formats + live Comment Protocol integration",
        detail:
          "Display banners, video prerolls, dynamic ads, creator video sponsorships, and AI chat sponsor cards — plus live deployments across TopNews.network, Streamy.rocks, RateMy.video, and CommentProtocol.com.",
      },
      {
        status: "Upcoming",
        deliverable: "Connected TV (CTV) & streaming ad stitching",
        detail:
          "Bring verified video watch-time proofs to smart-TV apps and live streaming feeds using the same open receipt format.",
      },
    ],
  },
  {
    id: "ai-agents-ftdp",
    title: "AI agents, Hosted MCP & FTDP Data Unions",
    blurb:
      "Privacy-safe data feeds and open agent rails so humans and AI assistants can buy, optimize, and settle ads safely with strict dollar caps.",
    rows: [
      {
        status: "Live Now",
        deliverable: "Hosted Remote MCP Server (16 tools, 3 resources) & OpenAPI 3.1",
        detail:
          "Zero-install AI assistant endpoint at /mcp plus machine-readable OpenAPI 3.1, agent.json, and llms.txt discovery for Claude, Cursor, LangGraph, and custom agents.",
      },
      {
        status: "Live Now",
        deliverable: "AI Campaign Agents (Co-Pilot & Autopilot) with Kill Switch & 24h caps",
        detail:
          "Run Panorama's free built-in optimizer or connect Claude, OpenAI, Gemini, Grok, or OpenRouter — guarded by hard 24-hour dollar limits, a live spend log, and a 1-click Emergency Kill Switch.",
      },
      {
        status: "Live Now",
        deliverable: "4 Canonical FTDP v3.6.0 Data Unions ($0.15–$0.50 USDC/query, 96.5% payout)",
        detail:
          "Includes du_ai_training_verified ($0.50/query powered by Living History App v3.6.0 & verified B2B websites) and ftdp-panorama-behavioral-ad-union ($0.25/query), backed by ZK-Validium zero-PII proofs (Solana + Arweave), Solana L1 force-revoke, Ed25519 capability keycards, and 96.5% publisher / 3.5% Fair Trade Data Foundation split.",
      },
      {
        status: "Live Now",
        deliverable: "FTDP Post-SSL Verified Permission Manifest, Regional Legal Wording & Send-Gate",
        detail:
          "Live /.well-known/ftdp-consent.json manifest (Verified Permission padlock), Post-SSL headers (X-FTDP-Consent-Proof / X-FTDP-Receipt / X-FTDP-Manifest), dynamic regional legal wording (2026-04-v1 for GDPR, CCPA, TCPA, EU AI Act & Global), Send-Gate quiet-hours protection, ftdp-snippet.js v1.7.0, and 60s signed sub-processor deletion certificates.",
      },
      {
        status: "Live Now",
        deliverable: "Full Ads Manager Pro Suite (3-Tier Hierarchy, Drafts, Catalogs, 50/50 Tests & RBAC)",
        detail:
          "Campaigns → Ad Sets → Ads table with bulk actions, slide-over draft editing, zero-PII geo/language/device targeting, Shopify/WooCommerce product catalogs, 50/50 split & holdout lift tests, 24/7 automated rules with alerts, agency team roles, scheduled reports, CSV exports, and hosted Coinbase/Stripe Link USDC top-up sessions.",
      },
      {
        status: "Live Now",
        deliverable: "FTDP Zero-Cookie Retargeting & First-Party Context-Slot Auctions",
        detail:
          "Ed25519-signed offers, weekly rotating k ≥ 20 cohorts, ZK HMAC-SHA256 frequency caps, lookalike seeds, blind Already-Bought exclusions, warm category abandonment pools, and verified human attention multipliers (up to 1.85×) — zero cookies, zero tracking pixels.",
      },
      {
        status: "Live Now",
        deliverable: "Creative Self-Healing, A2A Deal Room, CPA Outcomes, KYA Trust & x402 USDC",
        detail:
          "Automatic creative rotation when clicks dip, per-viewer frequency caps, automated Deal Room quoting, pay-per-sale (CPA) escrows, Know-Your-Agent trust ratings, and instant HTTP 402 USDC micro-buying.",
      },
      {
        status: "In progress",
        deliverable: "Standalone npm publisher package (@panorama/publisher-sdk)",
        detail:
          "Publish our verified publisher embed helpers, HMAC ingestion utilities, and decisionToken helpers to npm alongside the existing 1-line HTML snippet.",
      },
    ],
  },
  {
    id: "proof-settlement",
    title: "RISC Zero 3.1 verification & instant Solana payouts",
    blurb:
      "Tamper-proof human view verification and automatic 96.5% direct revenue splitting running live on Solana Mainnet-Beta.",
    rows: [
      {
        status: "Live Now",
        deliverable: "RISC Zero zkVM 3.1 Proof of Impression (all 6 verification circuits)",
        detail:
          "Proves display viewability (VIEWABILITY_V1, ≥45% for 0.75s), video watch milestones (PLAYBACK_QUARTILES_V1), dynamic ad renders (DYNAMIC_RENDER_V1), AI chat sponsor citations (AGENT_CITATION_V1), zero-biometric human traffic cohorts (HUMAN_TRAFFIC_V1), and clean-room multi-touch creator attribution (CREATOR_ATTRIBUTION_V1) with zero personal data.",
      },
      {
        status: "Live Now",
        deliverable: "Automatic Solana revenue splitter (7 templates) & wallet claim portal",
        detail:
          "Splits SOL and USDC across creators, comment threads, video remixers, publisher co-ops, Data Unions, infra workers, and referrals — with private wallet claims that block duplicate withdrawals.",
      },
      {
        status: "Live Now",
        deliverable: "Live Solana Mainnet-Beta smart contracts",
        detail:
          "panorama-market (ANaRsxFPsw6CSfsHw9iAb9qa85fCswDwy2gntK5qEpzA), panorama-splitter (BraVN2Vj4poPhZubdhdfdh9WykVZKuwXz4pHFboAjkXZ), and comment-protocol (3ft8KQ6hA98SdfH3j8RDVpfpFCHpzoZn4zsVRUzVaPdY) live today.",
      },
      {
        status: "Live Now",
        deliverable: "Daily Campaign Audit Receipts (Arweave + Solana Memo + Offline CLI)",
        detail:
          "Verified impressions and clicks batch daily into zero-PII RFC-6962 SHA-256 Merkle roots with private salted spend by default, permanent Arweave Turbo DA, Solana SPL Memo v2 anchors, clickable links inside Advertiser & Publisher Studio, and the free scripts/verify-campaign.mjs offline verifier.",
      },
      {
        status: "Live Now",
        deliverable: "Public live network health & Marketplace",
        detail:
          "Real-time verified activity counters on /marketplace/protocol-status plus live Click Bounties, FTDP Data Unions, and Deal Room boards on /marketplace.",
      },
    ],
  },
  {
    id: "security-governance",
    title: "Security hardening, governance & future roadmap",
    blurb:
      "Strict privacy protections, internal security hardening (Phase 4 independent external audit upcoming), and what we're building next for enterprise brands.",
    rows: [
      {
        status: "Live Now",
        deliverable: "Internal security hardening remediated (270+ automated tests; Phase 4 external audit upcoming)",
        detail:
          "Hardened strict browser security headers, magic-byte upload checks, tamper-proof ad tickets, Privy ES256 JWKS auth, x402 payment binding, and encrypted BYO API key storage — all verified by automated regression tests.",
      },
      {
        status: "Live Now",
        deliverable: "Helius Server-Side RPC Proxy, Dynamic Priority Fees & Reactive Splitter Webhooks",
        detail:
          "Browser connections stay keyless via same-origin /api/solana/rpc and cached getProgramAccountsV2 indexing (/api/onchain/market), while settlements, x402 payments, and split pools use Helius dynamic priority fees, optional Helius Sender, and instant webhook-triggered vault syncs.",
      },
      {
        status: "Live Now",
        deliverable: "Durable managed Postgres persistence on Railway + Neon",
        detail:
          "Transactional storage with enforced TLS, replay-protected receipts, and automatic FTDP signal forwarding.",
      },
      {
        status: "In progress",
        deliverable: "Independent third-party smart-contract audit & hardware multisig handover",
        detail:
          "Moving smart-contract admin keys into a hardware-backed multi-signature vault alongside an independent third-party audit while early Mainnet limits remain conservative.",
      },
      {
        status: "Upcoming",
        deliverable: "Embedded enterprise card invoicing & ERP/Parquet accounting connectors",
        detail:
          "Build on top of today's hosted Coinbase/Stripe Link USDC top-ups and CSV exports with direct in-app corporate card invoicing and automated NetSuite/QuickBooks/Parquet exports.",
      },
      {
        status: "Research",
        deliverable: "Zero-knowledge blind ad auctions (zkRTB)",
        detail:
          "Verify audience group eligibility privately during real-time auctions without ever revealing who is browsing.",
      },
    ],
  },
];

export const horizonNear = {
  title: "Next Up — Guarded Mainnet-Beta Hardening (0–60 days)",
  intro:
    "All core studios, Click Bounties, FTDP Data Unions, AI agents, and Solana contracts are live today. Next we complete formal governance handover and packaging.",
  bullets: [
    "Move contract admin and upgrade permissions to a hardware-backed multi-signature vault (Squads v4).",
    "Complete an independent third-party Solana smart-contract audit alongside our public build verification.",
    "Publish standalone npm packaging for the publisher embed SDK and expand automated settlement monitoring.",
  ],
};

export const horizonMid = {
  title: "Mid term (60–180 days)",
  intro:
    "Expand into big-screen Connected TV and make accounting effortless for growing brands and media teams.",
  bullets: [
    "Ship Connected TV (CTV) and streaming video ad emitters using the same verified watch-time receipts as web.",
    "Expand today's CSV report exports with Parquet data-warehouse connectors and automated ERP accounting sync.",
    "Launch standard OpenRTB compatibility so legacy ad tools can plug straight into verified Panorama inventory.",
  ],
};

export const horizonLater = {
  title: "Later & research",
  intro:
    "Deeper privacy-preserving auctions and traditional enterprise checkout.",
  bullets: [
    "Prototype private blind-bidding auctions (zkRTB) that match eligible groups without ever exposing viewer identity.",
    "Add native embedded corporate card & net-terms invoicing alongside today's hosted Coinbase/Stripe Link on-ramps and direct Solana USDC.",
    "Expand regional category rules and brand-safety policies enforced automatically during ad verification.",
  ],
};

export const risksAndDependencies = [
  "Third-party smart-contract audit scheduling shapes how quickly early Mainnet volume limits expand.",
  "Solana RPC reliability directly affects payout confirmation speed; dedicated RPC endpoints and capped fees keep settlements smooth.",
  "RISC Zero proving hardware determines batch sizes for keeping verification costs pennies per thousand impressions.",
  "Connected TV partner timelines move independently; clean open standards keep Panorama decoupled from any single device vendor.",
];
