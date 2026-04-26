"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  MonitorSmartphone,
  Database,
  ShieldCheck,
  BadgeCheck,
  Coins,
  BrainCircuit,
  ArrowRight,
} from "lucide-react";
import {
  PanoramaAdProvider,
  PanoramaDisplayAd,
  AdNetworkProofStrip,
  DisplayAdAnalyticsLive,
} from "@/components/ad-network";
import type { PanoramaAdProviderConfig } from "@/lib/ad-network/types";

/** Same landing URL as market-api seed for this demo placement (`cr_demo_adexample_topnews_crypto`). */
const DEMO_DISPLAY_CLICK_URL = "https://topnews.network/crypto";

/** Slot creative: PNG from `public/demo`, with inline SVG if the file is missing or blocked. Always click-through to TopNews crypto. */
function DemoDisplaySlotCreative() {
  const [pngBroken, setPngBroken] = useState(false);
  if (pngBroken) {
    return (
      <a
        href={DEMO_DISPLAY_CLICK_URL}
        target="_blank"
        rel="noreferrer noopener sponsored"
        className="mx-auto block w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
      >
        <svg
          role="img"
          aria-label="Sponsored crypto: Ostium RWA DEX spotlight on TopNews — Explore Today"
          viewBox="0 0 300 250"
          className="mx-auto h-auto w-full rounded-lg border border-violet-400/35 shadow-sm"
        >
        <defs>
          <linearGradient id="demo-ad-shine" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7c3aed" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.15" />
          </linearGradient>
        </defs>
        <rect width="300" height="250" fill="url(#demo-ad-shine)" rx="12" />
        <text x="24" y="42" fill="#e9d5ff" fontSize="15" fontFamily="system-ui, sans-serif" fontWeight="600">
          Crypto and RWA
        </text>
        <text x="24" y="68" fill="#c4b5fd" fontSize="11" fontFamily="system-ui, sans-serif">
          Ostium · Blockworks · demo placement
        </text>
        <rect x="24" y="88" width="252" height="126" rx="8" fill="rgba(255,255,255,0.08)" />
        <text x="150" y="156" fill="#a78bfa" fontSize="10" textAnchor="middle" fontFamily="system-ui, sans-serif">
          Fallback (PNG failed to load)
        </text>
        <rect x="24" y="222" width="140" height="20" rx="4" fill="#7c3aed" />
        <text
          x="94"
          y="236"
          fill="#faf5ff"
          fontSize="10"
          textAnchor="middle"
          fontFamily="system-ui, sans-serif"
          fontWeight="600"
        >
          Explore
        </text>
      </svg>
      </a>
    );
  }
  return (
    <a
      href={DEMO_DISPLAY_CLICK_URL}
      target="_blank"
      rel="noreferrer noopener sponsored"
      className="mx-auto block w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
    >
      <img
        src="/demo/adexample.png"
        alt="Sponsored crypto: Ostium RWA DEX on TopNews — Explore Today (opens topnews.network/crypto)"
        width={300}
        height={250}
        loading="eager"
        fetchPriority="high"
        decoding="async"
        className="mx-auto h-auto w-full rounded-lg object-contain shadow-sm"
        onError={() => setPngBroken(true)}
      />
    </a>
  );
}

function DemoSideAd({
  href,
  label,
  headline,
  cta,
  accent,
  alt,
}: {
  href: string;
  label: string;
  headline: string;
  cta: string;
  accent: string;
  alt: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer noopener sponsored"
      aria-label={alt}
      className="demo-filmreel-slot demo-filmreel-slot--side focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 no-underline"
    >
      <div className="flex h-full flex-col justify-between rounded-lg border border-[rgba(121,110,176,0.62)] bg-[linear-gradient(145deg,rgba(5,11,39,0.98),rgba(9,7,27,0.98))] px-[10px] pb-[8px] pt-[9px] text-[#eef2ff]">
        <div className="flex items-center justify-between gap-2">
          <strong className="text-xs tracking-[0.08em]">{label}</strong>
          <span className="rounded-full border border-[rgba(191,201,255,0.35)] px-1.5 py-[1px] text-[10px] text-[#d6dcff]">
            Ad
          </span>
        </div>
        <p className="my-[7px] text-[18px] font-bold leading-[1.1]">{headline}</p>
        <span
          className="inline-flex w-fit rounded-md px-[9px] py-[5px] text-[11px] font-bold text-white"
          style={{ background: accent }}
        >
          {cta}
        </span>
      </div>
    </a>
  );
}

