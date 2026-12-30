import Link from "next/link";
import UserJourneyInteractive from "@/components/marketing/UserJourneyInteractive";

export const metadata = {
  title: "User Journey — Panorama Protocol",
  description:
    "Follow a real-world campaign end-to-end on Solana: from booking an ad or Click Bounty and verifying real human views with RISC Zero 3.1 to instant 96.5% direct payouts (3.5% fee).",
};

const comparisonRows = [
  {
    dimension: "Middleman Take Rate",
    legacy: "30%–50% lost to ad-network middlemen & resellers",
    panorama: "3.5% flat protocol fee — 96.5% flows straight to earners",
  },
  {
    dimension: "Impression Verification",
    legacy: "Opaque pixel pings vulnerable to bots, hidden ads & fake clicks",
    panorama: "Ads must appear on a real screen (≥45% for 0.75s) and pass a tamper-proof RISC Zero 3.1 check",
  },
  {
    dimension: "Payout Speed",
    legacy: "Net-30 to Net-90 invoices with surprise deductions & clawbacks",
    panorama: "Instant payouts on Solana (~0.4s) in USDC or SOL you withdraw anytime",
  },
  {
    dimension: "Multi-Party Splits",
    legacy: "Manual spreadsheets & delayed monthly wire transfers to creators",
    panorama: "Automatic instant revenue sharing across websites, creators, and commenters — even with thousands of contributors",
  },
  {
    dimension: "Onboarding & Access",
    legacy: "Sales calls, minimum ad spend gates, opaque rejections & account bans",
    panorama: "Open to everyone — sign in with just your email or Solana wallet across Publisher, Advertiser & Creator Studio",
  },
  {
    dimension: "Viewer Privacy",
    legacy: "Third-party tracking cookies, cross-site profiling & data-broker resale",
    panorama: "No personal tracking — plus optional opt-in FTDP Data Union query pools paying 96.5% to verified participating websites & publishers / 3.5% Fair Trade Data Foundation (zero direct consumer USDC payout)",
  },
];

export default function UserJourneyPage() {
  return (
    <div className="page">
      <section className="hero">
        <p className="eyebrow">🧭 Example Walkthrough · ⚡ Live on Solana Mainnet-Beta</p>
        <h1>One Campaign, Four Winners, Zero Middlemen 🏆</h1>
        <h2>
          See exactly how a single USDC or SOL ad buy flows from a brand&apos;s account through Proof of Impression into
          instant 96.5% payouts for publishers, creators, commenters, and opt-in contributors.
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
            <caption className="sr-only">Comparison between traditional ad tech and Panorama Protocol on Solana Mainnet-Beta</caption>
            <thead>
              <tr>
                <th scope="col">Dimension</th>
                <th scope="col">Traditional Ad Tech</th>
                <th scope="col">Panorama Protocol (Solana Mainnet-Beta)</th>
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
          Every stage in Maya, Devon, Sora, and Alex&apos;s walkthrough maps directly to internal security-hardened,
          verifiable Anchor programs deployed on Solana Mainnet-Beta (Phase 4 independent external audit upcoming):
        </p>
        <ul className="docs__list">
          <li>
            <strong>Marketplace &amp; Settlement (<code>panorama-market</code>):</strong>{" "}
            <code>ANaRsxFPsw6CSfsHw9iAb9qa85fCswDwy2gntK5qEpzA</code> — manages offers, access grants, 3.5% standard
            protocol fees (96.5% direct), and verified delivery settlement records.
          </li>
          <li>
            <strong>Automatic Revenue Splitter (<code>panorama-splitter</code> v2):</strong>{" "}
            <code>BraVN2Vj4poPhZubdhdfdh9WykVZKuwXz4pHFboAjkXZ</code> — runs instant SOL and USDC splits across teams,
            chained comment pools, time-limited referrals, and custom community or B2B publisher split pools (canonical
            FTDP Data Union query payouts route 96.5% to verified participating websites &amp; publishers / 3.5% to the
            Fair Trade Data Foundation, with zero direct consumer USDC payout).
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
          <Link href="/saas/signup">Start Free With Email or Wallet →</Link>
          <Link className="cta__secondary" href="/marketplace/splits">
            Open Revenue Split Portal
          </Link>
          <Link className="cta__secondary" href="/docs">
            Read Developer Docs
          </Link>
        </div>
      </section>
    </div>
  );
}
