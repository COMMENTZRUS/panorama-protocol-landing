"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, ShieldCheck } from "lucide-react";

type SwitchKey = "stats" | "news" | "ai" | "ads";

const DEFAULT_SWITCHES: Record<SwitchKey, boolean> = {
  stats: true,
  news: true,
  ai: false,
  ads: true,
};

const SWITCH_ITEMS: { key: SwitchKey; emoji: string; label: string }[] = [
  { key: "stats", emoji: "📊", label: "Stats" },
  { key: "news", emoji: "📰", label: "News" },
  { key: "ai", emoji: "🤖", label: "AI" },
  { key: "ads", emoji: "🎯", label: "Fair Ads" },
];

export function FtdpComicGuide() {
  const [switches, setSwitches] = useState<Record<SwitchKey, boolean>>(DEFAULT_SWITCHES);

  const toggleSwitch = (key: SwitchKey) => {
    setSwitches((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const enabledCount = Object.values(switches).filter(Boolean).length;

  return (
    <div style={{ paddingTop: 48, paddingBottom: 32 }}>
      <div className="v2-container" style={{ display: "grid", gap: 36 }}>
        {/* ============================================================
            FTDP × PANORAMA — HOW THEY WORK TOGETHER PRIVATELY (4 STEPS)
           ============================================================ */}
        <section
          aria-labelledby="ftdp-how-it-works"
          style={{
            borderRadius: 22,
            border: "1px solid rgba(167, 139, 250, 0.32)",
            background: "linear-gradient(180deg, rgba(16, 9, 44, 0.94), rgba(10, 5, 29, 0.96))",
            padding: "clamp(18px, 3vw, 28px)",
            display: "grid",
            gap: 22,
            boxShadow: "0 24px 64px -24px rgba(0, 0, 0, 0.7)",
          }}
        >
          {/* Header Banner */}
          <div
            style={{
              borderRadius: 16,
              border: "1px solid rgba(167, 139, 250, 0.35)",
              background: "linear-gradient(135deg, rgba(124, 92, 255, 0.22), rgba(16, 185, 129, 0.12))",
              padding: "18px 22px",
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 14,
            }}
          >
            <div style={{ display: "grid", gap: 4 }}>
              <div className="v2-eyebrow" style={{ color: "#6ee7b7" }}>
                🛡️ Fair Trade Data Protocol (FTDP) × Panorama Protocol
              </div>
              <h1
                id="ftdp-how-it-works"
                className="v2-display"
                style={{
                  fontSize: "clamp(1.45rem, 3vw, 2.2rem)",
                  fontWeight: 900,
                  letterSpacing: "-0.02em",
                  display: "flex",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 10,
                  color: "#ffffff",
                }}
              >
                <span aria-hidden="true">🔒</span>
                <span>
                  HOW THEY WORK TOGETHER PRIVATELY{" "}
                  <span className="v2-gradient-text">(IN 4 EASY STEPS!)</span>
                </span>
              </h1>
            </div>
            <span className="v2-pill v2-pill--emerald">ZERO TRACKING · ZERO PEEPING</span>
          </div>

          {/* 2×2 Interactive Step Grid */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(310px, 1fr))",
              gap: 18,
            }}
          >
            {/* STEP 1 — Interactive Switches */}
            <article
              style={{
                borderRadius: 16,
                border: "1.5px solid rgba(96, 165, 250, 0.55)",
                background: "linear-gradient(180deg, rgba(16, 14, 52, 0.92), rgba(10, 8, 34, 0.96))",
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
              }}
            >
              <div
                style={{
                  padding: "12px 16px",
                  borderBottom: "1px solid rgba(96, 165, 250, 0.25)",
                  background: "rgba(59, 130, 246, 0.14)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  fontSize: 12.5,
                  fontWeight: 800,
                  letterSpacing: "0.06em",
                  color: "#93c5fd",
                }}
              >
                <span>STEP 1 · YOU PICK YOUR SWITCHES</span>
                <span aria-hidden="true">🎛️</span>
              </div>

              <div style={{ padding: "22px 18px", display: "grid", gap: 18 }}>
                <div style={{ textAlign: "center", fontSize: 38, letterSpacing: "0.14em" }} aria-hidden="true">
                  🙋‍♀️ ➜ ✅ ❌
                </div>

                <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 8 }}>
                  {SWITCH_ITEMS.map((item) => {
                    const isOn = switches[item.key];
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => toggleSwitch(item.key)}
                        aria-pressed={isOn}
                        style={{
                          borderRadius: 999,
                          padding: "8px 14px",
                          fontSize: 12.5,
                          fontWeight: 700,
                          cursor: "pointer",
                          transition: "all 0.15s ease",
                          border: isOn
                            ? "1.5px solid #34d399"
                            : "1.5px dashed rgba(167, 139, 250, 0.45)",
                          background: isOn ? "rgba(16, 185, 129, 0.18)" : "rgba(255, 255, 255, 0.04)",
                          color: isOn ? "#a7f3d0" : "#9c90bf",
                        }}
                      >
                        {item.emoji} {item.label}: {isOn ? "ON" : "OFF"}
                      </button>
                    );
                  })}
                </div>

                <div
                  className="v2-mono"
                  style={{ textAlign: "center", fontSize: 11.5, color: "#93c5fd" }}
                >
                  Click any switch above to test · {enabledCount}/4 categories enabled
                </div>
              </div>

              <p
                style={{
                  margin: 0,
                  padding: "14px 18px 18px",
                  borderTop: "1px solid rgba(255, 255, 255, 0.07)",
                  background: "rgba(7, 3, 22, 0.45)",
                  fontSize: 13.5,
                  lineHeight: 1.55,
                  color: "#d8d0ee",
                  textAlign: "center",
                }}
              >
                You stay in control! If a switch is <strong style={{ color: "#93c5fd" }}>OFF</strong>, the rules
                mathematically block anyone from using it.
              </p>
            </article>

            {/* STEP 2 — Two Boxes (Emerald + Amber/Violet, Zero Pink) */}
            <article
              style={{
                borderRadius: 16,
                border: "1.5px solid rgba(52, 211, 153, 0.55)",
                background: "linear-gradient(180deg, rgba(11, 26, 44, 0.92), rgba(9, 12, 34, 0.96))",
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
              }}
            >
              <div
                style={{
                  padding: "12px 16px",
                  borderBottom: "1px solid rgba(52, 211, 153, 0.25)",
                  background: "rgba(16, 185, 129, 0.14)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  fontSize: 12.5,
                  fontWeight: 800,
                  letterSpacing: "0.06em",
                  color: "#6ee7b7",
                }}
              >
                <span>STEP 2 · FTDP SPLITS DATA INTO TWO BOXES</span>
                <span aria-hidden="true">📦</span>
              </div>

              <div
                style={{
                  padding: "22px 18px",
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))",
                  gap: 12,
                  alignItems: "stretch",
                }}
              >
                {/* Anonymous Box */}
                <div
                  style={{
                    borderRadius: 14,
                    border: "1.5px solid rgba(52, 211, 153, 0.65)",
                    background: "rgba(16, 185, 129, 0.1)",
                    padding: "18px 12px",
                    textAlign: "center",
                    display: "grid",
                    gap: 8,
                    justifyItems: "center",
                    alignContent: "center",
                  }}
                >
                  <div style={{ fontSize: 32 }} aria-hidden="true">🌿 📊</div>
                  <div style={{ fontSize: 12.5, fontWeight: 900, letterSpacing: "0.05em", color: "#6ee7b7" }}>
                    ANONYMOUS BOX
                  </div>
                  <div style={{ fontSize: 13, color: "#e8e0fa" }}>&ldquo;Someone liked tech news&rdquo;</div>
                  <span
                    style={{
                      borderRadius: 999,
                      background: "#34d399",
                      color: "#052218",
                      padding: "4px 12px",
                      fontSize: 11.5,
                      fontWeight: 800,
                    }}
                  >
                    ➜ Safe for Panorama!
                  </span>
                </div>

                {/* Locked Private Safe (Amber/Violet — Zero Pink) */}
                <div
                  style={{
                    borderRadius: 14,
                    border: "1.5px solid rgba(251, 191, 36, 0.65)",
                    background: "rgba(251, 191, 36, 0.08)",
                    padding: "18px 12px",
                    textAlign: "center",
                    display: "grid",
                    gap: 8,
                    justifyItems: "center",
                    alignContent: "center",
                  }}
                >
                  <div style={{ fontSize: 32 }} aria-hidden="true">🔒 🧱</div>
                  <div style={{ fontSize: 12.5, fontWeight: 900, letterSpacing: "0.05em", color: "#fde68a" }}>
                    LOCKED PRIVATE SAFE
                  </div>
                  <div style={{ fontSize: 13, color: "#e8e0fa" }}>Name, email, IP address</div>
                  <span
                    style={{
                      borderRadius: 999,
                      background: "#fbbf24",
                      color: "#1c1000",
                      padding: "4px 12px",
                      fontSize: 11.5,
                      fontWeight: 800,
                    }}
                  >
                    ⛔ NEVER Shared!
                  </span>
                </div>
              </div>

              <p
                style={{
                  margin: 0,
                  padding: "14px 18px 18px",
                  borderTop: "1px solid rgba(255, 255, 255, 0.07)",
                  background: "rgba(7, 3, 22, 0.45)",
                  fontSize: 13.5,
                  lineHeight: 1.55,
                  color: "#d8d0ee",
                  textAlign: "center",
                }}
              >
                Your private identity is encrypted &amp; walled off from the network—Panorama{" "}
                <strong style={{ color: "#6ee7b7" }}>only</strong> sees anonymous signals!
              </p>
            </article>

            {/* STEP 3 — Math Proves Views */}
            <article
              style={{
                borderRadius: 16,
                border: "1.5px solid rgba(167, 139, 250, 0.6)",
                background: "linear-gradient(180deg, rgba(24, 12, 58, 0.92), rgba(12, 6, 36, 0.96))",
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
              }}
            >
              <div
                style={{
                  padding: "12px 16px",
                  borderBottom: "1px solid rgba(167, 139, 250, 0.25)",
                  background: "rgba(139, 92, 246, 0.16)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  fontSize: 12.5,
                  fontWeight: 800,
                  letterSpacing: "0.06em",
                  color: "#ddd6fe",
                }}
              >
                <span>STEP 3 · MATH PROVES VIEWS (NO PEEKING!)</span>
                <span aria-hidden="true">🧮</span>
              </div>

              <div style={{ padding: "22px 18px", display: "grid", gap: 18 }}>
                <div style={{ textAlign: "center", fontSize: 32, letterSpacing: "0.08em" }} aria-hidden="true">
                  👀 ➜ 🧮 ➜ 📜 ➜ ⏰ ➜ ✂️
                </div>

                <div
                  style={{
                    borderRadius: 16,
                    background: "#f5f3ff",
                    color: "#180a42",
                    border: "2px solid #a78bfa",
                    padding: "14px 16px",
                    fontSize: 13.5,
                    fontWeight: 700,
                    lineHeight: 1.5,
                    textAlign: "center",
                  }}
                >
                  <div>&ldquo;Was the ad really seen? YES! ✅ Who watched it? SECRET! 🙈&rdquo;</div>
                  <div style={{ marginTop: 5, fontSize: 12.5, color: "#5b21b6" }}>
                    Plus: When a buyer&apos;s timer expires, FTDP auto-snips access! ✂️
                  </div>
                </div>
              </div>

              <p
                style={{
                  margin: 0,
                  padding: "14px 18px 18px",
                  borderTop: "1px solid rgba(255, 255, 255, 0.07)",
                  background: "rgba(7, 3, 22, 0.45)",
                  fontSize: 13.5,
                  lineHeight: 1.55,
                  color: "#d8d0ee",
                  textAlign: "center",
                }}
              >
                Panorama checks real screen visibility &amp; creates a{" "}
                <strong style={{ color: "#c4b5fd" }}>Zero-Knowledge math receipt</strong>—zero personal data stored!
              </p>
            </article>

            {/* STEP 4 — Instant Fair Payouts */}
            <article
              style={{
                borderRadius: 16,
                border: "1.5px solid rgba(251, 191, 36, 0.55)",
                background: "linear-gradient(180deg, rgba(24, 16, 46, 0.92), rgba(12, 7, 32, 0.96))",
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
              }}
            >
              <div
                style={{
                  padding: "12px 16px",
                  borderBottom: "1px solid rgba(251, 191, 36, 0.25)",
                  background: "rgba(251, 191, 36, 0.14)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  fontSize: 12.5,
                  fontWeight: 800,
                  letterSpacing: "0.06em",
                  color: "#fde68a",
                }}
              >
                <span>STEP 4 · INSTANT FAIR PAYOUTS FOR ALL!</span>
                <span aria-hidden="true">💰</span>
              </div>

              <div style={{ padding: "22px 18px", display: "grid", gap: 16 }}>
                <div style={{ textAlign: "center", fontSize: 14, fontWeight: 700, color: "#f5efe2" }}>
                  🏢 💵 Advertiser Pays ➜ Only <strong style={{ color: "#fde68a" }}>2.5% Fee</strong> ➜{" "}
                  <strong style={{ color: "#6ee7b7" }}>97.5% Auto-Splits!</strong>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                    gap: 10,
                  }}
                >
                  {[
                    { emoji: "🙋‍♀️", role: "You (Viewer)", accent: "#60a5fa" },
                    { emoji: "📰", role: "Publisher", accent: "#a78bfa" },
                    { emoji: "🎬", role: "Creator", accent: "#34d399" },
                  ].map((winner) => (
                    <div
                      key={winner.role}
                      style={{
                        borderRadius: 12,
                        border: `1.5px solid ${winner.accent}88`,
                        background: "rgba(10, 6, 30, 0.88)",
                        padding: "14px 8px",
                        textAlign: "center",
                        display: "grid",
                        gap: 4,
                      }}
                    >
                      <div style={{ fontSize: 26 }} aria-hidden="true">{winner.emoji}</div>
                      <div style={{ fontSize: 12.5, fontWeight: 800, color: "#ffffff" }}>{winner.role}</div>
                      <div style={{ fontSize: 11.5, fontWeight: 700, color: winner.accent }}>Gets Paid!</div>
                    </div>
                  ))}
                </div>
              </div>

              <p
                style={{
                  margin: 0,
                  padding: "14px 18px 18px",
                  borderTop: "1px solid rgba(255, 255, 255, 0.07)",
                  background: "rgba(7, 3, 22, 0.45)",
                  fontSize: 13.5,
                  lineHeight: 1.55,
                  color: "#d8d0ee",
                  textAlign: "center",
                }}
              >
                Everyone claims their USDC share straight to their wallet in seconds—
                <strong style={{ color: "#fde68a" }}>no 60-day waiting</strong> &amp; no greedy middlemen!
              </p>
            </article>
          </div>

          {/* Simple Rule Footer Strip */}
          <div
            style={{
              borderRadius: 12,
              border: "1px solid rgba(167, 139, 250, 0.25)",
              background: "rgba(8, 4, 24, 0.72)",
              padding: "12px 16px",
              textAlign: "center",
              fontSize: 13,
              fontWeight: 600,
              color: "#e2daf6",
            }}
          >
            Simple rule: Your Identity Stays Locked 🔒 · Only Math Proofs &amp; Anonymous Trends Move ✨ · Rewards Split
            Automatically 💰
          </div>
        </section>

        {/* CLOSING CTA */}
        <section
          className="v2-card"
          style={{
            padding: "30px 28px",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 20,
            borderColor: "rgba(52, 211, 153, 0.35)",
            background: "linear-gradient(135deg, rgba(16, 185, 129, 0.12), rgba(18, 10, 48, 0.92))",
          }}
        >
          <div style={{ maxWidth: 620, display: "grid", gap: 6 }}>
            <div className="v2-eyebrow" style={{ color: "#6ee7b7", display: "inline-flex", alignItems: "center", gap: 6 }}>
              <ShieldCheck className="w-3.5 h-3.5" /> 🛡️ Explore Both Protocols Live
            </div>
            <h2 style={{ fontSize: 22, fontWeight: 800, color: "#ffffff" }}>
              See Privacy-First Ads &amp; Fair Splits in Action 🚀
            </h2>
            <p style={{ margin: 0, fontSize: 14.5, color: "var(--v2-text-muted)", lineHeight: 1.6 }}>
              Visit Fair Trade Data Protocol, watch a live Proof-of-Impression ad fire on Panorama, or deploy your own
              O(1) Solana revenue split pool today.
            </p>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            <a
              href="https://fairtradedata.org"
              target="_blank"
              rel="noopener noreferrer"
              className="v2-btn-secondary"
            >
              🛡️ FairTradeData.org
              <ArrowUpRight className="w-4 h-4 text-emerald-300" />
            </a>
            <Link href="/demo" className="v2-btn-emerald">
              🧪 Try Live Ad Demo
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link href="/marketplace/splits" className="v2-btn-primary">
              🔀 Split Pools
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
