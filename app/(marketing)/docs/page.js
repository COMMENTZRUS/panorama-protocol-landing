import Link from "next/link";
import { DocsCodeBlock, DocsEndpointExplorer } from "@/components/marketing/DocsCodeBlock";

export const metadata = {
  title: "Developer Documentation & API Reference — Panorama Protocol",
  description:
    "Complete developer documentation for Panorama Protocol on Solana Mainnet-Beta: Publisher Embed SDK, custom ad space dimensions, Sign-In With Solana (SIWS), HTTP API reference, UGC RFV Marketplace, O(1) Revenue Splits, and Anchor programs.",
};

const PROD_API_URL = "https://panorama-market-api-production.up.railway.app";
const gh = (repo) => `https://github.com/COMMENTZRUS/${repo}`;

const apiEndpoints = [
  // Public & Health
  {
    method: "GET",
    path: "/health",
    category: "Public & Status",
    auth: "Public",
    note: "Service readiness, Solana cluster (mainnet-beta), active storage backend (postgres/sqlite), programId, and selfServe flag.",
  },
  {
    method: "GET",
    path: "/openapi.json",
    category: "Public & Status",
    auth: "Public",
    note: "Machine-readable OpenAPI 3 specification for market-api endpoints and schemas.",
  },
  {
    method: "GET",
    path: "/v1/status/summary",
    category: "Public & Status",
    auth: "Public",
    note: "Sanitized public pipeline counters (impressions, proofs, settlements) powering /marketplace/protocol-status.",
  },

  // Auth & Account Profile
  {
    method: "POST",
    path: "/market_public/accounts/nonce",
    category: "Auth & Profile",
    auth: "Public",
    note: "Issue a single-use 5-minute Sign-In With Solana (SIWS) challenge bound to a Base58 Solana wallet public key and cluster.",
  },
  {
    method: "POST",
    path: "/market_public/accounts/verify",
    category: "Auth & Profile",
    auth: "Ed25519 Sig",
    note: "Verify the Ed25519 Base58 signature against the issued nonce and return a bearer JWT (roles: viewer, self_serve, advertiser, publisher, creator, operator).",
  },
  {
    method: "GET / PUT",
    path: "/v1/account/profile",
    category: "Auth & Profile",
    auth: "Owner / JWT",
    note: "Read or update the signed-in user's workspace profile (role: publisher | advertiser | creator, displayName, website, payoutWallet, bio, portfolioUrl).",
  },

  // Publishers & Custom Ad Spaces
  {
    method: "POST",
    path: "/v1/publishers/self-register",
    category: "Publishers & Spaces",
    auth: "SIWS JWT",
    note: "Permissionless wallet-scoped publisher onboarding: registers a site/app, mints a deterministic publisherId, activates a starter slot, and returns an embed snippet.",
  },
  {
    method: "GET",
    path: "/v1/publishers/mine",
    category: "Publishers & Spaces",
    auth: "SIWS JWT",
    note: "Inspect the authenticated wallet's publisher profile, active placements, and dimension-aware embed code.",
  },
  {
    method: "GET / POST",
    path: "/v1/publishers/spaces",
    category: "Publishers & Spaces",
    auth: "Owner / JWT",
    note: "List your wallet/account-owned ad spaces with live impressions, clicks, CTR, and verified proofs — or create a custom-sized space (width 100–1200 px, height 50–1200 px) with CPM floor and payout wallet.",
  },
  {
    method: "PATCH / DELETE",
    path: "/v1/publishers/spaces/:placementId",
    category: "Publishers & Spaces",
    auth: "Space Owner",
    note: "Resize custom W×H dimensions, update CPM floor, toggle active/paused status, or delete a publisher ad space.",
  },
  {
    method: "GET",
    path: "/v1/self-serve/placements",
    category: "Publishers & Spaces",
    auth: "Public",
    note: "List all active open publisher ad spaces (including custom W×H dimensions and floor CPM) plus '*' for network-wide targeting.",
  },
  {
    method: "GET",
    path: "/v1/publisher/:publisherId/analytics",
    category: "Publishers & Spaces",
    auth: "Public",
    note: "Per-publisher rollup of impressions, clicks, CTR, and verified proofs across all active placements.",
  },

  // Advertisers & Campaigns
  {
    method: "GET / POST",
    path: "/v1/advertiser/campaigns",
    category: "Advertisers",
    auth: "Owner / JWT",
    note: "List your account-scoped campaigns with live delivery metrics, or launch a campaign with magic-byte-verified banner upload (PNG/JPEG/WebP/GIF) or HTTPS creative URL, target placement/dimensions, and CPM bid.",
  },
  {
    method: "PATCH / DELETE",
    path: "/v1/advertiser/campaigns/:lineItemId",
    category: "Advertisers",
    auth: "Campaign Owner",
    note: "Pause/resume delivery, adjust CPM bid or daily budget, update click URL, or delete a campaign (automatically cleans orphaned uploaded assets).",
  },
  {
    method: "POST",
    path: "/v1/self-serve/ads",
    category: "Advertisers",
    auth: "SIWS JWT",
    note: "Atomic wallet-authenticated ad launcher for /marketplace/self-serve: upload banner creative and go live immediately on '*' or any self-serve slot.",
  },
  {
    method: "GET / PATCH",
    path: "/v1/self-serve/ads/mine, /v1/self-serve/ads/:lineItemId",
    category: "Advertisers",
    auth: "SIWS JWT",
    note: "Inspect and pause/resume or adjust bids on your own wallet's live self-serve ads.",
  },
  {
    method: "GET",
    path: "/v1/analytics/campaigns/:id/summary",
    category: "Advertisers",
    auth: "Public",
    note: "Campaign-level summary of impressions, clicks, CTR, spend, and proof verification state.",
  },

  // UGC RFV Marketplace
  {
    method: "GET / POST",
    path: "/v1/rfv/requests",
    category: "UGC RFV",
    auth: "Public / Owner",
    note: "Browse open brand Request-for-Video (RFV) briefs or post a new campaign brief with bounty USDC, target aspect ratio, deliverables, and deadline.",
  },
  {
    method: "PATCH / DELETE",
    path: "/v1/rfv/requests/:id",
    category: "UGC RFV",
    auth: "Brand Owner",
    note: "Edit brief details, toggle open/paused/closed status, or delete a brand RFV brief.",
  },
  {
    method: "GET",
    path: "/v1/rfv/submissions",
    category: "UGC RFV",
    auth: "Public / Filter",
    note: "List UGC creator video submissions filtered by rfvId, ownerKey, or status.",
  },
  {
    method: "POST",
    path: "/v1/rfv/requests/:id/submissions",
    category: "UGC RFV",
    auth: "Creator",
    note: "Submit a creator UGC video URL, pitch note, and payout wallet against an open brand RFV brief.",
  },
  {
    method: "PATCH / DELETE",
    path: "/v1/rfv/submissions/:id",
    category: "UGC RFV",
    auth: "Brand / Creator",
    note: "Brand owner approves or rejects a submission (matchesOwner enforced; seeded briefs protected); creator withdraws pending submissions.",
  },

  // Display Ad Serving & Proof of Impression
  {
    method: "GET",
    path: "/v1/display/ads",
    category: "Serving & PoI",
    auth: "Public",
    note: "Ad decision for placementId (+ optional publisherId, adType, viewerKey): returns winning campaign, creative assetUrl, clickUrl, decisionId, and server-signed decisionToken.",
  },
  {
    method: "POST",
    path: "/ingest/impression",
    category: "Serving & PoI",
    auth: "decisionToken",
    note: "Submit a viewability-gated impression bound to server-signed decisionToken and x-ecosystem-correlation-id.",
  },
  {
    method: "POST",
    path: "/ingest/click",
    category: "Serving & PoI",
    auth: "decisionToken",
    note: "Submit a click-through event bound to the same decisionToken and correlationId.",
  },
  {
    method: "GET",
    path: "/v1/display/analytics",
    category: "Serving & PoI",
    auth: "Public",
    note: "Live placement rollup, daily timeseries, and recent proof pipeline events (supports range and recentLimit query params).",
  },
  {
    method: "GET",
    path: "/v1/display/events",
    category: "Serving & PoI",
    auth: "Public",
    note: "Cursor-paginated stream of verified impression and click events with creativeId and proof status.",
  },
  {
    method: "GET",
    path: "/v1/creator-videos/:id/playback",
    category: "Serving & PoI",
    auth: "Public",
    note: "Creator-hosted video playback manifest with sponsor preroll creative and quartile tracking hooks.",
  },
  {
    method: "POST",
    path: "/ingestion/events",
    category: "Serving & PoI",
    auth: "HMAC-SHA256",
    note: "Server-to-server signed event ingestion with idempotency keys for backend workers and SSAI emitters.",
  },

  // Revenue Splits & Merkle Proofs
  {
    method: "GET / POST",
    path: "/v1/splits",
    category: "Revenue Splits",
    auth: "Public / JWT",
    note: "List registered Solana SplitPools across all 7 archetypes (UGC, Comment Thread, Streamy Video, Publisher Co-Op, Data Union, Infra, Referral) or register a new pool.",
  },
  {
    method: "POST",
    path: "/v1/splits/:id/compute-epoch",
    category: "Revenue Splits",
    auth: "Pool Owner JWT",
    note: "Run any of the 7 BigInt conservation allocation engines (dryRun preview or persisted double-hashed SHA-256 Merkle epoch matching panorama-splitter byte-for-byte).",
  },
  {
    method: "GET",
    path: "/v1/splits/:id/epochs/:epochIndex/proof/:wallet",
    category: "Revenue Splits",
    auth: "Public",
    note: "Fetch a claimant's verified SHA-256 inclusion proof and leaf allocation for self-custodial on-chain claim_merkle_epoch.",
  },

  // Marketplace Catalog
  {
    method: "GET",
    path: "/market_public/:marketAddress/offers",
    category: "Marketplace",
    auth: "Public",
    note: "List public on-chain and catalog ad placement offers for a Solana market address.",
  },
  {
    method: "POST / PATCH / DELETE",
    path: "/market/:marketAddress/offers, /campaigns, /placements",
    category: "Marketplace",
    auth: "SIWS JWT",
    note: "Tenant-isolated CRUD for self_serve and operator wallets to publish and manage marketplace offers, campaigns, and placements.",
  },
];

