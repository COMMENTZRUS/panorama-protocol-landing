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
import { getApiBaseUrl } from "@/lib/security";

/** Same landing URL as market-api seed for this demo placement (`cr_demo_adexample_topnews_crypto`). */
const DEMO_DISPLAY_CLICK_URL = "https://topnews.network/crypto";
const DEMO_DENIZEN_CLICK_URL = "https://topnews.network/denizen";
const DEMO_DEGEN_CLICK_URL = "https://topnews.network/degen";
const DENIZEN_AD_IMAGE = "/demo/topnews-denizen.png";
const DEGEN_AD_IMAGE = "/demo/topnews-degen.png";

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
  src,
  alt,
}: {
  href: string;
  src: string;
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
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        className="h-full w-full object-contain"
      />
    </a>
  );
}

const pipeline = [
  {
    id: "01",
    title: "Publisher unit",
    caption: "Waits for consent + real viewability, then sends a signed impression with decisionToken.",
    Icon: MonitorSmartphone,
  },
  {
    id: "02",
    title: "Market API",
    caption: "Validates /ingest/impression, checks the token, and stamps a correlation ID.",
    Icon: Database,
  },
  {
    id: "03",
    title: "RISC Zero prover",
    caption: "Proves VIEWABILITY_V1 rules over hashed inputs (simulated digest here; Rust prover in prod).",
    Icon: ShieldCheck,
  },
  {
    id: "04",
    title: "Verifier API",
    caption: "Checks the cryptographic receipt and policy rules before allowing settlement.",
    Icon: BadgeCheck,
  },
  {
    id: "05",
    title: "Solana settle",
    caption: "Records verified payout via panorama-market and feeds budget optimization.",
    Icon: Coins,
    ExtraIcon: BrainCircuit,
  },
];

