const steps = [
  { title: "Publisher Event", text: "An impression event enters Panorama with signed metadata." },
  { title: "Proof Pipeline", text: "Proof worker validates event integrity and generates settlement intent." },
  { title: "Optimizer Agent", text: "Campaign pacing and quality scoring update bid strategy in real time." },
  { title: "Marketplace Outcome", text: "Winning offer resolves with auditable protocol state updates." },
];

export default function DemoPage() {
  return (
    <main className="page demo-page">
      <section className="hero">
        <p className="eyebrow">Animated Walkthrough</p>
        <h1>PANORAMA DEMO</h1>
        <h2>See the protocol flow from event ingestion to optimized marketplace execution.</h2>
      </section>

      <section className="demo-stage" aria-label="Panorama protocol animation">
        <div className="demo-pulse" />
        <div className="demo-orbit demo-orbit--1" />
        <div className="demo-orbit demo-orbit--2" />

        <div className="demo-lane">
          {steps.map((step, idx) => (
            <article
              key={step.title}
              className="demo-node"
              style={{ animationDelay: `${idx * 1.1}s` }}
            >
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
