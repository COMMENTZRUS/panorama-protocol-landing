"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, CheckCircle2, Lock, ShieldCheck, Split, Terminal } from "lucide-react";
import { FtdpZeroPiiBadge } from "@/components/saas/FtdpZeroPiiBadge";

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

const FTDP_OWNERSHIP = [
  "User consent switches (Stats, News, AI, Fair Ads) enforced automatically—in Living History, open Settings → Opt-In Consent (and Quiet OfferBox via the small gift box icon in the bottom-right corner) or force-revoke directly on Solana L1 anytime with signed sub-processor deletion certificates.",
  "Built directly into Panorama's single website ad embed (or standalone FTDP snippet https://fairtradedata.org/sdk/ftdp-snippet.js v1.7.0) with our Verified Permission manifest (/.well-known/ftdp-consent.json), Post-SSL headers (X-FTDP-Consent-Proof / X-FTDP-Receipt / X-FTDP-Manifest), and versioned regional legal wording (2026-04-v1).",
  "Strict wall between your Locked Private Safe (name, email, IP address—encrypted with optional user-held x-ftdp-user-vault-key and never shared) and anonymous trend cohorts safe for ad matching or AI queries.",
  "4 canonical pay-per-query Data Unions ($0.15–$0.50 USDC/query + 24h / 30d / annual passes) — including du_ai_training_verified ($0.50/query for Living History App v3.6.0 & verified B2B websites) and ftdp-panorama-behavioral-ad-union ($0.25/query) — paying 96.5% to participating websites & publishers and 3.5% to the Fair Trade Data Foundation.",
];

const PANORAMA_OWNERSHIP = [
  "Open, instant ad matching for websites, videos, and AI chat apps — every ad gets a one-time tamper-proof digital ticket.",
  "Real-attention checks right in the browser (at least 45% visible for 0.75s on banners, watch checkpoints on video, verified citations in AI chats).",
  "RISC Zero 3.1 verification for all 6 circuits (VIEWABILITY_V1, PLAYBACK_QUARTILES_V1, DYNAMIC_RENDER_V1, AGENT_CITATION_V1, HUMAN_TRAFFIC_V1 & CREATOR_ATTRIBUTION_V1) — proving real human views and multi-touch lift without storing who watched.",
  "Click Bounties, Creator Studio (paid video briefs + AI Studio), AI Campaign Agents (16 hosted MCP tools + Kill Switch), and instant 96.5% Solana payouts (3.5% fee).",
];

