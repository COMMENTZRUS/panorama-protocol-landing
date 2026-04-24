import Link from "next/link";

export const metadata = {
  title: "Proof of Impression — Panorama Protocol",
  description:
    "How Panorama records, verifies, and settles proof-of-impression events for transparent ad delivery — with links to live demos and the delivery ledger.",
};

const workflow = [
  {
    step: "Capture",
    detail: "Publisher surfaces emit signed impression events through the SDK with campaign and placement context.",
  },
  {
    step: "Correlate",
    detail: "Each event is stamped with a correlation ID so it can be traced across ingestion, proofing, and settlement.",
  },
  {
    step: "Prove",
    detail: "The proof service generates cryptographic artifacts that attest the event passed required checks.",
  },
  {
    step: "Verify",
    detail: "Verifier services validate proof integrity before the event can influence payout or attribution state.",
  },
  {
    step: "Settle",
    detail: "Only verified outcomes move into settlement intents and downstream optimization logic.",
  },
];

export default function ProofOfImpressionPage() {
  return (
    <main className="page">
      <section className="hero">
        <p className="eyebrow">Verification Primitive</p>
        <h1>Proof of Impression</h1>
        <h2>A cryptographic receipt model for ad delivery that prioritizes auditability and trust.</h2>
      </section>

      <section className="copy">
        <p>
          Proof of Impression is Panorama&apos;s mechanism for turning ad delivery into a verifiable event, not a private
          dashboard claim. Instead of relying on opaque counters, the protocol links each meaningful step in the ad flow
          to a traceable pipeline state.
        </p>
        <p>
          In simple terms: an impression is captured, checked, and only then considered eligible for payout logic. This
          creates clearer trust boundaries for advertisers, publishers, creators, and data providers.
        </p>
      </section>

      <section className="grid">
        <div className="card">
          <h3>Workflow</h3>
          <ul>
            {workflow.map((item, idx) => (
              <li key={item.step}>
                <strong>
                  {idx + 1}) {item.step}:
                </strong>{" "}
                {item.detail}
              </li>
            ))}
          </ul>
        </div>
        <div className="card">
          <h3>What it protects against</h3>
          <ul>
            <li>Unverifiable delivery claims that cannot be independently inspected.</li>
            <li>Broken attribution chains where events cannot be tracked end-to-end.</li>
            <li>Settlement actions triggered from low-confidence or unverified events.</li>
            <li>Manual reconciliation overhead caused by fragmented reporting systems.</li>
          </ul>
        </div>
      </section>

      <section className="copy">
        <h3>Why it matters</h3>
        <p>
          The practical value is operational clarity: campaign stakeholders can inspect how an event moved from ingestion
          to verification and settlement intent. This supports better fraud resistance, cleaner optimization inputs, and
          more transparent payout logic.
        </p>
      </section>

      <section className="copy longTerm">
        <h3>How this relates to the rest of Panorama</h3>
        <p>
          Proof of Impression sits at the center of the marketplace, protocol status, and dCommerce narratives. It is
          the connective layer between event capture, verifier confidence, and programmable settlement outcomes.
        </p>
      </section>

      <section className="copy">
        <h3>See it in the product</h3>
        <p>
          Live surfaces that exercise capture → correlate → digest/readout today:{" "}
          <Link href="/demo">display-first demo</Link>, <Link href="/ad-network">UGC ad network lab</Link> (display +
          video), and <Link href="/marketplace/protocol-status">protocol status</Link> for pipeline counters. Delivery
          milestones and what is next are tracked on the <Link href="/roadmap">roadmap</Link>.
        </p>
      </section>
    </main>
  );
}
