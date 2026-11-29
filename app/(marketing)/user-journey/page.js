import Link from "next/link";
import UserJourneyInteractive from "@/components/marketing/UserJourneyInteractive";

export const metadata = {
  title: "User Journey — Panorama Protocol",
  description:
    "Follow a real-world 10 SOL campaign end-to-end on Solana Mainnet-Beta: from advertiser booking and RISC Zero Proof of Impression to automatic O(1) splits and 1-click self-custodial wallet claims.",
};

const comparisonRows = [
  {
    dimension: "Middleman Take Rate",
    legacy: "30%–50% lost across DSPs, SSPs, ad servers & resellers",
    panorama: "2.5% flat on-chain protocol fee; 97.5% flows straight into SplitPools",
  },
  {
    dimension: "Impression Verification",
    legacy: "Opaque pixel pings vulnerable to bots, hidden iframes & spoofed clicks",
    panorama: "Viewability-gated signed decisionTokens verified via RISC Zero zkVM proofs",
  },
  {
    dimension: "Payout Speed",
    legacy: "Net-30 to Net-90 invoices with opaque deductions & retroactive clawbacks",
    panorama: "~400ms Solana finality with self-custodial 1-click claims anytime",
  },
  {
    dimension: "Multi-Party Splits",
    legacy: "Manual spreadsheets & delayed monthly wire transfers to creators",
    panorama: "Constant-time O(1) u128 SplitPools + chained parent-to-child thread vaults",
  },
  {
    dimension: "Onboarding & Access",
    legacy: "Sales calls, minimum ad spend gates, opaque publisher rejections & account bans",
    panorama: "100% self-service on Solana Mainnet-Beta — connect any wallet to publish, advertise, split, or comment",
  },
  {
    dimension: "Viewer Privacy",
    legacy: "Third-party tracking cookies, cross-site profiling & data-broker resale",
    panorama: "Zero-PII telemetry + opt-in Data Union dividends claimed via SHA-256 Merkle proofs",
  },
];

export default function UserJourneyPage() {
  return (
    <main className="page">
      <section className="hero">
        <p className="eyebrow">Example Walkthrough · Live on Solana Mainnet-Beta</p>
        <h1>One Campaign, Four Winners, Zero Middlemen</h1>
        <h2>
          See exactly how a single SOL ad buy flows from an advertiser&apos;s wallet through Proof of Impression into
          instant payouts for publishers, creators, commenters, and opt-in viewers.
        </h2>
        <div className="cta">
          <Link href="/demo">Try the Live Ad + Split Demo →</Link>
          <Link className="cta__secondary" href="/marketplace/splits">
            Open Wallet Claim Portal
          </Link>
        </div>
      </section>

      <UserJourneyInteractive />

      <section className="copy">
        <h3>Why This Journey Matters: Legacy Ad Tech vs. Panorama</h3>
        <p className="docs__prose">
          Traditional programmatic advertising was built around unverifiable tracking pixels and multi-hop billing
          intermediaries. Here is how the exact same campaign behaves on Panorama Protocol on Solana Mainnet-Beta:
        </p>
        <div className="docs__table-scroll">
          <table className="docs__table" aria-label="Legacy Ad Tech versus Panorama Protocol comparison">
            <thead>
              <tr>
                <th>Dimension</th>
                <th>Traditional Ad Tech</th>
                <th>Panorama Protocol (Solana Mainnet-Beta)</th>
              </tr>
            </thead>
            <tbody>
              {comparisonRows.map((row) => (
                <tr key={row.dimension}>
                  <td>
                    <strong>{row.dimension}</strong>
                  </td>
                  <td>{row.legacy}</td>
                  <td>{row.panorama}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="copy">
        <h3>Live Mainnet-Beta Contracts Powering Every Step</h3>
        <p className="docs__prose">
          Every stage in Maya, Devon, Sora, and Alex&apos;s walkthrough maps directly to audited, verifiable Anchor
          programs deployed on Solana Mainnet-Beta:
        </p>
        <ul className="docs__list">
          <li>
            <strong>Marketplace &amp; Settlement (<code>panorama-market</code>):</strong>{" "}
            <code>ANaRsxFPsw6CSfsHw9iAb9qa85fCswDwy2gntK5qEpzA</code> — manages offers, access grants, 2.5% protocol
            fees, and PoI settlement records.
          </li>
          <li>
            <strong>O(1) Revenue Splitter (<code>panorama-splitter</code> v2):</strong>{" "}
            <code>BraVN2Vj4poPhZubdhdfdh9WykVZKuwXz4pHFboAjkXZ</code> — runs continuous <code>u128</code> splits,
            chained child pools, time-bounded referrals, and Zero-PII SHA-256 Merkle epochs.
          </li>
          <li>
            <strong>Monetized Threads (<code>comment-protocol</code>):</strong>{" "}
            <code>3ft8KQ6hA98SdfH3j8RDVpfpFCHpzoZn4zsVRUzVaPdY</code> — anchors publisher apps, verified community
            comments, upvotes, and moderation state (Config: <code>FJ1YaWtKidE3Y7JTmMkyaYVnSrZUP13B6LKPBN7gdG4R</code> ·
            Open Public AppRegistry <code>panorama-public</code>:{" "}
            <code>DQQSVhyd1B12Via1UKnyYe2HDa1EkVehBTZDMLzJCvcg</code>).
          </li>
        </ul>
        <div className="cta">
          <Link href="/marketplace/self-serve">Start Self-Serve Now →</Link>
          <Link className="cta__secondary" href="/marketplace/splits">
            Open Split Pool Portal
          </Link>
          <Link className="cta__secondary" href="/docs">
            Read Developer Docs
          </Link>
        </div>
      </section>
    </main>
  );
}
