import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, Cpu, Lock, ShieldCheck, X } from "lucide-react";
import { FtdpZeroPiiBadge } from "@/components/saas/FtdpZeroPiiBadge";

export const metadata = {
  title: "Zero-Biometric Proof of Real Human Traffic (HUMAN_TRAFFIC_V1) — Panorama Protocol",
  description:
    "How Panorama stops paying for bots and click-farms without CAPTCHAs, biometrics, cookies, or device fingerprinting — powered by RISC Zero, FTDP v3.6.0, Source DefraDB, and Solana USDC.",
};

const LOOP_STEPS = [
  {
    step: "01",
    tag: "Browser · 0 PII",
    accent: "#34d399",
    title: "Observe coarse human reading signals locally",
    body: "When an ad is actually visible in an active tab, Panorama's lightweight embed measures only three coarse signals: active visible dwell seconds (pauses in background tabs), broad scroll milestones (25% / 50% / 75%), and whether scrolling follows a natural human pace versus a mechanical timer. Raw timings are tossed away immediately inside the browser — nothing identifying ever leaves your device.",
  },
  {
    step: "02",
    tag: "RISC Zero + FTDP v3.6.0",
    accent: "#a78bfa",
    title: "Prove real humans in batches of 10+ & block data reconstruction",
    body: "Instead of checking one person's identity, Panorama groups at least 10 anonymous sessions (k ≥ 10) inside our open-source HUMAN_TRAFFIC_V1 RISC Zero zkVM circuit. The math automatically filters out zero-dwell, instant-scroll, low-visibility, and robotic-cadence bots — while FTDP v3.6.0 adds Edge LDP (edge-ldp-krr), frozen hourly epochs, exact Discrete Gaussian (zCDP) noise, and Source DefraDB storage so no one can ever reverse-engineer an individual reader.",
  },
  {
    step: "03",
    tag: "Solana USDC · 96.5%",
    accent: "#60a5fa",
    title: "Brands stop paying for bots; real websites earn 96.5%",
    body: "When a campaign turns on Verified Real Human Traffic Only, bot-rejected impressions are never billed — any pre-debited amount is credited right back to the campaign balance. Only verified human attention settles on Solana (96.5% straight to verified publishers, 3.5% flat protocol fee), backed by permanent Arweave receipts and Solscan timestamps.",
  },
];

const NEVER_COLLECT = [
  "Eye scans, face geometry, voice prints, or any biometrics",
  "Annoying CAPTCHAs or \"select every traffic light\" puzzles",
  "Canvas, WebGL, or AudioContext browser fingerprints",
  "Raw IP addresses, street locations, or persistent cross-site cookies",
  "Mouse coordinate traces, hover heatmaps, or keystrokes",
  "Names, emails, phone numbers, or prompt text",
];

const SAFE_GUARDS = [
  {
    label: "k ≥ 10 cohort floor",
    detail: "Proofs fail closed if fewer than 10 anonymous sessions remain — even after consent revocations.",
  },
  {
    label: "Per-session contribution clamping",
    detail: "Active reading time is capped per session (≤ 600s) so one outlier can never skew a campaign average.",
  },
  {
    label: "Edge LDP + frozen hourly epochs",
    detail: "Compatible with FTDP v3.6.0 edge-ldp-krr noise and frozen hourly windows to stop differencing attacks.",
  },
  {
    label: "Exact Discrete Gaussian (zCDP)",
    detail: "Mathematically calibrated noise protects aggregate feeds against database reconstruction.",
  },
  {
    label: "Verified Permission & instant revocation",
    detail: "Backed by panoramaprotocol.com/.well-known/ftdp-consent.json and Solana L1 force-revoke — revoked hashes are erased within 60s with signed deletion certificates.",
  },
  {
    label: "Independent receipt verification",
    detail: "Inspect Arweave permanent receipts, Solscan SPL Memo v2 anchors, and RISC Zero proof digests with zero trust required.",
  },
];

