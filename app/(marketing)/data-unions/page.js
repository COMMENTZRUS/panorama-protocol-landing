import Link from "next/link";

export const metadata = {
  title: "Data Unions — Panorama Protocol",
  description:
    "How Data Unions work like a co-op for attention: opt-in audience cohorts, privacy-safe targeting, and automatic revenue splits on Solana.",
};

export default function DataUnionsPage() {
  return (
    <main className="page data-unions-page">
      <section className="hero">
        <p className="eyebrow">🔐 Collective Data Ownership</p>
        <h1>Data Unions on Panorama 🤝</h1>
        <h2>
          Think of a Data Union like a co-op for attention: people opt in together, stay anonymous individually, and
          share the ad revenue they help generate.
        </h2>
      </section>

      <section className="copy">
        <p>
          On today&apos;s web, platforms quietly collect everyone&apos;s browsing history, package it into targeting
          segments, and keep 100% of the ad check. Viewers get tracked across the internet and receive nothing in return,
          while small publishers struggle to prove the quality of their audience.
        </p>
        <p>
          <strong>Data Unions</strong> turn that upside down. Instead of selling individual user profiles, a union pools
          opt-in signals from thousands of members into privacy-safe cohorts (for example, people interested in gaming
          hardware or DeFi tools). Advertisers bid on the cohort, <strong>Proof of Impression</strong> confirms the ads
          were actually seen, and <strong>Solana</strong> splits the payout across the publisher, creator, and union
          members automatically.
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
          <text x="600" y="290" textAnchor="middle" className="du-core-title">Solana SVM Layer</text>
          <text x="600" y="326" textAnchor="middle" className="du-core-sub">fast, transparent settlement &amp; rules</text>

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

          <text x="190" y="452" textAnchor="middle" className="du-side-note">ZK Agent</text>
          <text x="190" y="478" textAnchor="middle" className="du-side-note">private targeting</text>
          <text x="1010" y="452" textAnchor="middle" className="du-side-note">ZK Agent</text>
          <text x="1010" y="478" textAnchor="middle" className="du-side-note">proof verification</text>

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
              <strong>5) Proceeds split automatically:</strong> Verified campaign earnings distribute to the publisher,
              creator, and union pool according to preset rules.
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
              <strong>Fair share for users:</strong> The people supplying the attention and signal finally share in the
              revenue it creates.
            </li>
            <li>
              <strong>Inspectable accounting:</strong> Contributions, verification status, and payout splits tie back to
              auditable records instead of black-box spreadsheets.
            </li>
          </ul>
        </div>
      </section>

      <section className="copy">
        <h3>Automatic O(1) revenue splits &amp; Zero-PII Merkle epochs on Solana</h3>
        <p>
          Paying thousands of contributors on a single ad campaign is normally an accounting and gas nightmare. On
          Panorama, our audited{" "}
          <strong>
            <Link href="/marketplace/splits">panorama-splitter</Link>
          </strong>{" "}
          Solana program divides verified SOL or USDC campaign proceeds in constant O(1) compute—with strict isolation
          between dynamic share pools and Data Union Merkle reserves.
        </p>
        <ul>
          <li>
            <strong>Unlinkable Zero-PII Claims:</strong> Campaign revenue settles into the cohort&apos;s{" "}
            <code>split_vault</code> PDA in a single transfer. At epoch close, a domain-separated SHA-256{" "}
            <code>merkle_root</code> (bound to the pool PDA + epoch index) is posted on-chain so opt-in viewers claim
            to fresh, unlinkable payout wallets via <code>claim_merkle_epoch</code>.
          </li>
          <li>
            <strong>Sybil Caps &amp; One-Claim Receipts:</strong> Per-wallet contribution caps stop single-actor
            farming, while on-chain <code>EpochClaimReceipt</code> PDAs guarantee each claimant can claim at most once
            per epoch.
          </li>
          <li>
            <strong>Composable Chained Splits:</strong> One verified settlement can simultaneously pay a publisher
            host, a creator/editor chain, a time-bounded referrer, and a Data Union pool under rules everyone agreed to
            upfront.
          </li>
        </ul>
      </section>

      <section className="cta">
        <Link href="/marketplace/splits">Open Live Revenue Splitter →</Link>
        <Link className="cta__secondary" href="/#pilot">
          Start a Data Union Pilot
        </Link>
        <Link className="cta__secondary" href="/demo">
          Try Live Demo
        </Link>
      </section>
    </main>
  );
}
