import Link from "next/link";
import { PanoramaAgentSponsor } from "@/components/v2/PanoramaAgentSponsor";
import {
  ArrowUpRight,
  Bot,
  Cpu,
  ExternalLink,
  KeyRound,
  Layers,
  ShieldCheck,
  Sparkles,
  Terminal,
  Video,
  Zap,
} from "lucide-react";

export const metadata = {
  title: "Agentic Ad Commerce — Panorama Protocol",
  description:
    "How Panorama Protocol powers the agentic ad economy: BYO LLM campaign optimizers, UGC AI image & video model studios, official MCP server, native zero-PII agent ads, and x402 Solana USDC settlement.",
};

const STATS = [
  {
    label: "🤖 Optimizer + Gen AI",
    value: "7 LLMs · 9 Media",
    sub: "Built-in Quant + Claude, GPT, Gemini, Grok, Flux, Kling, Veo, Runway, Sora",
  },
  {
    label: "🔌 Agent Protocols",
    value: "MCP · A2A · llms.txt",
    sub: "Auto-discoverable via /.well-known/agent.json",
  },
  {
    label: "⚡ Machine Payments",
    value: "x402 Solana USDC",
    sub: "HTTP 402 micro-buying & delegated on-chain escrows",
  },
  {
    label: "🛡️ Telemetry Integrity",
    value: "RISC Zero Verified",
    sub: "Agents optimize strictly on proven human impressions",
  },
];

const PILLARS = [
  {
    eyebrow: "🛡️ VERIFIED-ONLY TELEMETRY",
    title: "Stop AI Agents From Optimizing Toward Bot Farms",
    body: "Autonomous media buyers optimize fast — which is disastrous on legacy ad networks full of hidden iframes and click fraud. Panorama feeds agents strictly RISC Zero Proof-of-Impression verified data so every bid adjustment chases real human attention.",
    accent: "#34d399",
  },
  {
    eyebrow: "🔒 HARD PROTOCOL MANDATE GUARDRAILS",
    title: "Autonomous Speed With Strict Human-Enforced Caps",
    body: "Every connected agent runs inside server-enforced mandates: max CPM ceiling, max bid delta per run, daily spend cap, Co-Pilot approval queue vs. Autopilot mode, full 1-click Rollback, and an instant Kill-Switch.",
    accent: "#a78bfa",
  },
  {
    eyebrow: "💬 NATIVE AGENT-SURFACE ADS (ZERO PII)",
    title: "Monetize AI Assistants, Chatbots & MCP Tools",
    body: "AI apps and search agents can call GET /v1/agent-ads/decision with a topic string — zero user cookies, zero chat-history profiling — and render clean, disclosed sponsored cards backed by signed JWT receipts and RISC Zero proofs.",
    accent: "#60a5fa",
  },
  {
    eyebrow: "⚡ HTTP 402 (x402) & DELEGATED ESCROWS",
    title: "Frictionless Machine-to-Machine Solana USDC Settlement",
    body: "External agents can buy verified impression bundles or fund UGC Creator RFV bounties programmatically via standard HTTP 402 Payment Required Solana USDC flows — plus on-chain delegated AgentBudgetEscrow PDAs with per-call and 24h caps.",
    accent: "#fbbf24",
  },
];

