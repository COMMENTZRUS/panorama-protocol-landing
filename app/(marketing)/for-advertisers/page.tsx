import { AudienceLandingTemplate } from "@/components/v2/AudienceLandingTemplate";

export const metadata = {
  title: "For Advertisers — Panorama Protocol",
  description:
    "Pay only for verified human views and clicks with Click Bounties, paid creator video briefs, AI campaign agents, and a flat 3.5% fee (96.5% direct payout).",
};

export default function ForAdvertisersPage() {
  return (
    <AudienceLandingTemplate
      spec={{
        badge: "📣 For Advertisers & Ecommerce Brands",
        accent: "#60a5fa",
        headline: "Pay Only for Verified Human Views —",
        gradientHighlight: "Never Hidden Ads or Bots.",
        subtitle:
          "Start a fixed-price Click Bounty in 30 seconds, run display ads on real publisher sites, pay only for verified sales, commission authentic creator videos, or plug in an AI assistant under strict daily dollar caps — flat 3.5% protocol fee (96.5% working media).",
        primaryCta: { label: "🎯 Start Your First Click Bounty", href: "/saas/advertiser?tab=bounties" },
        secondaryCta: { label: "🚀 Open Advertiser Studio", href: "/saas/advertiser" },
        stats: [
          { label: "🎯 Click Bounties", value: "X Clicks / Y USDC", sub: "96.5% paid directly to earners (3.5% fee)" },
          { label: "🛡️ View Verification", value: "RISC Zero 3.1", sub: "All 6 circuits: display, video, dynamic, AI, human & creator lift" },
          { label: "🔐 Fraud Protection", value: "24h Anti-Bot Shield", sub: "Blocks bots & duplicate clicks automatically" },
          { label: "📊 Ads Manager Pro", value: "Full Campaign Suite", sub: "3-tier hierarchy, catalogs, 50/50 tests & zero-cookie retargeting" },
        ],
        featuresHeading: "Honest Media Buying Meets On-Demand Creator Video",
        featuresSub:
          "Replace hidden middleman fees with direct publisher slots, tamper-proof delivery receipts, and built-in creator sourcing.",
        features: [
          {
            eyebrow: "🛡️ VERIFIED VIEWS & DAILY AUDIT RECEIPTS",
            title: "Tamper-Proof Delivery Receipts You Can Verify Yourself",
            body: "Hidden ads and fake instant-load clicks are blocked automatically. Every billed view stays at least 45% on screen for 0.75 seconds (or hits video watch milestones) with a RISC Zero 3.1 receipt — then seals into permanent daily Arweave & Solana audit receipts with private spend by default so competitors never see your budgets.",
            accent: "#34d399",
          },
          {
            eyebrow: "🎯 CLICK BOUNTIES, PAY-PER-SALE & DEAL ROOM",
            title: "Set a Click Bounty (X Clicks for Y USDC) or Pay-Per-Result Deal",
            body: "Fund fixed-price Click Bounties where creators, sites, and AI agents drive verified human clicks with built-in 24h anti-bot protection, pay only on verified sales or signups (CPA), or post campaign requests in the automated Deal Room.",
            accent: "#60a5fa",
          },
          {
            eyebrow: "📊 ADS MANAGER PRO & ZERO-COOKIE RETARGETING",
            title: "Full Ads Manager Control Without Tracking Cookies",
            body: "Manage Campaigns → Ad Sets → Ads with inline drafts, geo/language/device targeting, Shopify/WooCommerce product catalogs, 50/50 split tests, 24/7 automated rules, agency roles, and hosted USDC top-ups — plus FTDP zero-cookie retargeting and automatic creative refresh before clicks drop.",
            accent: "#a78bfa",
          },
          {
            eyebrow: "🤖 AI CAMPAIGN AGENTS & VERIFIED COMPLIANCE",
            title: "Run Co-Pilot or Autopilot Agents With Built-In Legal Guardrails",
            body: "Connect our free optimizer or your own Claude, OpenAI, Gemini, Grok, or OpenRouter agent (16 hosted MCP tools) under strict 24-hour dollar caps, verified trust ratings, and a 1-click Pause All switch — backed by FTDP Data Unions ($0.15–$0.50/query), automatic regional legal wording (GDPR / CCPA / TCPA / EU AI Act), Verified Permission manifests, and Send-Gate quiet-hours protection.",
            accent: "#fbbf24",
          },
        ],
        stepsHeading: "Launch Your First Verified Campaign in Minutes",
        steps: [
          {
            num: "01",
            title: "Sign In With Email or Wallet",
            desc: "Open Advertiser Studio in 30 seconds — no sales calls, long-term contracts, or minimum spend.",
          },
          {
            num: "02",
            title: "Start a Click Bounty, Display Ad, or Video Brief",
            desc: "Fund fixed-price verified clicks, book live publisher slots, or post a paid video brief for UGC creators.",
          },
          {
            num: "03",
            title: "Optional: Turn On Your AI Agent",
            desc: "Choose Co-Pilot (approve changes first) or Autopilot (within your strict 24-hour dollar cap) to optimize results automatically.",
          },
          {
            num: "04",
            title: "Track Real Results & Verify Receipts Offline",
            desc: "Watch verified views, accurate click-through rates, and live spend update in real time — then grab your private reveal file from the Audit Receipts tab to double-check any daily invoice independently without trusting our database.",
          },
        ],
        proofBanner: {
          eyebrow: "Try Before You Spend",
          title: "Upload Your Own Banner in the Live Sandbox Right Now",
          body: "Watch Panorama's visibility meter hold your ad for 0.75 seconds, generate a tamper-proof receipt preview, and watch a fake bot view get blocked.",
          linkLabel: "Open Live Sandbox (/demo)",
          linkHref: "/demo",
        },
        closingTitle: "Put Your Ad Budget Behind Proven Human Attention",
        closingBody:
          "Start a Click Bounty, launch a display campaign, or post a paid creator video brief today from Advertiser Studio.",
        closingSecondaryCta: { label: "Try Interactive Demo", href: "/demo" },
      }}
    />
  );
}