const embedConfigRows = [
  {
    key: "apiUrl",
    type: "string (required)",
    defaultVal: "—",
    desc: `HTTPS origin of market-api (production: ${PROD_API_URL}). HTTP loopback is only accepted when the host page is on localhost.`,
  },
  {
    key: "publisherId",
    type: "string (required)",
    defaultVal: "—",
    desc: "Your publisher identifier (e.g., pub_acme_news) generated from /saas/publisher or POST /v1/publishers/self-register.",
  },
  {
    key: "placementId",
    type: "string (required)",
    defaultVal: "—",
    desc: "Target ad space slug (e.g., slot-header-728x90). Used to fetch matching advertiser creatives and attribute revenue.",
  },
  {
    key: "mountId",
    type: "string",
    defaultVal: "[data-panorama-root]",
    desc: "DOM element ID where the verified ad container mounts. Falls back to the first [data-panorama-root] element if omitted.",
  },
  {
    key: "width",
    type: "integer (100–1200)",
    defaultVal: "300",
    desc: "Target slot width in CSS pixels. Supports IAB presets (300×250, 728×90, 970×250, 160×600, 320×50) or any custom integer.",
  },
  {
    key: "height",
    type: "integer (50–1200)",
    defaultVal: "250",
    desc: "Target slot height in CSS pixels. Rendered responsively with max-width: 100%; height: auto.",
  },
  {
    key: "filmReel",
    type: "\"none\" | \"horizontal\" | \"vertical\"",
    defaultVal: "\"none\"",
    desc: "Display frame style: clean frame with no sprockets (\"none\"), top & bottom 35mm cinema rails (\"horizontal\"), or left & right vertical rails (\"vertical\").",
  },
  {
    key: "assetOrigin",
    type: "string (HTTPS)",
    defaultVal: "https://panoramaprotocol.com",
    desc: "Pinned origin allowed for relative and absolute creative images (alongside apiUrl origin) to prevent cross-origin creative spoofing.",
  },
  {
    key: "correlationId",
    type: "string (optional)",
    defaultVal: "crypto.randomUUID()",
    desc: "Optional end-to-end trace ID propagated in x-ecosystem-correlation-id from ad decision through proof verification and settlement.",
  },
  {
    key: "consentGranted",
    type: "boolean (optional)",
    defaultVal: "true",
    desc: "Set false when your CMP indicates the visitor opted out; the loader halts ad fetches and displays a paused state.",
  },
];

