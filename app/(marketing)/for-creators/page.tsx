import { AudienceLandingTemplate } from "@/components/v2/AudienceLandingTemplate";

export const metadata = {
  title: "For UGC Creators — Panorama Protocol",
  description:
    "Why Panorama is better for creators: keep 95–97% of ad revenue, get paid upfront for brand videos plus ongoing automatic royalties, and sign up with just your email.",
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
          "Big platforms and talent agencies take 30%–50% of brand ad budgets, pay flat one-time fees even when your video goes viral, and make you wait months to get paid. Panorama connects you directly to paid brand video requests so you get paid upfront on approval — and keep earning automatically every time real people watch. Just sign in with your email.",
        primaryCta: { label: "🎯 Claim Click Bounties & RFVs", href: "/saas/creator?tab=bounties" },
        secondaryCta: { label: "🎥 Open Creator RFV Hub", href: "/saas/creator" },
        stats: [
          { label: "💰 Your Share", value: "95–97%", sub: "No 30–50% platform or agency cut" },
          { label: "🔁 How You Earn", value: "Upfront + Royalties", sub: "Paid on approval + every real view" },
          { label: "🤝 Team Payouts", value: "Auto-Split", sub: "Co-hosts, editors & clippers paid automatically" },
          { label: "✉️ Easy Sign-Up", value: "Email Only", sub: "No crypto knowledge or seed phrases needed" },
        ],
        featuresHeading: "Why Everyday Creators Are Ditching Flat-Fee Deals & Middlemen",
        featuresSub:
          "No jargon, no black-box algorithms, and no chasing invoices — just fair, transparent pay for your creative work.",
        features: [
          {
            eyebrow: "📋 DIRECT BRAND VIDEO REQUESTS",
            title: "Pick Paid Brand Briefs Without Cold Pitching",
            body: "Browse open Request-for-Video (RFV) jobs posted directly by brands — see the exact budget, deadline, video length, and ongoing revenue share upfront. No awkward cold DMs and no 30% agency fees.",
            accent: "#c084fc",
          },
          {
            eyebrow: "🔁 EARN AS YOUR VIDEO PERFORMS",
            title: "Don't Settle for $200 on a Million-View Ad",
            body: "With traditional UGC deals, a brand pays you once and keeps 100% of the results forever. On Panorama, you earn an upfront payout when your video is approved AND continue earning automatic performance royalties as real viewers watch and click.",
            accent: "#34d399",
          },
          {
            eyebrow: "🤖 CLICK BOUNTY TEAMS, AGENT TWINS & A2A QUOTES",
            title: "Team Up With AI Agents to Drive Verified Clicks & RFVs",
            body: "Claim open brand Click Bounties solo (96.5% payout per verified click) or pair with an AI distribution agent using automatic team splits — plus run your Creator Agent Twin to draft custom RFV pitches and AI storyboards in 1 click.",
            accent: "#60a5fa",
          },
          {
            eyebrow: "✨ GENERATIVE AI STUDIO (9 PROVIDERS)",
            title: "Connect Your Own Generative AI Models Right Inside Studio",
            body: "Bring your own OpenAI (GPT Image & Sora), Google (Imagen 3 & Veo), fal.ai (Flux, Kling, Wan), Runway Gen-4, Replicate, Luma Ray 2, or custom HTTPS endpoint. Auto-fill prompts from any open brand RFV, animate stills to video, and attach to your pitch in one click.",
            accent: "#fbbf24",
          },
        ],
        stepsHeading: "How It Works (4 Simple Steps)",
        steps: [
          {
            num: "01",
            title: "Sign Up With Your Email",
            desc: "Create your free creator account in 30 seconds — add your bio and portfolio link, with zero crypto setup required.",
          },
          {
            num: "02",
            title: "Pick an Open Brand Brief",
            desc: "See the exact upfront payout, ongoing revenue share, video style, and deadline before you ever hit record.",
          },
          {
            num: "03",
            title: "Upload Your Video",
            desc: "Submit your finished video right in the dashboard and watch live approval status directly from the brand.",
          },
          {
            num: "04",
            title: "Get Paid Fast & Keep Earning",
            desc: "Collect your upfront payout on approval, then claim ongoing automatic royalties every time verified viewers watch your ad.",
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
          "Browse open paid brand video briefs right now and launch your free creator workspace in 30 seconds.",
      }}
    />
  );
}
