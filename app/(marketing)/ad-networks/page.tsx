import Link from "next/link";
import { ArrowRight, Globe, Layers, ShieldCheck, Sliders, Sparkles, Zap } from "lucide-react";
import { AdNetworkCalculator } from "./AdNetworkCalculator";

export const metadata = {
  title: "Launch Your Own Verified Ad Network — Panorama Protocol",
  description:
    "Run your own branded, bot-free ad network on Panorama Protocol. Set your custom operator fee on top of Panorama's 3.5% flat base, keep zero empty slots with Panorama Open Backfill, and settle 3-way USDC splits automatically.",
};

export default function AdNetworksPage() {
  return (
    <div className="v2-container" style={{ paddingTop: 40, paddingBottom: 72, display: "grid", gap: 40 }}>
      {/* Hero */}
      <section style={{ display: "grid", gap: 16, maxWidth: 860 }}>
        <div className="v2-eyebrow" style={{ color: "#6ee7b7" }}>
          Shopify / Stripe Connect for Ad-Tech · Hybrid Open + Custom Model
        </div>
        <h1 style={{ margin: 0, fontSize: "clamp(32px, 5vw, 50px)", lineHeight: 1.08, color: "#ffffff" }}>
          Use Panorama&apos;s Network — or{" "}
          <span style={{ color: "#c4b5fd" }}>Launch Your Own Ad Network</span> in Minutes
        </h1>
        <p style={{ margin: 0, fontSize: 16.5, lineHeight: 1.6, color: "#dfd7f7" }}>
          Media collectives, agencies, newsletter groups, creator networks, and vertical communities can spin up a
          custom branded ad network on Panorama&apos;s rails, set their own operator fee (0%–25%) on top of our flat{" "}
          <strong style={{ color: "#6ee7b7" }}>3.5% protocol base</strong>, and settle automatic 3-way Solana USDC
          splits — backed by RISC Zero bot-free proofs and optional{" "}
          <strong style={{ color: "#ffffff" }}>Panorama Open Network Backfill</strong> so slots never go empty.
        </p>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", paddingTop: 4 }}>
          <Link href="/saas/network" className="v2-btn-primary">
            <Sparkles className="w-4 h-4" aria-hidden="true" /> Open Ad Network Studio <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
          <Link href="/ad-network" className="v2-btn-secondary">
            Explore Flagship Panorama Ad Network
          </Link>
        </div>
      </section>

      {/* Interactive Calculator */}
      <AdNetworkCalculator />

      {/* 4 Core Pillars */}
      <section style={{ display: "grid", gap: 18 }}>
        <h2 style={{ margin: 0, fontSize: 26, color: "#ffffff" }}>Everything Built In — Zero Ad-Tech Plumbing to Build</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: 16 }}>
          {[
            {
              icon: Sliders,
              color: "#c4b5fd",
              title: "1. Your Brand & Custom Fee",
              body: "Set your network name, brand color, custom domain, moderation policy, and an operator fee slider (0%–25%). Every split is disclosed transparently before publishers join.",
            },
            {
              icon: Zap,
              color: "#6ee7b7",
              title: "2. Automatic 3-Way USDC Splits",
              body: "Panorama's O(1) Solana splitter divides every verified impression batch atomically across Publisher, Your Operator Wallet, and Panorama's 3.5% base — zero net-60 invoicing.",
            },
            {
              icon: Layers,
              color: "#60a5fa",
              title: "3. Hybrid Private + Open Backfill",
              body: "Never launch an empty network. Sell direct exclusive deals at your custom fee, and toggle Panorama Open Backfill so unsold slots auto-fill from our shared demand pool.",
            },
            {
              icon: ShieldCheck,
              color: "#fbbf24",
              title: "4. Institutional Anti-Fraud & Privacy",
              body: "Even a 10-site niche network inherits RISC Zero bot-free human proofs, FTDP v3.6.0 zero-PII compliance, and permanent daily Arweave + Solscan receipts out of the box.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="v2-card" style={{ padding: 22, display: "grid", gap: 10, alignContent: "start" }}>
                <Icon className="w-5 h-5" style={{ color: item.color }} aria-hidden="true" />
                <h3 style={{ margin: 0, fontSize: 17, color: "#ffffff" }}>{item.title}</h3>
                <p style={{ margin: 0, fontSize: 13.5, color: "#d8ccec", lineHeight: 1.55 }}>{item.body}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Who runs custom networks */}
      <section className="v2-card" style={{ padding: "26px 28px", display: "grid", gap: 16 }}>
        <h2 style={{ margin: 0, fontSize: 22, color: "#ffffff", display: "flex", alignItems: "center", gap: 8 }}>
          <Globe className="w-5 h-5 text-emerald-300" aria-hidden="true" /> Who Launches Ad Networks on Panorama?
        </h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
          {[
            {
              title: "Media & Newsletter Collectives",
              desc: "Pool 20–200 independent newsrooms or Substacks into one unified sponsor buy with instant USDC rev-share.",
            },
            {
              title: "Digital & Creator Agencies",
              desc: "White-label Panorama's Ads Manager for brand clients and collect a transparent 10%–15% management fee on-chain.",
            },
            {
              title: "Crypto, Gaming & AI Ecosystems",
              desc: "Monetize apps, explorers, and community directories with zero third-party cookies and verifiable human clicks.",
            },
            {
              title: "Podcast & Video Networks",
              desc: "Bundle creator video briefs, prerolls, and multi-touch attribution splits across an entire creator roster.",
            },
          ].map((u) => (
            <div
              key={u.title}
              style={{
                padding: 16,
                borderRadius: 12,
                background: "rgba(9, 4, 28, 0.72)",
                border: "1px solid rgba(255,255,255,0.09)",
                display: "grid",
                gap: 6,
              }}
            >
              <strong style={{ color: "#ffffff", fontSize: 15 }}>{u.title}</strong>
              <span style={{ color: "#d8ccec", fontSize: 13, lineHeight: 1.5 }}>{u.desc}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
