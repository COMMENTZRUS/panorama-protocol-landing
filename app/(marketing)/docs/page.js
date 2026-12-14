import Link from "next/link";

export const metadata = {
  title: "API & Developer Docs — Panorama Protocol",
  description:
    "Developer guide and HTTP API reference for Panorama Protocol on Solana: Sign-In With Solana (SIWS), ad serving, Proof of Impression ingestion, RISC Zero verification, and the panorama-market Anchor program.",
};

const gh = (repo) => `https://github.com/COMMENTZRUS/${repo}`;

const apiEndpoints = [
  { method: "GET", path: "/health", note: "Service health and readiness check." },
  {
    method: "GET",
    path: "/v1/status/summary",
    note: "Sanitized public pipeline counters (impressions, proofs, settlements) powering /marketplace/protocol-status.",
  },
  {
    method: "POST",
    path: "/market_public/accounts/nonce",
    note: "Issue a single-use 5-minute Sign-In With Solana (SIWS) challenge bound to a Base58 wallet public key and cluster.",
  },
  {
    method: "POST",
    path: "/market_public/accounts/verify",
    note: "Verify the Ed25519 Base58 signature against the issued nonce and return a bearer JWT (supports viewer, self_serve, advertiser, publisher, creator, and operator roles).",
  },
  {
    method: "POST",
    path: "/v1/publishers/self-register",
    note: "100% self-serve publisher onboarding: any SIWS wallet registers a site/app, mints a deterministic wallet-isolated publisherId, activates a starter display slot, and receives a live embed snippet.",
  },
  {
    method: "GET",
    path: "/v1/publishers/mine",
    note: "Inspect the authenticated Solana wallet's self-registered publisher profile, active placements, and embed code.",
  },
  {
    method: "GET",
    path: "/v1/self-serve/placements",
    note: "List all active open self-serve publisher placements plus '*' (network-wide targeting) for instant advertiser delivery.",
  },
  {
    method: "POST",
    path: "/v1/self-serve/ads",
    note: "Atomic self-serve ad launcher: upload a magic-byte-verified banner image (PNG/JPEG/WebP/GIF), bind a wallet-owned campaign, and go live immediately on '*' or any self-serve publisher slot.",
  },
  {
    method: "GET / PATCH",
    path: "/v1/self-serve/ads/mine, /v1/self-serve/ads/:lineItemId",
    note: "Inspect and pause/resume or adjust bids on your own wallet's live self-serve ads.",
  },
  {
    method: "POST / PATCH",
    path: "/campaigns, /placements, /market/:addr/offers",
    note: "Tenant-isolated self-serve CRUD: any wallet signed in with Role: self_serve can create and manage its own campaigns, placements, and offers without operator approval.",
  },
  {
    method: "GET",
    path: "/market_public/:marketAddress/offers",
    note: "List public ad placements and data offers from the marketplace catalog.",
  },
  {
    method: "GET",
    path: "/v1/display/ads",
    note: "Ad decision for placementId (+ optional publisherId): returns campaign, creative URL, click URL, decisionId, and signed decisionToken.",
  },
  {
    method: "GET",
    path: "/v1/creator-videos/:id/playback",
    note: "Creator-hosted video playback manifest with the creator's chosen sponsor preroll creative.",
  },
  {
    method: "GET",
    path: "/v1/display/analytics",
    note: "Live rollup of verified display impressions, clicks, and proof status per placement (used by /demo).",
  },
  {
    method: "POST",
    path: "/ingest/impression",
    note: "Submit a viewability-gated impression bound to decisionToken and correlationId.",
  },
  {
    method: "POST",
    path: "/ingest/click",
    note: "Submit a click-through event bound to the same decisionToken and correlationId.",
  },
  {
    method: "GET",
    path: "/v1/splits",
    note: "List registered Solana SplitPools (UGC, Comment Thread, Streamy Video, Publisher Co-Op, Data Union, Infra, Referral) and public Merkle epoch summaries.",
  },
  {
    method: "POST",
    path: "/v1/splits/:id/compute-epoch",
    note: "Run any of the 7 BigInt allocation engines (dryRun preview or persisted SHA-256 Merkle Epoch matching panorama-splitter byte-for-byte).",
  },
  {
    method: "GET",
    path: "/v1/splits/:id/epochs/:epoch/proof/:wallet",
    note: "Fetch a single claimant's verified SHA-256 inclusion proof for self-custodial on-chain claim_merkle_epoch.",
  },
  {
    method: "POST",
    path: "/ingestion/events",
    note: "HMAC-SHA256 signed server-to-server event ingestion for backend workers and SSAI emitters.",
  },
];