const ROLE_WORKFLOWS = [
  {
    badge: "📣 Advertisers",
    accent: "#60a5fa",
    title: "Autonomous Campaign Optimization & Auto-RFV Refresh",
    points: [
      "Start immediately with the free Built-In Panorama Quant Engine, or connect your own Anthropic Claude, OpenAI, Google Gemini, xAI Grok, OpenRouter, or custom LLM.",
      "Detect creative fatigue automatically when verified CTR drops and draft or publish a fresh UGC Creator RFV brief.",
      "Review every proposed bid change in Co-Pilot mode (Approve / Reject / Rollback) or switch on guardrailed Autopilot.",
    ],
    cta: { label: "Open Advertiser AI Agents", href: "/saas/advertiser" },
  },
  {
    badge: "📰 Publishers",
    accent: "#34d399",
    title: "Smart Floor CPM & Framing Yield Optimizers",
    points: [
      "Let your publisher agent monitor live fill rate, effective CPM, and click-through performance across custom-sized spaces.",
      "Tune floor CPMs and Clean vs. Horizontal/Vertical Film Reel framing within strict floor/ceiling guardrails.",
      "Keep 95–97% publisher share with instant O(1) Solana split payouts and signed real-time webhooks.",
    ],
    cta: { label: "Open Publisher AI Agents", href: "/saas/publisher" },
  },
  {
    badge: "🎬 UGC Creators",
    accent: "#f472b6",
    title: "BYO AI Image & Video Studio Inside Your Creator Login",
    points: [
      "Connect your own OpenAI (GPT Image & Sora), Google (Imagen 3 & Veo), fal.ai (Flux, Kling, Wan, Luma), Runway Gen-4, Replicate, Stability AI, xAI, or custom HTTPS endpoint.",
      "Click \"Generate with AI\" on any open brand RFV brief to auto-fill aspect ratio, duration, and ad prompt — then animate AI stills into video.",
      "Attach finished images or rendered videos directly to your RFV pitch in 1 click and earn upfront bounties + Solana rev-splits.",
    ],
    cta: { label: "Open Creator AI Studio", href: "/saas/creator" },
  },
  {
    badge: "🔌 External Agents & AI Apps",
    accent: "#a78bfa",
    title: "Official MCP Server, A2A Discovery & x402 Endpoints",
    points: [
      "Mint scoped pan_agt_... keys directly from any studio and drop @panorama-protocol/mcp-server into Claude Desktop, Cursor, or your own agent framework.",
      "Auto-discover capabilities at /.well-known/agent.json and /llms.txt with full JSON-RPC 2.0 MCP tools.",
      "Serve zero-PII contextual ads in AI chat UIs via /v1/agent-ads/decision and settle micro-buys via /v1/x402/*.",
    ],
    cta: { label: "Read Agent & MCP Docs", href: "/docs#agents" },
  },
];

const LIVE_ENDPOINTS = [
  {
    label: "A2A Agent Card",
    url: "https://panoramaprotocol.com/.well-known/agent.json",
    desc: "Machine-readable protocol manifest, auth schemes, MCP tools & x402 settlement metadata",
  },
  {
    label: "LLM Protocol Index",
    url: "https://panoramaprotocol.com/llms.txt",
    desc: "Concise Markdown guide formatted specifically for AI coding & commerce agents",
  },
  {
    label: "Optimizer Model Catalog",
    url: "https://panorama-market-api-production.up.railway.app/v1/agents/models",
    desc: "Live JSON list of supported LLM providers, models & built-in Quant Engine",
  },
  {
    label: "Creator Gen-AI Catalog",
    url: "https://panorama-market-api-production.up.railway.app/v1/creator/gen/providers",
    desc: "Live JSON list of 9 BYO image & video generation providers for UGC creators",
  },
  {
    label: "Native Agent Ad Decision",
    url: "https://panorama-market-api-production.up.railway.app/v1/agent-ads/decision?surface=demo&topic=crypto",
    desc: "Try a live zero-PII contextual sponsored card decision with signed JWT token",
  },
];