const mainnetPrograms = [
  {
    program: "panorama-market",
    address: "ANaRsxFPsw6CSfsHw9iAb9qa85fCswDwy2gntK5qEpzA",
    role: "Marketplace access control, deployments, offers, grant renewals, and verified settlement records.",
    instructions:
      "register_deployment, transfer_deployment_owner, set_deployment_active, add_offer, remove_offer, purchase_offer, record_access, record_settlement",
  },
  {
    program: "panorama-splitter",
    address: "BraVN2Vj4poPhZubdhdfdh9WykVZKuwXz4pHFboAjkXZ",
    role: "O(1) u128 SOL/SPL revenue splitter with 7 pool archetypes, child-pool chaining, zero-share holding, and double-hashed SHA-256 Merkle epochs.",
    instructions:
      "initialize_pool, add_member, deposit_sol, deposit_spl, claim_sol, claim_spl, push_claim_to_child_pool, publish_merkle_epoch, claim_merkle_epoch",
  },
  {
    program: "comment-protocol",
    address: "3ft8KQ6hA98SdfH3j8RDVpfpFCHpzoZn4zsVRUzVaPdY",
    role: "Permissionless on-chain comment registry powering verified community engagement and Comment-to-Earn pools.",
    instructions:
      "create_user_profile, post_comment_direct, vote_comment, delete_comment · Config PDA: FJ1YaWtKidE3Y7JTmMkyaYVnSrZUP13B6LKPBN7gdG4R · Open AppRegistry (panorama-public): DQQSVhyd1B12Via1UKnyYe2HDa1EkVehBTZDMLzJCvcg",
  },
];

const EMBED_SNIPPET = `<!-- Panorama Verified Ad Space (728x90) -->
<div id="panorama-slot-header-leaderboard"></div>
<script>
  window.__PANORAMA_AD__ = {
    apiUrl: "${PROD_API_URL}",
    assetOrigin: "https://panoramaprotocol.com",
    publisherId: "pub_your_site",
    placementId: "header-leaderboard",
    mountId: "panorama-slot-header-leaderboard",
    width: 728,
    height: 90,
    filmReel: "none", // "none" | "horizontal" | "vertical"
    consentGranted: true
  };
</script>
<script async src="https://panoramaprotocol.com/embed/panorama-display-loader.js"></script>`;

const SIWS_CURL = `# 1. Request a 5-minute single-use SIWS challenge
curl -X POST ${PROD_API_URL}/market_public/accounts/nonce \\
  -H "Content-Type: application/json" \\
  -d '{
    "data": {
      "type": "market_accounts",
      "attributes": { "account_address": "<YOUR_SOLANA_BASE58_PUBKEY>" }
    }
  }'

# 2. Sign the returned message with Ed25519 (Phantom, Solflare, Backpack, or Keypair)
# 3. Exchange signature + nonce for a Bearer JWT
curl -X POST ${PROD_API_URL}/market_public/accounts/verify \\
  -H "Content-Type: application/json" \\
  -d '{
    "data": {
      "type": "market_accounts",
      "attributes": {
        "account_address": "<YOUR_SOLANA_BASE58_PUBKEY>",
        "nonce": "<NONCE_FROM_STEP_1>",
        "signature": "<BASE58_ED25519_SIGNATURE>",
        "role": "self_serve"
      }
    }
  }'`;

const HEALTH_CURL = `# Live health check (Solana Mainnet-Beta + Postgres)
curl ${PROD_API_URL}/health

# OpenAPI 3 specification
curl ${PROD_API_URL}/openapi.json

# Public pipeline metrics (impressions, verified proofs, settlements)
curl ${PROD_API_URL}/v1/status/summary`;

