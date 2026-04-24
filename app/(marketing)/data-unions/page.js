import Link from "next/link";

export const metadata = {
  title: "Data Unions — Panorama Protocol",
  description:
    "How Data Unions and the UGC marketplace connect to Panorama's decentralized ad auction and proof pipeline.",
};

export default function DataUnionsPage() {
  return (
    <main className="page data-unions-page">
      <section className="hero">
        <p className="eyebrow">Data Unions Architecture</p>
        <h1>Decentralized UGC Ad Auction Flow</h1>
        <h2>
          A visual model of how advertisers, publishers, and zk agents interact through Panorama Protocol.
        </h2>
      </section>

      <section className="copy">
        <p>
          This diagram shows how <strong>Data Unions</strong> and the <strong>UGC Marketplace</strong> feed a
          decentralized ad auction. The Solana SVM-based execution layer contains the core execution surfaces: ad management, auction
          logic, and the impression ledger.
        </p>
        <p>
          In Panorama, Data Unions are not a side feature. They are the coordination center between users, publishers,
          advertisers, and settlement logic. They help transform raw behavior into privacy-preserving cohort signals that
          can be used for targeting, verification, and fair value distribution.
        </p>
        <p>
          For what is shipped vs planned across marketplace, ingest, proof, and integrations, see the{" "}
          <Link href="/roadmap">Panorama roadmap</Link> — especially the marketplace and trust workstreams.
        </p>
      </section>

      <section className="copy data-unions-graphic-card">
        <h3>Data Union + UGC Marketplace graphic</h3>
        <svg
          className="data-unions-graphic"
          viewBox="0 0 1280 620"
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label="Panorama data unions and decentralized ad auction architecture diagram"
        >
          <rect x="315" y="30" width="240" height="84" rx="10" className="du-box" />
          <rect x="590" y="30" width="300" height="84" rx="10" className="du-box" />
          <text x="435" y="80" textAnchor="middle" className="du-title">Data Unions</text>
          <text x="740" y="80" textAnchor="middle" className="du-title">UGC Marketplace</text>

          <text x="640" y="170" textAnchor="middle" className="du-heading">decentralized ad auction</text>
          <path d="M500 190 L455 230" className="du-arrow" />
          <path d="M780 190 L825 230" className="du-arrow" />
          <path d="M455 230 l13 -4 l-6 -11 z" className="du-arrowhead" />
          <path d="M825 230 l-13 -4 l6 -11 z" className="du-arrowhead" />

          <rect x="315" y="230" width="570" height="290" rx="12" className="du-core" />
          <text x="600" y="290" textAnchor="middle" className="du-core-title">Solana SVM Layer</text>
          <text x="600" y="326" textAnchor="middle" className="du-core-sub">sovereign, app-specific sequencing</text>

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
          <text x="190" y="478" textAnchor="middle" className="du-side-note">targeting &amp; bidding</text>
          <text x="1010" y="452" textAnchor="middle" className="du-side-note">ZK Agent</text>
          <text x="1010" y="478" textAnchor="middle" className="du-side-note">verifying proofs</text>

          <text x="600" y="610" textAnchor="middle" className="du-footer">Panorama Protocol</text>
        </svg>
      </section>

      <section className="grid">
        <div className="card">
          <h3>How Data Unions work (plain English)</h3>
          <ul>
            <li>
              <strong>1) Users opt in:</strong> People allow limited signal sharing through privacy-safe rules instead of
              exposing full personal profiles.
            </li>
            <li>
              <strong>2) Signals are grouped:</strong> Data Unions pool many users into cohorts (for example, interest or
              engagement groups) so no single person is exposed.
            </li>
            <li>
              <strong>3) Advertisers target cohorts:</strong> Buyers bid against useful cohorts, not raw user identity
              records.
            </li>
            <li>
              <strong>4) Proof checks run:</strong> Impression and engagement events are validated before settlement logic
              moves funds.
            </li>
            <li>
              <strong>5) Value is distributed:</strong> Payouts can be split to the right participants based on verified
              outcomes.
            </li>
          </ul>
        </div>
        <div className="card">
          <h3>Why Data Unions are central to Panorama</h3>
          <ul>
            <li>
              <strong>Privacy + performance:</strong> unions preserve user privacy while still giving campaigns useful
              targeting quality.
            </li>
            <li>
              <strong>Stronger market efficiency:</strong> better cohort quality improves auction matching and reduces
              wasted spend.
            </li>
            <li>
              <strong>Shared upside:</strong> users, creators, and publishers can all participate in data-driven revenue
              flows.
            </li>
            <li>
              <strong>Audit-friendly operations:</strong> unions connect to proof and ledger systems, so attribution and
              payouts are easier to inspect.
            </li>
          </ul>
        </div>
      </section>

      <section className="copy">
        <h3>Efficient splitter dividend contracts</h3>
        <p>
          A key piece of the model is the <strong>splitter dividend contract</strong>: a programmable payout contract that
          divides verified campaign value across participants using predefined rules. Instead of manual reconciliation,
          Panorama can route shares automatically once proof thresholds are met.
        </p>
        <p>
          In practical terms, a single verified campaign event can split proceeds between publisher surfaces, creator
          contributors, union pools, and other configured stakeholders. This keeps settlement logic transparent, reduces
          disputes, and makes multi-party revenue sharing far more efficient.
        </p>
      </section>

      <section className="copy longTerm">
        <h3>Simple takeaway</h3>
        <p>
          Data Unions are the center of Panorama because they connect the three hardest pieces at once: privacy-safe
          targeting, reliable proof-based attribution, and fair multi-party payout distribution.
        </p>
        <p>
          Without unions, the system is just ad plumbing. With unions, Panorama becomes a cooperative value network where
          attention, conversion, and rewards can be coordinated with clearer trust boundaries.
        </p>
      </section>
    </main>
  );
}
