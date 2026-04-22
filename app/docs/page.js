export const metadata = {
  title: "Documentation — Panorama Protocol",
  description:
    "Panorama repositories: landing, market stack, dashboard, and SaaS portal — aligned to what the code ships."
};

const gh = (repo) => `https://github.com/COMMENTZRUS/${repo}`;

export default function DocsPage() {
  return (
    <article className="page docs">
      <header className="docs__header">
        <p className="eyebrow">Repository map</p>
        <h1>Documentation</h1>
        <p className="docs__lede">
          This page summarizes the <strong>Panorama-named</strong> repositories: what each one contains and where to
          find authoritative technical docs inside the repos. It stays scoped to Panorama surfaces so this site stays
          aligned with the protocol product line.
        </p>
      </header>

      <section className="copy docs__section" id="overview">
        <h2>How to read this map</h2>
        <ul className="docs__list">
          <li>
            <strong>panorama-protocol-market-main</strong> is the main local-first stack for marketplace UI, market API,
            proofs, verification, and settlement intents.
          </li>
          <li>
            <strong>panorama-protocol-dash-main</strong> is the operator dashboard (React + CRA subtree).
          </li>
          <li>
            <strong>panorama-protocol-saas-main</strong> is a Next.js SaaS portal starter described in its README as
            evolving toward auth and integrations.
          </li>
          <li>
            <strong>panorama-protocol-landing</strong> (this site) and <strong>panorama-website-main</strong> (Expo web)
            are both public-site codebases; their messaging may differ — compare before treating them as one narrative.
          </li>
        </ul>
      </section>

      <section className="copy docs__section" id="landing">
        <h2>Marketing sites</h2>
        <table className="docs__table">
          <thead>
            <tr>
              <th>Repository</th>
              <th>Role in code</th>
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
                Next.js app: home page, global navigation, and this documentation page. Point production here when
                panoramaprotocol.com should track this tree.
              </td>
            </tr>
            <tr>
              <td>
                <a href={gh("panorama-website-main")} target="_blank" rel="noreferrer">
                  panorama-website-main
                </a>
              </td>
              <td>
                Expo + React Native Web. README: <code>npm run web</code>, static export to <code>web-build</code>.
                In-repo marketing copy is not automatically the same as this landing app — reconcile intentionally if
                both stay public.
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      <section className="copy docs__section" id="market">
        <h2>Panorama Protocol Market</h2>
        <p>
          Repository:{" "}
          <a href={gh("panorama-protocol-market-main")} target="_blank" rel="noreferrer">
            panorama-protocol-market-main
          </a>
          . Marketplace app: <code>PANORAMA-market-develop/</code> (Next.js + web3). Root <code>vercel.json</code>{" "}
          targets that subtree for deploys.
        </p>
        <h3>Services (from LOCAL_STACK.md)</h3>
        <ul className="docs__list">
          <li>
            <strong>market-api</strong> (port <code>4010</code>) — wallet nonce/verify, offers, event ingestion, proof
            state, settlement intents, campaigns, optimizer actions, data-union schema/contribution/payout endpoints;
            SQLite <code>data.sqlite</code> with migration from legacy <code>data.json</code>.
          </li>
          <li>
            <strong>verifier-api</strong> (port <code>4011</code>) — proof verification; deterministic hash checks and
            RISC Zero receipt validation (<code>risc0</code> / <code>risc0-sim</code>).
          </li>
          <li>
            <strong>risc0-prover</strong> (port <code>4020</code>) — Rust proving service; dev vs exec proving modes.
          </li>
          <li>
            <strong>proof-worker</strong> — pulls jobs from market-api, generates artifacts (<code>deterministic</code> or{" "}
            <code>risc0</code>), calls verifier-api, marks verified and creates settlement intents.
          </li>
          <li>
            <strong>settlement</strong> — settlement processor; pluggable chain adapter; current driver{" "}
            <code>dryRun</code>.
          </li>
          <li>
            <strong>optimizer-agent</strong> — campaign pacing and budget rule actions.
          </li>
        </ul>
        <h3>Packages</h3>
        <ul className="docs__list">
          <li>
            <strong>publisher-sdk</strong> — JS SDK for signed <code>impression</code> / <code>click</code> events.
          </li>
          <li>
            <strong>shared-types</strong> — shared schemas for PoI events, proof envelopes, attribution records.
          </li>
        </ul>
        <p>
          <strong>Docs in repo:</strong> <code>LOCAL_STACK.md</code> (architecture, quickstart, Docker),{" "}
          <code>SERVICES_API.md</code> (HTTP reference), <code>README.md</code> (dev-stack script, smoke tests, seed
          scripts).
        </p>
      </section>

      <section className="copy docs__section" id="dash-saas">
        <h2>Dashboard &amp; SaaS</h2>
        <table className="docs__table">
          <thead>
            <tr>
              <th>Repository</th>
              <th>Role in code</th>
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
                Dashboard surface: <code>PANORAMA-dash-develop/</code> (React + CRA). Local:{" "}
                <code>npm run start:local</code>. Vercel builds from that subtree per <code>vercel.json</code>.
              </td>
            </tr>
            <tr>
              <td>
                <a href={gh("panorama-protocol-saas-main")} target="_blank" rel="noreferrer">
                  panorama-protocol-saas-main
                </a>
              </td>
              <td>
                Next.js 14 SaaS portal <strong>starter shell</strong>; README notes auth, dashboard, and integrations
                are expected to evolve — not a full product description by itself.
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      <section className="copy docs__section" id="end-to-end">
        <h2>Primary flows (Panorama market repo)</h2>
        <ol className="docs__list docs__list--ordered">
          <li>
            <strong>Local stack:</strong> <code>.\scripts\dev-stack.ps1</code> in{" "}
            <code>panorama-protocol-market-main</code> (or Docker compose per <code>LOCAL_STACK.md</code>): marketplace
            UI at <code>http://localhost:3000</code>, market API at <code>http://localhost:4010</code>.
          </li>
          <li>
            <strong>Ingestion → proof → verify → settlement intent:</strong> correlation and service boundaries are
            described in <code>LOCAL_STACK.md</code> (ingestion, proof-worker, verifier-api, settlement).
          </li>
        </ol>
        <p className="docs__aside">
          Other COMMENTZRUS products and shared contract repos are documented in their own READMEs; they are intentionally
          out of scope for this Panorama-focused page.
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
