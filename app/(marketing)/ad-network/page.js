import dynamic from "next/dynamic";
import Link from "next/link";
import { PublisherEmbedBuilder } from "@/components/marketing/PublisherEmbedBuilder";

const LiveAdNetworkDemo = dynamic(() => import("./LiveAdNetworkDemo"), {
  ssr: false,
  loading: () => (
    <p className="copy mt-6 text-sm" style={{ color: "var(--text-muted)" }}>
      Loading live ad network components…
    </p>
  ),
});

export const metadata = {
  title: "Ad Network — Panorama Protocol",
  description:
    "Display, video preroll, dynamic cards, creator videos, AI chat ads, and Click Bounties — all on one verified pipeline paying 96.5% direct (3.5% fee).",
};

const formats = [
  {
    name: "Static display banners",
    detail:
      "Custom-sized banners (100–1200 px, clean or film-reel framing) via Panorama's single website embed. Counts a view only after staying at least 45% visible on screen for 0.75 seconds (VIEWABILITY_V1).",
  },
  {
    name: "Video preroll",
    detail:
      "Short-form video slots that verify real watch milestones (25%, 50%, 75%, complete) using PLAYBACK_QUARTILES_V1.",
  },
  {
    name: "Dynamic feed cards",
    detail:
      "Native-style sponsored cards for feeds and timelines using DYNAMIC_RENDER_V1, real-screen checks, and verified click tracking.",
  },
  {
    name: "Creator-hosted video & Click Bounties",
    detail:
      "Creators choose which sponsor preroll runs on their channel and claim fixed-price Click Bounties (96.5% payout per verified click) with automatic team splits.",
  },
  {
    name: "AI chat sponsor cards",
    detail:
      "Zero-PII labeled recommendations inside AI apps verified with AGENT_CITATION_V1 — proving the sponsor appeared without sharing user prompts.",
  },
];

const whereWeAre = [
  "All 3 Self-Serve Studios (Publisher Studio, Advertiser Studio, Creator Studio) are live today with Email or Solana wallet sign-in (Phantom, Solflare, Backpack) — zero approval wait.",
  "Single drop-in publisher embed snippet with built-in opt-in FTDP Data Union signals (zero second script needed) across 4 canonical FTDP v3.6.0 Data Unions ($0.15–$0.50/query; 96.5% verified participating websites & publishers / 3.5% Fair Trade Data Foundation; zero direct consumer USDC payout).",
  "Click Bounties, creative rotation / Self-Healing optimizer, per-viewer frequency caps, CPA Outcomes, KYA trust ratings, A2A Deal Room, and Hosted Remote MCP (16 tools, 3 resources) are live today.",
  "All 6 RISC Zero zkVM 3.1 verification circuits (VIEWABILITY_V1, PLAYBACK_QUARTILES_V1, DYNAMIC_RENDER_V1, AGENT_CITATION_V1, HUMAN_TRAFFIC_V1, CREATOR_ATTRIBUTION_V1) are supported with zero personal data stored.",
  "Flat 3.5% protocol fee (96.5% direct payout) settled transparently in USDC or SOL on Solana Mainnet-Beta.",
];

const whatsNext = [
  "Package the React and HTML embed helpers into a standalone versioned npm install (@panorama-protocol/ad-sdk).",
  "Ship Connected TV (CTV) and streaming ad-stitching emitters using the same verified watch-time receipts.",
  "Complete an independent third-party smart-contract audit and hardware multi-signature governance handover.",
];

const participants = [
  "Advertisers set budgets, Click Bounties, creatives, or paid video briefs — paying only for verified human attention.",
  "Publishers and creators embed one lightweight snippet and keep 96.5% of ad and data earnings.",
  "Viewers control privacy consent switches; when consent is OFF, both tracking and Data Union signals stop immediately.",
  "FTDP Data Unions pool anonymous opt-in trends so AI apps pay $0.15–$0.50 per query without personal surveillance.",
  "Automated verification checks every view before Solana payouts move.",
];

