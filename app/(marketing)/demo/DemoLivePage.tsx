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

      <PanoramaAdProvider config={config}>
        <section className="copy max-w-4xl mx-auto">
          <p className="docs__prose mb-4">
            Creative and campaign are resolved from <code>GET /v1/display/ads</code> when your API is reachable; the
            digest still matches the <strong>RISC Zero</strong> guest story (prover runs out of band). Partner sites
            use the <strong>same placement IDs</strong> and your deployed <code>NEXT_PUBLIC_API_URL</code> so their
            traffic rolls up into the board below.
          </p>

          <div className="mb-6 flex flex-wrap items-center gap-4 text-sm">
            <label className="flex cursor-pointer items-center gap-2 text-[#e6dbf5]">
              <input
                type="checkbox"
                checked={consentGranted}
                onChange={(e) => setConsentGranted(e.target.checked)}
                className="h-4 w-4 rounded border-violet-400/50"
              />
              Measurement consent (required for live POST)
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

          <div className="mx-auto flex max-w-2xl flex-col items-center gap-6">
            <PanoramaDisplayAd
              label="Live Panorama demo: Crypto display advertisement Ostium DEX blockworks"
              viewabilityThreshold={0.45}
              dwellMs={750}
            >
              <img
                src="/demo/crypto-display-ad-demo.png"
                alt="Crypto news display advertisement: Ostium RWA DEX, blockworks, Explore Today"
                className="mx-auto block h-auto w-full max-w-lg rounded-lg object-contain"
                loading="eager"
                decoding="async"
              />
            </PanoramaDisplayAd>

            <AdNetworkProofStrip />
          </div>
        </section>
      </PanoramaAdProvider>

      <section className="copy max-w-4xl mx-auto px-4 sm:px-0" aria-label="Partner live examples">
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

      <section className="demo-v3-layman mx-auto mt-8 max-w-3xl" aria-label="Plain-English summary">
        <h3>In one sentence</h3>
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