export function FtdpExplainer() {
  const [switches, setSwitches] = useState<Record<SwitchKey, boolean>>(DEFAULT_SWITCHES);

  const toggleSwitch = (key: SwitchKey) => {
    setSwitches((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const enabledCount = Object.values(switches).filter(Boolean).length;

  return (
    <div style={{ paddingTop: 52, paddingBottom: 32 }}>
      <div className="v2-container" style={{ display: "grid", gap: 44 }}>
        {/* ============================================================
            HERO INTRO — PLAIN-ENGLISH OVERVIEW OF FTDP × PANORAMA
           ============================================================ */}
        <section style={{ maxWidth: 880, display: "grid", gap: 18 }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <span className="v2-pill v2-pill--emerald">
              <span className="v2-live-dot" /> 🛡️ Fair Trade Data Protocol (FTDP) × Panorama
            </span>
            <span className="v2-pill">🔒 Zero Tracking · ⚡ Solana Mainnet · 🧮 RISC Zero PoI</span>
          </div>

          <h1 className="v2-display" style={{ fontSize: "clamp(2.1rem, 4.4vw, 3.6rem)" }}>
            Fair Trade Data Protocol &amp; Panorama:{" "}
            <span className="v2-gradient-text">Privacy-First Ads, Fairly Split.</span>
          </h1>

          <p style={{ margin: 0, fontSize: 17, lineHeight: 1.68, color: "var(--v2-text-muted)" }}>
            Traditional online advertising forces a broken trade-off: either advertisers fly blind and fund bot traffic,
            or ad brokers harvest personal browsing histories and take 30%–50% of every dollar.{" "}
            <strong style={{ color: "#ffffff" }}>Fair Trade Data Protocol (FTDP)</strong> and{" "}
            <strong style={{ color: "#ffffff" }}>Panorama Protocol</strong> solve this by separating{" "}
            <strong style={{ color: "#6ee7b7" }}>personal privacy &amp; consent</strong> from{" "}
            <strong style={{ color: "#c4b5fd" }}>ad delivery &amp; verification</strong>—so neither layer can surveil
            users or fake results.
          </p>

          <p style={{ margin: 0, fontSize: 15.5, lineHeight: 1.68, color: "var(--v2-text-muted)" }}>
            Think of <strong style={{ color: "#6ee7b7" }}>FTDP</strong> as the open-source privacy vault and consent
            switchboard underneath the ecosystem: it locks personal identifiers (name, email, IP address) away in an
            encrypted safe and only exposes anonymous, opt-in trend signals when a user turns a switch ON.{" "}
            <strong style={{ color: "#c4b5fd" }}>Panorama Protocol</strong> runs on top as the verifiable ad network—matching
            campaigns to those anonymous signals, proving real screen visibility through Zero-Knowledge math, and
            instantly splitting <strong style={{ color: "#fde68a" }}>96.5%</strong> of FTDP Data Union spend to
            participating verified websites &amp; publishers (and <strong style={{ color: "#c4b5fd" }}>3.5%</strong> to
            the Fair Trade Data Foundation) on Solana.
          </p>
        </section>

        {/* ============================================================
            NATIVELY CODED 4-STEP INTERACTIVE WALKTHROUGH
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
              padding: "16px 22px",
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 14,
            }}
          >
            <h2
              id="ftdp-how-it-works"
              style={{
                fontSize: "clamp(1.3rem, 2.5vw, 1.85rem)",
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
                You stay in control! In Living History, open{" "}
                <strong style={{ color: "#93c5fd" }}>Settings → Opt-In Consent</strong> (and click the small gift box
                icon in the bottom-right corner for <strong style={{ color: "#6ee7b7" }}>Quiet OfferBox</strong>) — if
                a switch is <strong style={{ color: "#93c5fd" }}>OFF</strong>, the rules mathematically block anyone
                from using it.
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
                  🏢 💵 Advertiser Pays ➜ Only <strong style={{ color: "#fde68a" }}>3.5% Fee</strong> ➜{" "}
                  <strong style={{ color: "#6ee7b7" }}>96.5% Auto-Splits!</strong>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 150px), 1fr))",
                    gap: 10,
                  }}
                >
                  {[
                    { emoji: "🌐", role: "Participating Sites", accent: "#60a5fa" },
                    { emoji: "📰", role: "Publishers", accent: "#a78bfa" },
                    { emoji: "🎬", role: "Creators", accent: "#34d399" },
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
                <strong style={{ color: "#fde68a" }}>100% of the 96.5% FTDP publisher pool</strong> goes to verified B2B
                websites &amp; publishers (3.5% Fair Trade Data Foundation)!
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

        <FtdpZeroPiiBadge showRevocationStatus />

        {/* ============================================================
            POST-SSL VERIFIED PERMISSION & COMPLIANCE BACKBONE
           ============================================================ */}
        <section className="v2-card" style={{ padding: 28, display: "grid", gap: 18, borderColor: "rgba(52, 211, 153, 0.32)" }}>
          <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
            <div style={{ maxWidth: 740, display: "grid", gap: 6 }}>
              <div className="v2-eyebrow" style={{ color: "#6ee7b7" }}>
                🔐 Post-SSL Verified Permission · Live on panoramaprotocol.com
              </div>
              <h2 style={{ margin: 0, fontSize: "clamp(1.5rem, 2.7vw, 2.05rem)", fontWeight: 800, color: "#ffffff" }}>
                Like HTTPS for Your Permission — Automatic, Regional &amp; Instant to Revoke
              </h2>
              <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.65, color: "var(--v2-text-muted)" }}>
                HTTPS proves a website is encrypted. FTDP&apos;s <strong style={{ color: "#ffffff" }}>Post-SSL Compliance Backbone</strong>{" "}
                proves a website actually respects your consent — with live permission manifests, auto-matched regional
                legal wording, quiet-hours protection, and signed deletion receipts (USDC-only, zero utility tokens).
              </p>
            </div>
            <a
              href="/.well-known/ftdp-consent.json"
              target="_blank"
              rel="noopener noreferrer"
              className="v2-btn-secondary"
              style={{ fontSize: 13 }}
            >
              Inspect Live Consent Manifest
              <ArrowUpRight className="w-4 h-4 text-emerald-300" />
            </a>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))",
              gap: 14,
            }}
          >
            {[
              {
                eyebrow: "🔓 VERIFIED PERMISSION PADLOCK",
                title: "Public Consent Manifest (/.well-known/ftdp-consent.json)",
                body: "Panorama publishes a live, machine-checkable consent manifest (ftdp-consent-manifest.v1) so browsers and the Living History extension verify our zero-PII rules and light up the Verified Permission padlock automatically.",
                accent: "#34d399",
              },
              {
                eyebrow: "🌍 REGIONAL LEGAL WORDING (2026-04-v1)",
                title: "Auto-Matched for GDPR, CCPA, TCPA & EU AI Act",
                body: "Signup, creator, and advertiser consent boxes automatically load exact up-to-date legal wording for your region and snapshot both opt-in and opt-out wording hashes — no stale boilerplate.",
                accent: "#60a5fa",
              },
              {
                eyebrow: "🧾 INSTANT DELETION CERTIFICATES (60s SLA)",
                title: "Revoke Once, Erased Everywhere With Proof",
                body: "Whenever someone revokes consent, Panorama immediately suppresses their salted hash across local records and attribution rooms and returns a signed deletion acknowledgment toward a public chain-of-custody certificate.",
                accent: "#c084fc",
              },
              {
                eyebrow: "⏰ POST-SSL HEADERS & SEND-GATE",
                title: "Verifiable Headers & TCPA Quiet Hours Built In",
                body: "Outbound webhooks and partner calls carry verifiable permission headers (X-FTDP-Consent-Proof, X-FTDP-Receipt, X-FTDP-Manifest), while Send-Gate blocks revoked hashes and enforces TCPA quiet hours before email or SMS blasts.",
                accent: "#fbbf24",
              },
            ].map((item) => (
              <div
                key={item.title}
                style={{
                  borderRadius: 14,
                  border: `1px solid ${item.accent}44`,
                  background: "rgba(9, 4, 28, 0.74)",
                  padding: 18,
                  display: "grid",
                  gap: 8,
                  alignContent: "start",
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: "0.06em", color: item.accent }}>
                  {item.eyebrow}
                </div>
                <div style={{ fontSize: 15, fontWeight: 800, color: "#ffffff", lineHeight: 1.3 }}>
                  {item.title}
                </div>
                <p style={{ margin: 0, fontSize: 13.2, lineHeight: 1.58, color: "var(--v2-text-muted)" }}>
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* ============================================================
            VERBAL DEEP-DIVE — DIVISION OF RESPONSIBILITIES
           ============================================================ */}
        <section style={{ display: "grid", gap: 22 }}>
          <div style={{ maxWidth: 760, display: "grid", gap: 8 }}>
            <div className="v2-eyebrow" style={{ color: "#6ee7b7" }}>🤝 Two Specialized Layers, One Seamless Experience</div>
            <h2 style={{ fontSize: "clamp(1.65rem, 3vw, 2.3rem)", fontWeight: 800, color: "#ffffff" }}>
              What Each Protocol Owns Under the Hood
            </h2>
            <p style={{ margin: 0, fontSize: 15.5, lineHeight: 1.65, color: "var(--v2-text-muted)" }}>
              By keeping user consent and encrypted personal vaults inside <strong style={{ color: "#ffffff" }}>FTDP</strong>{" "}
              while running ad delivery, Proof of Impression, and Solana settlement inside{" "}
              <strong style={{ color: "#ffffff" }}>Panorama Protocol</strong>, every participant gets cryptographic
              guarantees without trusting a single centralized ad broker.
            </p>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(310px, 1fr))",
              gap: 18,
            }}
          >
            {/* FTDP Card */}
            <div
              className="v2-card"
              style={{
                padding: 26,
                display: "grid",
                gap: 14,
                alignContent: "start",
                borderColor: "rgba(52, 211, 153, 0.35)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 11,
                    display: "grid",
                    placeItems: "center",
                    background: "rgba(16, 185, 129, 0.16)",
                    border: "1px solid rgba(52, 211, 153, 0.45)",
                    color: "#34d399",
                  }}
                >
                  <Lock className="w-5 h-5" />
                </span>
                <div>
                  <div className="v2-eyebrow" style={{ color: "#6ee7b7" }}>🛡️ Privacy &amp; Consent Foundation</div>
                  <h3 style={{ fontSize: 19, fontWeight: 800, color: "#ffffff" }}>Fair Trade Data Protocol (FTDP)</h3>
                </div>
              </div>

              <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.65, color: "var(--v2-text-muted)" }}>
                FTDP is the 100% open-source trust layer sitting beneath consumer apps like{" "}
                <strong style={{ color: "#ffffff" }}>TopNews.network</strong>,{" "}
                <strong style={{ color: "#ffffff" }}>Streamy.rocks</strong>, and{" "}
                <strong style={{ color: "#ffffff" }}>RateMy.video</strong>. It ensures people—not platforms—decide
                what anonymous signals can be used and guarantees private data stays permanently locked away.
              </p>

              <div style={{ display: "grid", gap: 10, paddingTop: 4 }}>
                {FTDP_OWNERSHIP.map((item) => (
                  <div key={item} style={{ display: "flex", alignItems: "flex-start", gap: 9, fontSize: 13.5, lineHeight: 1.55, color: "#e5defa" }}>
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Panorama Card */}
            <div
              className="v2-card"
              style={{
                padding: 26,
                display: "grid",
                gap: 14,
                alignContent: "start",
                borderColor: "rgba(167, 139, 250, 0.38)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 11,
                    display: "grid",
                    placeItems: "center",
                    background: "rgba(139, 92, 246, 0.18)",
                    border: "1px solid rgba(167, 139, 250, 0.5)",
                    color: "#a78bfa",
                  }}
                >
                  <Split className="w-5 h-5" />
                </span>
                <div>
                  <div className="v2-eyebrow" style={{ color: "#c4b5fd" }}>🎯 Verifiable Ad &amp; Payout Engine</div>
                  <h3 style={{ fontSize: 19, fontWeight: 800, color: "#ffffff" }}>Panorama Protocol</h3>
                </div>
              </div>

              <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.65, color: "var(--v2-text-muted)" }}>
                Panorama plugs directly into FTDP&apos;s anonymous signals and consent checks to deliver honest display,
                video, and AI chat ads, fixed-price Click Bounties, and paid creator video briefs. Advertisers get
                proof of real human attention, while publishers, creators, and opt-in contributors receive 96.5%
                automatically in seconds.
              </p>

              <div style={{ display: "grid", gap: 10, paddingTop: 4 }}>
                {PANORAMA_OWNERSHIP.map((item) => (
                  <div key={item} style={{ display: "flex", alignItems: "flex-start", gap: 9, fontSize: 13.5, lineHeight: 1.55, color: "#e5defa" }}>
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-violet-400" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================
            WHY IT MATTERS — ECOSYSTEM NARRATIVE
           ============================================================ */}
        <section className="v2-card" style={{ padding: 28, display: "grid", gap: 16 }}>
          <div className="v2-eyebrow" style={{ color: "#fbbf24" }}>🌍 Why This Matters Across Every App</div>
          <h2 style={{ fontSize: "clamp(1.45rem, 2.5vw, 2rem)", fontWeight: 800, color: "#ffffff" }}>
            One Shared Privacy Shield Powers the Whole Ecosystem
          </h2>
          <p style={{ margin: 0, fontSize: 15, lineHeight: 1.7, color: "var(--v2-text-muted)" }}>
            Instead of rebuilding fragile tracking scripts, custom consent pop-ups, and manual payout spreadsheets for
            every product, apps across the ecosystem—including{" "}
            <strong style={{ color: "#ffffff" }}>TopNews.network</strong>,{" "}
            <strong style={{ color: "#ffffff" }}>Streamy.rocks</strong>,{" "}
            <strong style={{ color: "#ffffff" }}>RateMy.video</strong>, and{" "}
            <strong style={{ color: "#ffffff" }}>CommentProtocol.com</strong>—inherit the exact same FTDP privacy rules
            and Panorama settlement rails.
          </p>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: 14,
              paddingTop: 4,
            }}
          >
            {[
              {
                title: "🔐 For Viewers & Communities",
                body: "Your name, email, and IP never leave your encrypted FTDP vault. In Living History App (v3.6.0), open Settings → Opt-In Consent (and click the small gift box icon in the bottom-right corner for Quiet OfferBox) or force-revoke directly on Solana L1 at any time — 100% of the 96.5% FTDP publisher pool funds verified B2B websites you support.",
                accent: "#60a5fa",
              },
              {
                title: "📰 For Publishers & Creators",
                body: "Keep 96.5% of ad and data revenue (3.5% Fair Trade Data Foundation fee on FTDP Data Unions) with zero third-party cookie bloat, custom ad sizes, and automatic instant Solana payouts across verified websites and publisher groups.",
                accent: "#34d399",
              },
              {
                title: "📣 For Advertisers & Brands",
                body: "Reach high-intent, opt-in anonymous cohorts with zero compliance risk, RISC Zero Proof-of-Impression delivery receipts, and automatic access expiration enforced by FTDP.",
                accent: "#a78bfa",
              },
            ].map((card) => (
              <div
                key={card.title}
                style={{
                  borderRadius: 14,
                  border: `1px solid ${card.accent}44`,
                  background: "rgba(9, 4, 28, 0.72)",
                  padding: 18,
                  display: "grid",
                  gap: 8,
                  alignContent: "start",
                }}
              >
                <div style={{ fontSize: 15, fontWeight: 800, color: card.accent }}>{card.title}</div>
                <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6, color: "var(--v2-text-muted)" }}>
                  {card.body}
                </p>
              </div>
            ))}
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
          <div style={{ maxWidth: 600, display: "grid", gap: 6 }}>
            <div className="v2-eyebrow" style={{ color: "#6ee7b7", display: "inline-flex", alignItems: "center", gap: 6 }}>
              <ShieldCheck className="w-3.5 h-3.5" /> 🛡️ Explore Both Protocols Live
            </div>
            <h2 style={{ fontSize: 22, fontWeight: 800, color: "#ffffff" }}>
              See Privacy-First Ads &amp; Fair Splits in Action 🚀
            </h2>
            <p style={{ margin: 0, fontSize: 14.5, color: "var(--v2-text-muted)", lineHeight: 1.6 }}>
              Browse all 4 canonical FTDP v3.6.0 Data Unions, add Panorama&apos;s 1-snippet embed (with FTDP built right in), or
              watch a live Proof-of-Impression ad verify in real time.
            </p>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            <Link href="/saas/publisher" className="v2-btn-emerald">
              📰 Open Publisher Studio
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link href="/marketplace" className="v2-btn-primary">
              🛒 Browse 4 Data Unions
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="https://fairtradedata.org"
              target="_blank"
              rel="noopener noreferrer"
              className="v2-btn-secondary"
            >
              🛡️ FairTradeData.org
              <ArrowUpRight className="w-4 h-4 text-emerald-300" />
            </a>
            <Link href="/demo" className="v2-btn-secondary">
              🧪 Live Ad Demo
            </Link>
            <Link href="/docs" className="v2-btn-secondary">
              <Terminal className="w-4 h-4" />
              Docs
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
