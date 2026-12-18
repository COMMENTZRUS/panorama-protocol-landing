import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Bot,
  Check,
  Code2,
  Cpu,
  Globe,
  Layers,
  Lock,
  Minus,
  ShieldCheck,
  Sparkles,
  Split,
  Terminal,
  Video,
  X,
} from "lucide-react";
import {
  HeroCodePreview,
  InteractiveProofPipeline,
  InteractiveSplitterExplorer,
  LiveProtocolMetricsBar,
} from "@/components/v2/V2Interactive";
import { PilotRequestCard } from "@/components/marketing/HomeInteractiveWidgets";

const HomeLiveMiniDemo = dynamic(
  () => import("@/components/marketing/HomeInteractiveWidgets").then((m) => m.HomeLiveMiniDemo),
  { ssr: false }
);

const CREATOR_WHY_CARDS = [
  {
    emoji: "💰",
    accent: "#34d399",
    eyebrow: "KEEP WHAT YOU EARN",
    title: "95–97% Goes to You, Not Middlemen",
    body: "When a brand spends $1.00 on traditional ad platforms or talent agencies, middlemen quietly take 30¢–50¢ before you ever see a dime. Panorama connects brands straight to creators and publishers so almost every dollar stays with the people who actually made the content.",
  },
  {
    emoji: "🔁",
    accent: "#c084fc",
    eyebrow: "UPFRONT + VIRAL UPSIDE",
    title: "Stop Selling Viral Videos for a Flat One-Time Fee",
    body: "Normally a brand pays you $200 once, runs your video for millions of views, and you earn $0 more. On Panorama, you get paid upfront when your video is approved — and keep earning automatic payouts every time real people watch it.",
  },
  {
    emoji: "🧾",
    accent: "#60a5fa",
    eyebrow: "NO MYSTERY CUTS OR 90-DAY WAITS",
    title: "Honest View Counts & Instant Payouts",
    body: "Big Tech platforms can slash your ad rate, shave views, or demonetize your account overnight with zero explanation — and still make you wait 30–90 days to get paid. Panorama verifies every real view with open, tamper-proof math and pays straight to your account fast.",
  },
  {
    emoji: "🤝",
    accent: "#fbbf24",
    eyebrow: "AUTOMATIC TEAM SPLITS",
    title: "Co-Hosts, Editors & Clippers Get Paid Automatically",
    body: "Collaborate with an editor, co-host, or clipper who turns your stream into a viral short? Set the percentages once and Panorama splits incoming ad money automatically for everyone — no spreadsheets, awkward Venmos, or chasing invoices.",
  },
];

const ECOSYSTEM_APPS = [
  {
    name: "📰 TopNews.network",
    role: "Live News Publisher",
    desc: "Horizontal film-reel ad strips every 20 headlines across all news categories — live decisioning, viewability impressions, click tracking, and dashboard pause/frame sync.",
    href: "https://topnews.network",
    tag: "🎞️ Display · Film Reel",
  },
  {
    name: "🎬 Streamy.rocks",
    role: "Video & Remix Network",
    desc: "Creator video playback with PLAYBACK_QUARTILES_V1 attestation and automated Streamy Remix Chain split pools.",
    href: "https://streamy.rocks",
    tag: "🎥 Video · Quartiles",
  },
  {
    name: "⭐ RateMy.video",
    role: "UGC Video Showcase",
    desc: "Community-rated creator videos integrated into Panorama's UGC Request-for-Video (RFV) and creator bounty pipeline.",
    href: "https://ratemy.video",
    tag: "🎬 UGC · RFV",
  },
  {
    name: "💬 CommentProtocol.com",
    role: "Curation & Threads",
    desc: "Decentralized discussion widgets powering human-verified Comment Thread revenue split pools across partner sites.",
    href: "https://commentprotocol.com",
    tag: "🤝 Social · Co-Op",
  },
];

