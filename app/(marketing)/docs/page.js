import Link from "next/link";

export const metadata = {
  title: "API — Panorama Protocol",
  description:
    "Panorama API reference and developer guide: endpoints, auth, examples, repository map, stack architecture, and a concise roadmap pointer to the full delivery ledger.",
};

const gh = (repo) => `https://github.com/search?q=${encodeURIComponent(repo)}&type=repositories`;
const apiEndpoints = [
  { method: "GET", path: "/health", note: "Basic service health check." },
  { method: "POST", path: "/auth/nonce", note: "Request wallet nonce for auth flow." },
  { method: "POST", path: "/auth/verify", note: "Verify wallet signature and issue access token." },
  { method: "GET", path: "/offers/public", note: "Read public market offers." },
  {
    method: "GET",
    path: "/v1/display/ads",
    note: "Ad decision for a placementId (+ optional publisherId): returns campaign, creative asset, click URL, decisionId for bind into impressions.",
  },
  {
    method: "GET",
    path: "/v1/display/analytics",
    note: "Aggregated display impressions/clicks and proof status per placement + recent event feed (used by /demo live board).",
  },
  { method: "POST", path: "/ingest/impression", note: "Browser publisher signed impression (mock sig aligned with landing SDK)." },
  { method: "POST", path: "/ingest/click", note: "Signed click-through event (same signature scheme as impression)." },
  { method: "POST", path: "/ingestion/events", note: "HMAC-signed server ingestion (legacy / worker path)." },
  { method: "GET", path: "/debug/state", note: "Inspect pipeline state for protocol status views." },
];

