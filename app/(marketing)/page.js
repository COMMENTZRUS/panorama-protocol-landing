import dynamic from "next/dynamic";
import Link from "next/link";
import { AdDollarCalculator, PilotRequestCard } from "@/components/marketing/HomeInteractiveWidgets";

const HomeLiveMiniDemo = dynamic(
  () => import("@/components/marketing/HomeInteractiveWidgets").then((m) => m.HomeLiveMiniDemo),
  { ssr: false }
);

const capabilities = [
  {
    title: "Viewability-checked delivery",
    detail:
      "Display banners only count after staying on screen; video units track real playback quartiles (VIEWABILITY_V1 and PLAYBACK_QUARTILES_V1).",
  },
  {
    title: "Cryptographic receipts via RISC Zero",
    detail:
      "Delivery rules run inside a verifiable prover so buyers get math-backed confirmation without exposing raw viewer identity.",
  },
  {
    title: "Direct Solana settlement",
    detail:
      "Verified outcomes record payout intents through the panorama-market Anchor program on Solana, cutting out slow, multi-hop intermediaries.",
  },
  {
    title: "O(1) Solana Revenue Splitter",
    detail:
      "Verified payouts route into constant-time u128 Solana split vaults supporting SOL/USDC across UGC creative pools, publisher co-ops, comment threads, Streamy video chains, referrals, and Zero-PII Data Unions.",
  },
  {
    title: "Opt-in Data Unions",
    detail:
      "Viewers and creators pool privacy-safe cohort signals and claim campaign dividends via unlinkable Merkle epoch proofs.",
  },
];

const problems = [
  {
    label: "Middleman take rates",
    value: "Programmatic chains routinely absorb 30%–50% of ad spend across DSPs, SSPs, and resellers.",
  },
  {
    label: "Unverifiable impressions",
    value: "Hidden iframes, bots, and instant-fire tracking pixels drain campaign budgets before a human sees the ad.",
  },
  {
    label: "Slow, disputed payouts",
    value: "Publishers wait net-30 to net-90 to get paid and absorb retroactive clawbacks from opaque reports.",
  },
];

export default function HomePage() {
  return (
    <main className="page">
      <section className="hero">
        <p className="eyebrow">100% Self-Service &amp; Permissionless · Live on Solana Mainnet-Beta</p>
        <h1>PANORAMA PROTOCOL</h1>
        <h2>An open ad network where every view is checked before anyone gets paid</h2>
        <div className="cta">
          <Link href="/marketplace/self-serve">Launch Self-Serve (No Approval) →</Link>
          <Link className="cta__secondary" href="/demo">
            Test Your Own Ad Live
          </Link>
          <Link className="cta__secondary" href="/marketplace/splits">
            Deploy Split Pool
          </Link>
        </div>
      </section>

      <HomeLiveMiniDemo />

      <section className="copy">
        <p>
          Online advertising runs on &quot;trust me&quot; spreadsheets. Advertisers pay for impressions they cannot
          independently verify, ad-tech middlemen take a cut at every hop, and publishers wait months for payouts while
          dealing with surprise clawbacks.
        </p>
        <p>
          Panorama replaces that black box with an open ad network settled on <strong>Solana</strong>. When a banner
          stays visible on screen (or a video plays past its checkpoint), the publisher site sends a signed impression
          tied to a server-issued <code>decisionToken</code>. Our pipeline proves the delivery rules ran honestly using{" "}
          <strong>RISC Zero</strong>, verifies the receipt, and records the payout on-chain—without putting personal
          user profiles on a public ledger.
        </p>
        <p>
          Advertisers stop paying for invisible slots and bot noise. Creators and publishers keep more of every dollar
          with transparent payout trails—and can automatically split revenue across teams, UGC contributors, and{" "}
          <Link href="/marketplace/splits">Solana Split Pools</Link> in constant O(1) compute. Viewers keep control of
          their data and can opt into <Link href="/data-unions">Data Unions</Link> to share in the value their
          attention generates.
        </p>
      </section>

      <AdDollarCalculator />

      <section className="grid">
        <div className="card">
          <h3>What Panorama does</h3>
          <ul>
            {capabilities.map((item) => (
              <li key={item.title}>
                <strong>{item.title}:</strong> {item.detail}
              </li>
            ))}
          </ul>
        </div>
        <div className="card">
          <h3>Why the old stack breaks</h3>
          <ul>
            {problems.map((item) => (
              <li key={item.label}>
                <span>{item.label}</span>
                <strong>{item.value}</strong>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="copy longTerm">
        <h3>Built for humans today—and software agents tomorrow</h3>
        <p>
          AI tools are already drafting ad creatives, pacing budgets, and buying placements automatically. When software
          is spending real money across the open web, black-box dashboards are not enough—every step needs clear rules
          and a receipt anyone can inspect.
        </p>
        <p>
          Panorama gives publishers, advertisers, and automated bidding agents one open HTTP API, cryptographic{" "}
          <Link href="/proof-of-impression">Proof of Impression</Link>, and programmable Solana settlement—so ad spend
          moves on verified outcomes instead of guesswork.
        </p>
      </section>

      <PilotRequestCard />

      <section className="cta">
        <Link href="/demo">Test your own ad on /demo</Link>
        <Link className="cta__secondary" href="/user-journey">
          Example User Journey
        </Link>
        <Link className="cta__secondary" href="/docs">
          API &amp; docs
        </Link>
        <Link className="cta__secondary" href="/roadmap">
          Roadmap
        </Link>
      </section>
    </main>
  );
}
