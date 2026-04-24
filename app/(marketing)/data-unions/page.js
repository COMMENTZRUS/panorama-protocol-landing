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
      </section>

      <section className="copy data-unions-graphic-card">
        <h3>Data Union + UGC Marketplace graphic</h3>
        <svg
          className="data-unions-graphic"
          viewBox="0 0 1280 620"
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
    </main>
  );
}
