import { AudienceLandingTemplate } from "@/components/v2/AudienceLandingTemplate";

export const metadata = {
  title: "For Data Unions — Panorama Protocol",
  description:
    "Pool anonymous, opt-in trend signals with zero personal info across 6 live FTDP Data Unions ($0.01–$0.05 USDC/query), sending 96.5% straight to contributors.",
};

export default function ForDataUnionsPage() {
  return (
    <AudienceLandingTemplate
      spec={{
        badge: "🔐 For Data Unions & Privacy Cohorts",
        accent: "#fbbf24",
        headline: "Turn Collective Attention Into Income With",
        gradientHighlight: "Zero Personal Data Shared.",
        subtitle:
          "Let communities, Living History App (v3.3.0) users, and websites pool anonymous, opt-in trend data across 6 live FTDP Data Unions — earning $0.01–$0.05 USDC per AI query, with 96.5% paid to participating verified websites & publishers and 3.5% to the Fair Trade Data Foundation.",
        primaryCta: { label: "🔀 Launch a Data Union Pool", href: "/marketplace/splits" },
        secondaryCta: { label: "🛒 Browse 6 Live Data Unions", href: "/marketplace" },
        stats: [
          { label: "🔒 Personal Data Stored", value: "Zero", sub: "No names, emails, or IPs ever collected" },
          { label: "💰 Website / Publisher Pool", value: "96.5% Direct", sub: "3.5% Fair Trade Data Foundation · USDC" },
          { label: "💸 Live AI Query Rate", value: "$0.01–$0.05", sub: "Across 6 featured FTDP Data Unions" },
          { label: "🛡️ Consent Receipts", value: "ZK-Validium", sub: "Solana L1 force-revoke + Arweave proof" },
        ],
        featuresHeading: "Real Privacy Meets Collective Earning Power",
        featuresSub:
          "Give people and websites fair pay for the anonymous trends they create — without building another creepy tracking database.",
        features: [
          {
            eyebrow: "🔒 PRIVACY-FIRST PAYOUTS",
            title: "Anonymous, Private Claims",
            body: "Opt-in contributors share anonymous category trends and claim revenue shares to any fresh wallet address — keeping browsing and payouts completely separate, with built-in duplicate-claim protection.",
            accent: "#34d399",
          },
          {
            eyebrow: "🛡️ ANTI-BOT FAIRNESS",
            title: "Zero Bot Gaming, Every Cent Accounted For",
            body: "Per-person anti-bot limits stop fake accounts from hogging rewards, and exact penny-accurate math guarantees 100% of every payout pool reaches real contributors.",
            accent: "#a78bfa",
          },
          {
            eyebrow: "💸 6 LIVE FTDP PAY-PER-QUERY FEEDS",
            title: "Earn $0.01–$0.05 USDC Every Time AI Queries Your Feed",
            body: "AI apps and brands license live anonymous trends per query — including du_ai_training_verified ($0.05/query for Living History App v3.3.0 & consented websites) and ftdp-panorama-behavioral-ad-union ($0.02/query) — paying 96.5% to participating websites & publishers and 3.5% to the Fair Trade Data Foundation.",
            accent: "#60a5fa",
          },
          {
            eyebrow: "🔌 BUILT INTO EVERY AD SNIPPET",
            title: "Zero Second Script (or Standalone FTDP Snippet v1.4.0)",
            body: "Websites using Panorama Ads get FTDP built right into their single ad embed — or install the standalone https://fairtradedata.org/sdk/ftdp-snippet.js (v1.4.0). Users can force-revoke consent directly on Solana L1 at any time, and revoked hashes are excluded automatically.",
            accent: "#fbbf24",
          },
        ],
        stepsHeading: "Launch an Opt-In Data Union in 4 Simple Steps",
        steps: [
          {
            num: "01",
            title: "Set Your Group & Splits",
            desc: "Create a Data Union payout pool with clear member and organizer percentages plus anti-bot limits.",
          },
          {
            num: "02",
            title: "Collect Explicit Opt-In Consent",
            desc: "Members opt in via the Living History App (v3.3.0) or a website's consent switches — zero personal info is shared, and Solana L1 force-revoke works anytime.",
          },
          {
            num: "03",
            title: "Earn From Ads & AI Queries",
            desc: "Pool income from Panorama ad campaigns or $0.01–$0.05/query AI data feeds backed by ZK-Validium zero-PII proofs on Solana & Arweave.",
          },
          {
            num: "04",
            title: "Distribute 96.5% to Participating Websites",
            desc: "100% of the 96.5% FTDP publisher pool flows automatically to verified participating B2B websites & publishers (3.5% Fair Trade Data Foundation).",
          },
        ],
        proofBanner: {
          eyebrow: "How FTDP & Panorama Work Together",
          title: "Explore the 4-Step Interactive FTDP Privacy Guide",
          body: "See how FTDP's consent switches lock personal details away in a private safe while Panorama delivers fair ads and 96.5% instant payouts — zero personal tracking.",
          linkLabel: "Open FTDP × Panorama Guide",
          linkHref: "/ftdp",
        },
        closingTitle: "Turn Everyday Browsing Trends Into Fair Contributor Revenue",
        closingBody:
          "Browse all 6 live FTDP Data Unions in the Marketplace or launch your own privacy-safe payout pool today.",
        closingSecondaryCta: { label: "Explore FTDP Guide", href: "/ftdp" },
      }}
    />
  );
}
