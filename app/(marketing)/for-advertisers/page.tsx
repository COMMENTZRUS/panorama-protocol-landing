import { AudienceLandingTemplate } from "@/components/v2/AudienceLandingTemplate";

export const metadata = {
  title: "For Advertisers — Panorama Protocol",
  description:
    "Buy cryptographically verified human impressions on Solana with RISC Zero Proof-of-Impression, transparent CTR tracking, and direct UGC Creator Request-for-Video briefs.",
};

export default function ForAdvertisersPage() {
  return (
    <AudienceLandingTemplate
      spec={{
        badge: "📣 For Advertisers & Ecommerce Brands",
        accent: "#60a5fa",
        headline: "Pay Only for Verified Human Views —",
        gradientHighlight: "Never Hidden Iframes or Bots.",
        subtitle:
          "Launch self-serve display campaigns directly on open publisher slots with exact pixel dimensions, track real clicks & CTR live, and commission authentic UGC video ads straight from Panorama's creator database.",
        primaryCta: { label: "🎯 Start Your First Click Bounty", href: "/saas/advertiser?tab=bounties" },
        secondaryCta: { label: "🚀 Open Advertiser Console", href: "/saas/advertiser" },
        stats: [
          { label: "🎯 Click Bounties", value: "X Clicks / Y USDC", sub: "Creators + AI agents drive verified clicks" },
          { label: "🛡️ Proof Backend", value: "RISC Zero zkVM", sub: "VIEWABILITY_V1 & QUARTILES_V1" },
          { label: "🔐 Bot & Replay Shield", value: "24h Dedupe + JTI", sub: "Headless bots & repeat clicks blocked" },
          { label: "🎬 Creative Pipeline", value: "Direct UGC RFV", sub: "Post paid video briefs to creators" },
        ],
        featuresHeading: "Transparent Media Buying Meets On-Demand Creator Video",
        featuresSub:
          "Replace opaque programmatic spreads with direct publisher bidding, math-backed delivery proofs, and built-in UGC sourcing.",
        features: [
          {
            eyebrow: "🛡️ PROOF-OF-IMPRESSION",
            title: "Cryptographic Delivery Receipts",
            body: "Hidden iframes and instant-fire tracking pixels are rejected at the edge. Every billed impression is tied to a signed decisionToken and verifiable RISC Zero proof receipt.",
            accent: "#34d399",
          },
          {
            eyebrow: "🎯 CLICK BOUNTIES, CPA OUTCOMES & A2A DEAL ROOM",
            title: "Set a Click Bounty (X Clicks for Y USDC) or CPA Escrow",
            body: "Post a fixed-budget Click Bounty where creators, publishers, and AI agents team up to drive verified human clicks (zero-PII 24h dedupe + bot shield), launch Pay-Per-Outcome (CPA) escrows, or broadcast RFPs in the A2A Deal Room.",
            accent: "#60a5fa",
          },
          {
            eyebrow: "🔄 SELF-HEALING BANDIT & CREATOR RFV",
            title: "Auto-Beat Creative Fatigue With Thompson Sampling",
            body: "When verified CTR drops, Panorama's Self-Healing Bandit promotes winning variants, pauses losers, and drafts paid UGC Creator RFV briefs automatically — no agency retainers.",
            accent: "#a78bfa",
          },
          {
            eyebrow: "🤖 HOSTED MCP, LIVE LEDGER & 1-CLICK KILL SWITCH",
            title: "Autonomous Optimization Under Hard 24h Spend Ceilings",
            body: "Run Panorama Quant or your own Claude, OpenAI, Gemini, or Grok model — connect via hosted /mcp or @panorama-protocol/x402-client — protected by 24h hard tenant USDC caps, KYA trust scores, Live Spend Ledger, and a 1-click Emergency Pause button.",
            accent: "#fbbf24",
          },
        ],
        stepsHeading: "Launch Your First Verified Campaign in Minutes",
        steps: [
          {
            num: "01",
            title: "Sign In & Browse Inventory",
            desc: "Log in with email or Solana wallet and browse active publisher spaces with transparent floor CPMs and dimensions.",
          },
          {
            num: "02",
            title: "Upload Banner or Post an RFV",
            desc: "Upload a creative banner to launch display ads immediately, or post a Request-for-Video brief for UGC creators.",
          },
          {
            num: "03",
            title: "Monitor Live Clicks & CTR",
            desc: "Track real impressions, keepalive click-through rates, spend, and RISC Zero proof status in real time.",
          },
          {
            num: "04",
            title: "Optimize or Pause Anytime",
            desc: "Adjust CPM bids, update budgets, or pause/resume campaigns instantly with zero contracts or minimums.",
          },
        ],
        proofBanner: {
          eyebrow: "Try Before You Spend",
          title: "Upload Your Own Banner in the Live Sandbox Right Now",
          body: "Watch Panorama's viewability meter hold your creative for 750ms, generate a live RISC Zero receipt preview, and simulate a hidden bot pixel getting rejected.",
          linkLabel: "Open Live Sandbox (/demo)",
          linkHref: "/demo",
        },
        closingTitle: "Put Your Ad Budget Behind Proven Human Attention",
        closingBody:
          "Launch a display campaign or post your first Creator Request-for-Video brief today from the Advertiser Console.",
      }}
    />
  );
}