const SPACES_CURL = `# Create a custom 970x250 publisher ad space
curl -X POST ${PROD_API_URL}/v1/publishers/spaces \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer <SIWS_JWT>" \\
  -d '{
    "ownerKey": "<YOUR_OWNER_KEY_OR_WALLET>",
    "siteName": "Acme Crypto Daily",
    "siteUrl": "https://acmedaily.example",
    "slotName": "Article Hero Billboard",
    "width": 970,
    "height": 250,
    "floorCpm": 4.5,
    "payoutWallet": "<SOLANA_PAYOUT_PUBKEY>"
  }'

# Resize dimensions or pause/resume an existing space
curl -X PATCH ${PROD_API_URL}/v1/publishers/spaces/<PLACEMENT_ID> \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer <SIWS_JWT>" \\
  -d '{ "ownerKey": "<YOUR_OWNER_KEY_OR_WALLET>", "width": 728, "height": 90, "status": "active" }'`;

const CAMPAIGN_AND_RFV_CURL = `# Launch an advertiser campaign targeting any open space (or "*" network-wide)
curl -X POST ${PROD_API_URL}/v1/advertiser/campaigns \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer <SIWS_JWT>" \\
  -d '{
    "ownerKey": "<YOUR_OWNER_KEY_OR_WALLET>",
    "campaignName": "Q1 Product Launch",
    "placementId": "*",
    "bidCpm": 3.25,
    "dailyBudget": 150,
    "width": 728,
    "height": 90,
    "creativeUrl": "https://panoramaprotocol.com/adexample.png",
    "clickUrl": "https://yourbrand.example/offer"
  }'

# Post a brand Request-for-Video (RFV) brief for UGC creators
curl -X POST ${PROD_API_URL}/v1/rfv/requests \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer <SIWS_JWT>" \\
  -d '{
    "ownerKey": "<YOUR_OWNER_KEY_OR_WALLET>",
    "brandName": "Acme Hardware",
    "title": "30-second unboxing & first-impressions reel",
    "brief": "Show setup in under 30s with clear audio and CTA overlay.",
    "budgetUsd": 500,
    "aspectRatio": "9:16",
    "deliverables": "1x 30s vertical MP4 + raw hook cut"
  }'`;

const SERVE_AND_INGEST_CURL = `# 1. Request ad decision + server-signed decisionToken
curl "${PROD_API_URL}/v1/display/ads?placementId=demo-display-stars-leaderboard&publisherId=pub_landing_ad_network"

# 2. Emit viewability-checked impression (>= 45% visible for >= 750 ms)
curl -X POST ${PROD_API_URL}/ingest/impression \\
  -H "Content-Type: application/json" \\
  -H "x-ecosystem-correlation-id: corr-demo-1" \\
  -d '{
    "eventId": "evt_001",
    "placementId": "demo-display-stars-leaderboard",
    "campaignId": "cmp_panorama_display_network_seed",
    "correlationId": "corr-demo-1",
    "publisherId": "pub_landing_ad_network",
    "surface": "display",
    "decisionToken": "<SIGNED_TOKEN_FROM_STEP_1>",
    "ctx": { "viewabilityRatio": 0.72, "dwellMs": 1000 }
  }'

# 3. Query live placement analytics & verified proof counts
curl "${PROD_API_URL}/v1/display/analytics?range=7d"`;

const SPLITS_CURL = `# List all active Solana SplitPools (7 archetypes)
curl ${PROD_API_URL}/v1/splits

# Dry-run or persist a SHA-256 Merkle Epoch using a pool's BigInt engine
curl -X POST ${PROD_API_URL}/v1/splits/<SPLIT_POOL_ID>/compute-epoch \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer <POOL_OWNER_SIWS_JWT>" \\
  -d '{ "epochIndex": 1, "totalPoolLamports": "1000000000", "dryRun": true }'

# Fetch a claimant's Merkle inclusion proof for on-chain claim_merkle_epoch
curl ${PROD_API_URL}/v1/splits/<SPLIT_POOL_ID>/epochs/1/proof/<CLAIMANT_SOLANA_WALLET>`;

const SDK_TS_SNIPPET = `import { PublicKey, TransactionInstruction } from "@solana/web3.js";
import {
  PANORAMA_MARKET_PROGRAM_PUBKEY,
  findMarketConfigPda,
  findDeploymentPda,
  findOfferPda,
  findAccessGrantPda,
  buildPurchaseOfferInstructionData,
  buildTransferDeploymentOwnerInstructionData,
  buildSetDeploymentActiveInstructionData,
  toBytes32Seed,
} from "@commentzrus/protocol-sdk";

// Derive canonical Solana Mainnet-Beta PDAs
const [marketConfigPda] = findMarketConfigPda(PANORAMA_MARKET_PROGRAM_PUBKEY);
const deploymentSeed = toBytes32Seed("topnews-display-prod");
const [deploymentPda] = findDeploymentPda(deploymentSeed, PANORAMA_MARKET_PROGRAM_PUBKEY);
const [offerPda] = findOfferPda(deploymentPda, 1n, PANORAMA_MARKET_PROGRAM_PUBKEY);
const [grantPda] = findAccessGrantPda(offerPda, buyerPubkey, PANORAMA_MARKET_PROGRAM_PUBKEY);

// Build Anchor instruction data (supports renewing an existing grant account)
const purchaseData = buildPurchaseOfferInstructionData({
  maxPriceLamports: 250_000_000n, // 0.25 SOL cap
});

// Admin governance helpers added in the post-audit hardening release
const transferOwnerData = buildTransferDeploymentOwnerInstructionData({
  newOwner: newOwnerPubkey,
});
const setActiveData = buildSetDeploymentActiveInstructionData({ active: true });`;

