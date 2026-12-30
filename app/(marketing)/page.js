import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Code2,
  Cpu,
  Globe,
  Lock,
  Minus,
  ShieldCheck,
  Sparkles,
  Store,
  Terminal,
  X,
} from "lucide-react";
import { LiveProtocolMetricsBar } from "@/components/v2/V2Interactive";
import {
  HomeFeatureSuite,
  HomeHowItWorksTabs,
  HomeRoleShowcase,
} from "@/components/v2/HomeFeatureSuite";
import { PilotRequestCard } from "@/components/marketing/HomeInteractiveWidgets";

const HomeLiveMiniDemo = dynamic(
  () => import("@/components/marketing/HomeInteractiveWidgets").then((m) => m.HomeLiveMiniDemo),
  { ssr: false }
);

const ECOSYSTEM_APPS = [
  {
    name: "TopNews.network",
    role: "Live News Publisher",
    desc: "Horizontal film-reel ad strips across news categories with live viewability checks and click tracking.",
    href: "https://topnews.network",
    tag: "Display · Film Reel",
  },
  {
    name: "Streamy.rocks",
    role: "Video & Remix Network",
    desc: "Creator video playback with verified watch-time milestones (25%–100%) and automatic remix splits.",
    href: "https://streamy.rocks",
    tag: "Video · Watch Proof",
  },
  {
    name: "RateMy.video",
    role: "UGC Video Showcase",
    desc: "Community-rated creator videos powering Paid Video Briefs and Click Bounty submissions.",
    href: "https://ratemy.video",
    tag: "UGC · Video Briefs",
  },
  {
    name: "CommentProtocol.com",
    role: "Curation & Threads",
    desc: "Open discussion widgets powering human-verified Comment Thread revenue split pools.",
    href: "https://commentprotocol.com",
    tag: "Social · Co-Op",
  },
];