export default function AgenticAdCommercePage() {
  return (
    <div style={{ display: "grid", gap: 64, paddingBottom: 72 }}>
      {/* HERO */}
      <section style={{ paddingTop: 54 }}>
        <div className="v2-container" style={{ display: "grid", gap: 22 }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <span className="v2-pill v2-pill--emerald">
              <Bot className="w-3.5 h-3.5" /> 🤖 Agentic Ad Commerce · Live Now
            </span>
            <span className="v2-pill">
              <Cpu className="w-3.5 h-3.5" /> MCP · A2A · x402 · RISC Zero
            </span>
          </div>

          <h1
            className="v2-display"
            style={{ maxWidth: 920, fontSize: "clamp(2.2rem, 4.6vw, 3.6rem)", lineHeight: 1.07 }}
          >
            Built for the Agentic Ad Economy —{" "}
            <span className="v2-gradient-text">Autonomous Buying, AI Creative &amp; Solana Settlement.</span>
          </h1>

          <p className="v2-hero-sub" style={{ maxWidth: 780, fontSize: 16.5 }}>
            Advertising is shifting from manual dashboards to software agents and AI-native apps. Panorama gives
            advertisers, publishers, UGC creators, and autonomous agents open, verifiable rails — bring your own LLM or
            image/video models, enforce hard spend guardrails, and settle every RISC Zero verified impression on Solana.
          </p>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, paddingTop: 4 }}>
            <Link href="/saas/signup" className="v2-btn-primary">
              <Sparkles className="w-4 h-4" />
              Launch Your AI Studio
              <ArrowUpRight className="w-4 h-4" />
            </Link>
            <Link href="/docs#agents" className="v2-btn-secondary">
              <Terminal className="w-4 h-4 text-violet-300" />
              MCP, A2A &amp; x402 Developer Docs
            </Link>
          </div>

          {/* 4-Stat Strip */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: 14,
              paddingTop: 14,
            }}
          >
            {STATS.map((s) => (
              <div key={s.label} className="v2-card" style={{ padding: 18, display: "grid", gap: 6 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: "#b8a8e8" }}>{s.label}</span>
                <span style={{ fontSize: 22, fontWeight: 800, color: "#ffffff", letterSpacing: "-0.02em" }}>
                  {s.value}
                </span>
                <span style={{ fontSize: 12.2, color: "var(--v2-text-muted)", lineHeight: 1.45 }}>{s.sub}</span>
              </div>
            ))}
          </div>

          {/* Live Drop-In <PanoramaAgentSponsor /> Demo */}
          <div style={{ display: "grid", gap: 8, paddingTop: 10 }}>
            <span style={{ fontSize: 11.5, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.08em", color: "#34d399" }}>
              Live AI-Surface Sponsor Widget · Drop-In &lt;PanoramaAgentSponsor /&gt; (AGENT_CITATION_V1)
            </span>
            <PanoramaAgentSponsor surface="panoramaprotocol-agentic-page" topic="solana" variant="card" />
          </div>
        </div>
      </section>

      {/* 4 PROTOCOL PILLARS */}
      <section>
        <div className="v2-container" style={{ display: "grid", gap: 22 }}>
          <div style={{ display: "grid", gap: 8, maxWidth: 740 }}>
            <span className="v2-eyebrow" style={{ color: "#a78bfa" }}>
              Why Panorama Wins the Agentic Shift
            </span>
            <h2 style={{ margin: 0, fontSize: "clamp(1.7rem, 3vw, 2.4rem)", fontWeight: 800, color: "#ffffff" }}>
              Zero-Trust Ad Rails Made for Software Agents
            </h2>
            <p style={{ margin: 0, fontSize: 15, color: "var(--v2-text-muted)", lineHeight: 1.6 }}>
              Legacy ad networks rely on cookies, black-box spreadsheets, and 90-day invoices — none of which work for
              autonomous AI agents. Panorama replaces every bottleneck with cryptographic proofs and programmable rails.
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16 }}>
            {PILLARS.map((item) => (
              <div
                key={item.title}
                className="v2-card"
                style={{
                  padding: 22,
                  display: "grid",
                  gap: 10,
                  alignContent: "start",
                  borderColor: `${item.accent}38`,
                }}
              >
                <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: "0.08em", color: item.accent }}>
                  {item.eyebrow}
                </span>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: "#ffffff", lineHeight: 1.25 }}>
                  {item.title}
                </h3>
                <p style={{ margin: 0, fontSize: 13.8, color: "var(--v2-text-muted)", lineHeight: 1.6 }}>
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW EVERY PARTICIPANT USES AI INSIDE PANORAMA */}
      <section>
        <div className="v2-container" style={{ display: "grid", gap: 22 }}>
          <div style={{ display: "grid", gap: 8, maxWidth: 760 }}>
            <span className="v2-eyebrow" style={{ color: "#34d399" }}>
              Built Directly Into Every Dashboard
            </span>
            <h2 style={{ margin: 0, fontSize: "clamp(1.7rem, 3vw, 2.4rem)", fontWeight: 800, color: "#ffffff" }}>
              Bring Your Own Models — Zero Markup, Full Key Control
            </h2>
            <p style={{ margin: 0, fontSize: 15, color: "var(--v2-text-muted)", lineHeight: 1.6 }}>
              Connect your own API keys (encrypted at rest with AES-256-GCM or used strictly per-run without ever being
              stored) — or use Panorama&apos;s free built-in Quant Engine out of the box.
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 18 }}>
            {ROLE_WORKFLOWS.map((role) => (
              <div
                key={role.title}
                className="v2-card"
                style={{
                  padding: 24,
                  display: "grid",
                  gap: 14,
                  alignContent: "space-between",
                  borderColor: `${role.accent}40`,
                }}
              >
                <div style={{ display: "grid", gap: 12 }}>
                  <span
                    style={{
                      justifySelf: "start",
                      fontSize: 11.5,
                      fontWeight: 800,
                      padding: "4px 10px",
                      borderRadius: 999,
                      background: `${role.accent}20`,
                      color: role.accent,
                      border: `1px solid ${role.accent}48`,
                    }}
                  >
                    {role.badge}
                  </span>
                  <h3 style={{ margin: 0, fontSize: 18.5, fontWeight: 800, color: "#ffffff", lineHeight: 1.25 }}>
                    {role.title}
                  </h3>
                  <ul
                    style={{
                      margin: 0,
                      paddingLeft: 18,
                      display: "grid",
                      gap: 8,
                      fontSize: 13.5,
                      color: "var(--v2-text-muted)",
                      lineHeight: 1.55,
                    }}
                  >
                    {role.points.map((pt) => (
                      <li key={pt}>{pt}</li>
                    ))}
                  </ul>
                </div>

                <Link
                  href={role.cta.href}
                  style={{
                    justifySelf: "start",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    fontSize: 13.5,
                    fontWeight: 700,
                    color: role.accent,
                    textDecoration: "none",
                    paddingTop: 6,
                  }}
                >
                  {role.cta.label} <ArrowUpRight className="w-4 h-4" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* LIVE MACHINE-READABLE ENDPOINTS */}
      <section>
        <div className="v2-container">
          <div
            className="v2-card"
            style={{
              padding: 28,
              display: "grid",
              gap: 18,
              borderColor: "rgba(167, 139, 250, 0.36)",
              background: "linear-gradient(145deg, rgba(31, 15, 78, 0.9), rgba(11, 6, 33, 0.96))",
            }}
          >
            <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
              <div style={{ display: "grid", gap: 4 }}>
                <span className="v2-eyebrow" style={{ color: "#6ee7b7" }}>
                  📡 Live Production Endpoints
                </span>
                <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: "#ffffff" }}>
                  Point Your Agent Here Today
                </h2>
              </div>
              <Link href="/docs#agents" className="v2-btn-secondary">
                <KeyRound className="w-4 h-4 text-emerald-300" />
                MCP Setup &amp; API Playground
              </Link>
            </div>

            <div style={{ display: "grid", gap: 10 }}>
              {LIVE_ENDPOINTS.map((ep) => (
                <a
                  key={ep.label}
                  href={ep.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 10,
                    padding: "12px 14px",
                    borderRadius: 12,
                    border: "1px solid rgba(255,255,255,0.09)",
                    background: "rgba(8, 4, 26, 0.78)",
                    textDecoration: "none",
                  }}
                >
                  <div style={{ display: "grid", gap: 3 }}>
                    <span style={{ fontSize: 13.5, fontWeight: 700, color: "#ffffff" }}>{ep.label}</span>
                    <span style={{ fontSize: 12.2, color: "var(--v2-text-muted)" }}>{ep.desc}</span>
                  </div>
                  <span
                    className="v2-mono"
                    style={{
                      fontSize: 11.5,
                      color: "#93c5fd",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 5,
                      wordBreak: "break-all",
                    }}
                  >
                    {ep.url.replace("https://", "")}
                    <ExternalLink className="w-3.5 h-3.5" />
                  </span>
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CLOSING CTA */}
      <section>
        <div className="v2-container">
          <div
            className="v2-card"
            style={{
              padding: "36px 28px",
              textAlign: "center",
              display: "grid",
              gap: 14,
              justifyItems: "center",
              borderColor: "rgba(52, 211, 153, 0.35)",
              background: "linear-gradient(135deg, rgba(16, 185, 129, 0.14), rgba(28, 14, 72, 0.94) 60%)",
            }}
          >
            <div style={{ display: "inline-flex", alignItems: "center", gap: 8, color: "#6ee7b7", fontSize: 12.5, fontWeight: 700 }}>
              <Zap className="w-4 h-4" /> Ready for Human Creators &amp; Autonomous Agents
            </div>
            <h2 style={{ margin: 0, fontSize: "clamp(1.6rem, 3vw, 2.3rem)", fontWeight: 800, color: "#ffffff", maxWidth: 680 }}>
              Connect Your First AI Agent or Generative Model in Under 60 Seconds
            </h2>
            <p style={{ margin: 0, fontSize: 14.5, color: "var(--v2-text-muted)", maxWidth: 600, lineHeight: 1.6 }}>
              Sign in with email or Solana wallet to access all three sidebar studios — Advertiser Console, Publisher
              Studio, and UGC Creator RFV + AI Image &amp; Video Studio.
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, justifyContent: "center", paddingTop: 6 }}>
              <Link href="/saas/signup" className="v2-btn-primary">
                <Layers className="w-4 h-4" /> Open Free Workspace
              </Link>
              <Link href="/saas/creator" className="v2-btn-secondary">
                <Video className="w-4 h-4 text-pink-300" /> Try UGC AI Image &amp; Video Studio
              </Link>
              <Link href="/proof-of-impression" className="v2-btn-secondary">
                <ShieldCheck className="w-4 h-4 text-emerald-300" /> See Proof of Impression
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
