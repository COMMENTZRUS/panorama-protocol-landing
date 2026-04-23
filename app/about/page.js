export const metadata = {
  title: "About — Panorama Protocol",
  description:
    "How Panorama's UGC ads marketplace works: creator submission, proof-of-impression verification, settlement intents, and optimization loops.",
};

export default function AboutPage() {
  return (
    <main className="page">
      <section className="hero">
        <p className="eyebrow">About The Marketplace</p>
        <h1>UGC Ads On Panorama</h1>
        <h2>Creator-first marketplace with verifiable delivery and programmable settlement</h2>
      </section>

      <section className="copy">
        <p>
          Panorama&apos;s marketplace is designed for user-generated ad inventory where creators, publishers, and buyers
          can coordinate in a shared protocol instead of relying on opaque intermediaries. The goal is to keep campaign
          execution auditable while preserving privacy-sensitive data paths.
        </p>
        <p>
          In practice, marketplace participants create and discover offers in the market UI, while protocol services
          handle ingestion, verification, and settlement records behind the scenes.
        </p>
      </section>

      <section className="grid">
        <div className="card">
          <h3>How UGC ads flow</h3>
          <ul>
            <li>
              <strong>1) Offer creation:</strong> Creators or publishers list ad offers and targeting constraints in
              the marketplace.
            </li>
            <li>
              <strong>2) Event ingestion:</strong> Impression/click events are submitted via SDK integrations to{" "}
              <code>market-api</code>.
            </li>
            <li>
              <strong>3) Proof pipeline:</strong> Worker services build proof artifacts and call verifier services to
              validate delivery claims.
            </li>
            <li>
              <strong>4) Settlement intents:</strong> Verified outcomes generate intent records that can be settled via
              adapter-backed processors.
            </li>
          </ul>
        </div>

        <div className="card">
          <h3>Why this matters</h3>
          <ul>
            <li>
              <span>Creator alignment</span>
              <strong>UGC supply can be measured and compensated with transparent rules.</strong>
            </li>
            <li>
              <span>Verifiability</span>
              <strong>Proof and verifier lanes reduce trust assumptions around delivery reporting.</strong>
            </li>
            <li>
              <span>Programmability</span>
              <strong>Campaign logic, pacing, and optimization can be automated through agent services.</strong>
            </li>
            <li>
              <span>Composability</span>
              <strong>Shared schemas and APIs enable integration across apps, dashboards, and future SaaS flows.</strong>
            </li>
          </ul>
        </div>
      </section>

      <section className="copy longTerm">
        <h3>Marketplace function in the full protocol</h3>
        <p>
          The UGC marketplace is the coordination layer between user-facing experiences and protocol enforcement. It
          links offer discovery and campaign actions to ingestion events, proof checks, and settlement transitions.
        </p>
        <p>
          As Panorama evolves, this marketplace model supports higher-volume creator ecosystems, data-union patterns,
          and privacy-preserving optimization loops without sacrificing observability of campaign outcomes.
        </p>
      </section>
    </main>
  );
}
