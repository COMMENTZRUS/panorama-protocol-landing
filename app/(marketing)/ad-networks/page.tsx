import Link from "next/link";
import { ArrowRight, CheckCircle2, Globe, Layers, ShieldCheck, Sliders, Sparkles, Zap } from "lucide-react";
import { AdNetworkCalculator } from "./AdNetworkCalculator";
import { LiveNetworksPreview } from "./LiveNetworksPreview";

export const metadata = {
  title: "Build Your Own Ad Network in Minutes with Panorama — Panorama Protocol",
  description:
    "Launch and customize your own branded, bot-free ad network in minutes. Set your custom fee on top of Panorama's 3.5% flat base, prevent empty slots with Panorama Open Backfill, and settle automatic 3-way USDC splits.",
};

const LAUNCH_STEPS = [
  {
    step: "Step 1 · 60 sec",
    title: "Name Your Network & Set Your Fee",
    body: "Open Ad Network Studio, pick your brand name, URL slug (/join/your-network), accent color, and drag the fee slider (0%–25%) on top of Panorama's flat 3.5% protocol base.",
    accent: "#c4b5fd",
  },
  {
    step: "Step 2 · 1 click",
    title: "Turn On Panorama Open Backfill",
    body: "Avoid the classic day-one empty-network problem. Your direct sponsors always fill first at your custom fee — and unsold slots auto-fill from Panorama's shared open network.",
    accent: "#6ee7b7",
  },
  {
    step: "Step 3 · Share 1 Link",
    title: "Invite Publishers & Brands",
    body: "Send your branded /join/your-network link. Sites see the exact 3-way payout split upfront, enter your moderation queue, and drop a single white-label embed tag on their site.",
    accent: "#60a5fa",
  },
  {
    step: "Step 4 · Automatic",
    title: "Earn Automatic 3-Way USDC Splits",
    body: "Every verified human impression and click settles automatically across Publisher, Your Operator Wallet, and Panorama's 3.5% base — no spreadsheets, no net-60 chasing, no bots.",
    accent: "#fbbf24",
  },
];

const FAQS = [
  {
    q: "What if I don't have advertisers lined up on day one?",
    a: "Keep Panorama Open Backfill enabled. Whenever your direct campaigns don't fill a slot, Panorama automatically serves verified open-network ads so your publishers earn from impression #1 — and you can even keep a 0%–3% syndication cut on backfill fills.",
  },
  {
    q: "How does the 3-way fee split work?",
    a: "Panorama charges a flat 3.5% protocol fee on settled spend. You choose your own operator fee on top (0%–25% cap). For example, at a 10% operator fee, publishers keep 86.5%, you earn 10%, and Panorama takes 3.5% — all disclosed upfront on your /join page.",
  },
  {
    q: "Can I still just use Panorama's flagship ad network directly?",
    a: "Yes — Panorama Open Network remains live at 96.5% direct to publishers / 3.5% flat protocol fee. Custom Ad Networks are a hybrid expansion on top of the exact same open rails.",
  },
  {
    q: "How do I stop spam sites or shady ads from joining my network?",
    a: "Set your network to Manual Approval mode and add blocked domains in Ad Network Studio. New publisher placements stay paused until you click Approve, while Panorama enforces zero-PII and bot-blocking RISC Zero proofs across every slot.",
  },
  {
    q: "What do publishers have to install?",
    a: "One lightweight HTML script tag with your network ID (data-network=\"net_...\"). Zero cookies, zero CAPTCHAs, zero biometric scans, and optional FTDP zero-PII Data Union earnings built right in.",
  },
];