export default function DemoLivePage() {
  const apiUrl = useMemo(() => getApiBaseUrl(), []);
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
        <p className="eyebrow">Live Proof of Impression</p>
        <h1>Watch a Real Ad Fire on Panorama</h1>
        <h2>
          Scroll the banner below into view to trigger a real ad decision, a viewability-checked impression, and a live
          receipt readout—using the exact same API partner sites embed.
        </h2>
      </section>

      <section className="copy demo-v3-plain demo-v3-section-pad mx-auto max-w-3xl" aria-label="How this demo works">
        <h2 className="demo-v3-plain__title">Not a mockup—this is the live ad code path</h2>
        <p className="docs__prose mb-3">
          The banner below runs through the exact same steps as a production publisher site (like Comment Protocol or
          TopNews Network). Nothing fires while the ad is off-screen, and turning off measurement stops all network
          calls immediately.
        </p>
        <ol className="demo-v3-plain__steps">
          <li>
            <strong>Request an ad:</strong> Your browser calls <code>GET /v1/display/ads</code>, and{" "}
            <code>market-api</code> replies with the winning creative, click URL, and a signed <code>decisionToken</code>.
          </li>
          <li>
            <strong>Wait for real attention:</strong> The slot watches scroll position and only counts a view once at
            least 45% of the banner stays visible for 750 ms.
          </li>
          <li>
            <strong>Sign and log:</strong> One signed impression (carrying the <code>decisionToken</code> and a unique{" "}
            <code>correlationId</code>) posts to <code>/ingest/impression</code>.
          </li>
          <li>
            <strong>Preview the receipt:</strong> The strip underneath shows the <code>VIEWABILITY_V1</code> journal
            digest that the backend RISC Zero prover and verifier check before Solana settlement.
          </li>
        </ol>
      </section>

      <PanoramaAdProvider config={config}>
        <section
          className="copy demo-v3-live-ad-card"
          aria-label="Live display ad demo"
        >
          <h2 className="demo-v3-live-ad__title">Live display unit</h2>
          <p className="docs__prose mb-5">
            Keep measurement on and let the center banner sit in view for a second—you will see the receipt strip update
            immediately and the event roll into the live analytics board further down.
          </p>

          <div className="mb-6 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm">
            <label className="flex cursor-pointer items-center gap-2 text-[#e6dbf5]">
              <input
                type="checkbox"
                checked={consentGranted}
                onChange={(e) => setConsentGranted(e.target.checked)}
                className="h-4 w-4 rounded border-violet-400/50"
              />
              Allow measurement (required to send a live impression)
            </label>
            <label className="flex items-center gap-2 text-[#e6dbf5]">
              <span className="text-violet-300/90">RISC Zero</span>
              <select
                value={riscZeroMode}
                onChange={(e) => setRiscZeroMode(e.target.value as "sim" | "exec")}
                className="rounded-md border border-violet-400/40 bg-[#1a0d45] px-2 py-1 text-violet-100"
              >
                <option value="sim">sim — preview journal digest here</option>
                <option value="exec">exec — server-side prover service</option>
              </select>
            </label>
            <Link className="text-violet-300 underline text-sm" href="/ad-network">
              All 4 ad formats →
            </Link>
            <Link className="text-violet-300 underline text-sm" href="/docs">
              API reference →
            </Link>
          </div>

          <div className="mx-auto flex w-full flex-col items-center gap-6">
            <div className="demo-filmreel" aria-label="Film reel ad rail">
              <div className="demo-filmreel-track">
                <DemoSideAd
                  href={DEMO_DENIZEN_CLICK_URL}
                  src={DENIZEN_AD_IMAGE}
                  alt="Top News Denizen ad creative"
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
                  href={DEMO_DEGEN_CLICK_URL}
                  src={DEGEN_AD_IMAGE}
                  alt="Top News Degen ad creative"
                />
              </div>
            </div>

            <AdNetworkProofStrip />
          </div>

          <div
            className="demo-v3-inline-compare mx-auto mt-10 max-w-4xl border-t border-white/12 pt-10"
            aria-label="Traditional ad networks versus Panorama"
          >
            <h2 className="demo-v3-compare__title">Traditional Web2 ad networks vs. Panorama</h2>
            <p id="demo-compare-intro" className="docs__prose mb-5 max-w-none">
              What changes when ad serving, viewability checks, and settlement run on open APIs and Solana instead of a
              closed ad exchange.
            </p>
            <div className="demo-v3-compare-scroll">
              <table className="demo-v3-compare-table" aria-describedby="demo-compare-intro">
                <thead>
                  <tr>
                    <th scope="col">Step</th>
                    <th scope="col">Typical Web2 ad stack</th>
                    <th scope="col">Panorama on Solana</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th scope="row">Picking the ad</th>
                    <td>Hidden inside a closed exchange; publishers only see summary numbers after the fact.</td>
                    <td>
                      <code>GET /v1/display/ads</code> returns the campaign, creative, and a signed{" "}
                      <code>decisionToken</code> you can log and verify.
                    </td>
                  </tr>
                  <tr>
                    <th scope="row">Counting a view</th>
                    <td>Fires a tracking pixel on page load; fraud disputes drag on for weeks over spreadsheets.</td>
                    <td>
                      Waits for real screen visibility and sends a signed event verified by <strong>RISC Zero</strong>{" "}
                      (Proof of Impression).
                    </td>
                  </tr>
                  <tr>
                    <th scope="row">Viewer privacy</th>
                    <td>Cross-site cookies and device graphs follow people across the web without clear opt-in.</td>
                    <td>
                      Consent-gated measurement with PII-free <code>correlationId</code>s—no personal user profiles in
                      proofs or on-chain.
                    </td>
                  </tr>
                  <tr>
                    <th scope="row">Getting paid</th>
                    <td>Net-30 to net-90 invoices with 30%–50% lost to ad-tech middlemen and surprise clawbacks.</td>
                    <td>
                      Verified receipts create settlement records on <strong>Solana</strong> via{" "}
                      <code>panorama-market</code>, tying payouts directly to proven delivery.
                    </td>
                  </tr>
                  <tr>
                    <th scope="row">Integrating a site</th>
                    <td>Proprietary scripts and lock-in contracts make switching networks painful.</td>
                    <td>
                      Plain HTTP endpoints plus drop-in iframe or React embeds—any site can list a placement and track
                      live delivery here.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </PanoramaAdProvider>

      <section className="copy demo-v3-section-pad mx-auto max-w-4xl" aria-label="Partner live placements">
        <h2 className="text-lg font-semibold text-[#f2e8ff] mb-2">Partner placements on the same API</h2>
        <p className="docs__prose mb-4">
          These partner slots are already wired in <code>market-api</code>. When{" "}
          <a href="https://commentprotocol.com" target="_blank" rel="noopener noreferrer">
            commentprotocol.com
          </a>{" "}
          or{" "}
          <a href="https://topnews.network" target="_blank" rel="noopener noreferrer">
            topnews.network
          </a>{" "}
          loads these placement IDs, their impressions roll straight into the live analytics board below.
        </p>
        <div className="demo-partner-cards">
          <article className="demo-partner-card">
            <h3>Comment Protocol · 300×250 &quot;Under the Stars&quot;</h3>
            <p>
              Ready-to-drop iframe embed and marketplace listing for the Comment Protocol hero starfield slot.
            </p>
            <div className="demo-partner-card__meta">
              <strong>placementId</strong>{" "}
              <code className="demo-analytics__code">catalog-commentprotocol-stars-hero-display-300x250</code>
            </div>
            <div className="demo-partner-card__actions">
              <Link href="/integrations/comment-protocol">Integration guide</Link>
              <a href="/embed/commentprotocol-stars-panorama.html" target="_blank" rel="noopener noreferrer">
                Embed HTML
              </a>
              <Link href="/marketplace?placement=catalog-commentprotocol-stars-hero-display-300x250">Marketplace</Link>
            </div>
          </article>
          <article className="demo-partner-card">
            <h3>TopNews Network · 300×250 Display</h3>
            <p>
              Standard 300×250 display inventory—reserve the slot in the marketplace and track verified impressions live.
            </p>
            <div className="demo-partner-card__meta">
              <strong>placementId</strong>{" "}
              <code className="demo-analytics__code">catalog-topnews-network-display-300x250</code>
            </div>
            <div className="demo-partner-card__actions">
              <a href="https://topnews.network" target="_blank" rel="noopener noreferrer">
                Live site
              </a>
              <Link href="/marketplace?placement=catalog-topnews-network-display-300x250">Marketplace</Link>
            </div>
          </article>
        </div>
      </section>

      <DisplayAdAnalyticsLive apiUrl={apiUrl} pollMs={4000} title="Live display tracking & analytics" />

      <section className="demo-v3-stage mx-auto mt-10 max-w-5xl" aria-label="Backend verification pipeline">
        <header className="demo-v3-header">
          <p>What happens behind the scenes after your view counts</p>
          <span>ingest → proof-worker → RISC Zero → verifier → Solana settlement</span>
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
          <strong>Privacy boundary:</strong> Personal viewer data stays out of the journal—only hashed, policy-safe
          delivery fields reach RISC Zero and Solana.
        </div>
      </section>
    </main>
  );
}
