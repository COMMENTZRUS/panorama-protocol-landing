import dynamic from "next/dynamic";
import Link from "next/link";

const HomeLiveMiniDemo = dynamic(
  () => import("@/components/marketing/HomeInteractiveWidgets").then((m) => m.HomeLiveMiniDemo),
  { ssr: false }
);

export const metadata = {
  title: "Proof of Impression — Panorama Protocol",
  description:
    "How Panorama checks viewability and playback, generates RISC Zero receipts, verifies delivery, and settles payouts on Solana without storing user PII.",
};

const workflow = [
  {
    step: "Issue a decision ticket",
    detail:
      "When a page requests an ad from GET /v1/display/ads, market-api returns the winning creative alongside a signed decisionToken bound to that placement and campaign.",
  },
  {
    step: "Check real visibility",
    detail:
      "The publisher component waits for viewer consent and real screen time (45% visible for 750 ms on display, or real playback quartiles on video) before posting to /ingest/impression.",
  },
  {
    step: "Trace with one ID",
    detail:
      "Every event carries a correlationId that stays attached through ingestion, proofing, verification, and Solana settlement so nothing vanishes between services.",
  },
  {
    step: "Prove the rules ran",
    detail:
      "proof-worker sends hashed, PII-free inputs to risc0-prover (VIEWABILITY_V1 or PLAYBACK_QUARTILES_V1), producing a compact cryptographic receipt that the delivery check passed.",
  },
  {
    step: "Verify and settle on Solana",
    detail:
      "verifier-api validates the receipt against allowed image IDs and policy rules. Only passing outcomes create settlement intents recorded by panorama-market on Solana.",
  },
];

export default function ProofOfImpressionPage() {
  return (
    <main className="page">
      <section className="hero">
        <p className="eyebrow">🛡️ Verification Layer</p>
        <h1>Proof of Impression ⚡</h1>
        <h2>Turning an ad view into a math-backed receipt before a single cent moves</h2>
      </section>

      <HomeLiveMiniDemo />

      <section className="copy">
        <p>
          On most of the web, an &quot;impression&quot; is just a tiny tracking pixel that fires the millisecond a page
          starts loading—even if the banner sits buried at the bottom of the screen or was opened by a bot. By the time
          an advertiser suspects bad traffic, the invoice has already been sent.
        </p>
        <p>
          <strong>Proof of Impression</strong> flips that order. Panorama treats every impression as a claim that has to
          pass real visibility checks, carry a server-issued <code>decisionToken</code>, and clear independent
          verification before it counts toward a publisher payout on Solana.
        </p>
      </section>

      <section className="grid">
        <div className="card">
          <h3>Five-step receipt pipeline</h3>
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
          <h3>What this stops</h3>
          <ul>
            <li>
              <strong>Invisible &amp; instant-fire slots:</strong> Hidden iframes and 0-second loads never satisfy the
              viewability dwell check.
            </li>
            <li>
              <strong>Replay &amp; forged traffic:</strong> Missing decision tokens, duplicate <code>eventId</code>s,
              and out-of-window timestamps are rejected before settlement.
            </li>
            <li>
              <strong>Billing disputes &amp; clawbacks:</strong> Buyers and publishers inspect the same correlation ID
              and verifier status instead of arguing over separate CSV exports.
            </li>
            <li>
              <strong>Surveillance data leaks:</strong> Personal viewer data never enters the RISC Zero journal or the
              Solana blockchain—only hashed, policy-safe delivery facts do.
            </li>
          </ul>
        </div>
      </section>

      <section className="copy">
        <h3>Why it matters in day-to-day ad ops</h3>
        <p>
          Instead of waiting 60 days for a third-party fraud vendor to tell you 20% of your spend was wasted, bad events
          get filtered out before settlement ever happens. Clean, verified impressions also give campaign optimization
          tools accurate data to pace budgets—without rewarding click farms.
        </p>
      </section>

      <section className="copy longTerm">
        <h3>Try it live</h3>
        <p>
          Watch the pipeline fire in real time on the <Link href="/demo">live display demo</Link>, test all four ad
          formats in the <Link href="/ad-network">ad network sandbox</Link>, or inspect live pipeline counters on{" "}
          <Link href="/marketplace/protocol-status">protocol status</Link>.
        </p>
      </section>

      <section className="cta">
        <Link href="/demo">Simulate Bot vs. Human Live →</Link>
        <Link className="cta__secondary" href="/marketplace/protocol-status">
          Inspect Live Counters
        </Link>
        <Link className="cta__secondary" href="/docs">
          Read Technical Docs
        </Link>
      </section>
    </main>
  );
}
