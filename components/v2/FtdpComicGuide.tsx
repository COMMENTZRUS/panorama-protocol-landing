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
    <div style={{ paddingTop: 44, paddingBottom: 32 }}>
      <div className="v2-container" style={{ display: "grid", gap: 44 }}>
        {/* ============================================================
            PAGE 1 OF 3 — FAIR TRADE DATA + PANORAMA
           ============================================================ */}
        <section
          aria-labelledby="ftdp-part-1"
          style={{
            borderRadius: 22,
            border: "1px solid rgba(167, 139, 250, 0.3)",
            background: "linear-gradient(180deg, rgba(16, 9, 44, 0.94), rgba(10, 5, 29, 0.96))",
            padding: "clamp(18px, 3vw, 28px)",
            display: "grid",
            gap: 22,
            boxShadow: "0 24px 64px -24px rgba(0, 0, 0, 0.7)",
          }}
        >
          {/* Top Banner */}
          <div
            style={{
              borderRadius: 16,
              border: "1px solid rgba(167, 139, 250, 0.35)",
              background: "linear-gradient(135deg, rgba(124, 92, 255, 0.22), rgba(16, 185, 129, 0.1))",
              padding: "18px 22px",
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 14,
            }}
          >
            <div style={{ display: "grid", gap: 5 }}>
              <h1
                id="ftdp-part-1"
                className="v2-display"
                style={{
                  fontSize: "clamp(1.55rem, 3.2vw, 2.35rem)",
                  letterSpacing: "-0.02em",
                  display: "flex",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 10,
                }}
              >
                <span aria-hidden="true">🛡️</span>
                <span>
                  FAIR TRADE DATA <span style={{ color: "#a78bfa" }}>+</span>{" "}
                  <span className="v2-gradient-text">PANORAMA</span>
                </span>
                <span aria-hidden="true">🎯</span>
              </h1>
              <p style={{ margin: 0, fontSize: 14.5, color: "#dcd4f4" }}>
                The Super-Simple Emoji Guide to Privacy-First Ads &amp; Fair Rewards — Zero Jargon!
              </p>
            </div>
            <div
              style={{
                borderRadius: 12,
                background: "#f5efe2",
                color: "#12082f",
                padding: "8px 14px",
                textAlign: "center",
                fontWeight: 800,
                fontSize: 12,
                lineHeight: 1.35,
                boxShadow: "0 8px 24px rgba(0,0,0,0.35)",
              }}
            >
              <div>(•‿•) + (⌐■_■)</div>
              <div className="v2-mono" style={{ fontSize: 10.5, letterSpacing: "0.08em", opacity: 0.8 }}>
                3-PART COMIC · DEC 2026
              </div>
            </div>
          </div>

          {/* 3 Comic Panels */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(265px, 1fr))",
              gap: 16,
            }}
          >
            {/* Panel 1: The Old Web2 Way (Warm Amber / Slate instead of Pink) */}
            <article
              style={{
                borderRadius: 16,
                border: "1.5px solid rgba(251, 191, 36, 0.55)",
                background: "linear-gradient(180deg, rgba(28, 17, 56, 0.92), rgba(14, 7, 36, 0.95))",
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
              }}
            >
              <div
                style={{
                  padding: "11px 16px",
                  borderBottom: "1px solid rgba(251, 191, 36, 0.25)",
                  background: "rgba(251, 191, 36, 0.12)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  fontSize: 12.5,
                  fontWeight: 800,
                  letterSpacing: "0.06em",
                  color: "#fde68a",
                }}
              >
                <span>1. THE OLD WEB2 WAY</span>
                <span aria-hidden="true">👎</span>
              </div>

              <div style={{ padding: "18px 16px 20px", display: "grid", gap: 16, flex: 1 }}>
                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <span
                    style={{
                      display: "inline-block",
                      borderRadius: 999,
                      background: "#fbbf24",
                      color: "#1a0f00",
                      padding: "4px 12px",
                      fontSize: 11.5,
                      fontWeight: 900,
                      letterSpacing: "0.06em",
                      transform: "rotate(5deg)",
                      boxShadow: "0 4px 14px rgba(251, 191, 36, 0.35)",
                    }}
                  >
                    YOINK!
                  </span>
                </div>

                <div
                  style={{
                    fontSize: 38,
                    textAlign: "center",
                    letterSpacing: "0.18em",
                    lineHeight: 1.2,
                  }}
                  aria-hidden="true"
                >
                  😟 🍪 🕵️ 💸
                </div>

                <div
                  style={{
                    borderRadius: 16,
                    background: "#f5efe2",
                    color: "#150a35",
                    border: "2px solid #fbbf24",
                    padding: "12px 14px",
                    fontSize: 13.5,
                    fontWeight: 700,
                    lineHeight: 1.45,
                    textAlign: "center",
                  }}
                >
                  (ಠ_ಠ) &ldquo;Why do creepy ads follow my email everywhere?!&rdquo;
                </div>
              </div>

              <p
                style={{
                  margin: 0,
                  padding: "0 16px 18px",
                  fontSize: 13.5,
                  lineHeight: 1.55,
                  color: "#d4cceb",
                  textAlign: "center",
                }}
              >
                Big ad brokers secretly grab your personal info, track every click, and keep{" "}
                <strong style={{ color: "#fde68a" }}>30%–50%</strong> of the ad money!
              </p>
            </article>

            {/* Panel 2: Meet Fair Trade Data (Emerald) */}
            <article
              style={{
                borderRadius: 16,
                border: "1.5px solid rgba(52, 211, 153, 0.6)",
                background: "linear-gradient(180deg, rgba(11, 35, 42, 0.92), rgba(10, 14, 34, 0.95))",
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
              }}
            >
              <div
                style={{
                  padding: "11px 16px",
                  borderBottom: "1px solid rgba(52, 211, 153, 0.25)",
                  background: "rgba(16, 185, 129, 0.14)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  fontSize: 12.5,
                  fontWeight: 800,
                  letterSpacing: "0.06em",
                  color: "#6ee7b7",
                }}
              >
                <span>2. MEET FAIR TRADE DATA</span>
                <span aria-hidden="true">🛡️</span>
              </div>

              <div style={{ padding: "18px 16px 20px", display: "grid", gap: 16, flex: 1 }}>
                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <span
                    style={{
                      display: "inline-block",
                      borderRadius: 999,
                      background: "#34d399",
                      color: "#052218",
                      padding: "4px 12px",
                      fontSize: 11.5,
                      fontWeight: 900,
                      letterSpacing: "0.06em",
                      transform: "rotate(5deg)",
                      boxShadow: "0 4px 14px rgba(52, 211, 153, 0.35)",
                    }}
                  >
                    LOCKED!
                  </span>
                </div>

                <div
                  style={{
                    fontSize: 38,
                    textAlign: "center",
                    letterSpacing: "0.18em",
                    lineHeight: 1.2,
                  }}
                  aria-hidden="true"
                >
                  🤖 🔐 🎛️
                </div>

                <div
                  style={{
                    borderRadius: 16,
                    background: "#ecfdf5",
                    color: "#07261c",
                    border: "2px solid #34d399",
                    padding: "12px 14px",
                    fontSize: 13.5,
                    fontWeight: 700,
                    lineHeight: 1.45,
                    textAlign: "center",
                  }}
                >
                  ʕ•ᴥ•ʔ &ldquo;I&apos;m FTDP! You flip the switches—I lock your private info in a steel vault!&rdquo;
                </div>
              </div>

              <p
                style={{
                  margin: 0,
                  padding: "0 16px 18px",
                  fontSize: 13.5,
                  lineHeight: 1.55,
                  color: "#d4cceb",
                  textAlign: "center",
                }}
              >
                <strong style={{ color: "#6ee7b7" }}>FTDP</strong> is the open-source privacy shield &amp; fair money
                splitter underneath all our apps.
              </p>
            </article>

            {/* Panel 3: Meet Panorama (Electric Violet) */}
            <article
              style={{
                borderRadius: 16,
                border: "1.5px solid rgba(167, 139, 250, 0.65)",
                background: "linear-gradient(180deg, rgba(28, 14, 72, 0.92), rgba(13, 6, 36, 0.96))",
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
              }}
            >
              <div
                style={{
                  padding: "11px 16px",
                  borderBottom: "1px solid rgba(167, 139, 250, 0.25)",
                  background: "rgba(139, 92, 246, 0.18)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  fontSize: 12.5,
                  fontWeight: 800,
                  letterSpacing: "0.06em",
                  color: "#ddd6fe",
                }}
              >
                <span>3. MEET PANORAMA</span>
                <span aria-hidden="true">🎯</span>
              </div>

              <div style={{ padding: "18px 16px 20px", display: "grid", gap: 16, flex: 1 }}>
                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <span
                    style={{
                      display: "inline-block",
                      borderRadius: 999,
                      background: "#a78bfa",
                      color: "#140736",
                      padding: "4px 12px",
                      fontSize: 11.5,
                      fontWeight: 900,
                      letterSpacing: "0.06em",
                      transform: "rotate(-4deg)",
                      boxShadow: "0 4px 14px rgba(167, 139, 250, 0.4)",
                    }}
                  >
                    PROOF!
                  </span>
                </div>

                <div
                  style={{
                    fontSize: 38,
                    textAlign: "center",
                    letterSpacing: "0.18em",
                    lineHeight: 1.2,
                  }}
                  aria-hidden="true"
                >
                  📺 ✨ 🧮 💰
                </div>

                <div
                  style={{
                    borderRadius: 16,
                    background: "#f5f3ff",
                    color: "#180a42",
                    border: "2px solid #a78bfa",
                    padding: "12px 14px",
                    fontSize: 13.5,
                    fontWeight: 700,
                    lineHeight: 1.45,
                    textAlign: "center",
                  }}
                >
                  (⌐■_■) &ldquo;I&apos;m Panorama! I prove real humans saw an ad—without knowing <em>who</em> they are!&rdquo;
                </div>
              </div>

              <p
                style={{
                  margin: 0,
                  padding: "0 16px 18px",
                  fontSize: 13.5,
                  lineHeight: 1.55,
                  color: "#d4cceb",
                  textAlign: "center",
                }}
              >
                <strong style={{ color: "#c4b5fd" }}>Panorama</strong> is the honest ad network: only a{" "}
                <strong style={{ color: "#fde68a" }}>2.5% fee</strong>, real proven views, and instant payouts!
              </p>
            </article>
          </div>

          {/* Bottom Equation Strip */}
          <div
            style={{
              borderRadius: 14,
              border: "1px solid rgba(167, 139, 250, 0.25)",
              background: "rgba(9, 4, 26, 0.72)",
              padding: "14px 16px",
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "center",
              gap: 12,
            }}
          >
            <div
              style={{
                borderRadius: 10,
                border: "1px solid rgba(52, 211, 153, 0.45)",
                background: "rgba(16, 185, 129, 0.12)",
                padding: "9px 14px",
                fontSize: 13,
                fontWeight: 700,
                color: "#ecfdf5",
              }}
            >
              🛡️ <strong style={{ color: "#6ee7b7" }}>FTDP</strong> = Protects Privacy &amp; Splits Rewards
            </div>
            <span style={{ fontSize: 18, fontWeight: 900, color: "#fbbf24" }}>+</span>
            <div
              style={{
                borderRadius: 10,
                border: "1px solid rgba(167, 139, 250, 0.45)",
                background: "rgba(139, 92, 246, 0.14)",
                padding: "9px 14px",
                fontSize: 13,
                fontWeight: 700,
                color: "#f5f3ff",
              }}
            >
              🎯 <strong style={{ color: "#c4b5fd" }}>Panorama</strong> = Honest Ads &amp; Math Proofs
            </div>
            <span style={{ fontSize: 18, fontWeight: 900, color: "#a78bfa" }}>=</span>
            <div
              style={{
                borderRadius: 10,
                border: "1px solid rgba(52, 211, 153, 0.65)",
                background: "linear-gradient(135deg, rgba(16, 185, 129, 0.22), rgba(139, 92, 246, 0.22))",
                padding: "9px 16px",
                fontSize: 13.5,
                fontWeight: 800,
                color: "#ffffff",
              }}
            >
              🎉 Zero Creepy Tracking + Fair Pay!
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 8,
              fontSize: 12,
              color: "var(--v2-text-dim)",
            }}
          >
            <span>Fair Trade Data Protocol (fairtradedata.org) × Panorama Protocol (panoramaprotocol.com)</span>
            <span className="v2-pill" style={{ fontSize: 10.5, padding: "3px 10px" }}>PART 1 OF 3</span>
          </div>
        </section>

        {/* ============================================================
            PAGE 2 OF 3 — HOW THEY WORK TOGETHER PRIVATELY (4 STEPS)
           ============================================================ */}
        <section
          aria-labelledby="ftdp-part-2"
          style={{
            borderRadius: 22,
            border: "1px solid rgba(167, 139, 250, 0.3)",
            background: "linear-gradient(180deg, rgba(16, 9, 44, 0.94), rgba(10, 5, 29, 0.96))",
            padding: "clamp(18px, 3vw, 28px)",
            display: "grid",
            gap: 22,
            boxShadow: "0 24px 64px -24px rgba(0, 0, 0, 0.7)",
          }}
        >
          <div
            style={{
              borderRadius: 16,
              border: "1px solid rgba(167, 139, 250, 0.35)",
              background: "linear-gradient(135deg, rgba(124, 92, 255, 0.2), rgba(96, 165, 250, 0.12))",
              padding: "16px 22px",
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
            }}
          >
            <h2
              id="ftdp-part-2"
              style={{
                fontSize: "clamp(1.35rem, 2.7vw, 1.95rem)",
                fontWeight: 900,
                letterSpacing: "-0.015em",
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
                <span style={{ color: "#6ee7b7" }}>(IN 4 EASY STEPS!)</span>
              </span>
            </h2>
            <span className="v2-pill v2-pill--emerald">ZERO TRACKING · ZERO PEEPING</span>
          </div>

          {/* 2x2 Step Grid */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
              gap: 16,
            }}
          >
            {/* STEP 1 — Interactive Switches */}
            <article
              style={{
                borderRadius: 16,
                border: "1.5px solid rgba(96, 165, 250, 0.55)",
                background: "rgba(13, 10, 42, 0.9)",
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
              }}
            >
              <div
                style={{
                  padding: "11px 16px",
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

              <div style={{ padding: "20px 16px", display: "grid", gap: 16 }}>
                <div style={{ textAlign: "center", fontSize: 34, letterSpacing: "0.14em" }} aria-hidden="true">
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
                          padding: "7px 13px",
                          fontSize: 12.5,
                          fontWeight: 700,
                          cursor: "pointer",
                          transition: "all 0.15s ease",
                          border: isOn
                            ? "1.5px solid #34d399"
                            : "1.5px dashed rgba(167, 139, 250, 0.4)",
                          background: isOn ? "rgba(16, 185, 129, 0.16)" : "rgba(255, 255, 255, 0.04)",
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
                  style={{ textAlign: "center", fontSize: 11, color: "#93c5fd" }}
                >
                  Try flipping any switch above · {enabledCount}/4 categories enabled
                </div>
              </div>

              <p
                style={{
                  margin: 0,
                  padding: "0 16px 18px",
                  fontSize: 13.5,
                  lineHeight: 1.55,
                  color: "#d4cceb",
                  textAlign: "center",
                }}
              >
                You stay in control! If a switch is <strong style={{ color: "#93c5fd" }}>OFF</strong>, the rules
                mathematically block anyone from using it.
              </p>
            </article>

            {/* STEP 2 — Two Boxes (Emerald + Slate-Amber, NO PINK) */}
            <article
              style={{
                borderRadius: 16,
                border: "1.5px solid rgba(52, 211, 153, 0.55)",
                background: "rgba(11, 18, 40, 0.92)",
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
              }}
            >
              <div
                style={{
                  padding: "11px 16px",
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
                  padding: "18px 16px",
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))",
                  gap: 12,
                }}
              >
                {/* Anonymous Box */}
                <div
                  style={{
                    borderRadius: 14,
                    border: "1.5px solid rgba(52, 211, 153, 0.6)",
                    background: "rgba(16, 185, 129, 0.1)",
                    padding: "16px 12px",
                    textAlign: "center",
                    display: "grid",
                    gap: 8,
                    justifyItems: "center",
                  }}
                >
                  <div style={{ fontSize: 30 }} aria-hidden="true">🌿 📊</div>
                  <div style={{ fontSize: 12.5, fontWeight: 900, letterSpacing: "0.05em", color: "#6ee7b7" }}>
                    ANONYMOUS BOX
                  </div>
                  <div style={{ fontSize: 13, color: "#e8e0fa" }}>&ldquo;Someone liked tech news&rdquo;</div>
                  <span
                    style={{
                      borderRadius: 999,
                      background: "#34d399",
                      color: "#052218",
                      padding: "4px 11px",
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
                    border: "1.5px solid rgba(251, 191, 36, 0.6)",
                    background: "rgba(251, 191, 36, 0.08)",
                    padding: "16px 12px",
                    textAlign: "center",
                    display: "grid",
                    gap: 8,
                    justifyItems: "center",
                  }}
                >
                  <div style={{ fontSize: 30 }} aria-hidden="true">🔒 🧱</div>
                  <div style={{ fontSize: 12.5, fontWeight: 900, letterSpacing: "0.05em", color: "#fde68a" }}>
                    LOCKED PRIVATE SAFE
                  </div>
                  <div style={{ fontSize: 13, color: "#e8e0fa" }}>Name, email, IP address</div>
                  <span
                    style={{
                      borderRadius: 999,
                      background: "#fbbf24",
                      color: "#1c1000",
                      padding: "4px 11px",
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
                  padding: "0 16px 18px",
                  fontSize: 13.5,
                  lineHeight: 1.55,
                  color: "#d4cceb",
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
                border: "1.5px solid rgba(167, 139, 250, 0.58)",
                background: "rgba(18, 9, 46, 0.92)",
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
              }}
            >
              <div
                style={{
                  padding: "11px 16px",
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

              <div style={{ padding: "20px 16px", display: "grid", gap: 16 }}>
                <div style={{ textAlign: "center", fontSize: 30, letterSpacing: "0.08em" }} aria-hidden="true">
                  👀 ➜ 🧮 ➜ 📜 ➜ ⏰ ➜ ✂️
                </div>

                <div
                  style={{
                    borderRadius: 16,
                    background: "#f5f3ff",
                    color: "#180a42",
                    border: "2px solid #a78bfa",
                    padding: "12px 14px",
                    fontSize: 13.5,
                    fontWeight: 700,
                    lineHeight: 1.5,
                    textAlign: "center",
                  }}
                >
                  <div>&ldquo;Was the ad really seen? YES! ✅ Who watched it? SECRET! 🙈&rdquo;</div>
                  <div style={{ marginTop: 4, fontSize: 12.5, color: "#5b21b6" }}>
                    Plus: When a buyer&apos;s timer expires, FTDP auto-snips access! ✂️
                  </div>
                </div>
              </div>

              <p
                style={{
                  margin: 0,
                  padding: "0 16px 18px",
                  fontSize: 13.5,
                  lineHeight: 1.55,
                  color: "#d4cceb",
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
                background: "rgba(18, 12, 38, 0.92)",
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
              }}
            >
              <div
                style={{
                  padding: "11px 16px",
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

              <div style={{ padding: "18px 16px", display: "grid", gap: 14 }}>
                <div style={{ textAlign: "center", fontSize: 13.5, fontWeight: 700, color: "#f5efe2" }}>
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
                        background: "rgba(10, 6, 30, 0.85)",
                        padding: "12px 8px",
                        textAlign: "center",
                        display: "grid",
                        gap: 4,
                      }}
                    >
                      <div style={{ fontSize: 24 }} aria-hidden="true">{winner.emoji}</div>
                      <div style={{ fontSize: 12, fontWeight: 800, color: "#ffffff" }}>{winner.role}</div>
                      <div style={{ fontSize: 11.5, fontWeight: 700, color: winner.accent }}>Gets Paid!</div>
                    </div>
                  ))}
                </div>
              </div>

              <p
                style={{
                  margin: 0,
                  padding: "0 16px 18px",
                  fontSize: 13.5,
                  lineHeight: 1.55,
                  color: "#d4cceb",
                  textAlign: "center",
                }}
              >
                Everyone claims their USDC share straight to their wallet in seconds—
                <strong style={{ color: "#fde68a" }}>no 60-day waiting</strong> &amp; no greedy middlemen!
              </p>
            </article>
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 8,
              fontSize: 12.5,
              color: "#dcd4f4",
            }}
          >
            <span>
              Simple rule: Your Identity Stays Locked 🔒 · Only Math Proofs &amp; Anonymous Trends Move ✨ · Rewards
              Split Automatically 💰
            </span>
            <span className="v2-pill" style={{ fontSize: 10.5, padding: "3px 10px" }}>PART 2 OF 3</span>
          </div>
        </section>

        {/* ============================================================
            PAGE 3 OF 3 — HOW OUR REPOS FIT TOGETHER TODAY & WHAT'S NEXT
           ============================================================ */}
        <section
          aria-labelledby="ftdp-part-3"
          style={{
            borderRadius: 22,
            border: "1px solid rgba(167, 139, 250, 0.3)",
            background: "linear-gradient(180deg, rgba(16, 9, 44, 0.94), rgba(10, 5, 29, 0.96))",
            padding: "clamp(18px, 3vw, 28px)",
            display: "grid",
            gap: 20,
            boxShadow: "0 24px 64px -24px rgba(0, 0, 0, 0.7)",
          }}
        >
          <div
            style={{
              borderRadius: 16,
              border: "1px solid rgba(167, 139, 250, 0.35)",
              background: "linear-gradient(135deg, rgba(124, 92, 255, 0.22), rgba(16, 185, 129, 0.1))",
              padding: "16px 22px",
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
            }}
          >
            <h2
              id="ftdp-part-3"
              style={{
                fontSize: "clamp(1.35rem, 2.7vw, 1.95rem)",
                fontWeight: 900,
                letterSpacing: "-0.015em",
                display: "flex",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 10,
                color: "#ffffff",
              }}
            >
              <span aria-hidden="true">🏠</span>
              <span>
                HOW OUR REPOS FIT TOGETHER TODAY <span style={{ color: "#a78bfa" }}>&amp;</span>{" "}
                <span style={{ color: "#6ee7b7" }}>WHAT&apos;S NEXT!</span>
              </span>
            </h2>
            <span className="v2-pill">DEC 2026 SNAPSHOT</span>
          </div>

          {/* 3-Floor Architecture Stack */}
          <div style={{ display: "grid", gap: 12 }}>
            {/* Top Floor */}
            <div
              style={{
                borderRadius: 14,
                border: "1.5px solid rgba(251, 191, 36, 0.5)",
                background: "rgba(251, 191, 36, 0.08)",
                padding: "14px 18px",
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 14,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <span style={{ fontSize: 28 }} aria-hidden="true">🏠</span>
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 900, letterSpacing: "0.05em", color: "#fde68a" }}>
                    TOP FLOOR · APPS PEOPLE USE
                  </div>
                  <div style={{ fontSize: 12.5, color: "#dcd4f4" }}>
                    Fun consumer products (private UX &amp; design)
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {[
                  { label: "📺 Streamy", href: "https://streamy.rocks" },
                  { label: "📰 TopNews", href: "https://topnews.network" },
                  { label: "🎬 RateMyVideo", href: "https://ratemy.video" },
                ].map((app) => (
                  <a
                    key={app.label}
                    href={app.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      borderRadius: 999,
                      border: "1px solid rgba(251, 191, 36, 0.45)",
                      background: "rgba(12, 6, 32, 0.85)",
                      padding: "6px 13px",
                      fontSize: 12.5,
                      fontWeight: 700,
                      color: "#ffffff",
                      textDecoration: "none",
                    }}
                  >
                    {app.label}
                  </a>
                ))}
              </div>
            </div>

            {/* Middle Floor */}
            <div
              style={{
                borderRadius: 14,
                border: "1.5px solid rgba(167, 139, 250, 0.55)",
                background: "rgba(139, 92, 246, 0.12)",
                padding: "14px 18px",
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 14,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <span style={{ fontSize: 28 }} aria-hidden="true">⚙️</span>
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 900, letterSpacing: "0.05em", color: "#ddd6fe" }}>
                    MIDDLE FLOOR · SHARED ENGINES
                  </div>
                  <div style={{ fontSize: 12.5, color: "#dcd4f4" }}>
                    Plug-and-play ads, proofs &amp; community tools
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                <Link
                  href="/proof-of-impression"
                  style={{
                    borderRadius: 999,
                    border: "1px solid rgba(167, 139, 250, 0.55)",
                    background: "rgba(12, 6, 32, 0.85)",
                    padding: "6px 13px",
                    fontSize: 12.5,
                    fontWeight: 700,
                    color: "#ffffff",
                    textDecoration: "none",
                  }}
                >
                  🎯 Panorama (Private Ads &amp; ZK Proofs)
                </Link>
                <Link
                  href="/integrations/comment-protocol"
                  style={{
                    borderRadius: 999,
                    border: "1px solid rgba(167, 139, 250, 0.55)",
                    background: "rgba(12, 6, 32, 0.85)",
                    padding: "6px 13px",
                    fontSize: 12.5,
                    fontWeight: 700,
                    color: "#ffffff",
                    textDecoration: "none",
                  }}
                >
                  💬 Comment Protocol (Comments &amp; Tips)
                </Link>
              </div>
            </div>

            {/* Foundation */}
            <div
              style={{
                borderRadius: 14,
                border: "1.5px solid rgba(52, 211, 153, 0.6)",
                background: "rgba(16, 185, 129, 0.11)",
                padding: "14px 18px",
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 14,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <span style={{ fontSize: 28 }} aria-hidden="true">🧱</span>
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 900, letterSpacing: "0.05em", color: "#6ee7b7" }}>
                    FOUNDATION · FAIR TRADE DATA (FTDP)
                  </div>
                  <div style={{ fontSize: 12.5, color: "#dcd4f4" }}>
                    100% open-source trust layer powering everything
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {["🎛️ Consent Switches", "🔒 Locked Privacy Vault", "💰 Auto USDC Splitters"].map((pill) => (
                  <span
                    key={pill}
                    style={{
                      borderRadius: 999,
                      border: "1px solid rgba(52, 211, 153, 0.5)",
                      background: "rgba(7, 25, 24, 0.85)",
                      padding: "6px 13px",
                      fontSize: 12.5,
                      fontWeight: 700,
                      color: "#ecfdf5",
                    }}
                  >
                    {pill}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* 3 Status Cards */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
              gap: 16,
            }}
          >
            {/* Card 1 */}
            <div
              style={{
                borderRadius: 16,
                border: "1.5px solid rgba(52, 211, 153, 0.55)",
                background: "linear-gradient(180deg, rgba(10, 42, 38, 0.85), rgba(9, 14, 30, 0.94))",
                padding: "26px 20px",
                textAlign: "center",
                display: "grid",
                gap: 12,
                justifyItems: "center",
                alignContent: "space-between",
              }}
            >
              <div style={{ fontSize: 40 }} aria-hidden="true">🟢 ✅</div>
              <h3 style={{ fontSize: 17, fontWeight: 900, color: "#6ee7b7", letterSpacing: "0.03em" }}>
                BUILT &amp; CLEAN TODAY!
              </h3>
              <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6, color: "#dcd4f4" }}>
                Both FTDP and Panorama passed all cleanup checks! FTDP is public &amp; pre-configured for Panorama, and
                Panorama is live on Solana with old legacy code removed.
              </p>
              <span
                style={{
                  borderRadius: 999,
                  background: "#34d399",
                  color: "#052218",
                  padding: "6px 14px",
                  fontSize: 11.5,
                  fontWeight: 900,
                  letterSpacing: "0.05em",
                }}
              >
                PHASE 0: 100% CLEAR ✓
              </span>
            </div>

            {/* Card 2 */}
            <div
              style={{
                borderRadius: 16,
                border: "1.5px solid rgba(251, 191, 36, 0.55)",
                background: "linear-gradient(180deg, rgba(46, 30, 14, 0.72), rgba(14, 9, 32, 0.94))",
                padding: "26px 20px",
                textAlign: "center",
                display: "grid",
                gap: 12,
                justifyItems: "center",
                alignContent: "space-between",
              }}
            >
              <div style={{ fontSize: 40 }} aria-hidden="true">🟡 🔌</div>
              <h3 style={{ fontSize: 17, fontWeight: 900, color: "#fde68a", letterSpacing: "0.03em" }}>
                PLUGGING THEM IN NEXT!
              </h3>
              <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6, color: "#dcd4f4" }}>
                Right now they run neatly side-by-side. Next up: publish FTDP&apos;s toolbox packages &amp; plug
                Panorama directly into FTDP&apos;s consent checks and shared splitters!
              </p>
              <span
                style={{
                  borderRadius: 999,
                  background: "#fbbf24",
                  color: "#1c1000",
                  padding: "6px 14px",
                  fontSize: 11.5,
                  fontWeight: 900,
                  letterSpacing: "0.05em",
                }}
              >
                NEXT: PHASES 2 &amp; 3B
              </span>
            </div>

            {/* Card 3 */}
            <div
              style={{
                borderRadius: 16,
                border: "1.5px solid rgba(167, 139, 250, 0.6)",
                background: "linear-gradient(180deg, rgba(34, 18, 84, 0.85), rgba(13, 6, 36, 0.94))",
                padding: "26px 20px",
                textAlign: "center",
                display: "grid",
                gap: 12,
                justifyItems: "center",
                alignContent: "space-between",
              }}
            >
              <div style={{ fontSize: 40 }} aria-hidden="true">🚀 🎉</div>
              <h3 style={{ fontSize: 17, fontWeight: 900, color: "#ddd6fe", letterSpacing: "0.03em" }}>
                THE END RESULT!
              </h3>
              <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6, color: "#dcd4f4" }}>
                One shared privacy shield &amp; payout engine powers Streamy, TopNews &amp; RateMyVideo—build new apps{" "}
                <strong style={{ color: "#6ee7b7" }}>3× faster</strong> with half the audit cost!{" "}
                <strong style={{ color: "#fde68a" }}>\o/</strong>
              </p>
              <span
                style={{
                  borderRadius: 999,
                  background: "#a78bfa",
                  color: "#150738",
                  padding: "6px 14px",
                  fontSize: 11.5,
                  fontWeight: 900,
                  letterSpacing: "0.05em",
                }}
              >
                ONE SHIELD · EVERY APP
              </span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 8,
              fontSize: 12,
              color: "var(--v2-text-dim)",
            }}
          >
            <span>Styled in Panorama Protocol&apos;s cosmic violet, emerald &amp; parchment theme · panoramaprotocol.com</span>
            <span className="v2-pill" style={{ fontSize: 10.5, padding: "3px 10px" }}>PART 3 OF 3</span>
          </div>
        </section>

        {/* CLOSING CTA */}
        <section
          className="v2-card"
          style={{
            padding: "32px 28px",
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
