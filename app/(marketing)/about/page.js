import Link from "next/link";

export const metadata = {
  title: "About — Panorama Protocol",
  description:
    "A simple guide to Panorama's UGC ads marketplace: who uses it, what happens step-by-step, and how payments are tracked.",
};

export default function AboutPage() {
  return (
    <main className="page">
      <section className="hero">
        <p className="eyebrow">About the Marketplace</p>
        <h1>How Panorama Works</h1>
        <h2>A practical marketplace interface built on Panorama&apos;s verifiable ad protocol</h2>
      </section>

      <section className="copy">
        <p>
          Think of Panorama as a meeting place for three groups: <strong>creators</strong>, <strong>publishers</strong>,
          and <strong>ad buyers</strong>. Creators bring ad content, buyers fund campaigns, and publishers deliver views
          and clicks.
        </p>
        <p>
          Instead of relying only on trust and screenshots, Panorama keeps a shared record of what happened so teams can
          see delivery results, verify activity, and connect those results to settlement steps.
        </p>
      </section>

      <section className="copy about-graphic-card">
        <h3>The flow at a glance</h3>
        <svg
          className="about-flow"
          viewBox="0 0 980 190"
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label="Panorama marketplace flow"
        >
          <rect x="20" y="45" width="210" height="100" rx="14" className="about-flow__box" />
          <rect x="265" y="45" width="210" height="100" rx="14" className="about-flow__box" />
          <rect x="510" y="45" width="210" height="100" rx="14" className="about-flow__box" />
          <rect x="755" y="45" width="210" height="100" rx="14" className="about-flow__box" />

          <text x="125" y="83" textAnchor="middle" className="about-flow__title">
            Creators & Buyers
          </text>
          <text x="125" y="110" textAnchor="middle" className="about-flow__label">
            list offers
          </text>

          <text x="370" y="83" textAnchor="middle" className="about-flow__title">
            Marketplace API
          </text>
          <text x="370" y="110" textAnchor="middle" className="about-flow__label">
            stores events
          </text>

          <text x="615" y="83" textAnchor="middle" className="about-flow__title">
            Proof + Verify
          </text>
          <text x="615" y="110" textAnchor="middle" className="about-flow__label">
            checks delivery
          </text>

          <text x="860" y="83" textAnchor="middle" className="about-flow__title">
            Settlement
          </text>
          <text x="860" y="110" textAnchor="middle" className="about-flow__label">
            records payout intent
          </text>

          <path d="M232 95 L258 95" className="about-flow__arrow" />
          <path d="M477 95 L503 95" className="about-flow__arrow" />
          <path d="M722 95 L748 95" className="about-flow__arrow" />

          <path d="M250 95 l-10 -6 v12 z" className="about-flow__arrowhead" />
          <path d="M495 95 l-10 -6 v12 z" className="about-flow__arrowhead" />
          <path d="M740 95 l-10 -6 v12 z" className="about-flow__arrowhead" />
        </svg>
      </section>

      <section className="grid">
        <div className="card">
          <h3>What happens, step by step</h3>
          <ul>
            <li>
              <strong>1) Offer is posted:</strong> A creator or publisher posts ad inventory in the marketplace.
            </li>
            <li>
              <strong>2) Campaign runs:</strong> Views and clicks are sent into Panorama through the event pipeline.
            </li>
            <li>
              <strong>3) Delivery is checked:</strong> Proof and verifier services confirm the activity matches expected
              campaign behavior.
            </li>
            <li>
              <strong>4) Settlement is tracked:</strong> Verified outcomes create settlement intent records that can be
              processed by settlement services.
            </li>
          </ul>
        </div>

        <div className="card">
          <h3>Why people use it</h3>
          <ul>
            <li>
              <span>Clearer reporting</span>
              <strong>Campaign stakeholders can follow the same source of truth for delivery outcomes.</strong>
            </li>
            <li>
              <span>Fairer creator economics</span>
              <strong>UGC supply can be measured and tied to transparent payout logic.</strong>
            </li>
            <li>
              <span>Less manual ops</span>
              <strong>Automation services can handle pacing, proof transitions, and optimization actions.</strong>
            </li>
            <li>
              <span>Build-friendly platform</span>
              <strong>Shared APIs and schemas make it easier to add dashboard and SaaS experiences over time.</strong>
            </li>
          </ul>
        </div>
      </section>

      <section className="copy longTerm">
        <h3>In plain terms</h3>
        <p>
          Panorama helps teams move from &quot;we think this ad ran&quot; to &quot;we can show what happened and process the
          next step.&quot; It is not just a listing page — it is a workflow from offer creation to verified outcomes.
        </p>
        <p>
          As the network grows, this model supports more creator inventory, more campaign automation, and better
          accountability without turning every decision into a manual reconciliation task.
        </p>
      </section>

      <section className="copy">
        <h3>How RISC Zero fits in (simple explanation)</h3>
        <p>
          RISC Zero is used as a &quot;trust computer&quot; in the flow. Instead of asking everyone to trust one server, Panorama
          can produce a compact proof that says: &quot;this event processing logic ran correctly on this input.&quot;
        </p>
        <p>
          In practice, that means ad events can be checked with a cryptographic proof before they influence payouts or
          campaign decisions. You still keep privacy boundaries, but you get stronger confidence that the reported result
          is real.
        </p>
        <p>
          So for non-technical teams: RISC Zero acts like an independent math-backed witness that helps prevent
          tampering, fake delivery, and black-box attribution.
        </p>
      </section>

      <section className="copy">
        <h3>Delivery status</h3>
        <p>
          Feature-level status (live, in progress, upcoming) for the marketplace, ad network surfaces, and proof pipeline
          is maintained on the <Link href="/roadmap">roadmap</Link> page so this About guide can stay conceptual.
        </p>
      </section>
    </main>
  );
}