export default function DocsPage() {
  return (
    <article className="page docs">
      <header className="docs__header">
        <p className="eyebrow">Developer Documentation</p>
        <h1>Build on Panorama Protocol</h1>
        <p className="docs__lede">
          Complete technical reference for integrating Panorama on <strong>Solana Mainnet-Beta</strong>: drop-in
          publisher ad embeds with custom dimensions, self-serve advertiser &amp; UGC RFV APIs, Sign-In With Solana
          (SIWS), Proof of Impression ingestion, O(1) Merkle revenue splits, and Anchor programs.
        </p>

        <div className="docs__status-row" aria-label="Live environment status">
          <span className="docs__badge docs__badge--live">● Solana Mainnet-Beta Live</span>
          <a
            href={`${PROD_API_URL}/health`}
            target="_blank"
            rel="noopener noreferrer"
            className="docs__badge"
          >
            API: panorama-market-api-production.up.railway.app ↗
          </a>
          <a
            href={`${PROD_API_URL}/openapi.json`}
            target="_blank"
            rel="noopener noreferrer"
            className="docs__badge"
          >
            OpenAPI 3 Spec (/openapi.json) ↗
          </a>
        </div>

        <nav className="docs__toc" aria-label="Documentation sections">
          <a href="#quickstart">Quickstart</a>
          <a href="#embed-sdk">Publisher Embed SDK</a>
          <a href="#auth">Auth &amp; Workspaces</a>
          <a href="#api">HTTP API Reference</a>
          <a href="#recipes">Code Recipes</a>
          <a href="#solana">Solana Programs &amp; SDK</a>
          <a href="#how-it-fits">Architecture</a>
          <a href="#security">Security Model</a>
          <a href="#services">Local Stack</a>
          <a href="#repos">Repositories</a>
        </nav>
      </header>

      <section className="copy docs__section" id="quickstart">
        <h2>60-second quickstart</h2>
        <p className="docs__prose">
          Panorama is fully permissionless — choose your integration surface to get started in under a minute without
          operator approval.
        </p>
        <div className="docs__quick-grid">
          <div className="docs__quick-card">
            <h3>1. Publishers (Monetize Any Site)</h3>
            <p>
              Create custom-sized ad spaces (<code>100–1200 × 50–1200 px</code>), set your floor CPM and Solana payout
              wallet, and paste one async script tag onto your site.
            </p>
            <Link href="/saas/publisher">Open Publisher Studio →</Link>
          </div>
          <div className="docs__quick-card">
            <h3>2. Advertisers &amp; Brands</h3>
            <p>
              Upload a banner (PNG/JPEG/WebP/GIF) to target open publisher slots with live CTR &amp; proof metrics, or
              post a Request-for-Video (RFV) brief for UGC creators.
            </p>
            <Link href="/saas/advertiser">Open Advertiser Console →</Link>
          </div>
          <div className="docs__quick-card">
            <h3>3. Protocol &amp; On-Chain Builders</h3>
            <p>
              Authenticate via Sign-In With Solana (SIWS), call the HTTP API directly, or interact with our three live
              Mainnet-Beta Anchor programs using <code>@commentzrus/protocol-sdk</code>.
            </p>
            <a href="#solana">Jump to Solana Programs →</a>
          </div>
        </div>
      </section>

      <section className="copy docs__section" id="embed-sdk">
        <h2>Publisher Embed SDK (<code>panorama-display-loader.js</code>)</h2>
        <p className="docs__prose">
          Mount a verified, viewability-gated Panorama display slot on any HTML page, Next.js app, or CMS using a
          single async script. The loader builds every node via DOM APIs (zero <code>innerHTML</code>), sets{" "}
          <code>referrerPolicy=&quot;no-referrer&quot;</code> on ad images, pins creative origins, and automatically
          emits a signed Proof-of-Impression event after the slot stays at least <strong>45% visible</strong> in the
          viewport for <strong>750 ms</strong>.
        </p>

        <DocsCodeBlock code={EMBED_SNIPPET} label="HTML · Drop-in Publisher Embed" />

        <h3>Configuration reference (<code>window.__PANORAMA_AD__</code>)</h3>
        <div className="docs__table-scroll">
          <table className="docs__table" aria-label="Panorama embed loader configuration">
            <thead>
              <tr>
                <th>Field</th>
                <th>Type</th>
                <th>Default</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              {embedConfigRows.map((row) => (
                <tr key={row.key}>
                  <td>
                    <code>{row.key}</code>
                  </td>
                  <td>{row.type}</td>
                  <td>
                    <code>{row.defaultVal}</code>
                  </td>
                  <td>{row.desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="docs__aside">
          Need a pre-filled snippet for your exact site dimensions? Generate one visually in the{" "}
          <Link href="/saas/publisher">Publisher Dashboard</Link> or the{" "}
          <Link href="/integrations/comment-protocol">Comment Protocol Integration Guide</Link>.
        </p>
      </section>

      <section className="copy docs__section" id="auth">
        <h2>Authentication, Workspaces &amp; Ownership</h2>
        <p className="docs__prose">
          Panorama supports two complementary authentication modes so both everyday ecommerce operators and Solana
          native developers can operate securely:
        </p>
        <ul className="docs__list">
          <li>
            <strong>SaaS Workspace Sign-In (Email, Social, or Wallet):</strong> Operators sign in at{" "}
            <Link href="/saas/signup">/saas/signup</Link> and choose a workspace (<strong>Publisher</strong>,{" "}
            <strong>Advertiser</strong>, or <strong>UGC Creator</strong>). Account profiles (<code>GET/PUT /v1/account/profile</code>),
            spaces, campaigns, and RFV briefs are strictly isolated to the signed-in <code>ownerKey</code> and linked
            Solana wallet. Setting a separate payout wallet on a space never changes ownership of that space.
          </li>
          <li>
            <strong>Programmatic Sign-In With Solana (SIWS):</strong> Request a 5-minute single-use challenge from{" "}
            <code>POST /market_public/accounts/nonce</code>, sign it with your Solana Ed25519 keypair, and exchange it
            at <code>POST /market_public/accounts/verify</code> for a Bearer JWT. Attach{" "}
            <code>Authorization: Bearer &lt;token&gt;</code> on protected endpoints.
          </li>
          <li>
            <strong>CORS &amp; Transport:</strong> Production API responses enforce HTTPS, strict security headers,
            rate limits, and explicit CORS methods (<code>GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS</code>).
          </li>
        </ul>

        <h3>SIWS login flow (Production Mainnet-Beta API)</h3>
        <DocsCodeBlock code={SIWS_CURL} label="bash · Sign-In With Solana (SIWS)" />
      </section>

      <section className="copy docs__section" id="api">
        <h2>HTTP API Reference</h2>
        <p className="docs__prose">
          Production clients target <code>{PROD_API_URL}</code> (configurable via{" "}
          <code>NEXT_PUBLIC_API_URL</code>; defaults to <code>http://localhost:4010</code> in local development). Filter
          by domain or search for any route below, and click <strong>Copy</strong> on any path for the full production
          URL.
        </p>

        <DocsEndpointExplorer endpoints={apiEndpoints} baseUrl={PROD_API_URL} />
      </section>

      <section className="copy docs__section" id="recipes">
        <h2>Copy-paste API recipes</h2>

        <h3>1. Health, OpenAPI &amp; live pipeline summary</h3>
        <DocsCodeBlock code={HEALTH_CURL} label="bash · Health & Status" />

        <h3>2. Create &amp; resize a custom Publisher Ad Space</h3>
        <DocsCodeBlock code={SPACES_CURL} label="bash · Publisher Custom Spaces" />

        <h3>3. Launch an Advertiser Campaign &amp; post a UGC RFV brief</h3>
        <DocsCodeBlock code={CAMPAIGN_AND_RFV_CURL} label="bash · Campaigns & RFV" />

        <h3>4. Serve an ad, emit a Proof-of-Impression event &amp; read analytics</h3>
        <DocsCodeBlock code={SERVE_AND_INGEST_CURL} label="bash · Ad Serving & Ingestion" />

        <h3>5. Compute a Merkle Split Epoch &amp; fetch a claimant proof</h3>
        <DocsCodeBlock code={SPLITS_CURL} label="bash · O(1) Revenue Splits" />
      </section>

      <section className="copy docs__section" id="solana">
        <h2>Solana Mainnet-Beta Programs &amp; SDK</h2>
        <p className="docs__prose">
          Settlement, marketplace access control, O(1) revenue splitting, and verified community engagement are live on{" "}
          <strong>Solana Mainnet-Beta</strong> across three Anchor 0.31.1 programs:
        </p>

        <div className="docs__table-scroll">
          <table className="docs__table" aria-label="Solana Mainnet-Beta Anchor programs">
            <thead>
              <tr>
                <th>Program</th>
                <th>Mainnet-Beta Program ID</th>
                <th>Role &amp; Core Instructions</th>
              </tr>
            </thead>
            <tbody>
              {mainnetPrograms.map((p) => (
                <tr key={p.program}>
                  <td>
                    <code>{p.program}</code>
                  </td>
                  <td>
                    <code>{p.address}</code>
                  </td>
                  <td>
                    <strong>{p.role}</strong>
                    <br />
                    <span style={{ opacity: 0.85 }}>
                      Instructions: <code>{p.instructions}</code>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h3>Using <code>@commentzrus/protocol-sdk</code> (TypeScript)</h3>
        <p className="docs__prose">
          Derive canonical PDAs and build Anchor instruction buffers for <code>panorama-market</code> (including
          existing-grant renewal on <code>purchase_offer</code> and post-audit deployment ownership controls{" "}
          <code>transfer_deployment_owner</code> &amp; <code>set_deployment_active</code>):
        </p>
        <DocsCodeBlock code={SDK_TS_SNIPPET} label="typescript · @commentzrus/protocol-sdk" />

        <h3>Seven on-chain SplitPool archetypes</h3>
        <ul className="docs__list">
          <li>
            <strong>UGC Creative Pool (<code>ugc_creative</code>):</strong> Weights verified impressions and clicks
            with BigInt lamport conservation.
          </li>
          <li>
            <strong>Comment Thread Pool (<code>comment_thread</code>):</strong> Splits ad revenue across host site,
            original author, top-upvoted verified commenters (with Sybil/upvote caps), and protocol treasury.
          </li>
          <li>
            <strong>Streamy Video Remix Chain (<code>streamy_video</code>):</strong> Splits primary creator,
            collaborators, and verified quartile clippers.
          </li>
          <li>
            <strong>Publisher Co-Op (<code>publisher_coop</code>):</strong> Aggregates multi-publisher syndicate slots
            with verifiable share weights.
          </li>
          <li>
            <strong>Zero-PII Data Union (<code>data_union</code>):</strong> Distributes opt-in dataset revenue via
            double-hashed SHA-256 Merkle epochs with per-wallet Sybil caps.
          </li>
          <li>
            <strong>Infra Prover &amp; Optimizer (<code>infra_prover</code>):</strong> Rewards proof generation and
            pacing infrastructure operators.
          </li>
          <li>
            <strong>Time-Bounded Referral Bounties (<code>referral</code>):</strong> Excludes expired referrals and
            enforces a 25% hard cap on referral payouts.
          </li>
        </ul>
      </section>

      <section className="copy docs__section" id="how-it-fits">
        <h2>System architecture &amp; data flow</h2>
        <p className="docs__prose">
          Every impression follows one auditable path from the visitor&apos;s browser through cryptographic proofing to
          Solana settlement. A single <strong>correlation ID</strong> links every hop end to end without storing viewer
          PII inside proofs.
        </p>
        <div className="docs__flow" aria-label="Panorama Solana data flow diagram">
          {`Publisher site (panorama-display-loader.js / React embed / iframe)
        │ GET /v1/display/ads  ──►  returns creative + server-signed decisionToken
        │ POST /ingest/impression & /ingest/click (after consent + 45%/750ms viewability)
        ▼
market-api :4010  ──►  Neon PostgreSQL 18 in prod / SQLite locally
        │              (spaces, campaigns, RFVs, events, proofs, splits, settlements)
        │ proof-worker polls pending jobs
        ▼
proof-worker  ──►  risc0-prover :4020 (VIEWABILITY_V1 / PLAYBACK_QUARTILES_V1)  ──►  verifier-api :4011
        │                                                                                  │
        │ verified receipt                                                                 │ checks image ID + policy
        ▼                                                                                  ▼
market-api (marks verified & queues settlement intent)  ◄──────────────────────────────────┘
        │
        ├──► settlement worker (CHAIN_ADAPTER_MODE=svm | svmSim | dryRun)
        │         ├──► panorama-market   (Mainnet-Beta: ANaRsxFPsw6CSfsHw9iAb9qa85fCswDwy2gntK5qEpzA)
        │         └──► panorama-splitter (Mainnet-Beta: BraVN2Vj4poPhZubdhdfdh9WykVZKuwXz4pHFboAjkXZ)
        │
        └──► optimizer-agent (pacing & budget adjustments within guardrails)`}
        </div>
      </section>

      <section className="copy docs__section" id="security">
        <h2>Security &amp; post-audit hardening</h2>
        <p className="docs__prose">
          Both the off-chain stack and on-chain Anchor programs enforce defense-in-depth invariants verified by
          automated regression suites (70 backend API tests, 17 frontend security tests, and 41+ Rust/SDK tests):
        </p>
        <ul className="docs__list">
          <li>
            <strong>Zero-<code>innerHTML</code> embed loader:</strong> <code>panorama-display-loader.js</code>{" "}
            constructs all nodes programmatically, pins allowed creative origins, enforces{" "}
            <code>referrerPolicy=&quot;no-referrer&quot;</code>, and rejects non-HTTPS or script URI schemes.
          </li>
          <li>
            <strong>Magic-byte creative verification:</strong> All self-serve and advertiser banner uploads verify real
            PNG, JPEG, WebP, or GIF magic bytes rather than trusting MIME headers.
          </li>
          <li>
            <strong>Ed25519 SIWS replay protection &amp; strict tenant isolation:</strong> Nonces expire after 5
            minutes and are single-use; read-only viewer tokens cannot mutate pools or campaigns; all space, campaign,
            and RFV mutations enforce strict owner matching.
          </li>
          <li>
            <strong>On-chain audit remediations:</strong> <code>panorama-market</code> enforces explicit deployment
            ownership with <code>transfer_deployment_owner</code> &amp; <code>set_deployment_active</code> and validates
            market/offer binding on grant renewals. <code>panorama-splitter</code> uses double-hashed SHA-256 Merkle
            leaves, zero-share holding protection, strict <code>u64</code> bounds, and{" "}
            <code>EpochClaimReceipt</code> owner/length/discriminator validation against pre-funding griefing.
          </li>
        </ul>
      </section>

      <section className="copy docs__section" id="services">
        <h2>Core services &amp; local quickstart</h2>
        <ul className="docs__list">
          <li>
            <strong>market-api</strong> (<code>:4010</code>) — SIWS wallet auth, SaaS spaces/campaigns/RFV CRUD, ad
            decisions with signed <code>decisionToken</code> issuance, impression/click ingestion, 7 revenue split
            engines, and OpenAPI docs. Persists to Neon PostgreSQL in production or <code>data.sqlite</code> locally.
          </li>
          <li>
            <strong>verifier-api</strong> (<code>:4011</code>) — Validates proof receipts across deterministic and RISC
            Zero lanes against configured image ID allowlists and replay rules.
          </li>
          <li>
            <strong>risc0-prover</strong> (<code>:4020</code>) — Rust prover service running <code>VIEWABILITY_V1</code>{" "}
            and <code>PLAYBACK_QUARTILES_V1</code> guests (<code>dev</code> locally; <code>exec</code> in production).
          </li>
          <li>
            <strong>proof-worker</strong> — Polls pending impressions from <code>market-api</code>, requests proofs,
            submits receipts to <code>verifier-api</code>, and queues settlement intents.
          </li>
          <li>
            <strong>settlement</strong> — Executes verified settlement intents through a pluggable Solana driver:{" "}
            <code>svm</code> (live Anchor <code>record_settlement</code>), <code>svmSim</code> (local simulation), or{" "}
            <code>dryRun</code>.
          </li>
          <li>
            <strong>optimizer-agent</strong> — Evaluates verified campaign performance and writes bounded pacing and
            budget adjustments back to <code>market-api</code>.
          </li>
        </ul>

        <h3>Run locally</h3>
        <p className="docs__prose">
          Clone{" "}
          <a href={gh("panorama-protocol-market-main")} target="_blank" rel="noopener noreferrer">
            panorama-protocol-market-main
          </a>{" "}
          and start the backend stack with <code>.\scripts\dev-stack.ps1</code> (Windows) or{" "}
          <code>docker compose up</code>, then start{" "}
          <a href={gh("panorama-protocol-landing")} target="_blank" rel="noopener noreferrer">
            panorama-protocol-landing
          </a>{" "}
          so the web app runs on <code>http://localhost:3000</code> and the API on <code>http://localhost:4010</code>.
          For UI-only work without a wallet round-trip, local dev supports <code>NEXT_PUBLIC_DEV_BYPASS_AUTH=true</code>{" "}
          (hard-disabled in production builds).
        </p>
      </section>

      <section className="copy docs__section" id="repos">
        <h2>Ecosystem repositories</h2>
        <div className="docs__table-scroll">
          <table className="docs__table" aria-label="Panorama Protocol repositories">
            <thead>
              <tr>
                <th>Repository</th>
                <th>What it owns</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <a href={gh("panorama-protocol-market-main")} target="_blank" rel="noopener noreferrer">
                    panorama-protocol-market-main
                  </a>
                </td>
                <td>
                  Core backend stack (<code>market-api</code>, <code>proof-worker</code>, <code>verifier-api</code>,{" "}
                  <code>risc0-prover</code>, Solana <code>settlement</code>, <code>optimizer-agent</code>),{" "}
                  <code>packages/publisher-sdk</code>, and <code>packages/shared-types</code>.
                </td>
              </tr>
              <tr>
                <td>
                  <a href={gh("commentzrus-ecosystem-contracts")} target="_blank" rel="noopener noreferrer">
                    commentzrus-ecosystem-contracts
                  </a>
                </td>
                <td>
                  Solana Mainnet-Beta Anchor programs (<code>panorama-splitter</code>, <code>panorama-market</code>,{" "}
                  <code>comment-protocol</code>) and the TypeScript <code>@commentzrus/protocol-sdk</code> package.
                </td>
              </tr>
              <tr>
                <td>
                  <a href={gh("panorama-protocol-landing")} target="_blank" rel="noopener noreferrer">
                    panorama-protocol-landing
                  </a>
                </td>
                <td>
                  Public website, Role-Based SaaS Workspaces (Publisher, Advertiser, UGC Creator), interactive ad
                  network demos, self-serve &amp; splits portals, <code>panorama-display-loader.js</code>, and these
                  developer docs.
                </td>
              </tr>
              <tr>
                <td>
                  <a href={gh("panorama-protocol-dash-main")} target="_blank" rel="noopener noreferrer">
                    panorama-protocol-dash-main
                  </a>
                </td>
                <td>
                  Operator dashboard for campaign inspection, Solana Explorer links, and marketplace operations.
                </td>
              </tr>
              <tr>
                <td>
                  <a href={gh("panorama-protocol-saas-main")} target="_blank" rel="noopener noreferrer">
                    panorama-protocol-saas-main
                  </a>
                </td>
                <td>
                  Enterprise multi-tenant SaaS shell for dedicated API keys, billing views, and custom SLAs.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="copy docs__section" id="end-to-end">
        <h2>End-to-end verification walkthrough</h2>
        <p className="docs__prose">Run these eight steps to verify every layer of the stack is wired:</p>
        <ol className="docs__list docs__list--ordered">
          <li>
            Sign in at <Link href="/saas/signup">/saas/signup</Link> or connect a Solana wallet on{" "}
            <Link href="/marketplace/self-serve">/marketplace/self-serve</Link>.
          </li>
          <li>
            For programmatic access, sign the SIWS nonce from <code>POST /market_public/accounts/nonce</code> and verify
            for a JWT.
          </li>
          <li>
            Create a custom ad space via <code>POST /v1/publishers/spaces</code> and embed{" "}
            <code>panorama-display-loader.js</code> on your page.
          </li>
          <li>
            Launch a campaign targeting that slot (or <code>*</code>) via <code>POST /v1/advertiser/campaigns</code>.
          </li>
          <li>
            Fetch the ad via <code>GET /v1/display/ads</code> and capture the server-signed <code>decisionToken</code>.
          </li>
          <li>
            Emit a viewability-checked impression to <code>POST /ingest/impression</code> and a click to{" "}
            <code>POST /ingest/click</code>.
          </li>
          <li>
            Verify proof completion and revenue split epoch computation via <code>GET /v1/display/analytics</code> and{" "}
            <code>POST /v1/splits/:id/compute-epoch</code>.
          </li>
          <li>
            Confirm live counters and end-to-end correlation on{" "}
            <Link href="/marketplace/protocol-status">/marketplace/protocol-status</Link>.
          </li>
        </ol>
      </section>

      <section className="copy docs__section docs__section--roadmap" id="roadmap">
        <h2>Engineering snapshot</h2>
        <p className="docs__prose">
          For the full workstream-by-workstream delivery tracker, see the <Link href="/roadmap">Roadmap</Link>.
        </p>
        <div className="docs__timeline" aria-label="Roadmap timeline summary">
          <div className="docs__timeline-step">
            <span>Now (Live on Mainnet-Beta)</span>
            <p>
              3 audited Solana Anchor programs, Publisher/Advertiser/Creator SaaS workspaces, custom W×H ad spaces, UGC
              RFV marketplace, 7 O(1) Merkle revenue split engines, and SIWS-hardened APIs.
            </p>
          </div>
          <div className="docs__timeline-step">
            <span>Next</span>
            <p>Production RISC Zero exec batching, published npm publisher SDK, and automated multi-creative rotation.</p>
          </div>
          <div className="docs__timeline-step">
            <span>Later</span>
            <p>CTV / SSAI reference emitters, OpenRTB server shim, and zkRTB blind bidding prototypes.</p>
          </div>
        </div>
      </section>

      <section className="cta">
        <Link href="/saas/signup">Start today</Link>
        <Link className="cta__secondary" href="/demo">
          Try the live demo
        </Link>
        <Link className="cta__secondary" href="/roadmap">
          Full roadmap
        </Link>
      </section>
    </article>
  );
}