export default function DocsPage() {
  return (
    <article className="page docs">
      <header className="docs__header">
        <p className="eyebrow">API + developer docs</p>
        <h1>API</h1>
        <p className="docs__lede">
          This page starts with a practical <strong>API reference</strong>, then continues into a README-style
          architecture and repository map. It is the single surface for API usage and system context.
        </p>
      </header>

      <section className="copy docs__section" id="api">
        <h2>API quick reference (first)</h2>
        <p className="docs__prose">
          The frontend uses <code>NEXT_PUBLIC_API_URL</code> as the API origin (commonly{" "}
          <code>http://localhost:4010</code> in local development).
        </p>

        <h3>Auth flow</h3>
        <ul className="docs__list">
          <li>
            Request nonce from <code>/auth/nonce</code>.
          </li>
          <li>
            Sign nonce with wallet.
          </li>
          <li>
            Send signature to <code>/auth/verify</code> and receive bearer token.
          </li>
          <li>
            Use <code>Authorization: Bearer &lt;token&gt;</code> on protected routes.
          </li>
        </ul>

        <h3>Core endpoints</h3>
        <div className="docs__table-scroll">
          <table className="docs__table" aria-label="Panorama API endpoints">
            <thead>
              <tr>
                <th>Method</th>
                <th>Path</th>
                <th>Use</th>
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

        <h3>Real call examples</h3>
        <p className="docs__prose">Health + debug state:</p>
        <div className="docs__flow">{`curl http://localhost:4010/health
curl http://localhost:4010/debug/state`}</div>
        <p className="docs__prose">Nonce request (Solana Base58 public key):</p>
        <div className="docs__flow">{`curl -X POST http://localhost:4010/auth/nonce \\
  -H "Content-Type: application/json" \\
  -d "{\"address\":\"F4XY8LKGo5QNE27fh7QkKkjMGAv53nF1sCaNtqTKePbw\"}"`}</div>
        <p className="docs__prose">Display decision then impression (browser contract):</p>
        <div className="docs__flow">{`curl "http://localhost:4010/v1/display/ads?placementId=demo-display-stars-leaderboard&publisherId=pub_landing_ad_network"

# Body must include correlationId, publisherId, surface, ctx (object), plus mock signature over sorted JSON (see landing lib/ad-network/ingest.ts). Example fields only:
curl -X POST http://localhost:4010/ingest/impression \\
  -H "Content-Type: application/json" \\
  -H "x-ecosystem-correlation-id: corr-demo-1" \\
  -d "{\"eventId\":\"evt_001\",\"placementId\":\"demo-display-stars-leaderboard\",\"campaignId\":\"cmp_panorama_display_network_seed\",\"correlationId\":\"corr-demo-1\",\"publisherId\":\"pub_landing_ad_network\",\"surface\":\"display\",\"ctx\":{},\"signature\":\"0x...\"}"`}</div>
        <p className="docs__prose">
          For full field schemas and expanded HTTP surface details, see <code>SERVICES_API.md</code> and{" "}
          <code>LOCAL_STACK.md</code> in the market repository.
        </p>
      </section>

      <section className="copy docs__section" id="what-is-panorama">
        <h2>What &quot;Panorama Protocol&quot; means in these repos</h2>
        <p className="docs__prose">
          Public messaging (this landing site) describes a <strong>privacy-oriented programmable ad network</strong>:
          permissionless participation, verifiable impressions, and settlement-friendly attribution. The{" "}
          <strong>implementation spine</strong> for that story today lives primarily in{" "}
          <a href={gh("panorama-protocol-market-main")} target="_blank" rel="noopener noreferrer">
            panorama-protocol-market-main
          </a>
          : a Next.js marketplace UI, a Node <code>market-api</code>, workers for proofs and settlement, a verifier,
          optional RISC Zero proving, a publisher SDK, and shared types so the same event shapes flow from ingestion
          through to settlement records.
        </p>
      </section>

      <section className="copy docs__section" id="how-it-fits">
        <h2>How the pieces work together</h2>
        <p className="docs__prose">
          At a high level, traffic and data move <strong>from publishers and users into the market API</strong>, through
          a <strong>proof pipeline</strong>, into <strong>verification</strong> and <strong>settlement intents</strong>,
          while <strong>humans</strong> use the marketplace UI or dashboard to configure campaigns and inspect outcomes.
        </p>
        <div className="docs__flow" aria-label="Data flow diagram">
          {`Publisher / site (publisher-sdk)
        │ signed impression · click events
        ▼
market-api :4010  ──►  SQLite data.sqlite (offers, events, proof jobs, intents, campaigns)
        │
        │ proof-worker polls pending jobs
        ▼
proof-worker  ──►  risc0-prover :4020 (optional)  ──►  verifier-api :4011
        │                                              │
        │ verified proof                               │ strict checks (deterministic + RISC0 lanes)
        ▼                                              ▼
market-api (state updates)  ◄──────────────────────────┘
        │
        ├──► settlement service  (chain adapter; dryRun default)
        │
        └──► optimizer-agent  (campaign pacing / budget actions)`}
        </div>
        <p className="docs__prose">
          <strong>Correlation IDs</strong> are propagated across ingestion → proof → verifier → settlement →
          attribution so a single user-visible action can be traced in logs and SQLite rows (
          <code>LOCAL_STACK.md</code> in the market repo documents this explicitly).
        </p>
        <h3>Typical roles</h3>
        <ul className="docs__list">
          <li>
            <strong>Publisher / integrator</strong> uses <code>packages/publisher-sdk</code> to emit signed{" "}
            <code>impression</code> / <code>click</code> events to <code>market-api</code> ingestion routes.
          </li>
          <li>
            <strong>Trader / participant</strong> uses the marketplace app (<code>PANORAMA-market-develop/</code>) with
            wallet auth (JWT from nonce/verify) to read public offers and write authenticated state when not in dev
            bypass mode.
          </li>
          <li>
            <strong>Operator</strong> uses the dashboard app for higher-level campaign or ops workflows aligned with the
            same protocol concepts (separate repository, same protocol family).
          </li>
          <li>
            <strong>Automation</strong>: <code>optimizer-agent</code> periodically posts optimizer actions derived from
            active campaigns and pacing rules.
          </li>
        </ul>
      </section>

      <section className="copy docs__section" id="market">
        <h2>panorama-protocol-market-main (core stack)</h2>
        <p className="docs__prose">
          Repository:{" "}
          <a href={gh("panorama-protocol-market-main")} target="_blank" rel="noopener noreferrer">
            panorama-protocol-market-main
          </a>
          . This is the <strong>richest</strong> Panorama repo: it implements the loop from wallet auth and offers through
          event ingestion, proof generation, cryptographic verification, and settlement intents, with SQLite as the
          default persistence layer.
        </p>

        <h3>Layout (where to look first)</h3>
        <ul className="docs__list">
          <li>
            <code>PANORAMA-market-develop/</code> — Primary Next.js + web3 <strong>marketplace UI</strong>. Vercel build
            is rooted here via repo <code>vercel.json</code>.
          </li>
          <li>
            <code>services/market-api/</code> — HTTP API for accounts, offers, ingestion, proof state, settlement intents,
            campaigns, optimizer hooks, and data-union primitives.
          </li>
          <li>
            <code>services/proof-worker/</code>, <code>services/verifier-api/</code>,{" "}
            <code>services/risc0-prover/</code>, <code>services/settlement/</code>,{" "}
            <code>services/optimizer-agent/</code> — Background pipeline and automation.
          </li>
          <li>
            <code>packages/publisher-sdk/</code>, <code>packages/shared-types/</code> — Client SDK and shared schemas.
          </li>
          <li>
            <code>scripts/dev-stack.ps1</code>, <code>scripts/smoke-test.ps1</code>, <code>scripts/demo-sdk.js</code>,{" "}
            <code>scripts/seed-data.ps1</code> — Local orchestration and demos (see README).
          </li>
        </ul>

        <h3>Services (ports &amp; responsibilities)</h3>
        <ul className="docs__list">
          <li>
            <strong>market-api</strong> (<code>4010</code>) — Nonce/verify for wallet sessions, public and authenticated
            offer routes, <strong>event ingestion</strong>, proof queue state, settlement intent records, campaign and
            optimizer action endpoints, and data-union schema / contribution / payout endpoints. Persists to{" "}
            <code>data.sqlite</code> (with one-time migration from legacy <code>data.json</code>).
          </li>
          <li>
            <strong>verifier-api</strong> (<code>4011</code>) — Validates proof artifacts: deterministic hash checks and
            RISC Zero receipt paths (<code>risc0</code> / <code>risc0-sim</code>), with image allowlist env documented
            in <code>LOCAL_STACK.md</code>.
          </li>
          <li>
            <strong>risc0-prover</strong> (<code>4020</code>) — Rust service: <code>dev</code> mode for deterministic
            envelopes vs <code>exec</code> mode delegating to <code>RISC0_PROVER_CMD</code> when you wire real proving.
          </li>
          <li>
            <strong>proof-worker</strong> — Polls market-api for work, generates proofs (<code>deterministic</code> or{" "}
            <code>risc0</code>), calls verifier-api, marks proofs verified, and <strong>creates settlement intents</strong>.
          </li>
          <li>
            <strong>settlement</strong> — Consumes intents through a <strong>pluggable chain adapter</strong>; default
            driver is <code>dryRun</code> so local demos complete without a live chain.
          </li>
          <li>
            <strong>optimizer-agent</strong> — Rule-based agent that writes campaign pacing / budget actions back through
            market-api surfaces.
          </li>
        </ul>

        <h3>Packages</h3>
        <ul className="docs__list">
          <li>
            <strong>publisher-sdk</strong> — JavaScript SDK to sign and send <code>impression</code> and{" "}
            <code>click</code> events into ingestion; use this when simulating a publisher or integrating a test site.
          </li>
          <li>
            <strong>shared-types</strong> — Canonical shapes for PoI-style events, proof envelopes, and attribution
            records shared between services and tooling.
          </li>
        </ul>

        <h3>Local development</h3>
        <p className="docs__prose">
          <strong>Full stack (recommended):</strong> from repo root, <code>.\scripts\dev-stack.ps1</code> (Windows) or{" "}
          <code>docker compose up</code> then run the frontend from <code>PANORAMA-market-develop</code> as described in{" "}
          <code>LOCAL_STACK.md</code>. Expect marketplace at <code>http://localhost:3000</code> and API at{" "}
          <code>http://localhost:4010</code>.
        </p>
        <p className="docs__prose">
          <strong>Frontend without full auth loop:</strong> set <code>NEXT_PUBLIC_DEV_BYPASS_AUTH=true</code> per README
          so nonce/verify is bypassed for UI work; protected offer calls are stubbed in that mode.
        </p>
        <p className="docs__prose">
          <strong>Authoritative docs in repo:</strong> <code>README.md</code> (structure and quick commands),{" "}
          <code>LOCAL_STACK.md</code> (architecture, env vars, E2E demo sequence), <code>SERVICES_API.md</code> (HTTP
          surface reference).
        </p>
      </section>

      <section className="copy docs__section" id="dash-saas">
        <h2>Dashboard &amp; SaaS</h2>
        <div className="docs__table-scroll">
          <table className="docs__table">
            <thead>
              <tr>
                <th>Repository</th>
                <th>Summary</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <a href={gh("panorama-protocol-dash-main")} target="_blank" rel="noopener noreferrer">
                    panorama-protocol-dash-main
                  </a>
                </td>
                <td>
                  <strong>Role:</strong> Web dashboard for operators working alongside the marketplace — campaign,
                  reporting, or internal tooling angles (see in-app routes). <strong>Code:</strong>{" "}
                  <code>PANORAMA-dash-develop/</code> is Create React App + React; root is a thin Next wrapper.{" "}
                  <strong>Run:</strong> <code>cd PANORAMA-dash-develop</code>, <code>npm install</code>,{" "}
                  <code>npm run start:local</code>. <strong>Together with market:</strong> same protocol domain, different
                  UX surface; typically talks to the same or related APIs depending on how you wire environments in your
                  deployment.
                </td>
              </tr>
              <tr>
                <td>
                  <a href={gh("panorama-protocol-saas-main")} target="_blank" rel="noopener noreferrer">
                    panorama-protocol-saas-main
                  </a>
                </td>
                <td>
                  <strong>Role:</strong> Future-facing <strong>SaaS portal</strong> starter (Next.js 14, React 18,
                  TypeScript). README states auth, dashboards, and integrations are expected to evolve — use it as the
                  shell for customer onboarding, billing UI, or multi-tenant protocol management once you define those
                  flows. <strong>Together with market:</strong> not a substitute for <code>market-api</code>; it would
                  orchestrate or present data that ultimately still flows through the market stack or chain adapters you
                  configure.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="copy docs__section" id="end-to-end">
        <h2>Minimal end-to-end sequence (from LOCAL_STACK)</h2>
        <p className="docs__prose">
          When everything is running locally, the market repo documents this happy path to validate wiring:
        </p>
        <ol className="docs__list docs__list--ordered">
          <li>Connect wallet in the marketplace UI.</li>
          <li>Sign the nonce challenge; local verify issues a JWT (skipped in dev bypass mode).</li>
          <li>Create an offer via authenticated API routes.</li>
          <li>Emit an SDK impression event (e.g. demo script) into ingestion.</li>
          <li>Proof worker completes verification and creates a settlement intent.</li>
          <li>Settlement service marks the intent settled via the configured adapter (<code>dryRun</code> by default).</li>
          <li>Optimizer agent writes campaign actions for active campaigns.</li>
          <li>Confirm correlation IDs line up across event, proof, and settlement records.</li>
        </ol>
        <p className="docs__aside">
          Other related products (Streamy, Comment Protocol, shared contracts) live in their own repositories; they are
          intentionally out of scope on this Panorama-focused page — see their READMEs for cross-ecosystem bridges.
        </p>
      </section>

      <section className="copy docs__section docs__section--roadmap" id="roadmap">
        <h2>Roadmap (summary)</h2>
        <p className="docs__prose">
          The <strong>full delivery ledger</strong> — every workstream, status, and horizon bullet — lives on the{" "}
          <Link href="/roadmap">Roadmap</Link> page. What follows is a developer-oriented snapshot so you can orient
          API work without leaving /docs; if anything conflicts, the ledger wins.
        </p>
        <p className="docs__prose">
          <strong>Already live in this repo:</strong> /docs-style HTTP map, live PoI demos on{" "}
          <Link href="/demo">/demo</Link> and <Link href="/ad-network">/ad-network</Link>, Panorama ad React
          primitives posting to <code>/ingest/impression</code>, Comment Protocol integration page + embed, marketplace
          with USC labels and merged catalog, and simulated RISC Zero journal readouts aligned with prover-bound guests.
        </p>
        <div className="docs__roadmap-grid">
          <article className="docs__roadmap-card">
            <h3>Near term (engineering)</h3>
            <ul className="docs__list">
              <li>Attach risc0-prover bundles in market-api / proof-worker for exec-mode batches; keep sim for CI and local.</li>
              <li>Ship npm publisher SDK v0 from the same patterns as the marketing demos; document curl + SDK side by side.</li>
              <li>Harden proof worker idempotency, marketplace offer CRUD errors, and JWT rotation behind flags.</li>
            </ul>
          </article>

          <article className="docs__roadmap-card">
            <h3>Mid term (inventory breadth)</h3>
            <ul className="docs__list">
              <li>CTV / streaming-stick reference player + SSAI server emitter on the same impression envelope as web.</li>
              <li>Campaign flight dashboard (read-heavy) and settlement adapters beyond dryRun for one production chain config.</li>
              <li>OpenAPI from SERVICES_API.md with CI guarding /docs examples.</li>
            </ul>
          </article>
        </div>
        <div className="docs__timeline" aria-label="Roadmap timeline summary">
          <div className="docs__timeline-step">
            <span>Now</span>
            <p>Web-first ingest, demos, marketplace, integrations hub — stabilize what operators run daily.</p>
          </div>
          <div className="docs__timeline-step">
            <span>Next</span>
            <p>Prover-backed receipts, packaged SDK, decision stub in front of static demo placements.</p>
          </div>
          <div className="docs__timeline-step">
            <span>Later</span>
            <p>Cross-surface inventory, OpenRTB shim, zkRTB research — see full ledger for ordering.</p>
          </div>
        </div>
        <p className="docs__aside">
          Protocol trace UI: <Link href="/marketplace/protocol-status">Marketplace protocol status</Link> polls{" "}
          <code>/debug/state</code> and aligns with LOCAL_STACK correlation checks described above.
        </p>
      </section>

      <section className="cta">
        <Link href="/roadmap">Full roadmap ledger</Link>
        <a className="cta__secondary" href="/">
          Back to home
        </a>
      </section>
    </article>
  );
}
