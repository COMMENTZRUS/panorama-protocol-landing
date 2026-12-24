import dynamic from "next/dynamic";
import Link from "next/link";

const HomeLiveMiniDemo = dynamic(
  () => import("@/components/marketing/HomeInteractiveWidgets").then((m) => m.HomeLiveMiniDemo),
  { ssr: false }
);

export const metadata = {
  title: "Proof of Impression — Panorama Protocol",
  description:
    "How Panorama checks real screen visibility, video watch time, dynamic ads, AI chat citations, and Click Bounties using RISC Zero 3.1 — paying 96.5% direct with zero personal tracking.",
};

const workflow = [
  {
    step: "Issue a tamper-proof ad ticket",
    detail:
      "When a page loads an ad slot, Panorama picks the winning ad and attaches a one-time tamper-proof digital ticket tied to that exact placement and campaign.",
  },
  {
    step: "Check real screen visibility & consent",
    detail:
      "Ads wait for viewer consent and real screen time (at least 45% visible for 0.75s on banners, watch milestones on video, or verified citations in AI chats) — plus our Click Bounty anti-bot shield blocks fake clicks.",
  },
  {
    step: "Track with one shared ID",
    detail:
      "Every ad view gets one shared tracking ID that follows it from screen display to verified receipt to final payout, so nothing vanishes between systems.",
  },
  {
    step: "Prove the rules ran (RISC Zero 3.1)",
    detail:
      "Our verification engine checks the privacy-safe view facts (never names, emails, or user profiles) across all 6 live circuits (VIEWABILITY_V1, PLAYBACK_QUARTILES_V1, DYNAMIC_RENDER_V1, AGENT_CITATION_V1, HUMAN_TRAFFIC_V1, CREATOR_ATTRIBUTION_V1) and produces a compact math receipt.",
  },
  {
    step: "Verify and pay 96.5% direct on Solana",
    detail:
      "An independent checker confirms the receipt passes our open anti-fraud rules. Only verified human views unlock payouts through Panorama's Solana contracts (96.5% direct, 3.5% flat fee) — paired with FTDP_CONSENT_V1 privacy receipts for Data Unions.",
  },
  {
    step: "Seal permanent daily audit receipts (Arweave + Solana)",
    detail:
      "Each day's verified views are bundled into one unforgeable fingerprint (like a sealed daily bank statement) pinned permanently on Arweave and stamped on Solana so nobody can quietly alter old numbers later. Dollar totals stay private by default, and brands or publishers can double-check their own invoice offline anytime using our free open-source checker.",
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
          <h3>Six-step receipt pipeline</h3>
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
              <strong>Replayed &amp; forged traffic:</strong> Missing tickets, duplicate views, expired timestamps, and
              bot Click Bounty hits are automatically blocked before any money moves.
            </li>
            <li>
              <strong>Billing disputes &amp; clawbacks:</strong> Buyers and publishers inspect the same tracking ID
              and verification status instead of arguing over separate spreadsheets.
            </li>
            <li>
              <strong>Privacy leaks:</strong> Personal viewer details never enter our proof logs or the public Solana
              blockchain — only anonymous delivery facts do.
            </li>
            <li>
              <strong>&quot;Trust our database&quot; accounting:</strong> Advertisers and publishers can verify daily
              receipts straight from permanent Arweave &amp; Solscan anchors — without showing competitors private budgets
              or earnings.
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
          Watch the pipeline fire in real time on the <Link href="/demo">live display demo</Link>, test display, video,
          dynamic, and creator ads in the <Link href="/ad-network">ad network sandbox</Link>, try AI chat citation
          proofs on <Link href="/agentic-ad-commerce">/agentic-ad-commerce</Link>, or inspect live pipeline counters on{" "}
          <Link href="/marketplace/protocol-status">network status</Link>.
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
