/**
 * Delivery ledger for /roadmap.
 * Status values: "Live Now" | "Implemented" | "In progress" | "Upcoming" | "Research"
 */

export const deliveryLabels = [
  {
    status: "Live Now",
    meaning:
      "Running publicly on panoramaprotocol.com today with no special flags required.",
  },
  {
    status: "Implemented",
    meaning:
      "Built and tested in the Solana codebase (devnet / local stack); ready for staging or operator rollout.",
  },
  {
    status: "In progress",
    meaning:
      "Actively being built or hardened in the current cycle with committed APIs and UX.",
  },
  {
    status: "Upcoming",
    meaning:
      "Planned and sequenced next; scope may refine as earlier milestones finish.",
  },
  {
    status: "Research",
    meaning:
      "Early prototyping, benchmarking, or protocol design before committing to a release window.",
  },
];

export const roadmapLedger = [
  {
    id: "ad-network",
    title: "Publisher ad units & ad serving",
    blurb:
      "The drop-in React components, iframe embeds, and decision APIs that turn web pages and creator videos into verifiable ad slots.",
    rows: [
      {
        status: "Live Now",
        deliverable: "Four interactive ad formats (display, video preroll, dynamic feed, creator video)",
        detail:
          "PanoramaAdProvider, PanoramaDisplayAd, PanoramaVideoAd, PanoramaDynamicAd, PanoramaCreatorVideoPlayer, and AdNetworkProofStrip run live on /demo and /ad-network.",
      },
      {
        status: "Implemented",
        deliverable: "Signed ad decision API (GET /v1/display/ads + decisionToken)",
        detail:
          "Resolves placementId and publisherId to an active campaign and creative, returning a signed decisionToken bound into every impression and click.",
      },
      {
        status: "Live Now",
        deliverable: "Comment Protocol × Panorama 300×250 partner integration",
        detail:
          "Hosted iframe reference unit, live preview, marketplace booking link, and shared analytics rollup under /integrations/comment-protocol.",
      },
      {
        status: "In progress",
        deliverable: "Standalone npm publisher SDK",
        detail:
          "Extract the React helpers, consent gate, viewability checks, and correlation ID utilities into one versioned npm package for external sites.",
      },
      {
        status: "Upcoming",
        deliverable: "Multi-creative rotation, frequency caps, and context signals",
        detail:
          "Add weighted rotation, per-viewer frequency limits, and optional geo/device filters to /v1/display/ads without changing the impression schema.",
      },
      {
        status: "Upcoming",
        deliverable: "Connected TV (CTV) & SSAI reference emitters",
        detail:
          "Big-screen player and server-side ad stitching examples that sign playback quartiles onto the same event schema as web placements.",
      },
    ],
  },
  {
    id: "proof-settlement",
    title: "Solana settlement & Proof of Impression",
    blurb:
      "The core verification loop: checking viewability and playback via RISC Zero, verifying receipts, and recording payouts on Solana.",
    rows: [
      {
        status: "Live Now",
        deliverable: "Solana O(1) Revenue Splitter (panorama-splitter) & 7-Archetype Split Hub",
        detail:
          "Anchor 0.31.1 program (E9q52F6RRPGMb4yatWW1AzyNEiMuB9FhMpDcWvwrQuJf) live on Solana devnet splitting SOL & SPL tokens (USDC) across all 7 pool archetypes—Publisher Syndicates (with chained vaults), Zero-PII Data Unions, UGC Creative, Comment Threads, Streamy Video, Prover/Optimizer Infra, and Time-Bounded Referrals—interactive at /marketplace/splits.",
      },
      {
        status: "Implemented",
        deliverable: "Solana Anchor program (panorama-market)",
        detail:
          "Anchor 0.31.1 program (6NSU4y7nZggS6xSj9k6ChFgyU2DyTBZpVCq74wjg2hKY) live and initialized on Solana devnet managing six PDAs: market_config, deployment, offer, grant, access_record, and settlement.",
      },
      {
        status: "Implemented",
        deliverable: "Pluggable Solana settlement worker (svm, svmSim, dryRun)",
        detail:
          "Records verified settlement intents on Solana via Anchor record_settlement or SPL Memo in svm mode, with svmSim and dryRun for fast local development.",
      },
      {
        status: "Implemented",
        deliverable: "Sanitized public status API (GET /v1/status/summary)",
        detail:
          "Powers /marketplace/protocol-status with live pipeline counts while keeping internal debug endpoints disabled in production.",
      },
      {
        status: "In progress",
        deliverable: "Production RISC Zero exec batches (risc0-prover → verifier-api)",
        detail:
          "Browser previews VIEWABILITY_V1 and PLAYBACK_QUARTILES_V1 digests in sim mode; wiring proof-worker to attach full Rust prover receipts for production exec batches.",
      },
      {
        status: "In progress",
        deliverable: "Proof worker idempotency & dead-letter replay",
        detail:
          "Guarantee exactly-once settlement intent creation per verified batch, with replay tooling for transient RPC or network hiccups.",
      },
      {
        status: "In progress",
        deliverable: "Configurable verifier policy packs",
        detail:
          "Strict rules for clock skew, duplicate eventIds, missing decisionTokens, and mismatched placement/campaign pairs.",
      },
    ],
  },
  {
    id: "identity-security",
    title: "Solana wallet auth & security hardening",
    blurb:
      "Sign-In With Solana (SIWS), server-side session hygiene, HMAC server ingestion, and automated security checks.",
    rows: [
      {
        status: "Implemented",
        deliverable: "Sign-In With Solana (SIWS) Ed25519 authentication",
        detail:
          "Single-use 5-minute nonces bound to domain and Solana cluster (/market_public/accounts/nonce & /verify), issuing short-lived bearer JWTs.",
      },
      {
        status: "Implemented",
        deliverable: "HMAC-SHA256 server ingestion & hardened browser embeds",
        detail:
          "Signed server-to-server events on /ingestion/events, DOM-safe embed loader (zero innerHTML), strict CSP/HSTS headers, and SHA-pinned CI security workflows.",
      },
      {
        status: "In progress",
        deliverable: "Token rotation & wallet revocation hooks",
        detail:
          "Shorten access token lifetimes with refresh rotation and immediate server-side revocation for compromised keys.",
      },
      {
        status: "In progress",
        deliverable: "Per-tenant rate limiting on ingest routes",
        detail:
          "Tiered burst controls protecting market-api from runaway scripts or abusive traffic.",
      },
      {
        status: "Research",
        deliverable: "Passkey & custodial onboarding for non-crypto buyers",
        detail:
          "Let traditional media buyers fund campaigns with familiar login and billing flows while keeping Solana settlement auditable.",
      },
    ],
  },
  {
    id: "marketplace-saas",
    title: "Marketplace, operator dashboard & SaaS portal",
    blurb:
      "Interfaces for listing placements, buying campaigns, monitoring Solana settlements, and managing multi-tenant teams.",
    rows: [
      {
        status: "Live Now",
        deliverable: "Unified navigation across marketing, marketplace, and docs",
        detail:
          "One consistent header across product pages, live demos, API docs, and marketplace routes.",
      },
      {
        status: "Implemented",
        deliverable: "Solana marketplace offers & graceful demo fallbacks",
        detail:
          "Browse partner placements (Comment Protocol, TopNews Network) and sample offers with direct placement deep links and Solana Explorer links.",
      },
      {
        status: "Implemented",
        deliverable: "SaaS portal shell with server-side session cookies",
        detail:
          "Protected Next.js operator portal that keeps internal backend URLs off public pages.",
      },
      {
        status: "In progress",
        deliverable: "Offer creation UX & API key settings",
        detail:
          "Clearer API validation errors, draft persistence, correlation ID readouts on mutations, and tenant webhook/API key management.",
      },
      {
        status: "Upcoming",
        deliverable: "Campaign flight dashboard & finance exports",
        detail:
          "Impressions delivered, spend pacing against caps, Solana settlement links, and CSV/Parquet exports for accounting.",
      },
    ],
  },
  {
    id: "optimization-zkrtb",
    title: "Campaign automation, Data Unions & zkRTB",
    blurb:
      "Privacy-safe cohort bidding, automated budget pacing with hard guardrails, and zero-knowledge real-time auctions.",
    rows: [
      {
        status: "Implemented",
        deliverable: "Rule-based optimizer agent",
        detail:
          "Reads verified campaign delivery and posts bounded pacing/budget adjustments back to market-api.",
      },
      {
        status: "In progress",
        deliverable: "Optimizer safety guardrails",
        detail:
          "Hard max-delta-per-hour limits, spend caps, and one-click kill switches so automated agents never overspend.",
      },
      {
        status: "Upcoming",
        deliverable: "OpenRTB server-side translation shim",
        detail:
          "Bridge standard programmatic bid requests into Panorama decision objects while keeping Proof of Impression as the billing source of truth.",
      },
      {
        status: "Upcoming",
        deliverable: "OpenAPI spec & CI-verified API examples",
        detail:
          "Publish a machine-readable OpenAPI schema so integrators can generate typed clients and validate requests in CI.",
      },
      {
        status: "Implemented",
        deliverable: "Deterministic 7-archetype split engines & SHA-256 Merkle epochs",
        detail:
          "BigInt allocation engines in market-api (POST /v1/splits/:id/compute-epoch) with Sybil caps, bot-spam filtering, 25% referral ceilings, and unlinkable SplitPool-bound Merkle proofs for Data Unions and community pools.",
      },
      {
        status: "Research",
        deliverable: "zkRTB blind bidding",
        detail:
          "Prove audience cohort eligibility in zero knowledge without leaking viewer identity, settling directly into Panorama O(1) Solana splitter vaults.",
      },
    ],
  },
];

