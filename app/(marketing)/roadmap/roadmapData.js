/**
 * Granular roadmap content for /roadmap.
 * Status values: "Live Now" | "Implemented" | "In progress" | "Upcoming" | "Research"
 */

export const deliveryLabels = [
  {
    status: "Live Now",
    meaning:
      "Shipped to production on panoramaprotocol.com (or the primary public deployment); no feature flag required for the described behavior.",
  },
  {
    status: "Implemented",
    meaning:
      "Built in the current codebase or sibling repos and usable in local/staging stacks; may rely on env flags, sample data, or operator wiring before it is considered production-hardened.",
  },
  {
    status: "In progress",
    meaning:
      "Actively being extended or hardened this cycle: APIs, UX, or infra are partially complete and the direction is committed.",
  },
  {
    status: "Upcoming",
    meaning:
      "Sequenced work with a clear product intent and rough ordering; scope and timelines can still move as dependencies land.",
  },
  {
    status: "Research",
    meaning:
      "Exploratory: technical or market validation, prototypes, or standards alignment before we commit to a delivery milestone.",
  },
];

/** Section header row in the ledger + detail rows */
export const roadmapLedger = [
  {
    id: "public-surfaces",
    title: "Public surfaces & developer experience",
    blurb:
      "Marketing site, API documentation surface, and trust-oriented demos that explain how ingestion, proof, and settlement connect.",
    rows: [
      {
        status: "Live Now",
        deliverable: "Unified SiteNav across marketing, marketplace, and SaaS header",
        detail:
          "Single navigation model (About dropdown, API, Roadmap, marketplace entry points) so orientation does not change when users cross app boundaries.",
      },
      {
        status: "Live Now",
        deliverable: "API page (/docs) as canonical HTTP + repo map",
        detail:
          "Endpoint table (health, auth nonce/verify, public offers, ingest impression/click, debug state), curl examples, and links into repository search for market, dash, and SaaS repos.",
      },
      {
        status: "Live Now",
        deliverable: "Live PoI demos: /demo (display-first) and /ad-network (display + video lab)",
        detail:
          "Viewability-gated PanoramaDisplayAd, streaming-style PanoramaVideoAd with quartile hooks, consent + correlation IDs, and POST to market-api /ingest/impression when NEXT_PUBLIC_API_URL is reachable. Proof readout via AdNetworkProofStrip (journal digest sim aligned with RISC Zero guest tags — no zkVM in the bundle).",
      },
      {
        status: "Live Now",
        deliverable: "Thematic education pages (Data Unions, dCommerce, Proof of Impression)",
        detail:
          "Dedicated long-form pages linked from primary nav to explain inventory models, commerce adjacency, and verifiable impression story.",
      },
      {
        status: "Live Now",
        deliverable: "Integrations hub (Comment Protocol × Panorama)",
        detail:
          "First integration guide under /integrations/comment-protocol: embed asset, marketplace placement deep link, live-style preview, and copy that states deploy boundaries vs Panorama-owned surfaces.",
      },
      {
        status: "Implemented",
        deliverable: "Mobile-responsive tables, code blocks, and nav wrapping",
        detail:
          "Horizontal scroll shells for wide ledgers, wrapping monospace examples, tighter padding under ~560px, and flex-wrap on top navigation.",
      },
      {
        status: "In progress",
        deliverable: "Living “site text export” for audits and localization prep",
        detail:
          "Maintain a concatenated text artifact of site copy paths so compliance, brand, and future l10n passes can diff without spelunking JSX.",
      },
      {
        status: "Upcoming",
        deliverable: "Versioned API changelog section on /docs",
        detail:
          "Structured breaking-change log tied to market-api semver or deploy tags; includes migration notes for publisher-sdk event schema bumps.",
      },
      {
        status: "Upcoming",
        deliverable: "OpenAPI / typed client generation from SERVICES_API.md",
        detail:
          "Publish machine-readable spec (or generated SDK stubs) so integrators can lint requests in CI instead of hand-maintaining examples only.",
      },
    ],
  },
  {
    id: "ad-network",
    title: "UGC & display ad network (publisher surfaces)",
    blurb:
      "End-user ad units, ingestion envelopes, and trust UI that turn creator and publisher inventory into verifiable impressions — the path from “slot in React” to market-api and the prover lane.",
    rows: [
      {
        status: "Live Now",
        deliverable: "Panorama ad React surfaces on the marketing site",
        detail:
          "PanoramaAdProvider, PanoramaDisplayAd, PanoramaVideoAd, and AdNetworkProofStrip shipped in-repo; /ad-network exercises display + video together; /demo centers a single real-style display creative as the primary live story.",
      },
      {
        status: "Implemented",
        deliverable: "Shared client lib for ingest + digest binding (lib/ad-network)",
        detail:
          "Typed config, impression IDs, consent gating, simulated RISC Zero receipt fields (VIEWABILITY_V1 / PLAYBACK_QUARTILES_V1), and fetch toward /ingest/impression — structured so risc0-prover can consume the same journal story without forking payloads.",
      },
      {
        status: "Implemented",
        deliverable: "Comment Protocol × Panorama integration paths",
        detail:
          "Integrations page, embed sample, marketplace rows, and placement deep links so adjacent UGC inventory (e.g. Comment Protocol stars) can reserve Panorama-backed slots with consistent copy.",
      },
      {
        status: "In progress",
        deliverable: "Exec mode: real receipts from risc0-prover",
        detail:
          "UI documents exec (prover service) vs sim (digest only in-browser); wire market-api / proof-worker to attach verifier-facing bundles from the Rust prover for batches that opt in.",
      },
      {
        status: "In progress",
        deliverable: "npm publisher SDK (browser + correlation helpers)",
        detail:
          "Same delivery as ingestion workstream ‘Publisher SDK: npm package’ — extract /demo and /ad-network patterns into one semver’d package with /docs examples matching market-api validation.",
      },
      {
        status: "Implemented",
        deliverable: "Minimal display ad decision API (GET /v1/display/ads)",
        detail:
          "market-api resolves placementId (+ optional publisherId) to an active line item + creative; landing PanoramaAdProvider fetches by default and binds decisionId/creativeId into signed impressions. Next: multi-creative rotation, frequency caps, and auth on decision for production.",
      },
      {
        status: "Upcoming",
        deliverable: "Decision depth: multi-creative rotation, frequency caps, geo/device signals",
        detail:
          "Extend /v1/display/ads with weighted rotation, per-user cap state, and optional context signals while keeping the same impression envelope and PoI binding.",
      },
      {
        status: "Upcoming",
        deliverable: "CTV / SSAI reference emitters on the same impression contract",
        detail:
          "Server-side and big-screen samples that sign the same fields as web so UGC and long-form inventory land in one settlement graph.",
      },
    ],
  },
  {
    id: "marketplace",
    title: "Marketplace UX & operator workflows",
    blurb:
      "Authenticated and public flows for browsing offers, managing entitlements, and inspecting protocol-backed state in the market UI.",
    rows: [
      {
        status: "Live Now",
        deliverable: "Route-level marketplace experience behind shared layout",
        detail:
          "Home, offers, and purchases routes with cards, tables, and navigation consistent with the rest of the protocol site.",
      },
      {
        status: "Implemented",
        deliverable: "Graceful fallback when live market API data is absent",
        detail:
          "Sample offers, grants, and protocol-state placeholders so the UI remains explorable in demos and during partial outages.",
      },
      {
        status: "Implemented",
        deliverable: "USC listing labels + merged external union catalog",
        detail:
          "Prices display in USC across offer flows; catalog merges real-style rows (Comment Protocol, top news network) with demo listings and placement query scroll/highlight on marketplace home.",
      },
      {
        status: "In progress",
        deliverable: "Offer creation & editing UX aligned with market-api contracts",
        detail:
          "Surface validation errors from the API, preserve draft state, and expose correlation IDs returned on successful mutations.",
      },
      {
        status: "Upcoming",
        deliverable: "Campaign flight dashboard (read-heavy v1)",
        detail:
          "Impressions delivered, spend pacing vs cap, and settlement intent status per campaign with deep links into verifier logs.",
      },
      {
        status: "Upcoming",
        deliverable: "Role-aware marketplace (buyer vs publisher vs admin)",
        detail:
          "Route guards and navigation variants keyed off JWT claims once multi-role tokens are stable in market-api.",
      },
    ],
  },
  {
    id: "saas",
    title: "SaaS portal shell",
    blurb:
      "Customer-facing Next.js starter for onboarding, billing presentation, and tenant-scoped configuration without duplicating marketplace internals.",
    rows: [
      {
        status: "Live Now",
        deliverable: "Branded auth entry (sign-in / sign-up) and shared Panorama header",
        detail:
          "Visual continuity with marketing; correct deep links back to marketplace or docs where appropriate.",
      },
      {
        status: "Implemented",
        deliverable: "Protected shell routes with session establishment",
        detail:
          "Baseline pattern for loading user context and rendering empty states before tenant data APIs are fully wired.",
      },
      {
        status: "In progress",
        deliverable: "Tenant settings: API keys, webhook endpoints, allowed origins",
        detail:
          "CRUD UI backed by future market-api admin routes; v1 may persist to config tables only without billing integration.",
      },
      {
        status: "Upcoming",
        deliverable: "Usage & invoice summaries (read from billing provider)",
        detail:
          "Stripe (or similar) customer portal links plus in-app usage charts keyed off metered impression events.",
      },
    ],
  },
  {
    id: "identity",
    title: "Identity, wallet auth, and session security",
    blurb:
      "Wallet-linked authentication for operators and publishers, JWT issuance, and safe local-development bypasses.",
    rows: [
      {
        status: "Implemented",
        deliverable: "Nonce + signature verify flow (/auth/nonce, /auth/verify)",
        detail:
          "Standard challenge flow documented on /docs; tokens used as bearer credentials on protected HTTP routes.",
      },
      {
        status: "Implemented",
        deliverable: "NEXT_PUBLIC_DEV_BYPASS_AUTH for UI development",
        detail:
          "Skips wallet round-trip when explicitly enabled; stubs protected offer paths so frontend teams are not blocked on local chain setup.",
      },
      {
        status: "In progress",
        deliverable: "Refresh tokens & shorter-lived access JWT rotation",
        detail:
          "Reduce blast radius of leaked tokens; add server-side revocation list hooks for compromised wallets.",
      },
      {
        status: "Implemented",
        deliverable: "Sign-In With Solana (SIWS) message versioning & cluster binding",
        detail:
          "Explicit domain, Ed25519 Base58 signatures, and Solana cluster binding (devnet/mainnet-beta) in signed payloads to prevent phishing and wrong-cluster signatures.",
      },
      {
        status: "Research",
        deliverable: "Passkeys / MPC custody bridges for non-wallet-native buyers",
        detail:
          "Evaluate custodial and semi-custodial patterns that still anchor settlement to on-chain intents where required.",
      },
    ],
  },
  {
    id: "ingestion",
    title: "Ingestion, event contracts, and publisher SDK",
    blurb:
      "Signed impression and click events, schema evolution, and publisher-facing libraries that preserve correlation IDs end to end.",
    rows: [
      {
        status: "Implemented",
        deliverable: "HTTP ingest routes (/ingest/impression, /ingest/click)",
        detail:
          "Documented on /docs as the primary surface for SDK and server-side emitters; payloads carry placement, campaign, and signature fields.",
      },
      {
        status: "In progress",
        deliverable: "Publisher SDK: npm package (browser emitters)",
        detail:
          "Single versioned package (same milestone as UGC ad network workstream) exporting types, consent-aware emit, correlation helpers, and backoff — patterns proven in /demo and /ad-network before extraction.",
      },
      {
        status: "In progress",
        deliverable: "Schema registry & JSON Schema validation at the edge",
        detail:
          "Version field per event; reject unknown versions with actionable errors; publish diff between vN and vN+1.",
      },
      {
        status: "Upcoming",
        deliverable: "Server-side Golang / Node emitter for SSAI partners",
        detail:
          "Reference integration for ad stitching proxies that cannot run browser JS but can sign server-to-server payloads.",
      },
      {
        status: "Upcoming",
        deliverable: "CTV / streaming-stick reference player",
        detail:
          "Android TV–class shell that requests ad decisions, emits playback quartiles, and maps AVOD breaks to the same event envelope as web.",
      },
    ],
  },
  {
    id: "proof-settlement",
    title: "Proof pipeline, verification, and settlement",
    blurb:
      "Workers that move events from raw ingest through verification into settlement intents and adapter execution (including dry-run modes).",
    rows: [
      {
        status: "Implemented",
        deliverable: "Debug /state introspection for pipeline visibility",
        detail:
          "Supports demos and operator debugging; aligns with LOCAL_STACK correlation ID checks across services.",
      },
      {
        status: "In progress",
        deliverable: "Proof worker hardening: idempotency + poison-queue handling",
        detail:
          "Exactly-once effects for settlement intent creation; DLQ with replay tools for stuck correlation IDs.",
      },
      {
        status: "In progress",
        deliverable: "Verifier: policy packs for invalid signature classes",
        detail:
          "Configurable rules for clock skew, duplicate eventId, and mismatched campaign/placement tuples.",
      },
      {
        status: "In progress",
        deliverable: "RISC Zero–oriented journal binding (sim) + prover hand-off design",
        detail:
          "Marketing and demo UIs expose digest + guestTag aligned with VIEWABILITY / PLAYBACK guests; browser stays zkVM-free. Next: optional zk bundle attachment per batch from risc0-prover for buyers who require succinct proofs beyond signed logs.",
      },
      {
        status: "Upcoming",
        deliverable: "Production settlement adapters beyond dryRun",
        detail:
          "On-chain settlement driver with gas budgeting; off-chain ACH/wire ledgering for hybrid deals.",
      },
    ],
  },
  {
    id: "optimization",
    title: "Campaign automation & optimization",
    blurb:
      "Agents and services that translate verified performance into bid/budget adjustments without breaking auditability.",
    rows: [
      {
        status: "Implemented",
        deliverable: "Optimizer agent writing campaign actions post-verification",
        detail:
          "Described in LOCAL_STACK-style E2E docs as the tail of the happy path after settlement marks intents complete.",
      },
      {
        status: "In progress",
        deliverable: "Guardrails: max delta per hour, kill switch, spend caps",
        detail:
          "Deterministic limits on how far automated actions can move bids or budgets without human confirmation.",
      },
      {
        status: "Upcoming",
        deliverable: "Creative rotation suggestions from performance clusters",
        detail:
          "Privacy-preserving aggregation across placements to recommend creative swaps (no raw cross-site profiling in v1).",
      },
      {
        status: "Research",
        deliverable: "Hybrid auctions (reserved + programmatic + private deals)",
        detail:
          "Simulation harness for clearing prices when some demand is verified on-chain and some remains off-chain with delayed attestation.",
      },
    ],
  },
  {
    id: "trust-compliance",
    title: "Trust, abuse prevention, and compliance posture",
    blurb:
      "Rate limits, audit logs, data retention, and regional considerations that surround the core ad pipeline.",
    rows: [
      {
        status: "In progress",
        deliverable: "Per-API-key rate limits and burst control on ingest",
        detail:
          "Protect market-api from abusive emitters; tier limits by tenant plan.",
      },
      {
        status: "Upcoming",
        deliverable: "Structured audit export (CSV + Parquet) for finance review",
        detail:
          "Immutable snapshots of settlement intents joined to proof batch IDs for quarter close.",
      },
      {
        status: "Upcoming",
        deliverable: "Data retention TTLs with publisher-configurable minimums",
        detail:
          "Meet policy floor while allowing longer retention where contracts require provable replay windows.",
      },
      {
        status: "Research",
        deliverable: "Jurisdictional placement rules (geo, category, political)",
        detail:
          "Policy engine that can block serve decisions pre-ingest and at verification time.",
      },
    ],
  },
  {
    id: "zk-rtb",
    title: "zkRTB, auctions, and programmatic depth",
    blurb:
      "Real-time bid paths, supply-path optimization, and privacy-preserving bid streams that build on verified impressions.",
    rows: [
      {
        status: "Research",
        deliverable: "zkRTB prototype: succinct bid eligibility proofs",
        detail:
          "Prove inclusion in audience or budget segment without revealing underlying identifiers to every counterparty.",
      },
      {
        status: "Research",
        deliverable: "Autonomous targeting agents with human-in-the-loop escalation",
        detail:
          "Agents propose segment changes; humans approve before segments bind to live spend in regulated categories.",
      },
      {
        status: "Upcoming",
        deliverable: "OpenRTB adapter shim (server-side translation only)",
        detail:
          "Map classic bid request/response to internal decision objects while keeping Panorama-signed playback as source of truth.",
      },
    ],
  },
];