const pipeline = [
  {
    id: "01",
    title: "Publisher SDK",
    caption: "Signed impression from the slot you are viewing.",
    Icon: MonitorSmartphone,
  },
  {
    id: "02",
    title: "Ingestion",
    caption: "market-api accepts /ingest/impression with correlation scope.",
    Icon: Database,
  },
  {
    id: "03",
    title: "RISC Zero guest",
    caption: "Journal digest binds viewability rules (sim here; prover in risc0-prover).",
    Icon: ShieldCheck,
  },
  {
    id: "04",
    title: "Verifier",
    caption: "Checks receipt + policy before settlement intent.",
    Icon: BadgeCheck,
  },
  {
    id: "05",
    title: "Settle + optimize",
    caption: "Verified outcomes drive payout + campaign updates.",
    Icon: Coins,
    ExtraIcon: BrainCircuit,
  },
];

export default function DemoLivePage() {
  const apiUrl = useMemo(() => process.env.NEXT_PUBLIC_API_URL || "http://localhost:4010", []);
  const [consentGranted, setConsentGranted] = useState(true);
  const [riscZeroMode, setRiscZeroMode] = useState<"sim" | "exec">("sim");
  const correlationId = useMemo(() => {
    if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
    return `corr_${Date.now().toString(36)}`;
  }, []);

  const config: PanoramaAdProviderConfig = useMemo(
    () => ({
      apiUrl,
      campaignId: "cmp_panorama_display_network_seed",
      publisherId: "pub_panorama_marketing_demo",
      placementDisplay: "demo-page-crypto-display-ostium",
      placementVideo: "demo-page-video-unused",
      correlationId,
      consentGranted,
      riscZeroMode,
    }),
    [apiUrl, consentGranted, riscZeroMode, correlationId]
  );

  return (
    <main className="page demo-v3-page">
      <section className="hero">
        <p className="eyebrow">Live proof-of-impression</p>
        <h1>Real display ad · Panorama network demo</h1>
        <h2>
          Scroll the IAB-style unit into view to emit a signed impression, then watch the live analytics board for
          Comment Protocol, TopNews Network, and Panorama demo placements hitting the same market-api.
        </h2>
      </section>

      <section className="copy demo-v3-plain demo-v3-section-pad mx-auto max-w-3xl" aria-label="What this demo is">
        <h2 className="demo-v3-plain__title">A real ad on our real ad network</h2>
        <p className="docs__prose mb-3">
          The creative in the live purple card below is not a looping Lottie or a canned animation. It is loaded like production
          inventory: Panorama&apos;s <strong>market-api</strong> chooses an active line item for this placement, returns
          the creative and click URL, and your browser renders it. Partner sites (for example Comment Protocol and
          TopNews) use the <strong>same API and placement model</strong>—so what you trigger here is the same contract as
          live traffic on those domains when their embeds are pointed at your deployed API.
        </p>
        <p className="docs__prose mb-3">
          When measurement consent is on, we only send an impression after the ad has been <strong>actually visible</strong>{" "}
          in your viewport for a short dwell time. That keeps &quot;counts&quot; closer to real human attention than a
          fire-and-forget pixel hidden off-screen.
        </p>
        <h3 className="demo-v3-plain__subtitle">How it works, without the jargon</h3>
        <ol className="demo-v3-plain__steps">
          <li>
            <strong>Ask for an ad.</strong> The page calls the decision endpoint; the server replies with which campaign
            won and which image or asset to show.
          </li>
          <li>
            <strong>Show it like any display unit.</strong> You get a normal banner (IAB-style sizing) with a label so
            it is obvious this is sponsored.
          </li>
          <li>
            <strong>Measure fairly.</strong> We watch scroll and visibility. If the ad is on screen enough, we record
            one impression event—not before.
          </li>
          <li>
            <strong>Sign and store.</strong> That event is sent to <code>/ingest/impression</code> with a deterministic
            mock signature (demo stand-in for a production key) and a correlation id, so analytics and the proof strip
            can line up with the same spine we use toward verifier-grade workflows.
          </li>
        </ol>
      </section>

      <PanoramaAdProvider config={config}>
        <section
          className="copy demo-v3-live-ad-card"
          aria-label="Live display ad demo"
        >
          <h2 className="demo-v3-live-ad__title">Live unit on the real network</h2>
          <p className="docs__prose mb-4">
            This is the same path production publishers use: your browser asks our ad server for a decision, we return a
            real creative and landing URL, and you see an ordinary display unit. When you keep measurement on, we only
            count an impression after the ad has been on screen long enough (viewability + short dwell)—then we send one
            signed event to our API so analytics and proofs line up. The small strip under the ad is the technical
            receipt preview (RISC Zero story in simulation here).
          </p>
          <p className="docs__prose mb-5 text-sm text-violet-200/85">
            Technical detail: the decision call is <code>GET /v1/display/ads</code> against your configured{" "}
            <code>NEXT_PUBLIC_API_URL</code>. Partner traffic uses the same placement ids, so it rolls into the board
            further down this page.
          </p>

          <div className="mb-6 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm">
            <label className="flex cursor-pointer items-center gap-2 text-[#e6dbf5]">
              <input
                type="checkbox"
                checked={consentGranted}
                onChange={(e) => setConsentGranted(e.target.checked)}
                className="h-4 w-4 rounded border-violet-400/50"
              />
              Allow measurement (needed for a live POST to the API)
            </label>
            <label className="flex items-center gap-2 text-[#e6dbf5]">
              <span className="text-violet-300/90">RISC Zero</span>
              <select
                value={riscZeroMode}
                onChange={(e) => setRiscZeroMode(e.target.value as "sim" | "exec")}
                className="rounded-md border border-violet-400/40 bg-[#1a0d45] px-2 py-1 text-violet-100"
              >
                <option value="sim">sim — journal digest in-browser</option>
                <option value="exec">exec — prover service (documented)</option>
              </select>
            </label>
            <Link className="text-violet-300 underline text-sm" href="/ad-network">
              Full ad network →
            </Link>
            <Link className="text-violet-300 underline text-sm" href="/docs">
              API reference →
            </Link>
          </div>

          <div className="mx-auto flex w-full flex-col items-center gap-6">
            <div className="demo-filmreel" aria-label="Film reel ad rail">
              <div className="demo-filmreel-track">
                <DemoSideAd
                  href={DEMO_DISPLAY_CLICK_URL}
                  label="LUMEN"
                  headline="High-throughput RPC for builders"
                  cta="Get started"
                  accent="linear-gradient(90deg,#6d5bff,#7f3cff)"
                  alt="Lumen sponsored card"
                />
                <div className="demo-filmreel-slot demo-filmreel-slot--center">
                  <PanoramaDisplayAd
                    label="Live Panorama demo: TopNews crypto display (adexample) — Ostium RWA DEX"
                    viewabilityThreshold={0.45}
                    dwellMs={750}
                  >
                    <DemoDisplaySlotCreative />
                  </PanoramaDisplayAd>
                </div>
                <DemoSideAd
                  href={DEMO_DISPLAY_CLICK_URL}
                  label="CIRCLE"
                  headline="Payments built for the internet"
                  cta="Build now"
                  accent="linear-gradient(90deg,#1d84ff,#00a9ff)"
                  alt="Circle sponsored card"
                />
              </div>
            </div>

            <AdNetworkProofStrip />
          </div>

          <div
            className="demo-v3-inline-compare mx-auto mt-10 max-w-4xl border-t border-white/12 pt-10"
            aria-label="Web2 versus Web3 style ad networks"
          >
            <h2 className="demo-v3-compare__title">Web2 ad networks vs Panorama (Web3-native style)</h2>
            <p id="demo-compare-intro" className="docs__prose mb-5 max-w-none">
              Short side-by-side of what you are used to in programmatic Web2 versus what we are building toward with open
              APIs, attestable impressions, and programmable settlement.
            </p>
            <div className="demo-v3-compare-scroll">
              <table className="demo-v3-compare-table" aria-describedby="demo-compare-intro">
                <thead>
                  <tr>
                    <th scope="col">Topic</th>
                    <th scope="col">Typical Web2 stack</th>
                    <th scope="col">Panorama (this demo + roadmap)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th scope="row">Where the ad decision lives</th>
                    <td>Often a black box inside a closed SSP or exchange; publishers see aggregates, not the raw policy.</td>
                    <td>
                      <code>GET /v1/display/ads</code> returns a concrete line item, creative, and placement ids you can
                      log and reproduce.
                    </td>
                  </tr>
                  <tr>
                    <th scope="row">Proof you got what you paid for</th>
                    <td>Trust counterparty dashboards; disputes settle slowly with spreadsheets and make-goods.</td>
                    <td>
                      Viewability-gated events plus a signed payload path toward <strong>proof-of-impression</strong>{" "}
                      (PoI) and third-party verification—not just a blind pixel.
                    </td>
                  </tr>
                  <tr>
                    <th scope="row">Identity and correlation</th>
                    <td>Cross-site profiles and device graphs; hard for users or auditors to inspect.</td>
                    <td>
                      Correlation ids tie events across services; this demo keeps PII out of the journal and focuses on
                      policy-safe measurement fields.
                    </td>
                  </tr>
                  <tr>
                    <th scope="row">Settlement</th>
                    <td>Net-30 to net-90 style rails; money movement disconnected from delivery proof.</td>
                    <td>
                      Roadmap: tie verified receipts to <strong>programmable settlement</strong> (on-chain or hybrid) so
                      payout follows evidence, not only trust.
                    </td>
                  </tr>
                  <tr>
                    <th scope="row">Who can build on it</th>
                    <td>Partner APIs are proprietary; switching costs are high.</td>
                    <td>
                      HTTP-first: any site can embed the slot, reserve placements in the marketplace, and roll into the
                      same <code>market-api</code> analytics you see on this page.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </PanoramaAdProvider>

      <section className="copy demo-v3-section-pad mx-auto max-w-4xl" aria-label="Partner live examples">
        <h2 className="text-lg font-semibold text-[#f2e8ff] mb-2">Partner display inventory (live rollup)</h2>
        <p className="docs__prose mb-4">
          These are the placement IDs wired in <code>market-api</code> today. When{" "}
          <a href="https://commentprotocol.com" target="_blank" rel="noreferrer">
            commentprotocol.com
          </a>{" "}
          or{" "}
          <a href="https://topnews.network" target="_blank" rel="noreferrer">
            topnews.network
          </a>{" "}
          embeds Panorama with the same IDs and API origin, impressions aggregate on this page — no cross-site
          scripting required beyond your normal embed or iframe.
        </p>
        <div className="demo-partner-cards">
          <article className="demo-partner-card">
            <h3>Comment Protocol · stars 300×250</h3>
            <p>
              Static embed and marketplace row ship from this repo; their team drops the snippet under the starfield.
            </p>
            <div className="demo-partner-card__meta">
              <strong>placementId</strong>{" "}
              <code className="demo-analytics__code">catalog-commentprotocol-stars-hero-display-300x250</code>
            </div>
            <div className="demo-partner-card__actions">
              <Link href="/integrations/comment-protocol">Integration guide</Link>
              <a href="/embed/commentprotocol-stars-panorama.html" target="_blank" rel="noreferrer">
                Embed HTML
              </a>
              <Link href="/marketplace?placement=catalog-commentprotocol-stars-hero-display-300x250">Marketplace</Link>
            </div>
          </article>
          <article className="demo-partner-card">
            <h3>TopNews Network · display 300×250</h3>
            <p>
              Same mechanics as Comment Protocol: reserve the placement here, then embed on topnews.network with your
              production <code>market-api</code> origin.
            </p>
            <div className="demo-partner-card__meta">
              <strong>placementId</strong>{" "}
              <code className="demo-analytics__code">catalog-topnews-network-display-300x250</code>
            </div>
            <div className="demo-partner-card__actions">
              <a href="https://topnews.network" target="_blank" rel="noreferrer">
                Live site
              </a>
              <Link href="/marketplace?placement=catalog-topnews-network-display-300x250">Marketplace</Link>
            </div>
          </article>
        </div>
      </section>

      <DisplayAdAnalyticsLive apiUrl={apiUrl} pollMs={4000} title="Live display tracking & analytics" />

      <section className="demo-v3-stage mx-auto mt-10 max-w-5xl" aria-label="Pipeline context behind the live ad">
        <header className="demo-v3-header">
          <p>What happens after the impression fires</p>
          <span>Same spine as production: ingest → proof-worker → RISC Zero → verifier → settlement</span>
        </header>
        <div className="demo-v3-pipeline" role="list">
          {pipeline.map((step, idx) => (
            <div key={step.id} className="demo-v3-segment-wrap">
              <article role="listitem" className="demo-v3-segment" style={{ animationDelay: `${idx * 0.2}s` }}>
                <p className="demo-v3-step-id">{step.id}</p>
                <h3>{step.title}</h3>
                <div className="demo-v3-icon-wrap">
                  <step.Icon size={36} strokeWidth={2.1} />
                  {step.ExtraIcon ? <step.ExtraIcon size={30} strokeWidth={2.1} /> : null}
                </div>
                <p>{step.caption}</p>
              </article>
              {idx < pipeline.length - 1 ? (
                <div className="demo-v3-arrow" aria-hidden="true">
                  <ArrowRight size={20} />
                </div>
              ) : null}
            </div>
          ))}
        </div>
        <div className="demo-v3-trustline">
          <strong>Trust:</strong> PII stays out of the journal; only policy-safe, hashed bindings feed RISC Zero and
          verifier lanes.
        </div>
      </section>

      <section className="demo-v3-layman demo-v3-section-pad mx-auto mt-8 max-w-3xl" aria-label="Technical summary">
        <h3>One-line technical recap</h3>
        <p>
          When the ad is truly in view, Panorama records a <strong>signed, correlated impression</strong>, binds a{" "}
          <strong>RISC Zero–style journal digest</strong> to that event, and hands off to the same verifier/settlement
          path you run behind market-api — with a <strong>public analytics surface</strong> so partner inventory is
          visible alongside Panorama-owned demo slots.
        </p>
      </section>
    </main>
  );
}
