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
  title: "UGC Ad Network — Panorama Protocol",
  description:
    "Four ad formats on one verifiable pipeline: static display, video preroll, dynamic feed cards, and creator-hosted video — all gated by consent and viewability.",
};

const formats = [
  {
    name: "Static display (PanoramaDisplayAd)",
    detail:
      "Standard banners (such as 300×250) fetched from GET /v1/display/ads. Counts an impression only after staying at least 45% visible in the viewport for 750 ms.",
  },
  {
    name: "Video preroll (PanoramaVideoAd)",
    detail:
      "Short-form video slots that emit playback quartile checkpoints (25%, 50%, 75%, complete) mapped to the PLAYBACK_QUARTILES_V1 proof tag.",
  },
  {
    name: "Dynamic feed cards (PanoramaDynamicAd)",
    detail:
      "Native-style sponsored cards for feeds and timelines, using the same viewability gate, decisionToken, and signed click-through path.",
  },
  {
    name: "Creator-hosted video (PanoramaCreatorVideoPlayer)",
    detail:
      "YouTube-style playback where the creator picks which sponsor preroll runs via /v1/creator-videos/:id/playback instead of surrendering their channel to a blind auction.",
  },
];

const whereWeAre = [
  "100% self-serve onboarding is live on Solana Mainnet-Beta: connect any Solana wallet at /marketplace/self-serve to register your publisher site (POST /v1/publishers/self-register), activate display slots, and launch wallet-owned campaigns with zero manual approval.",
  "All four React ad units (display, video preroll, dynamic feed card, creator video) plus AdNetworkProofStrip are live and runnable right below.",
  "GET /v1/display/ads resolves active campaigns and returns a signed decisionToken that binds every impression and click back to the server decision.",
  "Consent is enforced in code: turn measurement off below and the components stop all ingest network calls immediately.",
  "In-browser simulation previews the exact VIEWABILITY_V1 and PLAYBACK_QUARTILES_V1 journal digests; real zkVM proving runs server-side in risc0-prover.",
  "Settlement drivers support local simulation (svmSim / dryRun) and live Solana Mainnet-Beta recording via the panorama-market and panorama-splitter Anchor programs.",
];

const whatsNext = [
  "Wire verifier-facing RISC Zero bundles from risc0-prover into proof-worker for exec-mode production batches.",
  "Publish a standalone npm publisher SDK so external sites install one package instead of copying component helpers.",
  "Add weighted multi-creative rotation, frequency caps, and optional geo/device filters to /v1/display/ads.",
  "Ship CTV and server-side ad insertion (SSAI) reference emitters that sign the same event schema as web placements.",
];

const participants = [
  "Advertisers set budgets, creatives, and targeting rules—and inspect verified delivery rather than raw pixel counts.",
  "Publishers and creators embed open ad units on web apps today, with CTV / SSAI emitters following the same schema.",
  "Viewers control measurement consent; no tracking fires when consent is off, and raw identity stays out of proofs.",
  "Data Unions pool opt-in audience cohorts so targeting stays useful without cross-site surveillance.",
  "Proof and verifier workers check delivery integrity before Solana settlement records a payout.",
];

export default function AdNetworkPage() {
  return (
    <main className="page">
      <section className="hero">
        <p className="eyebrow">📡 Publisher &amp; Creator Surfaces</p>
        <h1>Panorama UGC Ad Network 🎬</h1>
        <h2>
          Four ad formats running on one open pipeline: consent-gated, viewability-checked, and wired straight into
          RISC Zero proofs and Solana settlement.
        </h2>
      </section>

      <section className="copy">
        <p>
          Most ad networks treat display banners, video prerolls, and creator sponsorships as separate silos with
          separate billing rules. Panorama runs all four formats through the <strong>same React components and HTTP
          contract</strong>: fetch an ad decision, wait for real visibility or playback, attach a correlation ID, and
          send one signed event to <code>market-api</code>.
        </p>
        <p>
          The interactive sandbox at the bottom of this page is not a mockup—it executes the exact same embed code path
          a publisher drops onto their site.
        </p>
      </section>

      <section className="copy">
        <h3>Four formats, one verification rulebook</h3>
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
        <h3>Automatic O(1) Solana revenue splitting for UGC, video &amp; publisher co-ops</h3>
        <p>
          Every Panorama placement can settle directly into a dedicated{" "}
          <strong>
            <Link href="/marketplace/splits">panorama-splitter</Link>
          </strong>{" "}
          vault PDA on Solana. Because our splitter uses constant-time O(1) <code>u128</code> fixed-point accounting,
          splitting a campaign across 3 collaborators or 100,000 contributors costs the exact same fixed compute per
          claim—with zero loops and zero rounding-dust burn.
        </p>
        <ul>
          <li>
            <strong>UGC Creative &amp; Meme Pools:</strong> Let community creators compete inside one campaign budget—
            verified RISC Zero impressions and clicks automatically weight each creator&apos;s share.
          </li>
          <li>
            <strong>Streamy Video &amp; Remix Chains:</strong> Route preroll and midroll quartile payouts
            (<code>PLAYBACK_QUARTILES_V1</code>) across primary creator, editor, music licensor, and verified clippers.
          </li>
          <li>
            <strong>Publisher Co-Op Networks &amp; Referrals:</strong> Bundle independent blogs into one unified buy,
            chain parent Co-Op pools into child publisher vaults (<code>push_claim_to_child_pool</code>), and attach
            time-bounded affiliate bounties that expire automatically while preserving prior earnings.
          </li>
        </ul>
      </section>

      <section className="copy">
        <h3>Where the proving actually runs</h3>
        <p>
          Your browser should never try to run a heavy zero-knowledge prover. In the sandbox below,{" "}
          <code>sim</code> mode computes the exact <strong>journal digest</strong> (<code>VIEWABILITY_V1</code> or{" "}
          <code>PLAYBACK_QUARTILES_V1</code>) that the backend prover expects so you can inspect the receipt shape in
          real time. In production (<code>exec</code> mode), the Rust <code>risc0-prover</code> service generates
          cryptographic receipts server-side and hands them to <code>verifier-api</code>.
        </p>
      </section>

      <LiveAdNetworkDemo />

      <section className="cta">
        <Link href="/#pilot">List Your Inventory / Run a Pilot →</Link>
        <Link className="cta__secondary" href="/demo">
          Upload &amp; Test Your Own Ad
        </Link>
        <Link className="cta__secondary" href="/docs">
          API &amp; Docs
        </Link>
      </section>
    </main>
  );
}