export default function HumanTrafficPage() {
  return (
    <div style={{ display: "grid", gap: 60, paddingBottom: 72 }}>
      {/* HERO */}
      <section style={{ paddingTop: 54 }}>
        <div className="v2-container" style={{ display: "grid", gap: 22 }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <span className="v2-pill v2-pill--emerald">
              <ShieldCheck className="w-3.5 h-3.5" /> 🛡️ HUMAN_TRAFFIC_V1 · Zero-Biometric Proof
            </span>
            <span className="v2-pill">
              <Cpu className="w-3.5 h-3.5" /> RISC Zero 3.1 + FTDP v3.6.0 + Solana USDC
            </span>
          </div>

          <h1
            className="v2-display"
            style={{ maxWidth: 920, fontSize: "clamp(2.2rem, 4.6vw, 3.6rem)", lineHeight: 1.08 }}
          >
            Stop Paying for Bots —{" "}
            <span className="v2-gradient-text">Without Spying on Humans.</span>
          </h1>

          <p className="v2-hero-sub" style={{ maxWidth: 780, fontSize: 16.5 }}>
            Up to 40% of online ad budgets are wasted on bots and click-farms. Old defenses punish everyday readers with
            CAPTCHAs, invasive tracking pixels, or creepy biometric scans. Panorama&apos;s{" "}
            <strong style={{ color: "#ffffff" }}>Proof of Real Human Traffic</strong> verifies that real people actually
            saw your ad using privacy-safe math — keeping <strong style={{ color: "#6ee7b7" }}>0 bytes of personal info</strong>{" "}
            and paying verified websites <strong style={{ color: "#6ee7b7" }}>96.5% USDC on Solana</strong>.
          </p>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            <Link href="/saas/advertiser?tab=spaces" className="v2-btn-emerald">
              🛡️ Launch Verified Human Campaign
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link href="/saas/publisher" className="v2-btn-primary">
              📰 Earn 96.5% as a Verified Website
            </Link>
            <a
              href="https://fairtradedata.org/#data-attacks"
              target="_blank"
              rel="noopener noreferrer"
              className="v2-btn-secondary"
            >
              FTDP Anti-Reconstruction Spec
              <ArrowUpRight className="w-4 h-4 text-amber-300" />
            </a>
          </div>
        </div>
      </section>

      {/* 3-STEP LOOP */}
      <section>
        <div className="v2-container" style={{ display: "grid", gap: 22 }}>
          <div style={{ maxWidth: 720 }}>
            <div className="v2-eyebrow" style={{ color: "#34d399" }}>How It Works in Plain English</div>
            <h2 style={{ fontSize: "clamp(1.7rem, 3vw, 2.35rem)", fontWeight: 800, marginTop: 6 }}>
              Three Steps From Real Reading to Fair Payouts
            </h2>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16 }}>
            {LOOP_STEPS.map((item) => (
              <div
                key={item.step}
                className="v2-card"
                style={{ padding: 24, display: "grid", gap: 12, alignContent: "start", borderColor: `${item.accent}44` }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span className="v2-mono" style={{ fontSize: 20, fontWeight: 800, color: item.accent }}>
                    {item.step}
                  </span>
                  <span className="v2-pill" style={{ fontSize: 11 }}>{item.tag}</span>
                </div>
                <h3 style={{ margin: 0, fontSize: 18.5, fontWeight: 800, color: "#ffffff" }}>{item.title}</h3>
                <p style={{ margin: 0, fontSize: 14, lineHeight: 1.62, color: "var(--v2-text-muted)" }}>{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* NEVER COLLECT VS ANTI-RECONSTRUCTION SAFEGUARDS */}
      <section>
        <div className="v2-container" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))", gap: 18 }}>
          <div className="v2-card" style={{ padding: 24, borderColor: "rgba(248, 113, 113, 0.35)", display: "grid", gap: 14, alignContent: "start" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Lock className="w-5 h-5 text-rose-400" />
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: "#ffffff" }}>What We NEVER Collect</h2>
            </div>
            <p style={{ margin: 0, fontSize: 13.8, color: "var(--v2-text-muted)", lineHeight: 1.55 }}>
              Both our browser collector and our RISC Zero zkVM circuit fail closed if any forbidden personal or
              fingerprinting field ever appears:
            </p>
            <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "grid", gap: 9 }}>
              {NEVER_COLLECT.map((line) => (
                <li key={line} style={{ display: "flex", alignItems: "flex-start", gap: 8, fontSize: 13.8, color: "#e5dcf5" }}>
                  <X className="w-4 h-4 text-rose-400 shrink-0" style={{ marginTop: 2 }} />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="v2-card" style={{ padding: 24, borderColor: "rgba(52, 211, 153, 0.38)", display: "grid", gap: 14, alignContent: "start" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: "#ffffff" }}>Anti-Reconstruction Guarantees</h2>
            </div>
            <div style={{ display: "grid", gap: 10 }}>
              {SAFE_GUARDS.map((g) => (
                <div key={g.label} style={{ display: "flex", alignItems: "flex-start", gap: 8, fontSize: 13.5, color: "#e5dcf5" }}>
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" style={{ marginTop: 2 }} />
                  <div>
                    <strong style={{ color: "#ffffff" }}>{g.label}:</strong>{" "}
                    <span style={{ color: "#c9bce9" }}>{g.detail}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* LIVE COMPLIANCE BADGE + DEVELOPER SPEC */}
      <section>
        <div className="v2-container" style={{ display: "grid", gap: 18 }}>
          <FtdpZeroPiiBadge unionId="ftdp-panorama-behavioral-ad-union" />

          <div className="v2-card" style={{ padding: 24, display: "grid", gap: 14 }}>
            <div className="v2-eyebrow" style={{ color: "#93c5fd" }}>For Developers &amp; Autonomous AI Agents</div>
            <h2 style={{ margin: 0, fontSize: 21, fontWeight: 800, color: "#ffffff" }}>
              Verify Human Traffic Directly via REST API, SDK, or Remote MCP
            </h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12, fontSize: 13.5 }}>
              <div style={{ background: "rgba(9, 4, 28, 0.72)", borderRadius: 12, padding: 14, border: "1px solid rgba(167,139,250,0.22)" }}>
                <div className="v2-mono" style={{ color: "#6ee7b7", fontWeight: 700, fontSize: 12 }}>GET /v1/campaigns/:id/human-proofs</div>
                <p style={{ margin: "6px 0 0", color: "#c9bce9", lineHeight: 1.5 }}>
                  Returns verified vs. bot-blocked counts, human score (bps), estimated USDC saved, RISC Zero digest, and sanitized Arweave + Solscan links.
                </p>
              </div>
              <div style={{ background: "rgba(9, 4, 28, 0.72)", borderRadius: 12, padding: 14, border: "1px solid rgba(167,139,250,0.22)" }}>
                <div className="v2-mono" style={{ color: "#93c5fd", fontWeight: 700, fontSize: 12 }}>POST /v1/campaigns/:id/human-proofs</div>
                <p style={{ margin: "6px 0 0", color: "#c9bce9", lineHeight: 1.5 }}>
                  Submit a <code>k ≥ 10</code> zero-PII cohort batch for <code>HUMAN_TRAFFIC_V1</code> proving and automatic bot-spend refund credit.
                </p>
              </div>
              <div style={{ background: "rgba(9, 4, 28, 0.72)", borderRadius: 12, padding: 14, border: "1px solid rgba(167,139,250,0.22)" }}>
                <div className="v2-mono" style={{ color: "#c4b5fd", fontWeight: 700, fontSize: 12 }}>MCP: panorama_verify_human_traffic</div>
                <p style={{ margin: "6px 0 0", color: "#c9bce9", lineHeight: 1.5 }}>
                  Tool #16 on Panorama&apos;s hosted <code>/mcp</code> server and <code>@panorama-protocol/agent-sdk</code>.
                </p>
              </div>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              <Link href="/docs" className="v2-btn-primary">
                Open Developer Docs <ArrowRight className="w-4 h-4" />
              </Link>
              <Link href="/proof-of-impression" className="v2-btn-secondary">
                Compare All 6 RISC Zero Circuits
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