const BENTO_PILLARS = [
  {
    icon: ShieldCheck,
    accent: "#34d399",
    eyebrow: "🛡️ RISC ZERO zkVM",
    title: "Proof-of-Impression Before Payout",
    body: "Every display view (>=45% visible for 750ms) and video quartile runs through verifiable zkVM rules before settlement. Advertisers stop funding hidden iframes and bot farms.",
    href: "/docs#poi-zkvm",
    cta: "Read PoI Spec",
  },
  {
    icon: Split,
    accent: "#a78bfa",
    eyebrow: "⚡ SOLANA ANCHOR PROGRAM",
    title: "O(1) Programmable Revenue Splits",
    body: "Route verified ad spend directly into constant-time u128 Solana vaults supporting SOL and SPL USDC across 7 battle-tested archetypes — from UGC pools to publisher syndicates.",
    href: "/marketplace/splits",
    cta: "Launch Split Pool",
  },
  {
    icon: Layers,
    accent: "#60a5fa",
    eyebrow: "🚀 100% SELF-SERVE",
    title: "3 Dedicated Studios, 1-Line Embed",
    body: "Publishers set custom pixel dimensions & film-reel styles, advertisers bid directly on live slots, and UGC creators fulfill paid brand video briefs — all with Privy email or Solana wallet login.",
    href: "/saas/signup",
    cta: "Open Workspaces",
  },
  {
    icon: Bot,
    accent: "#fbbf24",
    eyebrow: "🤖 ZERO-PII & AGENT-READY",
    title: "Built for Data Unions & AI Buyers",
    body: "No personal profiles on-chain. Opt-in viewers monetize cohort signals via Merkle revenue share claims, while autonomous AI buying agents get a clean OpenAPI 3 surface backed by math receipts.",
    href: "/use-cases",
    cta: "Explore Use Cases",
  },
];

const USE_CASE_PREVIEWS = [
  {
    tag: "📰 Publishers & News",
    title: "Monetize Every 20 Headlines Without 40% Ad-Tech Fees",
    metric: "1-Line Script · Custom W×H",
    desc: "Drop Panorama into any media site, newsletter, or Next.js app. Control floor CPM, frame style (clean or film reel), and pause/resume live from your dashboard.",
    href: "/use-cases#publishers",
  },
  {
    tag: "🛍️ Ecommerce & Brands",
    title: "Buy Verified Reach + Commission UGC Video Ads",
    metric: "Pay for Real Views · Creator RFV",
    desc: "Launch display campaigns directly on high-intent publisher slots or post a Request-for-Video brief to source authentic creator ads with transparent CTR tracking.",
    href: "/use-cases#advertisers",
  },
  {
    tag: "🎬 UGC Creators",
    title: "Upfront Bounties + BYO AI Image & Video Studio",
    metric: "SOL / USDC · 9 Gen-AI Providers",
    desc: "Pitch open brand RFVs, connect your own AI image & video models (OpenAI, Veo, fal.ai, Runway, Kling, Luma) inside your creator studio, and earn upfront bounties plus ongoing Solana splits.",
    href: "/for-creators",
  },
  {
    tag: "🤖 Agentic Ad Commerce",
    title: "BYO AI Agents, MCP Server & x402 USDC Settlement",
    metric: "MCP · A2A · HTTP 402 · Zero PII",
    desc: "Connect built-in Quant or your own Claude/GPT/Gemini/Grok agents under strict spend mandates, serve zero-PII native ads inside AI apps, and settle verified impressions via x402 Solana USDC.",
    href: "/agentic-ad-commerce",
  },
];

