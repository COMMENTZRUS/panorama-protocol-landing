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
        primaryCta: { label: "🚀 Open Advertiser Console", href: "/saas/advertiser" },
        secondaryCta: { label: "🧪 Test Your Ad Live on /demo", href: "/demo" },
        stats: [
          { label: "👁️ Viewability Gate", value: ">=45% / 750ms", sub: "Enforced before impression counts" },
          { label: "🛡️ Proof Backend", value: "RISC Zero zkVM", sub: "VIEWABILITY_V1 & QUARTILES_V1" },
          { label: "🔐 Replay Defense", value: "Single-Use JTI", sub: "1 impression + 1 click per token" },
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
            eyebrow: "🎯 DIRECT SLOT BIDDING",
            title: "Browse Live Spaces With Exact Dimensions",
            body: "Inspect open publisher placements, exact pixel dimensions (like TopNews's 1200×198 category reels), and floor CPMs. Upload magic-byte-verified PNG/JPEG/WebP/GIF banners and go live in seconds.",
            accent: "#60a5fa",
          },
          {
            eyebrow: "🎬 CREATOR RFV ENGINE",
            title: "Request UGC Video Ads in One Click",
            body: "Need fresh video creatives? Post a Request-for-Video (RFV) brief with your USDC bounty, deliverables, and optional rev-share bps directly to Panorama's creator hub — no agency retainers.",
            accent: "#a78bfa",
          },
          {
            eyebrow: "🤖 BUILT-IN AI AGENTS & MCP",
            title: "Autonomous Optimization Under Hard Spend Mandates",
            body: "Launch Panorama's free Quant Engine or connect your own Claude, OpenAI, Gemini, or Grok model right in the Advertiser Console — plus scoped MCP keys & x402 Solana USDC buying with Co-Pilot approvals, rollback, and instant kill-switch.",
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
            desc: "Adjust CPM bids, update click URLs, or pause/resume campaigns instantly with zero contracts or minimums.",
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
