export const metadata = {
  title: "dCommerce — Panorama Protocol",
  description:
    "Panorama's decentralized commerce vision: programmable ads, verified impressions, autonomous agents, and privacy-preserving conversion flows.",
};

const dcommerceFeatures = [
  {
    title: "One-click wallet checkout",
    body: "Users can buy directly from ads using wallet flows, with no redirect-heavy checkout stack.",
  },
  {
    title: "Tokenized affiliate commerce",
    body: "Creators embed referral logic in campaigns and receive direct, programmable settlement.",
  },
  {
    title: "Composable product graphs",
    body: "Products, creatives, and conversions become interoperable on-chain objects with flexible pricing logic.",
  },
  {
    title: "Incentivized buyer journeys",
    body: "Campaigns can reward engagement, reviews, or participation with loyalty tokens, NFTs, or points.",
  },
  {
    title: "Marketplace-level logic",
    body: "Teams can launch vertical storefronts with built-in auctioning, splits, and verifiable conversion metrics.",
  },
  {
    title: "Privacy-preserving analytics",
    body: "Merchants receive cohort-level and attribution insights without exposing personal user identity data.",
  },
];

const ecosystemRoles = [
  "Users",
  "Publishers",
  "Content creators and UGC surfaces",
  "Agent deployers",
  "Validators",
  "Data unions",
  "Token holders and speculators",
];

const roadmapStatus = {
  liveNow: [
    "Unified marketing + marketplace + SaaS app navigation",
    "Proof-of-impression demo flow and protocol status surface",
    "Sample marketplace inventory and fallback protocol-state views",
  ],
  implemented: [
    "Data Unions and dCommerce explainer pages",
    "SaaS auth UX integration and section-level branding alignment",
    "Cross-page terminology and content consistency pass",
  ],
  upcoming: [
    "Q2 2026: zkRTB prototype, publisher SDK, and proof-of-view analytics modules",
    "Q3 2026: autonomous targeting agents, hybrid auctions, and trust-score staking",
    "Q4 2026 and beyond: composable agent marketplaces, multi-format ad support, and broader interoperability",
  ],
};

export default function DcommercePage() {
  return (
    <main className="page">
      <section className="hero">
        <p className="eyebrow">Decentralized Commerce</p>
        <h1>AdTech&apos;s Next Frontier</h1>
        <h2>
          Autonomous agents, permissionless publishing, generative ad content, and verified impressions on a public
          ledger.
        </h2>
      </section>

      <section className="copy">
        <p>
          Panorama provides a programmable advertising protocol and the building blocks for on-chain commerce. As AI
          agents become buyers, sellers, creators, and operators, the system moves critical ad and transaction events
          into a verifiable execution layer instead of opaque Web2 rails.
        </p>
        <p>
          The core thesis is simple: <strong>fair-trade data + privacy-preserving targeting + cryptographic proof</strong>{" "}
          creates stronger economics for users, publishers, creators, and merchants.
        </p>
      </section>

      <section className="grid">
        <div className="card">
          <h3>What is broken in legacy AdTech</h3>
          <ul>
            <li>Opaque intermediaries hide auction logic and fee extraction.</li>
            <li>Fraudulent impressions and bot traffic erode campaign trust and ROI.</li>
            <li>Privacy compliance and targeting are often in direct conflict.</li>
            <li>Settlement is delayed and difficult to audit across many vendors.</li>
          </ul>
        </div>
        <div className="card">
          <h3>What Panorama changes</h3>
          <ul>
            <li>Open smart-contract logic for ad campaigns, auctions, and payouts.</li>
            <li>Proof-based verification for delivery, targeting compliance, and attribution.</li>
            <li>Lower middleman dependency so more value reaches creators and users.</li>
            <li>Composable rails for both advertising and downstream commerce conversion.</li>
          </ul>
        </div>
      </section>

      <section className="copy">
        <h3>The tech foundation</h3>
        <p>
          Panorama is designed as a Solana SVM-based execution layer optimized for high-throughput advertising and monetization
          workflows. It includes on-chain modules such as an <strong>Ad Manager</strong>, <strong>Auction Engine</strong>
          , and <strong>Impression Ledger</strong>, alongside privacy layers using zero-knowledge proofs for segment
          matching and impression validation.
        </p>
      </section>

      <section className="copy">
        <h3>zkRTB in plain language</h3>
        <p>
          In zkRTB, users keep raw data private. Ad requests are filtered via blind tags, bidders prove eligibility in
          zero knowledge, and the winning bid is selected from provably compliant bids. Impression and engagement proofs
          drive programmable settlement, so payment can happen against cryptographic evidence rather than black-box
          dashboards.
        </p>
      </section>

      <section className="grid">
        <div className="card">
          <h3>dCommerce features</h3>
          <ul>
            {dcommerceFeatures.map((feature) => (
              <li key={feature.title}>
                <strong>{feature.title}:</strong> {feature.body}
              </li>
            ))}
          </ul>
        </div>
        <div className="card">
          <h3>Ecosystem participants</h3>
          <ul>
            {ecosystemRoles.map((role) => (
              <li key={role}>{role}</li>
            ))}
          </ul>
          <h3 style={{ marginTop: 18 }}>AI-era positioning</h3>
          <p>
            As autonomous agents manage media buying and content production, Panorama is positioned as a verification and
            settlement layer where bots, publishers, and buyers can coordinate with transparent rules.
          </p>
        </div>
      </section>

      <section className="copy longTerm">
        <h3>Roadmap (2026-2029)</h3>
        <div className="grid">
          <div className="card">
            <h3>Live Now</h3>
            <ul>
              {roadmapStatus.liveNow.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div className="card">
            <h3>Implemented</h3>
            <ul>
              {roadmapStatus.implemented.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div className="card">
            <h3>Upcoming</h3>
            <ul>
              {roadmapStatus.upcoming.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="copy">
        <h3>Long-term outlook</h3>
        <p>
          Panorama can evolve into a default attention and commerce substrate for agentic web ecosystems, where
          attribution, ad quality, and conversion economics are verifiable by design. The goal is to move from AdTech as
          a trust-me service to AdTech as public, programmable infrastructure.
        </p>
      </section>
    </main>
  );
}