export default function DocsPage() {
  return (
    <article className="page docs">
      <header className="docs__header">
        <p className="eyebrow">Developer Reference</p>
        <h1>API &amp; Architecture</h1>
        <p className="docs__lede">
          Everything you need to integrate Panorama on <strong>Solana</strong>: HTTP endpoints, Sign-In With Solana
          (SIWS) authentication, Proof of Impression ingestion, the <code>panorama-market</code> Anchor program, and
          how the local services fit together.
        </p>
      </header>

      <section className="copy docs__section" id="api">
        <h2>HTTP API quick reference</h2>
        <p className="docs__prose">
          All clients talk to <code>market-api</code> via <code>NEXT_PUBLIC_API_URL</code> (default{" "}
          <code>http://localhost:4010</code> in local development).
        </p>

        <h3>Authentication (Sign-In With Solana)</h3>
        <ul className="docs__list">
          <li>
            Request a single-use challenge from <code>POST /market_public/accounts/nonce</code> with your Solana Base58
            public key.
          </li>
          <li>
            Sign the SIWS message (domain + cluster + 5-minute expiry) with your Solana wallet (Ed25519).
          </li>
          <li>
            Send the Base58 signature to <code>POST /market_public/accounts/verify</code> to receive a short-lived bearer
            JWT.
          </li>
          <li>
            Attach <code>Authorization: Bearer &lt;token&gt;</code> on authenticated offer, campaign, and operator
            routes.
          </li>
        </ul>

        <h3>Core endpoints</h3>
        <div className="docs__table-scroll">
          <table className="docs__table" aria-label="Panorama API endpoints">
            <thead>
              <tr>
                <th>Method</th>
                <th>Path</th>
                <th>Purpose</th>
              </tr>
            </thead>
            <tbody>
              {apiEndpoints.map((ep) => (
                <tr key={`${ep.method}-${ep.path}`}>
                  <td>
                    <strong>{ep.method}</strong>
                  </td>
                  <td>
                    <code>{ep.path}</code>
                  </td>
                  <td>{ep.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h3>Quick curl examples</h3>
        <p className="docs__prose">Check service health and public pipeline summary:</p>
        <div className="docs__flow">{`curl http://localhost:4010/health
curl http://localhost:4010/v1/status/summary`}</div>

        <p className="docs__prose">Request a SIWS login nonce for a Solana wallet (Mainnet-Beta production API):</p>
        <div className="docs__flow">{`curl -X POST https://panorama-market-api-production.up.railway.app/market_public/accounts/nonce \\
  -H "Content-Type: application/json" \\
  -d '{"data":{"type":"market_accounts","attributes":{"account_address":"<YOUR_SOLANA_WALLET>"}}}'`}</div>

        <p className="docs__prose">Fetch an ad decision, then log a viewability-checked impression:</p>
        <div className="docs__flow">{`# 1. Request creative + signed decisionToken
curl "http://localhost:4010/v1/display/ads?placementId=demo-display-stars-leaderboard&publisherId=pub_landing_ad_network"

# 2. Submit impression once viewability rules pass (attach decisionToken from step 1)
curl -X POST http://localhost:4010/ingest/impression \\
  -H "Content-Type: application/json" \\
  -H "x-ecosystem-correlation-id: corr-demo-1" \\
  -d '{"eventId":"evt_001","placementId":"demo-display-stars-leaderboard","campaignId":"cmp_panorama_display_network_seed","correlationId":"corr-demo-1","publisherId":"pub_landing_ad_network","surface":"display","decisionToken":"<signed-token-from-decision>","ctx":{"viewabilityRatio":0.72,"dwellMs":1000}}'`}</div>
        <p className="docs__prose">
          For complete request/response schemas and error codes, see <code>SERVICES_API.md</code> and{" "}
          <code>LOCAL_STACK.md</code> in the market repository.
        </p>
      </section>

      <section className="copy docs__section" id="how-it-fits">
        <h2>How the system fits together</h2>
        <p className="docs__prose">
          Every ad impression follows one traceable path from the visitor&apos;s browser through cryptographic proofing
          to Solana settlement. A single <strong>correlation ID</strong> travels through every hop so advertisers,
          publishers, and operators can audit any event end to end without storing personal viewer data in proofs.
        </p>
        <div className="docs__flow" aria-label="Panorama Solana data flow diagram">
          {`Publisher site (React embed / iframe / publisher-sdk)
        │ GET /v1/display/ads  ──►  returns creative + signed decisionToken
        │ POST /ingest/impression (after consent + viewability/quartile check)
        ▼
market-api :4010  ──►  Neon PostgreSQL 18 in prod / SQLite locally (offers, events, proofs, splits, settlements)
        │
        │ proof-worker polls pending jobs
        ▼
proof-worker  ──►  risc0-prover :4020 (VIEWABILITY_V1 / PLAYBACK_QUARTILES_V1)  ──►  verifier-api :4011
        │                                                                                  │
        │ verified receipt                                                                 │ checks image ID + policy
        ▼                                                                                  ▼
market-api (marks verified & queues settlement intent)  ◄──────────────────────────────────┘
        │
        ├──► settlement worker (CHAIN_ADAPTER_MODE=svm | svmSim | dryRun)
        │         ├──► panorama-market (Mainnet-Beta: ANaRsxFPsw6CSfsHw9iAb9qa85fCswDwy2gntK5qEpzA)
        │         └──► panorama-splitter (Mainnet-Beta: BraVN2Vj4poPhZubdhdfdh9WykVZKuwXz4pHFboAjkXZ)
        │
        └──► optimizer-agent (pacing & budget adjustments within guardrails)`}
        </div>

        <h3>Solana on-chain layer (Mainnet-Beta Live)</h3>
        <p className="docs__prose">
          Settlement, marketplace access control, and O(1) revenue splitting are live on{" "}
          <strong>Solana Mainnet-Beta</strong> across three Anchor 0.31.1 programs:{" "}
          <strong>
            <code>panorama-splitter</code>
          </strong>{" "}
          (<code>BraVN2Vj4poPhZubdhdfdh9WykVZKuwXz4pHFboAjkXZ</code>),{" "}
          <strong>
            <code>panorama-market</code>
          </strong>{" "}
          (<code>ANaRsxFPsw6CSfsHw9iAb9qa85fCswDwy2gntK5qEpzA</code>), and{" "}
          <strong>
            <code>comment-protocol</code>
          </strong>{" "}
          (<code>3ft8KQ6hA98SdfH3j8RDVpfpFCHpzoZn4zsVRUzVaPdY</code> · Config PDA{" "}
          <code>FJ1YaWtKidE3Y7JTmMkyaYVnSrZUP13B6LKPBN7gdG4R</code> · Public Self-Serve AppRegistry{" "}
          <code>panorama-public</code> = <code>DQQSVhyd1B12Via1UKnyYe2HDa1EkVehBTZDMLzJCvcg</code>). Anyone can
          permissionlessly deploy <code>panorama-splitter</code> vaults, list/purchase <code>panorama-market</code>{" "}
          offers, create profiles and comment under <code>panorama-public</code>, or onboard via the{" "}
          <Link href="/marketplace/self-serve">Self-Serve Portal</Link>.
        </p>
      </section>

      <section className="copy docs__section" id="services">
        <h2>Core services &amp; ports</h2>
        <ul className="docs__list">
          <li>
            <strong>market-api</strong> (<code>:4010</code>) — SIWS wallet auth, ad decisions with{" "}
            <code>decisionToken</code> issuance, public and authenticated offer CRUD, impression/click ingestion, Data
            Union primitives, and sanitized status summaries. Persists to <code>data.sqlite</code>.
          </li>
          <li>
            <strong>verifier-api</strong> (<code>:4011</code>) — Validates proof receipts across deterministic and RISC
            Zero lanes against configured image ID allowlists and replay rules.
          </li>
          <li>
            <strong>risc0-prover</strong> (<code>:4020</code>) — Rust prover service running <code>VIEWABILITY_V1</code>{" "}
            and <code>PLAYBACK_QUARTILES_V1</code> guests (<code>dev</code> simulation mode locally; <code>exec</code>{" "}
            mode in production).
          </li>
          <li>
            <strong>proof-worker</strong> — Polls pending impressions from <code>market-api</code>, requests proofs,
            submits receipts to <code>verifier-api</code>, and queues settlement intents for passing batches.
          </li>
          <li>
            <strong>settlement</strong> — Executes verified settlement intents through a pluggable Solana driver:{" "}
            <code>svm</code> (live Anchor <code>record_settlement</code> or SPL Memo on Solana), <code>svmSim</code>{" "}
            (local Solana simulation), or <code>dryRun</code> (offline dev).
          </li>
          <li>
            <strong>optimizer-agent</strong> — Evaluates verified campaign performance and writes bounded pacing and
            budget recommendations back to <code>market-api</code>.
          </li>
        </ul>

        <h3>Local quickstart</h3>
        <p className="docs__prose">
          Clone{" "}
          <a href={gh("panorama-protocol-market-main")} target="_blank" rel="noopener noreferrer">
            panorama-protocol-market-main
          </a>{" "}
          and start the backend stack with <code>.\scripts\dev-stack.ps1</code> (Windows) or{" "}
          <code>docker compose up</code>, then run the frontend so the UI sits at <code>http://localhost:3000</code> and
          the API at <code>http://localhost:4010</code>. For UI-only work without a local wallet round-trip, development
          builds support <code>NEXT_PUBLIC_DEV_BYPASS_AUTH=true</code> (automatically disabled in production).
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
                  <code>packages/publisher-sdk</code>, <code>packages/shared-types</code>, and the marketplace UI.
                </td>
              </tr>
              <tr>
                <td>
                  <a href={gh("commentzrus-ecosystem-contracts")} target="_blank" rel="noopener noreferrer">
                    commentzrus-ecosystem-contracts
                  </a>
                </td>
                <td>
                  Solana Anchor programs—live on <strong>Solana Mainnet-Beta</strong>:{" "}
                  <code>programs/panorama-splitter</code> (<code>BraVN2Vj4poPhZubdhdfdh9WykVZKuwXz4pHFboAjkXZ</code>:
                  O(1) <code>u128</code> SOL/SPL revenue splitter with all 7 pool archetypes, chained{" "}
                  <code>push_claim_to_child_pool</code>, time-bounded referrals, and Zero-PII Merkle epochs),{" "}
                  <code>programs/panorama-market</code> (<code>ANaRsxFPsw6CSfsHw9iAb9qa85fCswDwy2gntK5qEpzA</code>), and{" "}
                  <code>programs/comment-protocol</code> (<code>3ft8KQ6hA98SdfH3j8RDVpfpFCHpzoZn4zsVRUzVaPdY</code>).
                  Staging devnet replicas remain live for sandbox testing.
                </td>
              </tr>
              <tr>
                <td>
                  <a href={gh("panorama-protocol-landing")} target="_blank" rel="noopener noreferrer">
                    panorama-protocol-landing
                  </a>
                </td>
                <td>
                  Public website, interactive display/video ad demos, partner embed reference pages, marketplace UI, and
                  this API reference.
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
                  Multi-tenant SaaS portal shell (Next.js + server-side session cookies) for enterprise onboarding, API
                  keys, and billing views.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="copy docs__section" id="end-to-end">
        <h2>End-to-end verification walkthrough</h2>
        <p className="docs__prose">Run these eight steps locally to verify every layer of the stack is wired:</p>
        <ol className="docs__list docs__list--ordered">
          <li>Connect a Solana wallet in the marketplace UI.</li>
          <li>Sign the SIWS nonce challenge; <code>market-api</code> verifies the Ed25519 signature and issues a JWT.</li>
          <li>Create an ad placement offer through the authenticated API.</li>
          <li>Fetch the ad via <code>GET /v1/display/ads</code> and capture the signed <code>decisionToken</code>.</li>
          <li>Emit a viewability-checked impression to <code>POST /ingest/impression</code>.</li>
          <li>Watch <code>proof-worker</code> generate a receipt and <code>verifier-api</code> mark it verified.</li>
          <li>Confirm the settlement worker settles the intent (via <code>svm</code>, <code>svmSim</code>, or <code>dryRun</code>).</li>
          <li>Check that the same <code>correlationId</code> links every stage cleanly on{" "}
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
            <span>Now</span>
            <p>Solana Anchor program, SIWS auth, signed decision tokens, 4 live ad units, and hardened public APIs.</p>
          </div>
          <div className="docs__timeline-step">
            <span>Next</span>
            <p>Production RISC Zero exec batches, published npm publisher SDK, and multi-creative rotation.</p>
          </div>
          <div className="docs__timeline-step">
            <span>Later</span>
            <p>CTV / SSAI reference emitters, OpenRTB server shim, and zkRTB blind bidding prototypes.</p>
          </div>
        </div>
      </section>

      <section className="cta">
        <Link href="/roadmap">Full roadmap</Link>
        <Link className="cta__secondary" href="/demo">
          Try the live demo
        </Link>
        <Link className="cta__secondary" href="/">
          Back to home
        </Link>
      </section>
    </article>
  );
}