export default function AdNetworkPage() {
  return (
    <div className="page">
      <section className="hero">
        <p className="eyebrow">📡 Publisher &amp; Creator Surfaces</p>
        <h1>Panorama UGC Ad Network 🎬</h1>
        <h2>
          Five ad formats running on one open pipeline: consent-gated, viewability-checked, and wired straight into
          RISC Zero proofs and Solana settlement.
        </h2>
      </section>

      <section className="copy">
        <p>
          Most ad networks treat banners, video ads, creator sponsorships, and AI chat ads as separate tools with
          separate billing rules. Panorama runs every format through <strong>one simple pipeline</strong>: pick a
          matching ad, confirm a real person saw or watched it, and log one tamper-proof receipt paying 96.5% direct.
        </p>
        <p>
          The interactive sandbox at the bottom of this page is not a mockup—it executes the exact same embed code path
          a publisher drops onto their site.
        </p>
      </section>

      <section className="copy">
        <h3>Five formats, one verification rulebook</h3>
        <ul>
          {formats.map((item) => (
            <li key={item.name}>
              <strong>{item.name}:</strong> {item.detail}
            </li>
          ))}
        </ul>
      </section>

      <PublisherEmbedBuilder />

      <section className="grid">
        <div className="card">
          <h3>What is live today</h3>
          <ul>
            {whereWeAre.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p className="mt-4 text-sm" style={{ color: "var(--text-muted)" }}>
            Want to upload and test your own creative? Try{" "}
            <Link href="/demo" className="underline">
              /demo
            </Link>
            . Full milestones are tracked on the{" "}
            <Link href="/roadmap" className="underline">
              roadmap
            </Link>
            .
          </p>
        </div>
        <div className="card">
          <h3>What is shipping next</h3>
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
          <h3>How this differs from Web2 ad networks</h3>
          <ul>
            <li>Every impression ties back to a server-issued <code>decisionToken</code> and traceable correlation ID.</li>
            <li>Viewability and playback rules are checked before payout records are created—not audited months later.</li>
            <li>Creators can pick their own sponsor prerolls while still getting automated verification and settlement.</li>
            <li>Personal viewer data stays out of proof journals and off the public Solana ledger.</li>
          </ul>
        </div>
      </section>

      <section className="copy">
        <h3>Automatic Solana revenue splitting for creators, videos &amp; publisher groups</h3>
        <p>
          Every ad slot can route earnings into a shared{" "}
          <strong>
            <Link href="/marketplace/splits">Solana payout vault</Link>
          </strong>
          . Whether you split revenue across 3 teammates or 100,000 contributors, everyone withdraws in one fast,
          low-fee step with exact cent-for-cent math (96.5% direct, 3.5% flat fee).
        </p>
        <ul>
          <li>
            <strong>UGC Creative Pools:</strong> Let community creators share one campaign budget — verified views and
            clicks automatically weight each creator&apos;s payout.
          </li>
          <li>
            <strong>Streamy Video &amp; Remix Chains:</strong> Split preroll and midroll watch-time payouts across the
            primary creator, editors, and verified clippers.
          </li>
          <li>
            <strong>Publisher Groups &amp; Referrals:</strong> Bundle independent blogs into one unified buy, cascade
            payouts straight into partner vaults, and attach time-limited referral bonuses that expire cleanly while
            keeping past earnings safe.
          </li>
        </ul>
      </section>

      <section className="copy">
        <h3>Where the verification actually runs</h3>
        <p>
          Your browser never has to run heavy cryptography. In the sandbox below, <strong>Browser Preview</strong> shows
          the exact receipt summary locally right away, while live campaigns generate and verify full{" "}
          <strong>RISC Zero 3.1</strong> math proofs automatically on our servers.
        </p>
      </section>

      <LiveAdNetworkDemo />

      <section className="cta">
        <Link href="/saas/publisher">Open Publisher Studio →</Link>
        <Link className="cta__secondary" href="/saas/advertiser?tab=bounties">
          Start a Click Bounty
        </Link>
        <Link className="cta__secondary" href="/demo">
          Upload &amp; Test Your Own Ad
        </Link>
        <Link className="cta__secondary" href="/docs">
          API &amp; Docs
        </Link>
      </section>
    </div>
  );
}
