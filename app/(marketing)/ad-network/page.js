export const metadata = {
  title: "Ad Network — Panorama Protocol",
  description:
    "Panorama ad network overview: participants, auction flow, verification model, and settlement loop.",
};

const participants = [
  "Advertisers define goals, budgets, and targeting constraints.",
  "Publishers and creators expose inventory and deliver ad surfaces.",
  "Users opt into privacy-preserving signal participation.",
  "Data Unions aggregate cohort-level signal quality.",
  "Validators and verifier services confirm event integrity and proof outcomes.",
];

const networkFlow = [
  {
    step: "1) Inventory + campaign setup",
    detail: "Publishers register slots and advertisers configure campaigns and bid logic.",
  },
  {
    step: "2) Auction selection",
    detail: "Eligible bids compete for placement using transparent, programmable rules.",
  },
  {
    step: "3) Impression capture",
    detail: "Served events are recorded with signed payloads and correlation IDs.",
  },
  {
    step: "4) Proof and verification",
    detail: "Proof services and verifier checks confirm eligibility before settlement.",
  },
  {
    step: "5) Settlement + optimization",
    detail: "Verified outcomes feed payout intents and campaign tuning loops.",
  },
];

export default function AdNetworkPage() {
  return (
    <main className="page">
      <section className="hero">
        <p className="eyebrow">Network Overview</p>
        <h1>Panorama Ad Network</h1>
        <h2>A verifiable ad coordination layer for campaigns, creators, and commerce outcomes.</h2>
      </section>

      <section className="copy">
        <p>
          Panorama is designed as an ad network where delivery, proof, and settlement are connected by explicit protocol
          states instead of black-box reporting. The goal is to improve trust in campaign outcomes while preserving
          privacy-aware targeting and efficient market coordination.
        </p>
      </section>

      <section className="grid">
        <div className="card">
          <h3>Who participates</h3>
          <ul>
            {participants.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
        <div className="card">
          <h3>Why this is different from Web2 ad networks</h3>
          <ul>
            <li>Greater traceability from event ingestion to settlement intent.</li>
            <li>Proof-first delivery checks before payout logic executes.</li>
            <li>Composable economics across publishers, creators, and union-aligned flows.</li>
            <li>Cleaner separation between private user signal and public verification state.</li>
          </ul>
        </div>
      </section>

      <section className="copy">
        <h3>How the network runs (plain language)</h3>
        <ul>
          {networkFlow.map((item) => (
            <li key={item.step}>
              <strong>{item.step}:</strong> {item.detail}
            </li>
          ))}
        </ul>
      </section>

      <section className="copy longTerm">
        <h3>Connection to the rest of Panorama</h3>
        <p>
          This ad network layer is the foundation underneath the marketplace, Proof of Impression model, Data Unions
          coordination, and dCommerce monetization paths. It is the shared execution surface where campaign logic,
          verification, and payout logic meet.
        </p>
      </section>
    </main>
  );
}
