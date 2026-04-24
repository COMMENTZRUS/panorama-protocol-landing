const steps = [
  {
    id: "01",
    title: "Event Capture",
    action: "Publisher event enters with signed metadata and correlation id.",
    trust: "User trust: events are attributable without exposing sensitive identity data.",
  },
  {
    id: "02",
    title: "Privacy + Verification",
    action: "Proof worker validates integrity and records verifiable proof artifacts.",
    trust: "User trust: verification is auditable and tamper-evident across the pipeline.",
  },
  {
    id: "03",
    title: "Optimization Decision",
    action: "Optimizer ranks campaign fit and quality before settlement intent.",
    trust: "User trust: quality checks reduce low-value or fraudulent outcomes.",
  },
  {
    id: "04",
    title: "Auditable Outcome",
    action: "Marketplace writes settlement outcome with protocol status updates.",
    trust: "User trust: the final state is transparent, inspectable, and replayable.",
  },
];

export default function DemoPage() {
  return (
    <main className="page demo-v2-page">
      <section className="hero">
        <p className="eyebrow">Protocol Explainer</p>
        <h1>PANORAMA TRUST FLOW</h1>
        <h2>
          A technical walkthrough of how Panorama turns ad events into privacy-preserving, verifiable outcomes.
        </h2>
      </section>

      <section className="demo-v2-stage" aria-label="Panorama protocol trust flow">
        <div className="demo-v2-grid">
          <div className="demo-v2-timeline" role="list" aria-label="Protocol sequence">
            {steps.map((step, idx) => (
              <article
                role="listitem"
                key={step.id}
                className="demo-v2-step"
                style={{ animationDelay: `${idx * 0.5}s` }}
              >
                <p className="demo-v2-step-id">{step.id}</p>
                <h3>{step.title}</h3>
                <p className="demo-v2-step-action">{step.action}</p>
                <p className="demo-v2-step-trust">{step.trust}</p>
              </article>
            ))}
          </div>

          <aside className="demo-v2-schematic" aria-label="Protocol schematic">
            <div className="demo-v2-schematic-core">
              <span>Panorama Core</span>
            </div>
            <div className="demo-v2-node demo-v2-node--capture">Capture</div>
            <div className="demo-v2-node demo-v2-node--proof">Proof</div>
            <div className="demo-v2-node demo-v2-node--opt">Optimize</div>
            <div className="demo-v2-node demo-v2-node--settle">Settle</div>
            <div className="demo-v2-connector demo-v2-connector--h" />
            <div className="demo-v2-connector demo-v2-connector--v" />
            <p className="demo-v2-caption">Continuous verification + decisioning loop</p>
          </aside>
        </div>
      </section>

      <section className="demo-v2-trustbar" aria-label="Why users can trust this protocol">
        <h3>Why users can trust this flow</h3>
        <ul>
          <li>Signed event boundaries and deterministic checks at each stage.</li>
          <li>Proof-backed transitions from ingestion to settlement state.</li>
          <li>Auditable protocol status, not black-box ad delivery.</li>
        </ul>
      </section>
    </main>
  );
}
