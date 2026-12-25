import Link from "next/link";

export const metadata = {
  title: "dCommerce — Panorama Protocol",
  description:
    "Ads that connect straight to checkout on Solana: wallet purchases, automatic creator affiliate splits, privacy-safe attribution, and zkRTB.",
};

const dcommerceFeatures = [
  {
    title: "Wallet checkout inside the ad",
    body: "Shoppers can buy directly from a verified ad unit using their Solana wallet—skipping multi-page redirects and broken checkout funnels.",
  },
  {
    title: "Automatic creator affiliate splits",
    body: "Creators embed referral terms directly into a campaign so every verified sale routes their commission automatically on Solana.",
  },
  {
    title: "Open product and offer catalog",
    body: "Product offers, ads, and purchase tracking all use the same open format, so any store or marketplace can plug in easily.",
  },
  {
    title: "Opt-in loyalty and rewards",
    body: "Merchants can reward verified purchases, reviews, or repeat engagement with points, discounts, or on-chain perks.",
  },
  {
    title: "Privacy-safe conversion tracking",
    body: "Brands learn which cohorts and placements drove real sales without buying cross-site surveillance profiles on individual shoppers.",
  },
];

const ecosystemRoles = [
  "Shoppers and everyday users (opt-in privacy, optional rewards)",
  "Publishers and independent media sites",
  "Creators and UGC video channels",
  "Merchants and campaign advertisers",
  "Data Unions pooling opt-in audience cohorts",
  "Automated buying and optimization agents",
  "Proof and verifier operators",
];

export default function DcommercePage() {
  return (
    <main className="page">
      <section className="hero">
        <p className="eyebrow">🛍️ Decentralized Commerce</p>
        <h1>From Verified Ad View to Instant Checkout ⚡</h1>
        <h2>
          Connecting Proof of Impression directly to Solana payments, creator affiliate splits, and privacy-safe
          conversion tracking.
        </h2>
      </section>

      <section className="copy">
        <p>
          In Web2, advertising and checkout live in completely different worlds. You pay an ad network for clicks, lose
          half your attribution data to cookie blockers, wait weeks to pay creator affiliates, and still argue over which
          campaign actually drove a sale.
        </p>
        <p>
          <strong>dCommerce</strong> puts ad delivery and purchase settlement on the same Solana rails. When a shopper
          clicks a verified ad and checks out with a wallet, the merchant gets clean proof of what drove the order, the
          publisher and creator receive their split automatically, and the buyer&apos;s personal identity stays private.
        </p>
      </section>

      <section className="grid">
        <div className="card">
          <h3>What breaks in legacy ad-to-checkout flows</h3>
          <ul>
            <li>Multiple intermediaries take fees on both the ad impression and the checkout payment.</li>
            <li>Third-party tracking cookies fail across browsers, making attribution guesswork.</li>
            <li>Creator affiliate payouts sit behind 30-to-60-day holds and opaque conversion dashboards.</li>
            <li>Merchants cannot easily verify whether paid traffic was human before rewarding referrals.</li>
          </ul>
        </div>
        <div className="card">
          <h3>What Panorama changes</h3>
          <ul>
            <li>Shared Solana payout rails connect campaign offers, Click Bounties, verified delivery, and instant payouts.</li>
            <li>Math-backed receipts confirm every ad was genuinely seen before money moves.</li>
            <li>Creators and publishers receive 96.5% automatically (3.5% flat fee) instead of waiting on manual checks.</li>
            <li>Open APIs and 16 hosted MCP tools let human marketers and AI buying assistants follow the exact same transparent rules.</li>
          </ul>
        </div>
      </section>

      <section className="copy">
        <h3>What zkRTB means in plain English</h3>
        <p>
          Normal real-time bidding (RTB) works by broadcasting a visitor&apos;s cookies, IP address, and browsing history
          to dozens of ad exchanges every time a page loads—even to bidders who lose the auction.
        </p>
        <p>
          <strong>zkRTB</strong> (zero-knowledge real-time bidding) keeps that raw data private. Ad requests use blind
          cohort tags, bidders prove they meet campaign rules using zero-knowledge proofs, and the winning ad is picked
          without leaking the viewer&apos;s personal profile to everyone in the room. Delivery proofs then trigger
          Solana settlement against verifiable evidence rather than black-box reports.
        </p>
      </section>

      <section className="grid">
        <div className="card">
          <h3>What you can build with dCommerce</h3>
          <ul>
            {dcommerceFeatures.map((feature) => (
              <li key={feature.title}>
                <strong>{feature.title}:</strong> {feature.body}
              </li>
            ))}
          </ul>
        </div>
        <div className="card">
          <h3>Who participates</h3>
          <ul>
            {ecosystemRoles.map((role) => (
              <li key={role}>{role}</li>
            ))}
          </ul>
          <h3 style={{ marginTop: 18 }}>Ready for automated buyers</h3>
          <p>
            As software agents take over media buying, creative testing, and storefront pricing, they need clear rules
            and instant verification—not human phone calls and PDF invoices. Panorama gives agents open endpoints,
            verifiable receipts, and Solana settlement built in.
          </p>
        </div>
      </section>

      <section className="copy">
        <h3>What&apos;s live today</h3>
        <p>
          <strong>Click Bounties</strong> (X verified clicks for Y USDC with automatic creator &amp; agent team splits),{" "}
          <strong>Pay-Per-Outcome (CPA) escrows</strong>, <strong>instant USDC micro-buying (x402)</strong>,{" "}
          <strong>16 hosted MCP tools</strong>, <strong>AI agents with Co-Pilot/Autopilot &amp; Kill Switch</strong>,{" "}
          <strong>KYA trust scores</strong>, and the <strong>A2A Deal Room</strong> are all live today — while blind
          auction prototypes (zkRTB) and direct in-ad card checkout remain on our{" "}
          <Link href="/roadmap">roadmap</Link>.
        </p>
      </section>

      <section className="cta">
        <Link href="/saas/advertiser?tab=bounties">Start Your First Click Bounty →</Link>
        <Link className="cta__secondary" href="/marketplace">
          Browse Live Marketplace
        </Link>
        <Link className="cta__secondary" href="/agentic-ad-commerce">
          Explore AI Agent Commerce
        </Link>
      </section>
    </main>
  );
}