const COMPARISON_ROWS = [
  {
    feature: "Ad-Tech Middleman Tax",
    legacy: "30% – 50% lost across DSPs/SSPs",
    basicCrypto: "15% – 25% opaque network spread",
    panorama: "Direct settlement · 95–97% to publishers & creators",
  },
  {
    feature: "Impression Verification",
    legacy: "Self-reported black-box spreadsheets",
    basicCrypto: "Basic pixel ping (easily spoofed)",
    panorama: "Viewability gate + RISC Zero zkVM Proof-of-Impression",
  },
  {
    feature: "Payout Speed & Disputes",
    legacy: "Net-30 to Net-90 + retroactive clawbacks",
    basicCrypto: "Manual weekly/monthly batch payouts",
    panorama: "Sub-second Solana finality + O(1) self-claim vaults",
  },
  {
    feature: "Multi-Party Revenue Splits",
    legacy: "Not supported (manual invoicing)",
    basicCrypto: "Off-chain spreadsheets",
    panorama: "7 on-chain Anchor splitter engines (SOL / USDC)",
  },
  {
    feature: "User Privacy & PII",
    legacy: "Invasive cross-site cookies & tracking",
    basicCrypto: "Wallet fingerprinting / tracking pixels",
    panorama: "Zero PII on-chain · Opt-in Zero-PII Data Unions",
  },
  {
    feature: "Publisher Controls & UX",
    legacy: "Heavy ad scripts that tank Core Web Vitals",
    basicCrypto: "Fixed banner sizes only",
    panorama: "Zero-dependency embed, custom W×H, live pause & film-reel toggle",
  },
];

