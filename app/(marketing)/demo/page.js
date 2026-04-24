import {
  MonitorSmartphone,
  Database,
  ShieldCheck,
  BadgeCheck,
  Coins,
  BrainCircuit,
  ArrowRight,
} from "lucide-react";

const pipeline = [
  {
    id: "01",
    title: "Input: Publisher SDK",
    caption: "A user's click creates a signed impression event.",
    Icon: MonitorSmartphone,
  },
  {
    id: "02",
    title: "Ingestion & Correlation",
    caption: "Protocol stamps a unique correlation id for end-to-end traceability.",
    Icon: Database,
  },
  {
    id: "03",
    title: "ZK-Proving Forge",
    caption: "Proof service generates compact proof artifacts for verification.",
    Icon: ShieldCheck,
  },
  {
    id: "04",
    title: "Verifier Gate",
    caption: "Verifier checks cryptographic integrity before payout intent.",
    Icon: BadgeCheck,
  },
  {
    id: "05",
    title: "Settlement & Optimization",
    caption: "Payout intent executes while AI optimizer updates campaign strategy.",
    Icon: Coins,
    ExtraIcon: BrainCircuit,
  },
];

export default function DemoPage() {
  return (
    <main className="page demo-v3-page">
      <section className="hero">
        <p className="eyebrow">AdTech's Next Frontier - Ingestion to Verification Flow</p>
        <h1>Simplified Proof-of-Impression Pipeline</h1>
        <h2>
          A direct visual of how Panorama transforms signed ad events into verifiable, auditable outcomes.
        </h2>
      </section>

      <section className="demo-v3-stage" aria-label="Panorama proof-of-impression pipeline">
        <header className="demo-v3-header">
          <p>Pipeline View</p>
          <span>From user click to payout + optimizer update</span>
        </header>

        <div className="demo-v3-pipeline" role="list" aria-label="Pipeline steps">
          {pipeline.map((step, idx) => (
            <div key={step.id} className="demo-v3-segment-wrap">
              <article
                role="listitem"
                className="demo-v3-segment"
                style={{ animationDelay: `${idx * 0.25}s` }}
              >
                <p className="demo-v3-step-id">{step.id}</p>
                <h3>{step.title}</h3>
                <div className="demo-v3-icon-wrap">
                  <step.Icon size={40} strokeWidth={2.2} />
                  {step.ExtraIcon ? <step.ExtraIcon size={34} strokeWidth={2.2} /> : null}
                </div>
                <p>{step.caption}</p>
              </article>

              {idx < pipeline.length - 1 ? (
                <div className="demo-v3-arrow" aria-hidden="true">
                  <ArrowRight size={22} />
                </div>
              ) : null}
            </div>
          ))}
        </div>

        <div className="demo-v3-trustline">
          <strong>Trust guarantee:</strong> signed boundaries, proof verification, and auditable settlement state.
        </div>
      </section>

      <section className="demo-v3-layman" aria-label="Plain-English explanation of the demo graphic">
        <h3>What this means in plain English</h3>
        <p>
          Think of this as a secure receipt system for advertising. When someone clicks an ad, Panorama records that
          event, tags it so it can be tracked end-to-end, and then runs a proof check to confirm it is real.
        </p>
        <p>
          Only after the proof passes does the system move to payout and campaign updates. So money and optimization
          decisions happen on verified data, not guesswork or black-box reporting.
        </p>
        <p>
          In short: <strong>capture</strong>, <strong>verify</strong>, <strong>settle</strong>, and{" "}
          <strong>improve</strong> - with auditability at every step.
        </p>
      </section>
    </main>
  );
}