export const horizonNear = {
  title: "Near term (roughly 0–90 days)",
  intro:
    "Execution focus: harden what operators touch daily (auth, ingest, proof visibility), shrink time-to-first-validated-impression for new publishers, make marketplace + docs truthful mirrors of production behavior, and close the loop from live ad surfaces (/demo, /ad-network) to verifier-ready receipts.",
  bullets: [
    "Connect risc0-prover output to market-api / proof-worker for exec mode batches; keep sim mode for fast local demos and CI.",
    "Ship npm publisher SDK v0 with browser bundle, consent gating, and correlation ID helpers documented beside /docs examples.",
    "Close the loop on offer CRUD error surfaces in marketplace UI; add optimistic UI only where idempotency keys are guaranteed.",
    "Proof worker idempotency + replay CLI documented in LOCAL_STACK; add dashboards for DLQ depth in protocol status views.",
    "JWT rotation design landed behind feature flag; default remains current behavior until integrators confirm header changes.",
    "Expand automated smoke tests: health → nonce (bypass) → public offers → ingest test payload → debug/state snapshot in CI.",
  ],
};

export const horizonMid = {
  title: "Mid term (roughly 90–180 days)",
  intro:
    "Broaden inventory types without forking the event model: CTV reference player, SSAI server emitter, and read-heavy campaign analytics that reuse the same settlement records as web.",
  bullets: [
    "CTV reference app in a public repo with signed playback → ingest mapping and a minimal ad-decision stub server.",
    "Campaign flight dashboard v1: pacing, delivery, settlement intent timeline, and export to CSV for finance.",
    "Tenant API keys + signed webhooks from SaaS shell into market-api admin routes; rotate keys without session invalidation.",
    "Settlement adapter beyond dryRun for one production-grade chain configuration with gas alerts and pause switches.",
    "Begin OpenAPI publication from SERVICES_API.md with CI check that examples in /docs still compile against the spec.",
  ],
};

