import Link from "next/link";

export const metadata = {
  title: "Data Unions (FTDP × Panorama) — Panorama Protocol",
  description:
    "Pool anonymous, opt-in trends across 4 canonical FTDP v3.6.0 Data Unions ($0.01–$0.05 USDC/query) with ZK-Validium zero-PII proofs, 96.5% B2B website/publisher payouts, and optional community pools via panorama-splitter.",
};

export default function DataUnionsPage() {
  return (
    <main className="page data-unions-page">
      <section className="hero">
        <p className="eyebrow">🔐 Collective Data Ownership</p>
        <h1>Data Unions on Panorama 🤝</h1>
        <h2>
          Two clear payout tracks: B2B FTDP Data Unions pay verified websites &amp; publishers directly, while custom
          community pools use <code>panorama-splitter</code> for organizer-configured contributor splits.
        </h2>
      </section>

      <section className="copy">
        <p>
          On today&apos;s web, platforms quietly collect everyone&apos;s browsing history, package it into targeting
          segments, and keep 100% of the ad check. Viewers get tracked across the internet with no visibility or consent
          controls, while small publishers struggle to prove the quality of their audience.
        </p>
        <p>
          <strong>Fair Trade Data Protocol (FTDP) × Panorama Data Unions</strong> run a strictly zero-PII B2B model:
          instead of selling individual user profiles, <strong>4 canonical FTDP v3.6.0 Data Unions</strong> pool opt-in anonymous
          trends from websites (built into Panorama&apos;s single ad embed or the standalone{" "}
          <code>ftdp-snippet.js</code> v1.4.0) and <strong>Living History App (v3.6.0)</strong> integrations —
          including <strong>du_ai_training_verified ($0.05/query)</strong> and{" "}
          <strong>ftdp-panorama-behavioral-ad-union ($0.02/query)</strong>. AI apps and brands pay{" "}
          <strong>$0.01–$0.05 USDC per query</strong> backed by ZK-Validium zero-PII proofs (Solana + Arweave) and
          permissionless Solana L1 consent revocation — sending{" "}
          <strong>96.5% exclusively to participating verified websites &amp; publishers</strong> and{" "}
          <strong>3.5% to the Fair Trade Data Foundation</strong> (zero direct consumer USDC payout under FTDP).
        </p>
        <p>
          New to FTDP? Read our interactive 4-step walkthrough on{" "}
          <Link href="/ftdp">FTDP × Panorama (/ftdp)</Link> to see how consent switches lock personal info away safely.
        </p>
      </section>

      <section className="copy data-unions-graphic-card">
        <h3>How Data Unions connect to the auction and Solana ledger</h3>
        <svg
          className="data-unions-graphic"
          viewBox="0 0 1280 620"
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label="Panorama Data Unions and decentralized ad auction architecture on Solana"
        >
          <rect x="315" y="30" width="240" height="84" rx="10" className="du-box" />
          <rect x="590" y="30" width="300" height="84" rx="10" className="du-box" />
          <text x="435" y="80" textAnchor="middle" className="du-title">Data Unions</text>
          <text x="740" y="80" textAnchor="middle" className="du-title">UGC Marketplace</text>

          <text x="640" y="170" textAnchor="middle" className="du-heading">privacy-safe ad auction</text>
          <path d="M500 190 L455 230" className="du-arrow" />
          <path d="M780 190 L825 230" className="du-arrow" />
          <path d="M455 230 l13 -4 l-6 -11 z" className="du-arrowhead" />
          <path d="M825 230 l-13 -4 l6 -11 z" className="du-arrowhead" />

          <rect x="315" y="230" width="570" height="290" rx="12" className="du-core" />
          <text x="600" y="290" textAnchor="middle" className="du-core-title">Solana Settlement Layer</text>
          <text x="600" y="326" textAnchor="middle" className="du-core-sub">fast, transparent payouts &amp; rules</text>

          <rect x="350" y="355" width="500" height="70" rx="10" className="du-inner-box" />
          <rect x="350" y="435" width="500" height="70" rx="10" className="du-inner-box" />
          <rect x="350" y="515" width="500" height="70" rx="10" className="du-inner-box" />
          <text x="600" y="398" textAnchor="middle" className="du-inner-title">Ad Manager</text>
          <text x="600" y="478" textAnchor="middle" className="du-inner-title">Auction Engine</text>
          <text x="600" y="558" textAnchor="middle" className="du-inner-title">Impression Ledger</text>

          <text x="125" y="312" textAnchor="middle" className="du-side-title">Advertisers</text>
          <text x="1080" y="312" textAnchor="middle" className="du-side-title">Publishers</text>

          <circle cx="190" cy="385" r="42" className="du-zk-circle" />
          <text x="190" y="396" textAnchor="middle" className="du-zk-text">ZK</text>
          <circle cx="1010" cy="385" r="42" className="du-zk-circle" />
          <text x="1010" y="396" textAnchor="middle" className="du-zk-text">ZK</text>

          <path d="M240 385 L314 385" className="du-arrow" />
          <path d="M960 385 L886 385" className="du-arrow" />
          <path d="M314 385 l-12 -6 v12 z" className="du-arrowhead" />
          <path d="M886 385 l12 -6 v12 z" className="du-arrowhead" />

          <text x="190" y="452" textAnchor="middle" className="du-side-note">Privacy Shield</text>
          <text x="190" y="478" textAnchor="middle" className="du-side-note">anonymous matching</text>
          <text x="1010" y="452" textAnchor="middle" className="du-side-note">Proof Checker</text>
          <text x="1010" y="478" textAnchor="middle" className="du-side-note">verified views</text>

          <text x="600" y="610" textAnchor="middle" className="du-footer">Panorama Protocol</text>
        </svg>
      </section>

      <section className="grid">
        <div className="card">
          <h3>How a Data Union works</h3>
          <ul>
            <li>
              <strong>1) Members opt in:</strong> People choose which lightweight signals to contribute—never raw
              personal identities, names, or cross-site tracking dossiers.
            </li>
            <li>
              <strong>2) Signals form cohorts:</strong> The union groups members into shared interest or engagement
              buckets so advertisers see group demand, not individuals.
            </li>
            <li>
              <strong>3) Advertisers bid on cohorts:</strong> Media buyers target relevant groups without needing
              third-party cookies or invasive data brokers.
            </li>
            <li>
              <strong>4) Delivery is proven:</strong> Impressions and clicks pass viewability and RISC Zero receipt
              checks before qualifying for payout.
            </li>
            <li>
              <strong>5) Proceeds split by track:</strong> FTDP B2B query fees pay 96.5% to participating verified
              websites &amp; publishers (3.5% Fair Trade Data Foundation; zero consumer direct USDC payout). Separately,
              custom community pools launched via <code>panorama-splitter</code> follow organizer-configured rules.
            </li>
          </ul>
        </div>
        <div className="card">
          <h3>Why everyone wins</h3>
          <ul>
            <li>
              <strong>Better targeting without stalking:</strong> Advertisers reach opt-in audiences that actually care,
              without violating user privacy.
            </li>
            <li>
              <strong>Higher publisher yield:</strong> Verified cohort quality lets independent sites compete with giant
              walled gardens.
            </li>
            <li>
              <strong>Real consent control for users:</strong> FTDP gives individuals transparent consent switches and
              permissionless Solana L1 revocation — while zero personal data is ever shared or sold.
            </li>
            <li>
              <strong>Inspectable accounting:</strong> Contributions, verification status, and payout splits tie back to
              auditable records instead of black-box spreadsheets.
            </li>
          </ul>
        </div>
      </section>

      <section className="copy">
        <h3>Optional community pools via <code>panorama-splitter</code> (separate from B2B FTDP)</h3>
        <p>
          FTDP Data Union query payouts are strictly <strong>B2B to verified websites &amp; publishers</strong> (96.5%
          websites/publishers · 3.5% Fair Trade Data Foundation · zero direct consumer USDC payout). Separately,
          communities, creators, or DAOs can deploy their own <code>panorama-splitter</code> Solana vault with custom
          on-chain claim lists for their members — keeping 96.5% after the flat 3.5% protocol fee.
        </p>
        <ul>
          <li>
            <strong>Private, Untraceable Community Claims:</strong> For custom <code>panorama-splitter</code> pools,
            eligible recipients claim their exact USDC or SOL share once to any fresh wallet address — keeping identity
            and payouts separate.
          </li>
          <li>
            <strong>Anti-Bot Limits &amp; Duplicate Protection:</strong> Per-recipient caps and on-chain claim receipts
            stop duplicate claims from draining a pool.
          </li>
          <li>
            <strong>Opt-In Inside Your Single Ad Embed:</strong> Publishers can explicitly opt in to B2B FTDP Data
            Unions inside Publisher Studio — zero second script needed — and AI apps pay $0.01–$0.05 USDC per query
            automatically.
          </li>
        </ul>
      </section>

      <section className="cta">
        <Link href="/ftdp">Explore FTDP × Panorama Guide →</Link>
        <Link className="cta__secondary" href="/saas/publisher">
          Open Publisher Studio
        </Link>
        <Link className="cta__secondary" href="/marketplace">
          Browse 4 Canonical Data Unions
        </Link>
      </section>
    </main>
  );
}
