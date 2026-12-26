import { AudienceLandingTemplate } from "@/components/v2/AudienceLandingTemplate";

export const metadata = {
  title: "For Publishers — Panorama Protocol",
  description:
    "Keep 96.5% of ad and privacy-safe data revenue (3.5% fee) with a single drop-in embed, custom sizing, Click Bounties, live controls, and instant Solana payouts.",
};

export default function ForPublishersPage() {
  return (
    <AudienceLandingTemplate
      spec={{
        badge: "📰 For Publishers & Media Networks",
        accent: "#34d399",
        headline: "Monetize Every Page & Keep",
        gradientHighlight: "96.5% of Every Dollar.",
        subtitle:
          "Drop one lightweight script into your news site, blog, newsletter, or Next.js app. Set exact pixel sizes, pick clean or film-reel frames, control minimum ad rates, earn extra from Click Bounties & privacy-safe FTDP Data Unions, and pause anytime from Publisher Studio.",
        primaryCta: { label: "🚀 Open Publisher Studio", href: "/saas/publisher" },
        secondaryCta: { label: "⚡ Embed Quickstart Guide", href: "/docs#embed-sdk" },
        stats: [
          { label: "💰 Publisher Share", value: "96.5%", sub: "Flat 3.5% fee — no 40% middleman cut" },
          { label: "📐 Custom Sizing", value: "100–1200 px", sub: "Any exact W×H + Clean or Film Reel" },
          { label: "🎛️ Live Controls", value: "Instant Sync", sub: "Pause cleanly, resize & set min rate" },
          { label: "⚡ Payout Speed", value: "Instant", sub: "USDC / SOL or automatic team splits" },
        ],
        featuresHeading: "Built So Publishers Own Their Layout, Pricing, and Revenue",
        featuresSub:
          "No heavy ad scripts that slow down your site, no 90-day payout waits, and no mystery clawbacks.",
        features: [
          {
            eyebrow: "🎞️ CUSTOM DIMENSIONS & FRAMES",
            title: "Clean, Horizontal Reel, or Vertical Reel",
            body: "Configure any exact pixel width and height (100–1200 × 50–1200 px) and switch between clean borderless frames, horizontal film-strip reels, or vertical reels — synced live without re-pasting HTML.",
            accent: "#34d399",
          },
          {
            eyebrow: "🎛️ MINIMUM RATES & LIVE PAUSE",
            title: "Real-Time Inventory Control",
            body: "Set your minimum price per 1,000 views and pause or resume any slot in one click. Paused slots collapse cleanly on your site with zero broken boxes or empty white space.",
            accent: "#60a5fa",
          },
          {
            eyebrow: "🛡️ 1-SNIPPET FTDP DATA UNION & VERIFIED PERMISSION",
            title: "Earn 96.5% From AI Data Queries (Same Single Script)",
            body: "Your exact same ad embed (or standalone ftdp-snippet.js v1.7.0) supports optional, consent-based anonymous page trends (zero cookies, zero personal data, zero second script) across 4 canonical FTDP Data Unions ($0.15–$0.50/query) — backed by our Verified Permission manifest (/.well-known/ftdp-consent.json), regional 2026-04-v1 legal wording, and 96.5% automatic payouts.",
            accent: "#a78bfa",
          },
          {
            eyebrow: "🤖 CLICK BOUNTIES, AI ASSISTANT & KILL SWITCH",
            title: "Extra Click Bounty Income + Automatic Pricing & Quotes",
            body: "Claim fixed-price brand Click Bounties (96.5% per verified click) and run our free optimizer or your own AI assistant (Co-Pilot or Autopilot mode) to tune rates, quote brand deals automatically, and pause everything in 1 click.",
            accent: "#fbbf24",
          },
        ],
        stepsHeading: "Go Live on Your Site in Under 2 Minutes",
        steps: [
          {
            num: "01",
            title: "Sign In With Email or Wallet",
            desc: "Sign in with just your email (we create a payout wallet automatically) or connect Phantom, Solflare, or Backpack.",
          },
          {
            num: "02",
            title: "Design Your Ad Space",
            desc: "Pick exact W×H dimensions, choose Clean / Horizontal / Vertical film reel framing, set your minimum rate, and toggle FTDP Data Union opt-in.",
          },
          {
            num: "03",
            title: "Paste One Embed Snippet",
            desc: "Drop the generated HTML snippet into Shopify, WordPress, Webflow, React, or plain HTML — zero second script required.",
          },
          {
            num: "04",
            title: "Track Live Revenue, Verify Receipts & Withdraw",
            desc: "Watch verified views, clicks, and instant USDC/SOL payouts update live in Publisher Studio — and independently verify your exact daily payout from the Audit Receipts tab against permanent Arweave & Solana anchors, without exposing any other site's revenue.",
          },
        ],
        proofBanner: {
          eyebrow: "Live Production Proof",
          title: "Running Live on TopNews.network Every 20 Headlines",
          body: "TopNews serves horizontal Panorama film reels across every news category with real-time ad matching, verified on-screen views, reliable click tracking, and instant pause/frame sync from Publisher Studio.",
          linkLabel: "Visit TopNews.network",
          linkHref: "https://topnews.network",
          external: true,
        },
        closingTitle: "Start Monetizing Your Traffic on Your Own Terms",
        closingBody:
          "Create your first custom-sized ad space in 30 seconds — zero approvals, zero lock-in, and full control over every pixel.",
        closingSecondaryCta: { label: "Browse Live Marketplace", href: "/marketplace" },
      }}
    />
  );
}
