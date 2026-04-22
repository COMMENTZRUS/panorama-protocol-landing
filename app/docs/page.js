export const metadata = {
  title: "Documentation — Panorama Protocol",
  description:
    "README-style guide to Panorama repos: market proof pipeline, dashboard, SaaS starter, and public sites — how pieces connect.",
};

const gh = (repo) => `https://github.com/COMMENTZRUS/${repo}`;

export default function DocsPage() {
  return (
    <article className="page docs">
      <header className="docs__header">
        <p className="eyebrow">Repository map</p>
        <h1>Documentation</h1>
        <p className="docs__lede">
          This page is a <strong>README-style overview</strong> of the Panorama-named repositories: what each codebase
          is responsible for, which folders matter, and how the <strong>market stack</strong> ties ingestion, proofs,
          verification, and settlement together. For field-level API detail, use the linked repo files (
          <code>LOCAL_STACK.md</code>, <code>SERVICES_API.md</code>).
        </p>
      </header>

      <section className="copy docs__section" id="what-is-panorama">
        <h2>What &quot;Panorama Protocol&quot; means in these repos</h2>
        <p className="docs__prose">
          Public messaging (this landing site) describes a <strong>privacy-oriented programmable ad network</strong>:
          permissionless participation, verifiable impressions, and settlement-friendly attribution. The{" "}
          <strong>implementation spine</strong> for that story today lives primarily in{" "}
          <a href={gh("panorama-protocol-market-main")} target="_blank" rel="noreferrer">
            panorama-protocol-market-main
          </a>
          : a Next.js marketplace UI, a Node <code>market-api</code>, workers for proofs and settlement, a verifier,
          optional RISC Zero proving, a publisher SDK, and shared types so the same event shapes flow from ingestion
          through to settlement records.
        </p>
        <p className="docs__prose">
          <strong>panorama-protocol-dash-main</strong> is the companion <strong>operator / campaign</strong> surface
          (legacy React subtree). <strong>panorama-protocol-saas-main</strong> is a <strong>Next.js starter</strong>{" "}
          intended to grow into customer-facing SaaS (auth, dashboards, integrations) — it is not yet the full product
          by itself. The two <strong>public site</strong> repos (this Next app and Expo <code>panorama-website-main</code>)
          can diverge in copy; treat production <code>panoramaprotocol.com</code> as canonical for external messaging
          unless you intentionally unify Expo content.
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
            same protocol concepts (separate repo, same org).
          </li>
          <li>
            <strong>Automation</strong>: <code>optimizer-agent</code> periodically posts optimizer actions derived from
            active campaigns and pacing rules.
          </li>
        </ul>
      </section>

      <section className="copy docs__section" id="overview">
        <h2>Repository quick reference</h2>
        <ul className="docs__list">
          <li>
            <strong>panorama-protocol-market-main</strong> — Full local stack: UI + <code>market-api</code> + proof
            worker + verifier + settlement + optimizer + SDK + shared types.
          </li>
          <li>
            <strong>panorama-protocol-dash-main</strong> — Operator dashboard (React + CRA in{" "}
            <code>PANORAMA-dash-develop/</code>).
          </li>
          <li>
            <strong>panorama-protocol-saas-main</strong> — Next.js 14 SaaS shell; roadmap for auth and productized
            dashboards.
          </li>
          <li>
            <strong>panorama-protocol-landing</strong> — This marketing + docs site (Next.js App Router).
          </li>
          <li>
            <strong>panorama-website-main</strong> — Expo / React Native Web alternative public site; verify messaging
            before linking it from campaigns.
          </li>
        </ul>
      </section>

      <section className="copy docs__section" id="landing">
        <h2>Marketing &amp; public sites</h2>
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
                <a href={gh("panorama-protocol-landing")} target="_blank" rel="noreferrer">
                  panorama-protocol-landing
                </a>
              </td>
              <td>
                <strong>Role:</strong> Canonical marketing story for Panorama (hero, pillars, long-term outlook) plus
                this documentation page and global nav. <strong>Stack:</strong> Next.js 14, static-friendly routes (
                <code>/</code>, <code>/docs</code>). <strong>Deploy:</strong> point production domain here when
                panoramaprotocol.com should match this tree. <strong>Together with market:</strong> explains the protocol;
                does not run ingestion or proofs — it links readers to GitHub and to the market repo for implementation
                detail.
              </td>
            </tr>
            <tr>
              <td>
                <a href={gh("panorama-website-main")} target="_blank" rel="noreferrer">
                  panorama-website-main
                </a>
              </td>
              <td>
                <strong>Role:</strong> Separate public site built with Expo for web. <strong>Run:</strong>{" "}
                <code>npm run web</code>; static export to <code>web-build</code> per README.{" "}
                <strong>Together with landing:</strong> may use different headline and body copy (storage / DID framing
                vs ad-network framing). Reconcile deliberately if both remain public.
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      <section className="copy docs__section" id="market">
        <h2>panorama-protocol-market-main (core stack)</h2>
        <p className="docs__prose">
          Repository:{" "}
          <a href={gh("panorama-protocol-market-main")} target="_blank" rel="noreferrer">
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
                <a href={gh("panorama-protocol-dash-main")} target="_blank" rel="noreferrer">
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
                <a href={gh("panorama-protocol-saas-main")} target="_blank" rel="noreferrer">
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
          Other COMMENTZRUS products (Streamy, Comment Protocol, shared contracts) live in their own repositories; they
          are intentionally out of scope on this Panorama-focused page — see their READMEs for cross-ecosystem bridges.
        </p>
      </section>

      <section className="cta">
        <a href="/">Back to home</a>
        <a href="https://github.com/COMMENTZRUS" target="_blank" rel="noreferrer" className="cta__secondary">
          COMMENTZRUS on GitHub
        </a>
      </section>
    </article>
  );
}
