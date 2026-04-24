import dynamic from "next/dynamic";
import Link from "next/link";

const LiveAdNetworkDemo = dynamic(() => import("./LiveAdNetworkDemo"), {
  ssr: false,
  loading: () => (
    <p className="copy mt-6 text-sm" style={{ color: "var(--text-muted)" }}>
      Loading live ad network components…
    </p>
  ),
});

export const metadata = {
  title: "UGC Ad Network — Panorama Protocol",
  description:
    "Where the Panorama ad network stands: live display and video surfaces, market-api ingestion, simulated RISC Zero journal binding, and what we are shipping next (prover attach, SDK, decisions).",
};

const participants = [
  "Advertisers define goals, budgets, and targeting constraints.",
  "Publishers and creators expose inventory and deliver ad surfaces (web today; CTV / SSAI on the same contract next).",
  "Users opt into measurement where required; components respect a consent gate before network I/O.",
  "Data Unions aggregate cohort-level signal quality.",
  "Validators and verifier services confirm event integrity and proof outcomes.",
];

const networkFlow = [
  {
    step: "1) Inventory + campaign setup",
    detail: "Publishers register slots; advertisers configure campaigns. Demos use static placement and campaign IDs until a decision service lands.",
  },
  {
    step: "2) Auction selection",
    detail: "Eligible bids compete under transparent rules. Full auction UX is upcoming; current pages prove ingestion + proof shape first.",
  },
  {
    step: "3) Impression capture",
    detail: "Viewability-gated display and quartile-aware video emit signed payloads with correlation IDs to /ingest/impression when the API is configured.",
  },
  {
    step: "4) Proof and verification",
    detail: "Journal digest (sim in-browser) matches the RISC Zero guest story; production proving runs in risc0-prover, not in Next.js.",
  },
  {
    step: "5) Settlement + optimization",
    detail: "Verified outcomes feed payout intents and campaign tuning loops (optimizer path described in stack docs).",
  },
];

const whereWeAre = [
  "Shipped React surfaces: PanoramaAdProvider, PanoramaDisplayAd, PanoramaVideoAd, and AdNetworkProofStrip — this page runs display + video side by side.",
  "The /demo route centers one real-style display creative as the primary “live unit” story for booths and trust-first walkthroughs.",
  "Ingest uses the same HTTP contract documented on /docs; set NEXT_PUBLIC_API_URL to your market-api origin to see real POSTs from the browser.",
  "RISC Zero: the UI computes a deterministic journal digest and guest tags (VIEWABILITY_V1, PLAYBACK_QUARTILES_V1) in sim mode; exec mode documents the hand-off to the Rust prover service.",
  "Comment Protocol and marketplace paths link Panorama placements to adjacent UGC inventory without changing the core envelope.",
];

const whatsNext = [
  "Attach verifier-facing zk bundles from risc0-prover for batches that opt into exec mode (market-api / proof-worker wiring).",
  "Publish an npm publisher SDK v0 so third-party sites get the same helpers as /demo without copying lib/ad-network.",
  "Introduce a minimal ad decision or auction stub in front of placements so creatives can rotate without a forked ingest schema.",
  "Ship CTV / SSAI reference emitters that sign the same fields as web for long-form and stick inventory.",
];

export default function AdNetworkPage() {
  return (
    <main className="page">
      <section className="hero">
        <p className="eyebrow">Network overview</p>
        <h1>Panorama UGC Ad Network</h1>
        <h2>
          Verifiable coordination for campaigns and creators: live display and video units, market-api ingestion, and
          RISC Zero–aligned proof readouts — with a clear line to production proving.
        </h2>
      </section>

      <section className="copy">
        <p>
          Panorama connects delivery, proof, and settlement with explicit protocol states instead of black-box
          reporting. The sections below describe the full network; the live module at the bottom is the{" "}
          <strong>same code path</strong> publishers embed: consent, viewability or playback rules, correlation scope,
          then ingestion and digest display.
        </p>
      </section>

      <section className="grid">
        <div className="card">
          <h3>Where we are today</h3>
          <ul>
            {whereWeAre.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p className="mt-4 text-sm" style={{ color: "var(--text-muted)" }}>
            For a display-only walkthrough, see{" "}
            <Link href="/demo" className="underline">
              /demo
            </Link>
            . Delivery milestones live on the{" "}
            <Link href="/roadmap" className="underline">
              roadmap
            </Link>
            .
          </p>
        </div>
        <div className="card">
          <h3>What we are building next</h3>
          <ul>
            {whatsNext.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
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
          This ad network layer sits under the marketplace, Proof of Impression model, Data Unions coordination, and
          dCommerce paths. It is the shared execution surface where campaign logic, verification, and payout logic meet.
        </p>
      </section>

      <section className="copy">
        <h3>RISC Zero and the trust boundary</h3>
        <p>
          Panorama uses RISC Zero as a <strong>trust computer</strong>: a guest program can attest viewability and
          playback rules over hashed inputs so verification does not require publishers to hand raw identity data to
          every counterparty. The live module below simulates the <strong>journal digest</strong> binding the verifier
          lane expects; it does not run the zkVM in your browser — keep proving in <code>risc0-prover</code> and attach
          bundles server-side for production buyers.
        </p>
      </section>

      <LiveAdNetworkDemo />
    </main>
  );
}
