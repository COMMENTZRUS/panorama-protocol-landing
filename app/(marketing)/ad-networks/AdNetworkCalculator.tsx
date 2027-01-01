"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";

export function AdNetworkCalculator() {
  const [monthlySpend, setMonthlySpend] = useState(50000);
  const [operatorFeePct, setOperatorFeePct] = useState(10);
  const protocolFeePct = 3.5;
  const publisherPct = Number((100 - protocolFeePct - operatorFeePct).toFixed(1));

  const operatorMonthly = (monthlySpend * operatorFeePct) / 100;
  const publisherMonthly = (monthlySpend * publisherPct) / 100;
  const protocolMonthly = (monthlySpend * protocolFeePct) / 100;
  const totalFeePct = Number((operatorFeePct + protocolFeePct).toFixed(1));
  const legacyTakeUsd = monthlySpend * 0.45;
  const extraSavedForPublishers = Math.max(0, legacyTakeUsd - (operatorMonthly + protocolMonthly));

  return (
    <div
      className="v2-card"
      style={{
        padding: "26px 28px",
        borderColor: "rgba(167, 139, 250, 0.4)",
        background: "linear-gradient(145deg, rgba(30, 14, 78, 0.9), rgba(11, 5, 32, 0.96))",
        display: "grid",
        gap: 20,
      }}
    >
      <div style={{ display: "grid", gap: 6 }}>
        <div className="v2-eyebrow" style={{ color: "#6ee7b7" }}>
          Interactive 3-Way Economics Simulator
        </div>
        <h2 style={{ margin: 0, fontSize: 24, color: "#ffffff" }}>
          Set Your Own Fee on Top of Panorama&apos;s 3.5% Base
        </h2>
        <p style={{ margin: 0, fontSize: 14, color: "#d8ccec" }}>
          See how much recurring USDC commission your network earns — while still paying publishers far more than legacy
          ad-tech&apos;s 35%–50% middleman tax.
        </p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 18 }}>
        <label style={{ display: "grid", gap: 8, fontSize: 13.5, color: "#ece4fb" }}>
          <span>
            Monthly Ad Spend Across Your Network:{" "}
            <strong style={{ color: "#ffffff" }}>${monthlySpend.toLocaleString()}</strong>
          </span>
          <input
            type="range"
            min={5000}
            max={500000}
            step={5000}
            value={monthlySpend}
            onChange={(e) => setMonthlySpend(Number(e.target.value))}
          />
        </label>

        <label style={{ display: "grid", gap: 8, fontSize: 13.5, color: "#ece4fb" }}>
          <span>
            Your Network Operator Fee:{" "}
            <strong style={{ color: "#c4b5fd" }}>{operatorFeePct.toFixed(1)}%</strong> (0% – 25% cap)
          </span>
          <input
            type="range"
            min={0}
            max={25}
            step={0.5}
            value={operatorFeePct}
            onChange={(e) => setOperatorFeePct(Number(e.target.value))}
          />
        </label>
      </div>

      {/* Live 3-Way Split Bar */}
      <div style={{ display: "grid", gap: 8 }}>
        <div
          style={{
            height: 16,
            borderRadius: 999,
            overflow: "hidden",
            display: "flex",
            background: "rgba(255,255,255,0.08)",
            border: "1px solid rgba(255,255,255,0.12)",
          }}
        >
          <div style={{ width: `${publisherPct}%`, background: "linear-gradient(90deg, #10b981, #34d399)" }} />
          {operatorFeePct > 0 ? (
            <div style={{ width: `${operatorFeePct}%`, background: "linear-gradient(90deg, #8b5cf6, #c084fc)" }} />
          ) : null}
          <div style={{ width: `${protocolFeePct}%`, background: "#fbbf24" }} />
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 18, fontSize: 13, color: "#e5dcf8" }}>
          <span>
            <strong style={{ color: "#6ee7b7" }}>{publisherPct}%</strong> Publishers (${publisherMonthly.toLocaleString("en-US", { maximumFractionDigits: 0 })}/mo)
          </span>
          <span>
            <strong style={{ color: "#d8b4fe" }}>{operatorFeePct.toFixed(1)}%</strong> Your Network (${operatorMonthly.toLocaleString("en-US", { maximumFractionDigits: 0 })}/mo)
          </span>
          <span>
            <strong style={{ color: "#fde047" }}>3.5%</strong> Panorama Base (${protocolMonthly.toLocaleString("en-US", { maximumFractionDigits: 0 })}/mo)
          </span>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12 }}>
        <div
          style={{
            padding: 16,
            borderRadius: 14,
            background: "rgba(139, 92, 246, 0.16)",
            border: "1px solid rgba(192, 132, 252, 0.35)",
          }}
        >
          <div style={{ fontSize: 12, color: "#d8b4fe", fontWeight: 700 }}>YOUR ANNUAL USDC REVENUE</div>
          <div style={{ fontSize: 26, fontWeight: 900, color: "#ffffff", marginTop: 4 }}>
            ${(operatorMonthly * 12).toLocaleString("en-US", { maximumFractionDigits: 0 })}
          </div>
          <div style={{ fontSize: 12, color: "#c9bce9", marginTop: 2 }}>Auto-settled per verified batch</div>
        </div>

        <div
          style={{
            padding: 16,
            borderRadius: 14,
            background: "rgba(16, 185, 129, 0.14)",
            border: "1px solid rgba(52, 211, 153, 0.32)",
          }}
        >
          <div style={{ fontSize: 12, color: "#6ee7b7", fontWeight: 700 }}>COMBINED TAKE RATE</div>
          <div style={{ fontSize: 26, fontWeight: 900, color: "#ffffff", marginTop: 4 }}>{totalFeePct}%</div>
          <div style={{ fontSize: 12, color: "#c9bce9", marginTop: 2 }}>vs. 35%–50% legacy ad-tech tax</div>
        </div>

        <div
          style={{
            padding: 16,
            borderRadius: 14,
            background: "rgba(59, 130, 246, 0.14)",
            border: "1px solid rgba(96, 165, 250, 0.32)",
          }}
        >
          <div style={{ fontSize: 12, color: "#93c5fd", fontWeight: 700 }}>EXTRA VALUE KEPT BY SITES</div>
          <div style={{ fontSize: 26, fontWeight: 900, color: "#ffffff", marginTop: 4 }}>
            +${extraSavedForPublishers.toLocaleString("en-US", { maximumFractionDigits: 0 })}/mo
          </div>
          <div style={{ fontSize: 12, color: "#c9bce9", marginTop: 2 }}>Compared to 45% legacy DSP/SSP</div>
        </div>
      </div>

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
        <Link href="/saas/network" className="v2-btn-primary">
          <Sparkles className="w-4 h-4" aria-hidden="true" /> Launch Your Ad Network Now <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
        <Link href="/join/panorama-open" className="v2-btn-secondary">
          Preview a Branded /join Page
        </Link>
      </div>
    </div>
  );
}
