/**
 * Delivery ledger for /roadmap.
 * Status values: "Live Now" | "Implemented" | "In progress" | "Upcoming" | "Research"
 */

export const deliveryLabels = [
  {
    status: "Live Now",
    meaning:
      "Running publicly on panoramaprotocol.com and Solana Mainnet-Beta today with no special flags required.",
  },
  {
    status: "Implemented",
    meaning:
      "Built, audited, and tested across the Solana contracts and services; ready for production operator rollout.",
  },
  {
    status: "In progress",
    meaning:
      "Actively underway during our Guarded Mainnet-Beta cycle (multisig handover, external audit, and SDK packaging).",
  },
  {
    status: "Upcoming",
    meaning:
      "Planned and sequenced next as Guarded Mainnet-Beta ramps into full general availability.",
  },
  {
    status: "Research",
    meaning:
      "Early cryptographic prototyping, benchmarking, or protocol design before committing to a release window.",
  },
];

export const roadmapLedger = [
  {
    id: "ad-network",
    title: "Publisher ad units & ad serving",
    blurb:
      "Drop-in React components, iframe embeds, and signed decision APIs that turn web pages and creator videos into verifiable ad slots.",
    rows: [
      {
        status: "Live Now",
        deliverable: "Four interactive ad formats (display, video preroll, dynamic feed, creator video)",
        detail:
          "PanoramaAdProvider, PanoramaDisplayAd, PanoramaVideoAd, PanoramaDynamicAd, PanoramaCreatorVideoPlayer, and AdNetworkProofStrip run live on /demo and /ad-network.",
      },
      {
        status: "Live Now",
        deliverable: "Signed ad decision API (GET /v1/display/ads + decisionToken)",
        detail:
          "Resolves placementId and publisherId to an active campaign and creative on live market-api, returning a signed decisionToken bound into every impression and click.",
      },
      {
        status: "Live Now",
        deliverable: "Comment Protocol × Panorama 300×250 partner integration",
        detail:
          "Hosted iframe reference unit, live preview, marketplace booking link, and shared analytics rollup under /integrations/comment-protocol.",
      },
      {
        status: "In progress",
        deliverable: "Standalone npm publisher SDK (@panorama-protocol/ad-sdk)",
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
          "Big-screen player and server-side ad stitching examples that sign PLAYBACK_QUARTILES_V1 receipts onto the same event schema as web placements.",
      },
    ],
  },
  {
    id: "proof-settlement",
    title: "Solana settlement, O(1) Revenue Splitter & Proof of Impression",
    blurb:
      "Three live Solana Anchor programs, the 7-archetype O(1) SOL/USDC revenue splitter, RISC Zero verification, and automated keeper settlement.",
    rows: [
      {
        status: "Live Now",
        deliverable: "Solana O(1) Revenue Splitter (panorama-splitter v2), 7-Archetype Split Hub & Animated Visualizer",
        detail:
          "Anchor 0.31.1 program (BraVN2Vj4poPhZubdhdfdh9WykVZKuwXz4pHFboAjkXZ) live on Solana Mainnet-Beta splitting SOL & SPL tokens across all 7 archetypes—with real-time animated donut & flow pipes on /marketplace/splits and /demo#splitter-demo.",
      },
      {
        status: "Live Now",
        deliverable: "Real On-Chain Solana Wallet Claim Portal (MemberShare + Verified Merkle Proofs)",
        detail:
          "Connect Phantom, Solflare, or Backpack on /marketplace/splits to scan live Mainnet-Beta MemberShare PDAs, verify SHA-256 Merkle proofs locally against on-chain merkle_root, and sign 1-click self-custodial claims.",
      },
      {
        status: "Live Now",
        deliverable: "Solana Anchor programs (panorama-market & comment-protocol) on Mainnet-Beta",
        detail:
          "panorama-market (ANaRsxFPsw6CSfsHw9iAb9qa85fCswDwy2gntK5qEpzA) and comment-protocol (3ft8KQ6hA98SdfH3j8RDVpfpFCHpzoZn4zsVRUzVaPdY) live and initialized on Solana Mainnet-Beta with a dedicated Treasury.",
      },
      {
        status: "Live Now",
        deliverable: "Live Devnet v2 validator E2E soak test (5/5 on-chain assertions passed)",
        detail:
          "Automated validator-backed E2E suite (e2e-devnet-splitter.mjs) verified chained parent-to-child pushes, temporal share expiry, Merkle claims with replay protection, pause guards, and 2-step admin handover before Mainnet launch.",
      },
      {
        status: "Implemented",
        deliverable: "Atomic settlement → splitter routing & permissionless Splitter Keeper",
        detail:
          "SVM settlement driver atomically bundles record_settlement + sync_pool (with non-blocking chained child-vault pushes) alongside a chunked, priority-fee-capped Keeper crank (splitter-keeper.js).",
      },
      {
        status: "Live Now",
        deliverable: "Sanitized public status API (GET /v1/status/summary)",
        detail:
          "Powers /marketplace/protocol-status with live pipeline counts while keeping internal debug endpoints disabled in production.",
      },
      {
        status: "In progress",
        deliverable: "Production RISC Zero exec batches & configurable verifier policy packs",
        detail:
          "Connecting full self-hosted Rust risc0-prover exec receipts into proof-worker and verifier-api with strict clock-skew, duplicate eventId, decisionToken, and replayable settlement queues.",
      },
    ],
  },
  {
    id: "identity-security",
    title: "Pure Solana wallet auth, Postgres durability & security hardening",
    blurb:
      "Zero-EVM Solana authentication, 3 completed adversarial security audits (42/42 fixes), durable Postgres storage, and Squads v4 governance.",
    rows: [
      {
        status: "Live Now",
        deliverable: "100% pure Solana wallet stack & Sign-In With Solana (SIWS) Ed25519 auth",
        detail:
          "Removed all legacy non-Solana wallet dependencies from panoramaprotocol.com (cutting /marketplace JS bundle roughly in half) with native Phantom, Solflare & Backpack support.",
      },
      {
        status: "Live Now",
        deliverable: "Strict CSP/HSTS headers, HMAC server ingestion & hardened browser embeds",
        detail:
          "Explicit connect-src allowlist (zero bare wildcards), DOM-safe embed loader (zero innerHTML), signed server events on /ingestion/events, and SHA-pinned CI workflows.",
      },
      {
        status: "Implemented",
        deliverable: "Three internal adversarial security audits (42 / 42 findings remediated)",
        detail:
          "Comprehensive audits across panorama-splitter Rust contracts, all 7 market-api engines, Postgres adapter, Keeper, Squads handover script, and browser claim portal—all regression-tested.",
      },
      {
        status: "Live Now",
        deliverable: "Durable Neon PostgreSQL 18 persistence (REQUIRE_POSTGRES=1) on Railway",
        detail:
          "Production market-api runs on managed Neon Postgres 18 with row-locked JSONB transactions, enforced TLS, Helius Mainnet RPC, and verified production safety guards.",
      },
      {
        status: "In progress",
        deliverable: "External third-party Solana smart-contract audit & Squads v4 multisig handover",
        detail:
          "Handing over SplitPool admins & BPF upgrade authority to a hardware-backed Squads v4 Vault PDA via mainnet-governance-handover.mjs alongside an independent third-party audit while TVL remains capped in Guarded Mainnet-Beta.",
      },
      {
        status: "Research",
        deliverable: "Passkey & custodial fiat onboarding for non-crypto media buyers",
        detail:
          "Let traditional brands fund campaigns with familiar login and billing flows while keeping Solana settlement and split vaults auditable.",
      },
    ],
  },
  {
    id: "marketplace-saas",
    title: "Marketplace, operator dashboard & SaaS portal",
    blurb:
      "Interactive data-rich marketplace cards, live RTB scoreboard, protocol status monitoring, and multi-tenant SaaS operator portal.",
    rows: [
      {
        status: "Live Now",
        deliverable: "Redesigned Solana Marketplace with bespoke SVG data graphics & RTB scoreboard",
        detail:
          "Color-coded partner and demo offerings on /marketplace with split donuts, CTV quartile bars, dCommerce funnels, KPI sparklines, and interactive category filters.",
      },
      {
        status: "Live Now",
        deliverable: "Unified navigation across marketing, marketplace, Split Hub, and docs",
        detail:
          "Consistent navigation linking /demo, /ad-network, /marketplace, /marketplace/splits, /marketplace/protocol-status, /data-unions, and /docs.",
      },
      {
        status: "Implemented",
        deliverable: "SaaS portal shell with server-side session cookies",
        detail:
          "Protected Next.js operator portal that keeps internal backend URLs off public pages.",
      },
      {
        status: "In progress",
        deliverable: "Offer creation UX & tenant API key settings",
        detail:
          "Clearer API validation errors, draft persistence, correlation ID readouts on mutations, and tenant webhook/API key management.",
      },
      {
        status: "Upcoming",
        deliverable: "Campaign flight dashboard & CSV/Parquet finance exports",
        detail:
          "Impressions delivered, spend pacing against caps, Solana Explorer settlement links, and downloadable accounting statements.",
      },
    ],
  },
  {
    id: "optimization-zkrtb",
    title: "Campaign automation, Data Unions & zkRTB",
    blurb:
      "Deterministic 7-archetype split engines, privacy-safe cohort dividends, bounded optimizer agents, and zero-knowledge auctions.",
    rows: [
      {
        status: "Implemented",
        deliverable: "Deterministic 7-archetype split engines & SHA-256 Merkle epochs",
        detail:
          "BigInt allocation engines in market-api (POST /v1/splits/:id/compute-epoch) with per-wallet Sybil caps, fail-closed human verification, 25% referral ceilings, and unlinkable SplitPool-bound Merkle proofs.",
      },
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
        deliverable: "OpenRTB server-side translation shim & CI-verified OpenAPI spec",
        detail:
          "Bridge standard programmatic bid requests into Panorama decision objects and publish a generated OpenAPI client schema.",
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
  title: "Next Up — Guarded Mainnet-Beta Hardening (0–60 days)",
  intro:
    "All 3 Solana programs and our Neon Postgres 18 API are live on Mainnet-Beta. Next we lock down hardware-multisig governance, external audit review, and self-serve publisher tooling.",
  bullets: [
    "Transfer SplitPool admins, protocol treasury, and BPF upgrade authorities to a hardware-backed Squads v4 Multisig Vault PDA via mainnet-governance-handover.mjs.",
    "Complete independent third-party Solana smart-contract audit (external auditor handoff brief & deterministic SHA-256 build artifacts prepared).",
    "Deploy the background settlement & Splitter Keeper worker on Railway and connect full self-hosted Rust RISC Zero exec-mode proof batches.",
    "Publish standalone @panorama-protocol/ad-sdk v0 npm package with tenant API keys and signed webhooks.",
  ],
};

export const horizonMid = {
  title: "Mid term (60–180 days)",
  intro:
    "Expand into video/CTV inventory and give advertisers, publishers, and finance teams self-serve reporting.",
  bullets: [
    "Ship a CTV reference player and server-side SSAI emitter signing PLAYBACK_QUARTILES_V1 receipts on the same schema as web.",
    "Launch Campaign Flight Dashboard v1 with spend pacing, verified delivery timelines, Solana Explorer transaction links, and CSV/Parquet finance exports.",
    "Add tenant API keys, signed webhooks, multi-creative rotation, and per-viewer frequency caps.",
    "Publish a machine-readable OpenAPI specification and OpenRTB server-side translation shim.",
  ],
};

export const horizonLater = {
  title: "Later & research",
  intro:
    "Deeper cryptographic auctions, non-wallet buyer onboarding, and programmable cross-network Data Unions.",
  bullets: [
    "Benchmark a constrained zkRTB blind-bidding prototype (proving latency, verifier cost, and auction clearing speed) settling directly into O(1) SplitPools.",
    "Build passkey / fiat-friendly onboarding so traditional media buyers can fund campaigns without managing Solana wallets directly.",
    "Add jurisdictional placement policies (category blocklists, geo rules, and compliance windows) enforced at decision and verification time.",
  ],
};

export const risksAndDependencies = [
  "External third-party smart-contract audit scheduling and capped initial TVL limits govern Mainnet-Beta ramp speed.",
  "Solana RPC reliability and fee spikes directly affect settlement latency; dedicated RPC endpoints, chunked keeper batches, and hard-capped priority fees mitigate congestion.",
  "RISC Zero proving time and hardware cost determine batching sizes for exec mode—batching multiple impressions per proof keeps unit costs low.",
  "CTV and SSAI partner timelines move independently; clean reference implementations keep Panorama decoupled from any single hardware vendor.",
];