export const horizonNear = {
  title: "Near term (0–90 days)",
  intro:
    "Harden the core Solana ad loop so outside publishers can go from zero to their first verified, settled impression in minutes.",
  bullets: [
    "Connect full RISC Zero exec-mode proof bundles from risc0-prover into proof-worker and verifier-api (keeping sim mode for fast local dev and CI).",
    "Publish npm publisher SDK v0 bundling consent gating, viewability checks, and correlation ID helpers.",
    "Deploy and soak-test panorama-market on Solana devnet with real svm settlement runs and replayable dead-letter queues.",
    "Finish offer creation error handling and add per-tenant rate limiting on ingest endpoints.",
    "Automate end-to-end CI smoke tests across health, SIWS auth, ad decisions, ingestion, verification, and /v1/status/summary.",
  ],
};

export const horizonMid = {
  title: "Mid term (90–180 days)",
  intro:
    "Expand into video/CTV inventory and give advertisers and finance teams self-serve reporting.",
  bullets: [
    "Ship a CTV reference player and server-side SSAI emitter signing the exact same impression schema as web.",
    "Launch Campaign Flight Dashboard v1 with spend pacing, verified delivery timelines, Solana transaction links, and CSV exports.",
    "Add tenant API keys, signed webhooks, and multi-creative rotation with frequency caps.",
    "Publish an OpenAPI specification generated from SERVICES_API.md with automated checks against /docs examples.",
  ],
};

export const horizonLater = {
  title: "Later & research",
  intro:
    "Deeper cryptographic auctions, non-wallet buyer onboarding, and programmable Data Union splits.",
  bullets: [
    "Benchmark a constrained zkRTB prototype (proving latency, verifier cost, and auction clearing speed).",
    "Build passkey / fiat-friendly onboarding so traditional brands can buy inventory without managing Solana wallets directly.",
    "Connect panorama-market settlement payouts directly into panorama-splitter parent and child vaults on devnet and prepare mainnet-beta audits.",
    "Add jurisdictional placement policies (category blocklists, geo rules, and compliance windows) enforced at decision and verification time.",
  ],
};

export const risksAndDependencies = [
  "Solana RPC reliability and fee spikes directly affect settlement latency; retries, idempotency keys, and priority fee caps are required before mainnet-beta.",
  "RISC Zero proving time and hardware cost determine batching sizes for exec mode—batching multiple impressions per proof keeps unit costs low.",
  "Ingest schema updates must ship with clear versioning and backward-compatibility windows so external publisher embeds never silently break.",
  "CTV and SSAI partner timelines move independently; clean reference implementations keep Panorama decoupled from any single hardware vendor.",
];
