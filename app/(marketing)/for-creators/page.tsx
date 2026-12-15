import { AudienceLandingTemplate } from "@/components/v2/AudienceLandingTemplate";

export const metadata = {
  title: "For UGC Creators — Panorama Protocol",
  description:
    "Browse paid brand Request-for-Video (RFV) briefs, earn upfront USDC approval bounties, and unlock recurring Solana performance royalties via O(1) split pools.",
};

export default function ForCreatorsPage() {
  return (
    <AudienceLandingTemplate
      spec={{
        badge: "🎬 For UGC Creators & Video Clippers",
        accent: "#c084fc",
        headline: "Earn Upfront Video Bounties Plus",
        gradientHighlight: "Ongoing On-Chain Royalties.",
        subtitle:
          "Browse live Request-for-Video (RFV) briefs posted directly by brands, submit your video deliverables, get paid fast on approval, and share in verifiable ad performance through Solana split vaults.",
        primaryCta: { label: "🎥 Open Creator RFV Hub", href: "/saas/creator" },
        secondaryCta: { label: "🔀 Explore Solana Split Pools", href: "/marketplace/splits" },
        stats: [
          { label: "💸 Monetization", value: "Bounty + Rev Share", sub: "Upfront USDC + ongoing BPS splits" },
          { label: "🎥 Video Proof", value: "QUARTILES_V1", sub: "Verifiable playback milestone tracking" },
          { label: "🎞️ Remix Credit", value: "Streamy Chain", sub: "Primary, collaborators & clippers paid" },
          { label: "✉️ Onboarding", value: "Email → Wallet", sub: "Privy auto-creates your Solana wallet" },
        ],
        featuresHeading: "Stop Selling Viral Creatives for Flat One-Time Fees",
        featuresSub:
          "Panorama aligns creators, remixers, and brands with transparent briefs and programmable Solana payouts.",
        features: [
          {
            eyebrow: "📋 OPEN BRAND RFV BOARD",
            title: "Direct Access to Paid Brand Briefs",
            body: "Filter live brand Request-for-Video campaigns by category, aspect ratio, duration, bounty size, and rev-share bps. No cold pitching or 30% talent-agency cuts.",
            accent: "#c084fc",
          },
          {
            eyebrow: "💸 UGC CREATIVE SPLIT POOL",
            title: "Earn as Your Ad Performs",
            body: "Panorama's UGC Creative Pool (Engine 1) weights ongoing campaign payouts across approved creators strictly by verified impressions and clicks — settled in SOL or USDC.",
            accent: "#34d399",
          },
          {
            eyebrow: "🎞️ STREAMY REMIX CHAIN",
            title: "Automatic Attribution for Collaborators & Clippers",
            body: "Built for modern video ecosystems like Streamy.rocks and RateMy.video: split ad revenue automatically across the primary creator, collaborators, and verified quartile clippers.",
            accent: "#60a5fa",
          },
          {
            eyebrow: "⚡ ZERO CRYPTO FRICTION",
            title: "Sign Up With Just Your Email",
            body: "No seed phrases required to start. Sign in with your email and Privy automatically provisions an embedded Solana payout wallet — or link Phantom/Solflare anytime.",
            accent: "#fbbf24",
          },
        ],
        stepsHeading: "From Brand Brief to Solana Payout",
        steps: [
          {
            num: "01",
            title: "Sign In to Creator Hub",
            desc: "Join with email or Solana wallet and set your creator bio, portfolio link, and payout wallet.",
          },
          {
            num: "02",
            title: "Pick an Open Brand RFV",
            desc: "Review deliverables, aspect ratio, deadline, upfront USDC bounty, and ongoing rev-share bps.",
          },
          {
            num: "03",
            title: "Submit Your Video Creative",
            desc: "Upload or link your video deliverable directly on the brief and track live brand review status.",
          },
          {
            num: "04",
            title: "Get Approved & Claim Splits",
            desc: "Earn your approval bounty and claim ongoing O(1) Solana performance royalties as your ad runs.",
          },
        ],
        proofBanner: {
          eyebrow: "Live Video Ecosystem",
          title: "Connected to Streamy.rocks & RateMy.video",
          body: "Creator videos across Streamy and RateMyVideo plug straight into Panorama's PLAYBACK_QUARTILES_V1 proof pipeline and automated Remix Chain split vaults.",
          linkLabel: "Explore Streamy.rocks",
          linkHref: "https://streamy.rocks",
          external: true,
        },
        closingTitle: "Turn Your Creative Output Into On-Chain Cash Flow",
        closingBody:
          "Browse open brand Request-for-Video briefs right now and claim your creator workspace in seconds.",
      }}
    />
  );
}
