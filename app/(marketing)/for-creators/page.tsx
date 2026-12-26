import { AudienceLandingTemplate } from "@/components/v2/AudienceLandingTemplate";

export const metadata = {
  title: "For UGC Creators — Panorama Protocol",
  description:
    "Why Panorama is better for creators: keep 96.5% of earnings (3.5% fee), get paid upfront plus ongoing royalties, claim Click Bounties, and use your own AI tools inside Creator Studio.",
};

export default function ForCreatorsPage() {
  return (
    <AudienceLandingTemplate
      spec={{
        badge: "🎬 For UGC Creators, Filmmakers & Clippers",
        accent: "#c084fc",
        headline: "Keep What You Earn — Upfront Brand Pay Plus",
        gradientHighlight: "Ongoing Royalties When Your Video Pops.",
        subtitle:
          "Big platforms and talent agencies take 30%–50% of brand ad budgets, pay flat one-time fees even when your video goes viral, and make you wait months to get paid. Panorama connects you directly to paid brand video briefs and Click Bounties so you keep 96.5% — with email or Solana wallet sign-in.",
        primaryCta: { label: "🎯 Claim Click Bounties & Video Jobs", href: "/saas/creator?tab=bounties" },
        secondaryCta: { label: "🎥 Open Creator Studio", href: "/saas/creator" },
        stats: [
          { label: "💰 Your Share", value: "96.5%", sub: "Flat 3.5% fee — no 30–50% middleman cut" },
          { label: "🔁 How You Earn", value: "Upfront + Royalties", sub: "Paid on approval + every real view" },
          { label: "🤝 Team Payouts", value: "Auto-Split", sub: "Co-hosts, editors & clippers paid automatically" },
          { label: "✉️ Easy Sign-Up", value: "Email or Wallet", sub: "Start with email — zero crypto setup needed" },
        ],
        featuresHeading: "Why Everyday Creators Are Ditching Flat-Fee Deals & Middlemen",
        featuresSub:
          "No jargon, no black-box algorithms, and no chasing invoices — just fair, transparent pay for your creative work.",
        features: [
          {
            eyebrow: "📋 DIRECT PAID VIDEO BRIEFS",
            title: "Pick Paid Brand Jobs Without Cold Pitching",
            body: "Browse open paid video briefs posted directly by brands — see the exact budget, deadline, video length, and ongoing revenue share upfront. No awkward cold DMs and no 30% agency fees.",
            accent: "#c084fc",
          },
          {
            eyebrow: "🔁 EARN AS YOUR VIDEO PERFORMS",
            title: "Don't Settle for $200 on a Million-View Ad",
            body: "With traditional brand deals, you get paid once and the brand keeps 100% of the results forever. On Panorama, you earn an upfront payout when your video is approved AND continue earning automatically as real viewers watch and click.",
            accent: "#34d399",
          },
          {
            eyebrow: "🤖 CLICK BOUNTIES & YOUR CREATOR AI TWIN",
            title: "Partner With AI Agents to Drive Paid Clicks & Pitch Faster",
            body: "Claim brand Click Bounties solo (96.5% per verified click) or pair with an AI promoter using automatic team splits — plus let your Creator AI Twin scan briefs and draft tailored pitches and storyboards for 1-click approval.",
            accent: "#60a5fa",
          },
          {
            eyebrow: "✨ GENERATIVE AI STUDIO (9 PROVIDERS)",
            title: "Connect Your Own Generative AI Models Right Inside Studio",
            body: "Bring your own OpenAI (GPT Image & Sora), Google (Imagen 3 & Veo), fal.ai (Flux, Kling, Wan), Runway Gen-4, Replicate, Luma Ray 2, Stability, xAI, or your own custom AI model link. Auto-fill prompts from any open brand brief and attach clips to your pitch in one click.",
            accent: "#fbbf24",
          },
          {
            eyebrow: "⚖️ FAIR-TRADE ATTRIBUTION (ZERO RAW EMAILS)",
            title: "Creator, Podcast & Newsletter Multi-Touch Attribution",
            body: "Stop losing credit to last-click Meta and Google pixels. Hash subscriber lists right in your browser (0 raw emails shared), prove multi-touch sales lift via FTDP Data Clean Rooms + RISC Zero (CREATOR_ATTRIBUTION_V1), and split brand ROAS USDC pools automatically on Solana — complete with auto-matched regional legal wording (2026-04-v1), Send-Gate quiet hours, and instant signed deletion certificates if anyone opts out.",
            accent: "#2dd4bf",
          },
        ],
        stepsHeading: "How It Works (4 Simple Steps)",
        steps: [
          {
            num: "01",
            title: "Sign Up With Email or Wallet",
            desc: "Open Creator Studio in 30 seconds — add your bio and portfolio link, with zero crypto setup required.",
          },
          {
            num: "02",
            title: "Pick a Click Bounty or Video Brief",
            desc: "Claim a tracked Click Bounty link right away or pick an open paid video brief showing exact upfront pay, ongoing %, and deadline.",
          },
          {
            num: "03",
            title: "Create & Pitch (With Optional AI Studio)",
            desc: "Upload your own video or use your connected AI image/video tools and Creator AI Twin to draft pitches and storyboards faster.",
          },
          {
            num: "04",
            title: "Get Paid 96.5% & Keep Earning",
            desc: "Collect fast USDC or SOL payouts on approval and verified clicks — with automatic splits for any editors, co-hosts, or AI teammates.",
          },
        ],
        proofBanner: {
          eyebrow: "Built for Real Video Creators",
          title: "Live Across Streamy.rocks & RateMy.video",
          body: "Creator videos on Streamy and RateMyVideo connect straight into Panorama's honest view verification and automatic creator/clipper revenue splits — without tracking or spying on your fans.",
          linkLabel: "Explore Streamy.rocks",
          linkHref: "https://streamy.rocks",
          external: true,
        },
        closingTitle: "Ready to Keep What Your Creativity Earns?",
        closingBody:
          "Browse open Click Bounties, launch Fair-Trade Attribution for your YouTube/podcast/newsletter, and pitch paid brand briefs right inside Creator Studio.",
        closingSecondaryCta: { label: "Open Fair-Trade Attribution", href: "/saas/creator?tab=attribution" },
      }}
    />
  );
}
