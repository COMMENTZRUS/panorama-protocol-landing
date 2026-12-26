import { AudienceLandingTemplate } from "@/components/v2/AudienceLandingTemplate";

export const metadata = {
  title: "For Data Unions — Panorama Protocol",
  description:
    "Pool anonymous, opt-in trend signals with zero personal info across 4 canonical B2B FTDP v3.6.0 Data Unions ($0.15–$0.50 USDC/query, 96.5% to participating websites & publishers) or deploy custom community pools with panorama-splitter.",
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
          "Verified websites & publishers pool anonymous, opt-in trend data across 4 canonical B2B FTDP v3.6.0 Data Unions — earning $0.15–$0.50 USDC per AI query, with 96.5% paid exclusively to participating websites & publishers and 3.5% to the Fair Trade Data Foundation (zero direct consumer USDC payout). Organizers seeking custom contributor claim pools can deploy panorama-splitter separately.",
        primaryCta: { label: "🔀 Launch a Community Pool (panorama-splitter)", href: "/marketplace/splits" },
        secondaryCta: { label: "🛒 Browse 4 Live Data Unions", href: "/marketplace" },
        stats: [
          { label: "🔒 Personal Data Stored", value: "Zero", sub: "No names, emails, or IPs ever collected" },
          { label: "💰 FTDP B2B Publisher Pool", value: "96.5% Direct", sub: "Websites/publishers only · 3.5% Foundation" },
          { label: "💸 Live AI Query Rate", value: "$0.15–$0.50", sub: "Across 4 canonical FTDP v3.6.0 Data Unions" },
          { label: "🛡️ Consent Receipts", value: "ZK-Validium", sub: "Solana L1 force-revoke + Arweave proof" },
        ],
        featuresHeading: "Real Privacy Meets Collective Earning Power",
        featuresSub:
          "Give verified websites & publishers fair pay for anonymous trend feeds — or spin up a separate panorama-splitter pool for custom community rev-share.",
        features: [
          {
            eyebrow: "🔒 CUSTOM COMMUNITY POOLS (PANORAMA-SPLITTER)",
            title: "Separate Opt-In Splitter Pools for Communities",
            body: "Outside FTDP's B2B publisher payouts, organizers can use panorama-splitter to distribute custom Solana pools via private Merkle claims to any fresh wallet address, with built-in duplicate-claim protection.",
            accent: "#34d399",
          },
          {
            eyebrow: "🛡️ ANTI-BOT FAIRNESS",
            title: "Zero Bot Gaming, Every Cent Accounted For",
            body: "Per-recipient anti-bot limits stop fake accounts from hogging custom splitter pools, and exact penny-accurate math guarantees 100% of every payout pool reconciles on-chain.",
            accent: "#a78bfa",
          },
          {
            eyebrow: "💸 4 CANONICAL B2B FTDP PAY-PER-QUERY FEEDS",
            title: "Earn $0.15–$0.50 USDC Every Time AI Queries Your Feed",
            body: "AI apps and brands license live anonymous trends per query — including du_ai_training_verified ($0.50/query for Living History App v3.6.0 & consented websites) and ftdp-panorama-behavioral-ad-union ($0.25/query) — paying 96.5% exclusively to participating verified websites & publishers and 3.5% to the Fair Trade Data Foundation (zero direct consumer USDC payout).",
            accent: "#60a5fa",
          },
          {
            eyebrow: "🔌 OPT-IN INSIDE YOUR AD SNIPPET",
            title: "Explicit Opt-In (or Standalone FTDP Snippet v1.7.0)",
            body: "Websites using Panorama Ads can explicitly opt in to FTDP inside their single ad embed (default off, consent-gated) — or install the standalone https://fairtradedata.org/sdk/ftdp-snippet.js (v1.7.0). Users manage Living History preferences under Settings → Opt-In Consent (with Quiet OfferBox in the small gift box icon in the bottom-right corner) and can force-revoke directly on Solana L1 at any time.",
            accent: "#fbbf24",
          },
        ],
        stepsHeading: "Launch an Opt-In Data Union in 4 Simple Steps",
        steps: [
          {
            num: "01",
            title: "Pick Your Payout Track",
            desc: "Join a B2B FTDP Data Union as a verified website/publisher, or separately create a custom panorama-splitter community pool with organizer-set splits.",
          },
          {
            num: "02",
            title: "Collect Explicit Opt-In Consent",
            desc: "Members opt in via the Living History App (v3.6.0) or a website's consent switches — zero personal info is shared, and Solana L1 force-revoke works anytime.",
          },
          {
            num: "03",
            title: "Earn From Ads & AI Queries",
            desc: "Pool income from Panorama ad campaigns or $0.15–$0.50/query AI data feeds backed by ZK-Validium zero-PII proofs on Solana & Arweave.",
          },
          {
            num: "04",
            title: "Distribute 96.5% to Participating Websites",
            desc: "Under FTDP, 100% of the 96.5% publisher pool flows automatically to verified participating B2B websites & publishers (3.5% Fair Trade Data Foundation; zero consumer direct USDC payout).",
          },
        ],
        proofBanner: {
          eyebrow: "How FTDP & Panorama Work Together",
          title: "Explore the 4-Step Interactive FTDP Privacy Guide",
          body: "See how FTDP's consent switches lock personal details away in a private safe while Panorama delivers fair ads, B2B publisher query splits, and optional community pools via panorama-splitter.",
          linkLabel: "Open FTDP × Panorama Guide",
          linkHref: "/ftdp",
        },
        closingTitle: "Turn Everyday Browsing Trends Into Fair Publisher & Pool Revenue",
        closingBody:
          "Browse all 4 canonical B2B FTDP v3.6.0 Data Unions in the Marketplace or launch a separate panorama-splitter community pool today.",
        closingSecondaryCta: { label: "Explore FTDP Guide", href: "/ftdp" },
      }}
    />
  );
}