export default function AdNetworksPage() {
  return (
    <div className="v2-container" style={{ paddingTop: 40, paddingBottom: 72, display: "grid", gap: 44 }}>
      {/* Hero */}
      <section style={{ display: "grid", gap: 16, maxWidth: 880 }}>
        <div className="v2-eyebrow" style={{ color: "#6ee7b7" }}>
          Ad-Network-as-a-Service · Hybrid Open + Custom Model
        </div>
        <h1 style={{ margin: 0, fontSize: "clamp(32px, 5vw, 52px)", lineHeight: 1.08, color: "#ffffff" }}>
          Build Your Own Ad Network{" "}
          <span style={{ color: "#c4b5fd" }}>in Minutes</span> with Panorama
        </h1>
        <p style={{ margin: 0, fontSize: 16.5, lineHeight: 1.62, color: "#dfd7f7" }}>
          Already have an audience, publisher roster, newsletter collective, agency client list, or niche community?
          Launch your own branded, bot-free ad network on Panorama&apos;s rails in under 5 minutes. Set your custom
          operator fee on top of our flat <strong style={{ color: "#6ee7b7" }}>3.5% base</strong>, keep slots full with{" "}
          <strong style={{ color: "#ffffff" }}>Panorama Open Backfill</strong>, and collect automatic 3-way USDC payouts
          without building a single ad server.
        </p>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", paddingTop: 4 }}>
          <Link href="/saas/network" className="v2-btn-primary">
            <Sparkles className="w-4 h-4" aria-hidden="true" /> Launch Your Ad Network Free{" "}
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
          <Link href="/join/panorama-open" className="v2-btn-secondary">
            See a Live Branded /join Page
          </Link>
          <Link href="/ad-network" className="v2-btn-secondary">
            Flagship Panorama Network (96.5%)
          </Link>
        </div>
      </section>

      {/* 4-Step 5-Minute Walkthrough */}
      <section style={{ display: "grid", gap: 18 }}>
        <div>
          <div className="v2-eyebrow" style={{ color: "#a78bfa" }}>
            Zero to Live in 5 Minutes
          </div>
          <h2 style={{ margin: "4px 0 0", fontSize: 26, color: "#ffffff" }}>How It Works in 4 Simple Steps</h2>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 16 }}>
          {LAUNCH_STEPS.map((s) => (
            <div
              key={s.step}
              className="v2-card"
              style={{ padding: 22, borderColor: `${s.accent}44`, display: "grid", gap: 10, alignContent: "start" }}
            >
              <span
                style={{
                  fontSize: 11.5,
                  fontWeight: 800,
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                  color: s.accent,
                }}
              >
                {s.step}
              </span>
              <h3 style={{ margin: 0, fontSize: 17.5, color: "#ffffff" }}>{s.title}</h3>
              <p style={{ margin: 0, fontSize: 13.5, color: "#d8ccec", lineHeight: 1.55 }}>{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive Calculator */}
      <AdNetworkCalculator />

      {/* Live Public Networks Directory */}
      <LiveNetworksPreview />

      {/* Plain-English Comparison Table */}
      <section className="v2-card" style={{ padding: "26px 28px", display: "grid", gap: 16, overflowX: "auto" }}>
        <div>
          <div className="v2-eyebrow" style={{ color: "#6ee7b7" }}>
            Why Build on Panorama
          </div>
          <h2 style={{ margin: "4px 0 0", fontSize: 24, color: "#ffffff" }}>
            Building From Scratch vs. Legacy Ad Servers vs. Panorama
          </h2>
        </div>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
          <caption className="sr-only">
            Comparison of building a custom ad network from scratch versus legacy ad servers versus Panorama Protocol
          </caption>
          <thead>
            <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.14)", color: "#c4b5fd", textAlign: "left" }}>
              <th scope="col" style={{ padding: "10px 12px" }}>Capability</th>
              <th scope="col" style={{ padding: "10px 12px" }}>Build From Scratch</th>
              <th scope="col" style={{ padding: "10px 12px" }}>Legacy Ad Server</th>
              <th scope="col" style={{ padding: "10px 12px", color: "#6ee7b7" }}>Panorama Ad Network Rails</th>
            </tr>
          </thead>
          <tbody>
            {[
              ["Time to launch", "6–12 months + eng team", "Weeks + enterprise contract", "Under 5 minutes (self-serve)"],
              ["Upfront cost", "$150k+ engineering & infra", "$2k–$10k/mo SaaS minimums", "$0 upfront · 3.5% only on settled spend"],
              ["Day-1 empty slots", "Blank slots until you sell", "Manual waterfall setup", "1-click Panorama Open Backfill"],
              ["Publisher & operator payouts", "Manual invoicing & net-60", "Separate billing system", "Automatic 3-way Solana USDC splits"],
              ["Bot & click-fraud proof", "Custom heuristics (unverifiable)", "Opaque third-party fees", "Built-in RISC Zero zero-biometric proofs"],
              ["Privacy & compliance", "Cookie banners & legal risk", "Third-party tracking pixels", "Zero PII · FTDP v3.6.0 & Arweave receipts"],
            ].map(([cap, scratch, legacy, pan]) => (
              <tr key={cap} style={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
                <td style={{ padding: "11px 12px", fontWeight: 700, color: "#ffffff" }}>{cap}</td>
                <td style={{ padding: "11px 12px", color: "#b9add4" }}>{scratch}</td>
                <td style={{ padding: "11px 12px", color: "#b9add4" }}>{legacy}</td>
                <td style={{ padding: "11px 12px", color: "#6ee7b7", fontWeight: 700 }}>{pan}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* 4 Core Pillars */}
      <section style={{ display: "grid", gap: 18 }}>
        <h2 style={{ margin: 0, fontSize: 26, color: "#ffffff" }}>Everything Built In — Zero Ad-Tech Plumbing to Maintain</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: 16 }}>
          {[
            {
              icon: Sliders,
              color: "#c4b5fd",
              title: "Your Brand & Custom Fee",
              body: "Set your network name, accent color, custom domain, moderation policy, and operator fee (0%–25%). Every split is disclosed transparently before publishers join.",
            },
            {
              icon: Zap,
              color: "#6ee7b7",
              title: "Automatic 3-Way USDC Splits",
              body: "Panorama's O(1) Solana splitter divides every verified impression batch atomically across Publisher, Your Operator Wallet, and Panorama's 3.5% base.",
            },
            {
              icon: Layers,
              color: "#60a5fa",
              title: "Hybrid Private + Open Backfill",
              body: "Sell direct exclusive deals at your custom fee, and toggle Panorama Open Backfill so unsold slots auto-fill from our shared demand pool.",
            },
            {
              icon: ShieldCheck,
              color: "#fbbf24",
              title: "Institutional Anti-Fraud & Privacy",
              body: "Even a 10-site niche network inherits RISC Zero bot-free human proofs, FTDP v3.6.0 zero-PII compliance, and permanent daily Arweave + Solscan receipts.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="v2-card" style={{ padding: 22, display: "grid", gap: 10, alignContent: "start" }}>
                <Icon className="w-5 h-5" style={{ color: item.color }} aria-hidden="true" />
                <h3 style={{ margin: 0, fontSize: 17, color: "#ffffff" }}>{item.title}</h3>
                <p style={{ margin: 0, fontSize: 13.5, color: "#d8ccec", lineHeight: 1.55 }}>{item.body}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Who runs custom networks */}
      <section className="v2-card" style={{ padding: "26px 28px", display: "grid", gap: 16 }}>
        <h2 style={{ margin: 0, fontSize: 22, color: "#ffffff", display: "flex", alignItems: "center", gap: 8 }}>
          <Globe className="w-5 h-5 text-emerald-300" aria-hidden="true" /> Who Launches Ad Networks on Panorama?
        </h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
          {[
            {
              title: "Media & Newsletter Collectives",
              desc: "Pool 20–200 independent newsrooms or Substacks into one unified sponsor buy with instant USDC rev-share.",
            },
            {
              title: "Digital & Creator Agencies",
              desc: "White-label Panorama's Ads Manager for brand clients and collect a transparent 10%–15% management fee on-chain.",
            },
            {
              title: "Crypto, Gaming & AI Ecosystems",
              desc: "Monetize apps, explorers, and community directories with zero third-party cookies and verifiable human clicks.",
            },
            {
              title: "Podcast & Video Networks",
              desc: "Bundle creator video briefs, prerolls, and multi-touch attribution splits across an entire creator roster.",
            },
          ].map((u) => (
            <div
              key={u.title}
              style={{
                padding: 16,
                borderRadius: 12,
                background: "rgba(9, 4, 28, 0.72)",
                border: "1px solid rgba(255,255,255,0.09)",
                display: "grid",
                gap: 6,
              }}
            >
              <strong style={{ color: "#ffffff", fontSize: 15 }}>{u.title}</strong>
              <span style={{ color: "#d8ccec", fontSize: 13, lineHeight: 1.5 }}>{u.desc}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Plain-English FAQ */}
      <section style={{ display: "grid", gap: 16 }}>
        <h2 style={{ margin: 0, fontSize: 24, color: "#ffffff" }}>Frequently Asked Questions</h2>
        <div style={{ display: "grid", gap: 12 }}>
          {FAQS.map((f) => (
            <div key={f.q} className="v2-card" style={{ padding: "18px 22px", display: "grid", gap: 6 }}>
              <h3 style={{ margin: 0, fontSize: 16, color: "#ffffff", display: "flex", alignItems: "center", gap: 8 }}>
                <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" aria-hidden="true" />
                {f.q}
              </h3>
              <p style={{ margin: 0, fontSize: 13.5, color: "#d8ccec", lineHeight: 1.55 }}>{f.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom CTA */}
      <section
        className="v2-card"
        style={{
          padding: "28px 30px",
          borderColor: "rgba(110, 231, 183, 0.42)",
          background: "linear-gradient(135deg, rgba(16, 185, 129, 0.14), rgba(139, 92, 246, 0.2))",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
        }}
      >
        <div style={{ display: "grid", gap: 4, maxWidth: 640 }}>
          <h2 style={{ margin: 0, fontSize: 22, color: "#ffffff" }}>
            Ready to launch your own verified ad network?
          </h2>
          <p style={{ margin: 0, fontSize: 14, color: "#e2daf6" }}>
            Zero upfront cost. Set your fee slider, grab your branded invite page, and start routing verified USDC splits
            in minutes.
          </p>
        </div>
        <Link href="/saas/network" className="v2-btn-primary">
          <Sparkles className="w-4 h-4" aria-hidden="true" /> Launch in Ad Network Studio{" "}
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </section>
    </div>
  );
}
