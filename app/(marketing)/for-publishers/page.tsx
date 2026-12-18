import { AudienceLandingTemplate } from "@/components/v2/AudienceLandingTemplate";

export const metadata = {
  title: "For Publishers — Panorama Protocol",
  description:
    "Keep 95–97% of ad revenue with 1-line custom-dimension embeds, selectable Clean / Horizontal / Vertical film reels, live pause/floor controls, and Solana settlement.",
};

export default function ForPublishersPage() {
  return (
    <AudienceLandingTemplate
      spec={{
        badge: "📰 For Publishers & Media Networks",
        accent: "#34d399",
        headline: "Monetize Every Page With",
        gradientHighlight: "95–97% Publisher Take Rate.",
        subtitle:
          "Drop a single zero-bloat script into your news site, blog, newsletter, or Next.js app. Set exact pixel dimensions, pick your frame style, control minimum Floor CPM, and pause or resume slots live from your Publisher Studio.",
        primaryCta: { label: "🚀 Open Publisher Studio", href: "/saas/publisher" },
        secondaryCta: { label: "⚡ 1-Line Embed Docs", href: "/docs#embed-sdk" },
        stats: [
          { label: "💰 Publisher Share", value: "95–97%", sub: "No 40% DSP/SSP ad-tech tax" },
          { label: "📐 Custom Sizing", value: "100–1200 px", sub: "Any exact W×H + Clean or Film Reel" },
          { label: "🎛️ Live Controls", value: "Instant Sync", sub: "Pause (HTTP 204), resize & floor CPM" },
          { label: "⚡ Payout Speed", value: "Solana Mainnet", sub: "Direct SOL / USDC or O(1) Co-Op Splits" },
        ],
        featuresHeading: "Built So Publishers Own Their Layout, Pricing, and Revenue",
        featuresSub:
          "No heavy ad scripts that tank Core Web Vitals, no 90-day payout delays, and no opaque clawbacks.",
        features: [
          {
            eyebrow: "🎞️ CUSTOM DIMENSIONS & FRAMES",
            title: "Clean, Horizontal Reel, or Vertical Reel",
            body: "Configure any custom pixel width and height (100–1200 × 50–1200 px) and toggle between clean borderless frames, horizontal film-strip reels, or vertical sprocket rails — synced live without re-pasting HTML.",
            accent: "#34d399",
          },
          {
            eyebrow: "🎛️ FLOOR CPM & LIVE PAUSE",
            title: "Real-Time Inventory Control",
            body: "Set your minimum Floor CPM and pause or resume any ad space in one click. Paused placements return HTTP 204 and collapse cleanly on your site with zero broken boxes or empty whitespace.",
            accent: "#60a5fa",
          },
          {
            eyebrow: "🛡️ 1-SNIPPET FTDP DATA UNION EARNINGS",
            title: "Earn 96.5% From AI Agent Queries Automatically",
            body: "Your exact same Panorama ad-space embed automatically contributes consent-gated, zero-PII page trends into your chosen FTDP Data Union (zero cookies, zero IPs, zero second script) — earning 96.5% whenever AI agents or brands license your cohort via x402.",
            accent: "#a78bfa",
          },
          {
            eyebrow: "🤖 AI YIELD AGENTS, A2A DEAL ROOM & KILL SWITCH",
            title: "Autonomous Floor CPM Tuning + Multi-Party A2A Quoting",
            body: "Connect built-in Panorama Quant or your own LLM agent inside Publisher Studio to tune floor CPMs, quote directly on Advertiser A2A RFPs, monitor your KYA trust score, and pause all autonomous activity in 1 click.",
            accent: "#fbbf24",
          },
        ],
        stepsHeading: "Go Live on Your Site in Under 2 Minutes",
        steps: [
          {
            num: "01",
            title: "Sign In With Email or Wallet",
            desc: "Create a Publisher account via Privy email (with automatic embedded Solana payout wallet) or connect Phantom/Solflare.",
          },
          {
            num: "02",
            title: "Design Your Ad Space",
            desc: "Pick exact W×H dimensions, choose Clean / Horizontal / Vertical film reel framing, and set your Floor CPM.",
          },
          {
            num: "03",
            title: "Paste 1-Line Embed Code",
            desc: "Drop the generated HTML snippet into Shopify, WordPress, Webflow, React, or plain HTML.",
          },
          {
            num: "04",
            title: "Track Live Revenue & Claim",
            desc: "Watch verified impressions, clicks, real effective CPM, and Solana payouts update live in your studio.",
          },
        ],
        proofBanner: {
          eyebrow: "Live Production Proof",
          title: "Running Live on TopNews.network Every 20 Headlines",
          body: "TopNews serves horizontal Panorama film reels across every news category with live decisioning, viewability-gated impressions, keepalive click tracking, and instant pause/frame sync from the Publisher Dashboard.",
          linkLabel: "Visit TopNews.network",
          linkHref: "https://topnews.network",
          external: true,
        },
        closingTitle: "Start Monetizing Your Traffic on Your Own Terms",
        closingBody:
          "Create your first custom-sized ad space in 30 seconds — zero approvals, zero lock-in, and full control over every pixel.",
      }}
    />
  );
}