export default function HomePage() {
  return (
    <div>
      {/* HERO SECTION */}
      <section className="v2-hero-section">
        <div className="v2-container">
          <div className="v2-hero-grid">
            <div className="v2-hero-copy">
              <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
                <span className="v2-pill v2-pill--emerald">
                  <span className="v2-live-dot" />
                  ⚡ Live on Solana Mainnet-Beta
                </span>
                <span className="v2-pill">
                  <ShieldCheck className="w-3 h-3 text-violet-300" />
                  ✅ Post-Audit Verified · Dec 2026
                </span>
              </div>

              <h1 className="v2-display">
                Open Source Adtech{" "}
                <span className="v2-gradient-text">with RISC Zero and Solana</span>
              </h1>

              <p className="v2-hero-sub">
                Panorama replaces black-box ad-tech with an open protocol where every impression is
                cryptographically proven via <strong style={{ color: "#ffffff" }}>RISC Zero</strong> and settled
                transparently through <strong style={{ color: "#ffffff" }}>O(1) Solana split vaults</strong> — with
                zero personal data on-chain.
              </p>

              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, paddingTop: 2 }}>
                <Link href="/saas/advertiser?tab=bounties" className="v2-btn-emerald">
                  🎯 Start Your First Click Bounty
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link href="/docs" className="v2-btn-primary">
                  <Terminal className="w-3.5 h-3.5" />
                  📚 Read Developer Docs
                </Link>
                <Link href="/demo" className="v2-btn-secondary">
                  🧪 Test Your Ad Live
                  <ArrowUpRight className="w-3.5 h-3.5 text-emerald-300" />
                </Link>
              </div>

              <div className="v2-hero-checks">
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <Check className="w-3.5 h-3.5 text-emerald-400" /> 🔓 100% Permissionless
                </span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <Check className="w-3.5 h-3.5 text-emerald-400" /> ✉️ Email or Solana Wallet Login
                </span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <Check className="w-3.5 h-3.5 text-emerald-400" /> 🔒 Zero Cookies / Zero PII
                </span>
              </div>
            </div>

            <div>
              <HomeLiveMiniDemo compact />
            </div>
          </div>
        </div>
      </section>

      {/* PROMINENT CLICK BOUNTIES CTA STRIP */}
      <section id="click-bounties" style={{ paddingTop: 12, paddingBottom: 8 }}>
        <div className="v2-container">
          <div
            className="v2-card"
            style={{
              padding: "24px 26px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 18,
              borderColor: "rgba(52, 211, 153, 0.42)",
              background:
                "linear-gradient(135deg, rgba(16, 185, 129, 0.14), rgba(139, 92, 246, 0.14) 55%, rgba(15, 10, 42, 0.92))",
            }}
          >
            <div style={{ display: "grid", gap: 7, maxWidth: 690 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <span className="v2-pill v2-pill--emerald">🎯 NEW · Click Bounties</span>
                <span style={{ fontSize: 12, fontWeight: 700, color: "#a7f3d0" }}>
                  Zero-PII Anti-Bot Shield · 96.5% Creator/Agent Split · x402 &amp; MCP Ready
                </span>
              </div>
              <h2 style={{ margin: 0, fontSize: "clamp(1.25rem, 2.2vw, 1.65rem)", fontWeight: 800, color: "#ffffff", lineHeight: 1.2 }}>
                Set a Bounty for X Verified Clicks for Y USDC — Creators &amp; AI Agents Drive the Traffic Together
              </h2>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55, color: "#dcd4f4" }}>
                Any brand can post a fixed-price Click Bounty in 30 seconds (e.g. 500 verified clicks for $250 USDC).
                Creators, publishers, and autonomous AI agents claim tracked links solo or as a split-revenue team —
                bots &amp; duplicate clicks are blocked automatically, and payouts split on Solana.
              </p>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
              <Link href="/saas/advertiser?tab=bounties" className="v2-btn-emerald">
                🎯 Start Your First Click Bounty
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link href="/saas/creator?tab=bounties" className="v2-btn-secondary">
                🤝 Claim &amp; Earn Bounties
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* WHY PANORAMA — RIGHT UNDER THE HERO */}
      <section id="why-panorama" style={{ paddingTop: 28, paddingBottom: 28 }}>
        <div className="v2-container" style={{ display: "grid", gap: 24 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 16 }}>
            <div style={{ maxWidth: 760 }}>
              <div className="v2-eyebrow" style={{ color: "#c084fc" }}>💡 Why Panorama?</div>
              <h2 style={{ fontSize: "clamp(1.7rem, 3.2vw, 2.45rem)", fontWeight: 800, marginTop: 6, lineHeight: 1.15 }}>
                Why Panorama Exists — and Why It&apos;s{" "}
                <span className="v2-gradient-text">Way Better for Creators</span>
              </h2>
              <p style={{ margin: "12px 0 0", fontSize: 15.5, lineHeight: 1.65, color: "var(--v2-text-muted)" }}>
                Creators and independent publishers bring the audience, do the creative work, and build the trust — yet
                black box ad networks and shady data brokers keep nearly half the money, hide the real numbers, lock
                you into flat one-time brand deals, and can shut off your income overnight. <strong style={{ color: "#ffffff" }}>Panorama flips the script</strong>{" "}
                so you keep almost all of the ad money, earn ongoing royalties when your videos take off, and never need
                to understand crypto to get started (just sign in with your email).
              </p>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              <Link href="/for-creators" className="v2-btn-primary">
                🎬 See Why Creators Switch
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link href="/saas/signup" className="v2-btn-secondary">
                ✉️ Start Free With Email
              </Link>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 16 }}>
            {CREATOR_WHY_CARDS.map((card) => (
              <div
                key={card.title}
                className="v2-card v2-card--interactive"
                style={{ padding: 24, display: "grid", gap: 10, alignContent: "start" }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 11,
                      display: "grid",
                      placeItems: "center",
                      fontSize: 20,
                      background: "rgba(139,92,246,0.16)",
                      border: `1px solid ${card.accent}55`,
                      flexShrink: 0,
                    }}
                    aria-hidden="true"
                  >
                    {card.emoji}
                  </span>
                  <div className="v2-eyebrow" style={{ color: card.accent, margin: 0 }}>{card.eyebrow}</div>
                </div>
                <h3 style={{ fontSize: 18, fontWeight: 800, color: "#ffffff", margin: "4px 0 0" }}>{card.title}</h3>
                <p style={{ margin: 0, fontSize: 14, lineHeight: 1.62, color: "var(--v2-text-muted)" }}>{card.body}</p>
              </div>
            ))}
          </div>

          {/* PLAIN-ENGLISH BEFORE VS AFTER STRIP */}
          <div
            className="v2-card"
            style={{
              padding: 24,
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: 20,
              borderColor: "rgba(192, 132, 252, 0.3)",
              background: "linear-gradient(135deg, rgba(139, 92, 246, 0.1), rgba(16, 185, 129, 0.06))",
            }}
          >
            <div style={{ display: "grid", gap: 8, alignContent: "start" }}>
              <div className="v2-eyebrow" style={{ color: "#fda4af" }}>❌ The Old Creator Deal</div>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.65, color: "var(--v2-text-muted)" }}>
                Pitch brands in cold DMs, lose 30%–50% to platforms or agencies, take a flat fee once, wait 60–90 days
                for a wire, and watch your video get millions of views while you earn nothing extra — all while apps
                spy on your fans with creepy tracking cookies.
              </p>
            </div>
            <div style={{ display: "grid", gap: 8, alignContent: "start" }}>
              <div className="v2-eyebrow" style={{ color: "#6ee7b7" }}>✅ The Panorama Deal</div>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.65, color: "#e9e2ff" }}>
                Pick open paid brand briefs directly, get paid upfront on approval <em>plus</em> ongoing automatic
                payouts as real views roll in, split earnings automatically with editors or clippers, and respect your
                audience&apos;s privacy — all with simple email sign-in.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* LIVE MAINNET TELEMETRY & PROGRAM IDS */}
      <section style={{ paddingBlock: 16 }}>
        <div className="v2-container">
          <LiveProtocolMetricsBar />
        </div>
      </section>

      {/* DEVELOPER QUICKSTART CODE BOX (SWAPPED BELOW HERO) */}
      <section style={{ paddingTop: 28, paddingBottom: 16 }}>
        <div className="v2-container" style={{ display: "grid", gap: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12 }}>
            <div>
              <div className="v2-eyebrow" style={{ color: "#6ee7b7" }}>⚡ Drop-In Developer Quickstart</div>
              <h2 style={{ fontSize: "clamp(1.45rem, 2.5vw, 2rem)", fontWeight: 800, marginTop: 4 }}>
                Integrate With 1 Line of HTML, REST API, or Solana PDAs
              </h2>
            </div>
            <Link
              href="/docs"
              style={{ color: "#a78bfa", textDecoration: "none", fontSize: 13.5, fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 5 }}
            >
              Open Interactive API Playground <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <HeroCodePreview />
        </div>
      </section>

      {/* LIVE ECOSYSTEM PROOF STRIP */}
      <section style={{ paddingTop: 56, paddingBottom: 24 }}>
        <div className="v2-container">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 14, marginBottom: 22 }}>
            <div>
              <div className="v2-eyebrow">🌍 Production Ecosystem</div>
              <h2 style={{ fontSize: "clamp(1.6rem, 3vw, 2.3rem)", fontWeight: 800, marginTop: 6 }}>
                Powering Real Media, Video &amp; Social Apps Today
              </h2>
            </div>
            <Link
              href="/use-cases"
              style={{ color: "#a78bfa", textDecoration: "none", fontSize: 14, fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 5 }}
            >
              See all case studies <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: 14 }}>
            {ECOSYSTEM_APPS.map((app) => (
              <a
                key={app.name}
                href={app.href}
                target="_blank"
                rel="noopener noreferrer"
                className="v2-card v2-card--interactive"
                style={{ padding: 20, textDecoration: "none", display: "grid", gap: 10, alignContent: "start" }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                  <span className="v2-mono" style={{ fontSize: 11, color: "#6ee7b7", fontWeight: 600 }}>
                    {app.tag}
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-violet-300" />
                </div>
                <div>
                  <div style={{ fontSize: 16.5, fontWeight: 800, color: "#ffffff" }}>{app.name}</div>
                  <div style={{ fontSize: 12, color: "#a78bfa", marginTop: 2 }}>{app.role}</div>
                </div>
                <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55, color: "var(--v2-text-muted)" }}>
                  {app.desc}
                </p>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* CORE ARCHITECTURE BENTO GRID */}
      <section style={{ paddingTop: 64, paddingBottom: 24 }}>
        <div className="v2-container">
          <div style={{ maxWidth: 680, marginBottom: 28 }}>
            <div className="v2-eyebrow">🧱 Protocol Stack</div>
            <h2 style={{ fontSize: "clamp(1.75rem, 3.2vw, 2.5rem)", fontWeight: 800, marginTop: 6 }}>
              Everything Needed to Serve, Prove, and Settle Web3 Advertising
            </h2>
            <p style={{ margin: "10px 0 0", fontSize: 15.5, lineHeight: 1.6, color: "var(--v2-text-muted)" }}>
              From a single drop-in script tag on a publisher&apos;s site to RISC Zero zkVM verification and constant-time
              Solana split vaults — engineered as composable primitives.
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(270px, 1fr))", gap: 16 }}>
            {BENTO_PILLARS.map((p) => {
              const Icon = p.icon;
              return (
                <div key={p.title} className="v2-card v2-card--interactive" style={{ padding: 24, display: "grid", gap: 14, alignContent: "space-between" }}>
                  <div style={{ display: "grid", gap: 12 }}>
                    <div
                      style={{
                        width: 42,
                        height: 42,
                        borderRadius: 11,
                        display: "grid",
                        placeItems: "center",
                        background: "rgba(139,92,246,0.16)",
                        border: `1px solid ${p.accent}55`,
                        color: p.accent,
                      }}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="v2-eyebrow" style={{ color: p.accent }}>{p.eyebrow}</div>
                    <h3 style={{ fontSize: 19, fontWeight: 800, color: "#ffffff" }}>{p.title}</h3>
                    <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: "var(--v2-text-muted)" }}>{p.body}</p>
                  </div>
                  <Link
                    href={p.href}
                    style={{
                      color: p.accent,
                      textDecoration: "none",
                      fontSize: 13.5,
                      fontWeight: 700,
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 5,
                      paddingTop: 6,
                    }}
                  >
                    {p.cta} <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* INTERACTIVE 4-STAGE PROOF-OF-IMPRESSION PIPELINE */}
      <section style={{ paddingTop: 72, paddingBottom: 24 }}>
        <div className="v2-container">
          <div style={{ maxWidth: 700, marginBottom: 26 }}>
            <div className="v2-eyebrow" style={{ color: "#6ee7b7" }}>🔍 How Verification Works</div>
            <h2 style={{ fontSize: "clamp(1.75rem, 3.2vw, 2.5rem)", fontWeight: 800, marginTop: 6 }}>
              Inspect the Cryptographic Ad Delivery Pipeline
            </h2>
            <p style={{ margin: "10px 0 0", fontSize: 15, lineHeight: 1.6, color: "var(--v2-text-muted)" }}>
              Click any stage below to inspect the live wire format flowing between publisher browsers,
              <code className="v2-mono" style={{ color: "#e5dcff", marginInline: 5 }}>market-api</code>, RISC Zero, and Solana Mainnet.
            </p>
          </div>
          <InteractiveProofPipeline />
        </div>
      </section>

      {/* INTERACTIVE 7-ARCHETYPE SOLANA SPLITTER */}
      <section style={{ paddingTop: 72, paddingBottom: 24 }}>
        <div className="v2-container">
          <div style={{ maxWidth: 720, marginBottom: 26 }}>
            <div className="v2-eyebrow">💸 Programmable On-Chain Settlement</div>
            <h2 style={{ fontSize: "clamp(1.75rem, 3.2vw, 2.5rem)", fontWeight: 800, marginTop: 6 }}>
              7 Battle-Tested Solana Revenue Split Engines
            </h2>
            <p style={{ margin: "10px 0 0", fontSize: 15, lineHeight: 1.6, color: "var(--v2-text-muted)" }}>
              Most protocols stop at basic payouts. Panorama&apos;s audited{" "}
              <code className="v2-mono" style={{ color: "#6ee7b7" }}>panorama-splitter</code> Anchor program settles
              complex multi-party revenue graphs in constant O(1) compute.
            </p>
          </div>
          <InteractiveSplitterExplorer />
        </div>
      </section>

      {/* USE CASES PREVIEW */}
      <section style={{ paddingTop: 72, paddingBottom: 24 }}>
        <div className="v2-container">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 14, marginBottom: 26 }}>
            <div style={{ maxWidth: 660 }}>
              <div className="v2-eyebrow" style={{ color: "#fbbf24" }}>💡 Built for Real Revenue</div>
              <h2 style={{ fontSize: "clamp(1.75rem, 3.2vw, 2.5rem)", fontWeight: 800, marginTop: 6 }}>
                Use Cases Across Web2 &amp; Web3
              </h2>
            </div>
            <Link href="/use-cases" className="v2-btn-secondary" style={{ padding: "10px 16px", fontSize: 13.5 }}>
              Explore Full Use Cases <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(270px, 1fr))", gap: 16 }}>
            {USE_CASE_PREVIEWS.map((u) => (
              <Link
                key={u.title}
                href={u.href}
                className="v2-card v2-card--interactive"
                style={{ padding: 22, textDecoration: "none", display: "grid", gap: 12, alignContent: "space-between" }}
              >
                <div style={{ display: "grid", gap: 10 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <span className="v2-pill" style={{ padding: "3px 10px", fontSize: 11 }}>{u.tag}</span>
                    <span className="v2-mono" style={{ fontSize: 11, color: "#6ee7b7" }}>{u.metric}</span>
                  </div>
                  <h3 style={{ fontSize: 18, fontWeight: 800, lineHeight: 1.3 }}>{u.title}</h3>
                  <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6, color: "var(--v2-text-muted)" }}>{u.desc}</p>
                </div>
                <span style={{ color: "#a78bfa", fontSize: 13, fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 4 }}>
                  View architecture &amp; economics <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ANIMATED 3D STABLECOIN ARCHITECTURE VISUAL BREAK */}
      <section id="stablecoin-flow-visual" style={{ paddingTop: 64, paddingBottom: 16 }}>
        <div className="v2-container" style={{ display: "grid", gap: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12 }}>
            <div style={{ maxWidth: 680 }}>
              <div className="v2-eyebrow" style={{ color: "#c084fc" }}>✨ Visual Stablecoin Architecture</div>
              <h2 style={{ fontSize: "clamp(1.65rem, 3vw, 2.35rem)", fontWeight: 800, marginTop: 6 }}>
                Watch How Real USDC Flows Through Panorama
              </h2>
            </div>
            <Link href="/stablecoin-flows" className="v2-btn-secondary" style={{ padding: "9px 15px", fontSize: 13 }}>
              🎬 Full 6-Slide Animated Playbook <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div
            className="v2-card"
            style={{
              padding: 10,
              borderRadius: 22,
              borderColor: "rgba(167, 139, 250, 0.48)",
              background: "linear-gradient(155deg, rgba(36, 16, 94, 0.9), rgba(16, 8, 46, 0.96))",
              boxShadow: "0 20px 56px rgba(6, 2, 22, 0.55)",
            }}
          >
            <video
              autoPlay
              loop
              muted
              playsInline
              poster="/media/panorama-master-flow-poster.png"
              aria-label="Animated 3D diagram showing how USDC flows through Panorama Protocol across Publishers, UGC Creators, FTDP Data Unions, Click Bounties, Brands, and AI Agents"
              style={{
                width: "100%",
                height: "auto",
                borderRadius: 15,
                display: "block",
                background: "#16093b",
              }}
            >
              <source src="/media/panorama-master-flow.mp4" type="video/mp4" />
            </video>
          </div>
        </div>
      </section>

      {/* PROTOCOL COMPARISON MATRIX */}
      <section style={{ paddingTop: 72, paddingBottom: 24 }}>
        <div className="v2-container">
          <div style={{ maxWidth: 680, marginBottom: 24 }}>
            <div className="v2-eyebrow">🏆 Why Panorama Wins</div>
            <h2 style={{ fontSize: "clamp(1.75rem, 3.2vw, 2.4rem)", fontWeight: 800, marginTop: 6 }}>
              How Panorama Compares to Legacy Ad-Tech &amp; First-Gen Crypto Networks
            </h2>
          </div>

          <div className="v2-table-wrap">
            <table className="v2-table">
              <thead>
                <tr>
                  <th>Capability</th>
                  <th>🏢 Legacy Ad-Tech (DSPs / SSPs)</th>
                  <th>🪙 Basic Web3 Ad Networks</th>
                  <th style={{ color: "#6ee7b7" }}>⚡ Panorama Protocol (Solana)</th>
                </tr>
              </thead>
              <tbody>
                {COMPARISON_ROWS.map((r) => (
                  <tr key={r.feature}>
                    <td style={{ fontWeight: 700, color: "#ffffff" }}>{r.feature}</td>
                    <td style={{ color: "#a69bbd" }}>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                        <X className="w-3.5 h-3.5 text-rose-400 shrink-0" /> {r.legacy}
                      </span>
                    </td>
                    <td style={{ color: "#b8aed0" }}>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                        <Minus className="w-3.5 h-3.5 text-amber-300 shrink-0" /> {r.basicCrypto}
                      </span>
                    </td>
                    <td style={{ color: "#a7f3d0", fontWeight: 600 }}>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                        <Check className="w-4 h-4 text-emerald-400 shrink-0" /> {r.panorama}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* PILOT & ENTERPRISE INQUIRY (#pilot anchor referenced by Privacy Policy) */}
      <section id="pilot" style={{ paddingTop: 56, paddingBottom: 16 }}>
        <div className="v2-container">
          <PilotRequestCard />
        </div>
      </section>

      {/* SECURITY & AUDIT VERIFICATION + CLOSING CTA */}
      <section style={{ paddingTop: 56 }}>
        <div className="v2-container">
          <div
            className="v2-card"
            style={{
              padding: "40px 32px",
              background:
                "radial-gradient(ellipse 75% 90% at 50% 0%, rgba(124, 92, 255, 0.28), rgba(14, 7, 41, 0.92) 70%)",
              borderColor: "rgba(167, 139, 250, 0.35)",
              display: "grid",
              gap: 24,
              textAlign: "center",
              justifyItems: "center",
            }}
          >
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center" }}>
              <span className="v2-pill v2-pill--emerald">
                <Lock className="w-3.5 h-3.5" /> 🛡️ External Audit Remediated (Dec 2026)
              </span>
              <span className="v2-pill">
                <Cpu className="w-3.5 h-3.5" /> 🧪 70+ API Regression &amp; Security Tests
              </span>
              <span className="v2-pill v2-pill--amber">
                <Globe className="w-3.5 h-3.5" /> 🔓 Open-Source Anchor Programs
              </span>
            </div>

            <h2 style={{ fontSize: "clamp(1.9rem, 3.8vw, 3rem)", fontWeight: 800, maxWidth: 760, lineHeight: 1.1 }}>
              Ready to Deploy Proof of Impression on Your Website? 🚀
            </h2>

            <p style={{ margin: 0, maxWidth: 620, fontSize: 16, lineHeight: 1.6, color: "var(--v2-text-muted)" }}>
              Create a Publisher, Advertiser, or UGC Creator workspace in under 30 seconds — or dive straight into the
              interactive developer documentation and API playground.
            </p>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 12, justifyContent: "center" }}>
              <Link href="/saas/signup" className="v2-btn-emerald">
                <Sparkles className="w-4 h-4" />
                🚀 Start Today (Free)
              </Link>
              <Link href="/docs" className="v2-btn-primary">
                <Code2 className="w-4 h-4" />
                📚 Explore Developer Docs
              </Link>
              <Link href="/saas/creator" className="v2-btn-secondary">
                <Video className="w-4 h-4 text-violet-300" />
                🎬 Browse Creator RFVs
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