const COMPARISON_ROWS = [
  {
    feature: "Middleman Fee",
    legacy: "30%–50% lost to middlemen",
    basicCrypto: "15%–25% opaque spread",
    panorama: "3.5% flat fee · 96.5% direct payout (10% on-chain hard cap)",
  },
  {
    feature: "Verification",
    legacy: "Self-reported black-box logs",
    basicCrypto: "Basic spoofable pixel ping",
    panorama: "6 RISC Zero 3.1 circuits + Arweave & Solana daily receipts",
  },
  {
    feature: "Payout Speed",
    legacy: "Net-30 to Net-90 + clawbacks",
    basicCrypto: "Manual weekly/monthly batches",
    panorama: "Instant Solana payouts (~0.4s), withdraw anytime",
  },
  {
    feature: "Revenue Splits",
    legacy: "Manual invoicing only",
    basicCrypto: "Off-chain spreadsheets",
    panorama: "7+ automatic multi-party split templates (USDC / SOL)",
  },
  {
    feature: "Privacy & Data",
    legacy: "Cross-site cookies & tracking",
    basicCrypto: "Wallet fingerprinting / pixels",
    panorama: "0 PII, 0 biometrics · Verified Permission manifest, GDPR/CCPA/TCPA & 4 FTDP Data Unions",
  },
  {
    feature: "Integration",
    legacy: "Heavy scripts that slow pages",
    basicCrypto: "Fixed banner sizes only",
    panorama: "1-snippet embed, custom W×H, live pause & FTDP opt-in",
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
                  Live on Solana Mainnet-Beta
                </span>
                <span className="v2-pill">
                  <ShieldCheck className="w-3 h-3 text-violet-300" aria-hidden="true" />
                  Internal Security Hardened · Dec 2026
                </span>
              </div>

              <h1 className="v2-display">
                Open Source Adtech{" "}
                <span className="v2-gradient-text">with RISC Zero and Solana</span>
              </h1>

              <p className="v2-hero-sub">
                Panorama replaces black-box ad networks with an open protocol where every ad view is verified with{" "}
                <strong style={{ color: "#ffffff" }}>RISC Zero</strong> and paid out automatically on{" "}
                <strong style={{ color: "#ffffff" }}>Solana (96.5% direct, 3.5% flat fee)</strong> — with zero cookies
                or personal data collected.
              </p>

              <div className="v2-hero-cta-row">
                <Link href="/saas/advertiser?tab=bounties" className="v2-btn-emerald">
                  Start Your First Click Bounty
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
                <Link href="/docs" className="v2-btn-primary">
                  <Terminal className="w-3.5 h-3.5" aria-hidden="true" />
                  Read Developer Docs
                </Link>
                <Link href="/demo" className="v2-btn-secondary">
                  Test Your Ad Live
                  <ArrowUpRight className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
                </Link>
              </div>

              <div className="v2-hero-checks">
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" /> 100% Permissionless
                </span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" /> Email or Solana Wallet Login
                </span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" /> Zero Cookies / Zero PII
                </span>
              </div>
            </div>

            <div>
              <HomeLiveMiniDemo compact />
            </div>
          </div>
        </div>
      </section>

      {/* LIVE MAINNET TELEMETRY & PROGRAM IDS */}
      <section style={{ paddingTop: 12, paddingBottom: 8 }}>
        <div className="v2-container">
          <LiveProtocolMetricsBar />
        </div>
      </section>

      {/* INTERACTIVE 6-PILLAR FEATURE SUITE */}
      <HomeFeatureSuite />

      {/* PROTOCOL COMPARISON MATRIX */}
      <section id="comparison" style={{ paddingTop: 64, paddingBottom: 16 }}>
        <div className="v2-container" style={{ display: "grid", gap: 20 }}>
          <div style={{ maxWidth: 680 }}>
            <div className="v2-eyebrow">Protocol Comparison</div>
            <h2 style={{ margin: "6px 0 0", fontSize: "clamp(1.6rem, 3vw, 2.25rem)", fontWeight: 800 }}>
              How Panorama Compares to Legacy Ad-Tech &amp; Basic Web3 Networks
            </h2>
          </div>

          <div className="v2-table-wrap v2-compare-desktop">
            <table className="v2-table">
              <caption className="sr-only">
                Comparison of Panorama Protocol on Solana against legacy Web2 ad-tech networks and basic Web3 ad networks across fees, verification, payout speed, revenue splits, privacy, and integration.
              </caption>
              <thead>
                <tr>
                  <th scope="col">Capability</th>
                  <th scope="col">Legacy Ad-Tech (DSPs / SSPs)</th>
                  <th scope="col">Basic Web3 Ad Networks</th>
                  <th scope="col" style={{ color: "#6ee7b7" }}>Panorama Protocol (Solana)</th>
                </tr>
              </thead>
              <tbody>
                {COMPARISON_ROWS.map((r) => (
                  <tr key={r.feature}>
                    <td style={{ fontWeight: 700, color: "#ffffff" }}>{r.feature}</td>
                    <td style={{ color: "#a69bbd" }}>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                        <X className="w-3.5 h-3.5 text-rose-400 shrink-0" aria-hidden="true" /> {r.legacy}
                      </span>
                    </td>
                    <td style={{ color: "#b8aed0" }}>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                        <Minus className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" /> {r.basicCrypto}
                      </span>
                    </td>
                    <td style={{ color: "#a7f3d0", fontWeight: 600 }}>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                        <Check className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" /> {r.panorama}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="v2-compare-mobile" aria-label="Protocol comparison cards">
            {COMPARISON_ROWS.map((r) => (
              <article key={r.feature} className="v2-card" style={{ padding: 16, display: "grid", gap: 10 }}>
                <div style={{ fontSize: 14, fontWeight: 800, color: "#ffffff" }}>{r.feature}</div>
                <div
                  style={{
                    borderRadius: 10,
                    padding: "9px 11px",
                    border: "1px solid rgba(52, 211, 153, 0.35)",
                    background: "rgba(16, 185, 129, 0.12)",
                    display: "grid",
                    gap: 3,
                  }}
                >
                  <span className="v2-mono" style={{ fontSize: 10, fontWeight: 700, color: "#6ee7b7", textTransform: "uppercase" }}>
                    Panorama Protocol (Solana)
                  </span>
                  <span style={{ display: "inline-flex", alignItems: "flex-start", gap: 6, fontSize: 13, fontWeight: 600, color: "#a7f3d0" }}>
                    <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" /> {r.panorama}
                  </span>
                </div>
                <div style={{ display: "grid", gap: 6, fontSize: 12.5 }}>
                  <div style={{ color: "#a69bbd", display: "flex", alignItems: "flex-start", gap: 6 }}>
                    <X className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
                    <span><strong style={{ color: "#c9bce9" }}>Legacy Ad-Tech:</strong> {r.legacy}</span>
                  </div>
                  <div style={{ color: "#b8aed0", display: "flex", alignItems: "flex-start", gap: 6 }}>
                    <Minus className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
                    <span><strong style={{ color: "#c9bce9" }}>Basic Web3:</strong> {r.basicCrypto}</span>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.55, color: "var(--v2-text-dim)" }}>
            Governance disclosure: Live Mainnet-Beta currently charges a <strong style={{ color: "#dcd4f4" }}>3.5% flat protocol fee</strong>{" "}
            (96.5% direct payout), subject to an on-chain hard cap of <strong style={{ color: "#dcd4f4" }}>10% (1,000 bps)</strong>{" "}
            and admin pause/key-rotation controls operated by Unstoppable Code LLC ahead of our Phase 4 Squads v4 multisig handover.{" "}
            See <Link href="/terms#settlement" style={{ color: "#a78bfa" }}>Terms §5</Link> and{" "}
            <Link href="/roadmap" style={{ color: "#a78bfa" }}>Roadmap</Link>.
          </p>
        </div>
      </section>

      {/* BUILT FOR EVERY ROLE (WITH ANIMATED CREATOR DEAL COMPARISON) */}
      <HomeRoleShowcase />

      {/* HOW IT WORKS: VISUAL FLOW · PROOF PIPELINE · QUICKSTART CODE */}
      <HomeHowItWorksTabs />

      {/* EARLY MAINNET ECOSYSTEM */}
      <section id="ecosystem" style={{ paddingTop: 56, paddingBottom: 16 }}>
        <div className="v2-container" style={{ display: "grid", gap: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 14 }}>
            <div>
              <div className="v2-eyebrow">Early Mainnet Ecosystem</div>
              <h2 style={{ margin: "6px 0 0", fontSize: "clamp(1.6rem, 3vw, 2.25rem)", fontWeight: 800 }}>
                First-Party Pilot Integrations &amp; Open Test Surfaces
              </h2>
            </div>
            <Link
              href="/use-cases"
              style={{ color: "#a78bfa", textDecoration: "none", fontSize: 13.5, fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 5 }}
            >
              See integration blueprints <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))", gap: 14 }}>
            {ECOSYSTEM_APPS.map((app) => (
              <a
                key={app.name}
                href={app.href}
                target="_blank"
                rel="noopener noreferrer"
                className="v2-card v2-card--interactive"
                style={{ padding: 20, textDecoration: "none", display: "grid", gap: 9, alignContent: "start" }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                  <span className="v2-mono" style={{ fontSize: 11, color: "#6ee7b7", fontWeight: 600 }}>
                    {app.tag}
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-violet-300" />
                </div>
                <div>
                  <div style={{ fontSize: 16, fontWeight: 800, color: "#ffffff" }}>{app.name}</div>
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

      {/* PILOT & ENTERPRISE INQUIRY (#pilot anchor referenced by Privacy Policy) */}
      <section id="pilot" style={{ paddingTop: 64, paddingBottom: 16 }}>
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
              gap: 22,
              textAlign: "center",
              justifyItems: "center",
            }}
          >
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center" }}>
              <span className="v2-pill v2-pill--emerald">
                <Lock className="w-3.5 h-3.5" aria-hidden="true" /> 42/42 Internal Security Findings Fixed (Dec 2026)
              </span>
              <span className="v2-pill">
                <Cpu className="w-3.5 h-3.5" aria-hidden="true" /> 270+ Automated Security &amp; Regression Tests
              </span>
              <span className="v2-pill v2-pill--amber">
                <Globe className="w-3.5 h-3.5" aria-hidden="true" /> Phase 4 Next: Independent Audit &amp; Squads v4 Multisig
              </span>
            </div>

            <h2 style={{ margin: 0, fontSize: "clamp(1.85rem, 3.6vw, 2.85rem)", fontWeight: 800, maxWidth: 740, lineHeight: 1.12 }}>
              Ready to Deploy Proof of Impression?
            </h2>

            <p style={{ margin: 0, maxWidth: 600, fontSize: 15.5, lineHeight: 1.6, color: "var(--v2-text-muted)" }}>
              Open your Publisher, Advertiser, or Creator Studio in under 30 seconds with just an email or Solana
              wallet — or jump straight into developer docs and the live marketplace.
            </p>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 12, justifyContent: "center" }}>
              <Link href="/saas/signup" className="v2-btn-emerald">
                <Sparkles className="w-4 h-4" />
                Start Today (Free)
              </Link>
              <Link href="/docs" className="v2-btn-primary">
                <Code2 className="w-4 h-4" />
                Explore Developer Docs
              </Link>
              <Link href="/marketplace" className="v2-btn-secondary">
                <Store className="w-4 h-4 text-violet-300" />
                Browse Live Marketplace
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