export const horizonLater = {
  title: "Later & research (order TBD)",
  intro:
    "Higher uncertainty or heavier cross-industry alignment: zkRTB depth, hybrid auctions, advanced policy engines, and non-wallet buyer flows.",
  bullets: [
    "zkRTB prototype tied to a constrained demo network; publish benchmarks (proof time, verifier cost, bid latency impact).",
    "Hybrid auction simulator results + proposed clearing rules; engage demand partners only after simulation coverage thresholds.",
    "Passkey / custodial buyer flows that preserve auditability of spend approval without forcing every media buyer to custody SOL.",
    "Jurisdictional policy engine PoC: category blocklists, political ad windows, and geo fence evaluation at decision time.",
    "Additional cross-product bridges (Streamy, further partners) scoped per integration RFC; Comment Protocol path is already live on-site — extend only where contracts require.",
  ],
};

export const risksAndDependencies = [
  "Live ad demos POST to market-api; if NEXT_PUBLIC_API_URL is wrong or the stack is down, the UI still shows digest state but operators see failed ingest — document this clearly for booth and pilot setups.",
  "Settlement on-chain costs and RPC reliability directly affect whether dryRun remains the default in pilot deployments.",
  "Schema changes to ingest payloads require coordinated publisher-sdk semver bumps; backward compatibility window must be published.",
  "Third-party SSAI and CTV partners move on independent roadmaps; reference implementations reduce coupling but not calendar risk.",
  "Verifier policy complexity can outpace UX: every new rule needs a human-readable explanation in protocol status and /docs.",
];
