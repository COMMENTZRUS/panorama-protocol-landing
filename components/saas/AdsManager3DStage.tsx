"use client";

import React, { useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Layers,
  Plus,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Zap,
} from "lucide-react";
import { SaasButton } from "@/components/saas/saasUi";

export type AdsManagerTier = "campaign" | "adset" | "ad";

interface AdsManager3DStageProps {
  activeTier: AdsManagerTier;
  onSelectTier: (tier: AdsManagerTier) => void;
  campaignCount: number;
  adSetCount: number;
  adCount: number;
  draftCount: number;
  impressions: number;
  ctrPct: number;
  proofCoveragePct: number;
  totalSpendUsdc: number;
  totalBotSavedUsdc: number;
  botBlocked: number;
  onCreateCampaign: () => void;
  onOpenCharts?: () => void;
}

/**
 * Interactive 3D Isometric Ads Command Stage.
 * Pure GPU-accelerated CSS 3D + SVG ambient motion (zero WebGL bloat, zero innerHTML,
 * full prefers-reduced-motion support) giving advertisers an intuitive visual map
 * of Campaigns -> Ad Sets -> Verified Human Ads.
 */
export function AdsManager3DStage({
  activeTier,
  onSelectTier,
  campaignCount,
  adSetCount,
  adCount,
  draftCount,
  impressions,
  ctrPct,
  proofCoveragePct,
  totalSpendUsdc,
  totalBotSavedUsdc,
  botBlocked,
  onCreateCampaign,
  onOpenCharts,
}: AdsManager3DStageProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, mx: 50, my: 50, hovered: false });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 10,
      ry: (px - 0.5) * 14,
      mx: Math.round(px * 100),
      my: Math.round(py * 100),
      hovered: true,
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, mx: 50, my: 50, hovered: false });
  };

  const layers: Array<{
    id: AdsManagerTier;
    step: string;
    title: string;
    count: number;
    metric: string;
    accent: string;
    glow: string;
    floatClass: string;
    zOffset: number;
    yOffset: number;
  }> = [
    {
      id: "campaign",
      step: "TIER 01",
      title: "Campaigns",
      count: campaignCount,
      metric: `$${totalSpendUsdc.toFixed(2)} USDC · 96.5% media`,
      accent: "#60a5fa",
      glow: "rgba(96, 165, 250, 0.35)",
      floatClass: "ads3d-float-1",
      zOffset: 54,
      yOffset: -46,
    },
    {
      id: "adset",
      step: "TIER 02",
      title: "Ad Sets & Audiences",
      count: adSetCount,
      metric: "Zero-PII Geo · 1.85× Attention · Dayparting",
      accent: "#a78bfa",
      glow: "rgba(167, 139, 250, 0.35)",
      floatClass: "ads3d-float-2",
      zOffset: 24,
      yOffset: 2,
    },
    {
      id: "ad",
      step: "TIER 03",
      title: "Verified Human Ads",
      count: adCount,
      metric: `${proofCoveragePct}% RISC Zero · ${botBlocked} bots blocked`,
      accent: "#34d399",
      glow: "rgba(52, 211, 153, 0.38)",
      floatClass: "ads3d-float-3",
      zOffset: -6,
      yOffset: 50,
    },
  ];

  if (collapsed) {
    return (
      <div
        className="ads3d-stage ads3d-stage--compact"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 10,
          padding: "10px 16px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <span className="ads3d-live-pill">
            <span className="ads3d-pulse-dot" /> Live 3D Ad Engine
          </span>
          <span style={{ fontSize: 12.5, color: "#d8ccec" }}>
            <strong style={{ color: "#93c5fd" }}>{campaignCount}</strong> campaigns →{" "}
            <strong style={{ color: "#c4b5fd" }}>{adSetCount}</strong> ad sets →{" "}
            <strong style={{ color: "#6ee7b7" }}>{adCount}</strong> ads ·{" "}
            <strong style={{ color: "#fde68a" }}>${totalBotSavedUsdc.toFixed(2)}</strong> bot spend saved
          </span>
        </div>
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          className="ads3d-collapse-btn"
          aria-expanded={false}
        >
          <Sparkles className="w-3.5 h-3.5" /> Expand 3D Stage <ChevronDown className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  return (
    <section
      className="ads3d-stage"
      aria-label="Interactive 3D Ads Command Center"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {/* Dynamic cursor-reactive ambient spotlight */}
      <div
        aria-hidden="true"
        className="ads3d-ambient-glow"
        style={{
          background: tilt.hovered
            ? `radial-gradient(circle at ${tilt.mx}% ${tilt.my}%, rgba(124, 92, 255, 0.24) 0%, rgba(52, 211, 153, 0.1) 28%, transparent 62%)`
            : "radial-gradient(circle at 78% 32%, rgba(96, 165, 250, 0.22) 0%, rgba(52, 211, 153, 0.12) 32%, transparent 66%)",
        }}
      />

      <div className="ads3d-stage-grid">
        {/* LEFT COLUMN: Intuitive Plain-English Command Deck */}
        <div style={{ display: "grid", gap: 14, alignContent: "center", position: "relative", zIndex: 2 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <span className="ads3d-live-pill">
                <span className="ads3d-pulse-dot" /> Live Mainnet-Beta · 0 Cookies · RISC Zero 3.1
              </span>
              {draftCount > 0 ? (
                <span className="ads3d-draft-pill">
                  <Zap className="w-3 h-3" /> {draftCount} Staged Draft{draftCount === 1 ? "" : "s"}
                </span>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              className="ads3d-collapse-btn"
              aria-expanded={true}
            >
              Hide 3D <ChevronUp className="w-3.5 h-3.5" />
            </button>
          </div>

          <div style={{ display: "grid", gap: 5 }}>
            <h3
              style={{
                margin: 0,
                fontSize: "clamp(1.15rem, 2vw, 1.45rem)",
                fontWeight: 800,
                letterSpacing: "-0.02em",
                background: "linear-gradient(95deg, #ffffff 0%, #dcd0ff 48%, #6ee7b7 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              3-Tier Verified Ads Command Center
            </h3>
            <p style={{ margin: 0, fontSize: 13, color: "#cfc3ec", lineHeight: 1.5, maxWidth: 520 }}>
              Click any floating 3D layer to jump straight between <strong style={{ color: "#93c5fd" }}>Campaigns</strong>,{" "}
              <strong style={{ color: "#c4b5fd" }}>Ad Sets</strong>, and <strong style={{ color: "#6ee7b7" }}>Ads</strong>.
              Every billed view is math-verified on RISC Zero — fake bot traffic is auto-refunded.
            </p>
          </div>

          {/* Interactive Tier Flow Strip */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 8 }}>
            {[
              {
                id: "campaign" as const,
                label: "Campaigns",
                count: campaignCount,
                sub: `$${totalSpendUsdc.toFixed(2)} spend`,
                accent: "#60a5fa",
                icon: <Layers className="w-3.5 h-3.5" />,
              },
              {
                id: "adset" as const,
                label: "Ad Sets",
                count: adSetCount,
                sub: "Geo & Attention",
                accent: "#a78bfa",
                icon: <Target className="w-3.5 h-3.5" />,
              },
              {
                id: "ad" as const,
                label: "Verified Ads",
                count: adCount,
                sub: `${ctrPct}% CTR · ${impressions.toLocaleString()} views`,
                accent: "#34d399",
                icon: <ShieldCheck className="w-3.5 h-3.5" />,
              },
            ].map((item) => {
              const isSelected = activeTier === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTier(item.id)}
                  className={`ads3d-tier-card ${isSelected ? "ads3d-tier-card--active" : ""}`}
                  style={{
                    borderColor: isSelected ? item.accent : "rgba(167, 139, 250, 0.24)",
                    boxShadow: isSelected
                      ? `0 8px 22px rgba(4, 2, 18, 0.55), 0 0 18px ${item.accent}33, inset 0 1px 0 rgba(255,255,255,0.22)`
                      : undefined,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
                    <span style={{ color: item.accent, display: "inline-flex", alignItems: "center", gap: 5, fontSize: 11.5, fontWeight: 700 }}>
                      {item.icon} {item.label}
                    </span>
                    <span
                      style={{
                        fontSize: 13,
                        fontWeight: 800,
                        color: "#ffffff",
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      {item.count}
                    </span>
                  </div>
                  <div style={{ fontSize: 11, color: "#b8a8e8", textAlign: "left", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {item.sub}
                  </div>
                </button>
              );
            })}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <SaasButton
              variant="primary"
              size="md"
              accentBg="linear-gradient(135deg, #34d399 0%, #22d3ee 100%)"
              accentColor="#042219"
              onClick={onCreateCampaign}
              style={{ boxShadow: "0 8px 24px rgba(52, 211, 153, 0.32)" }}
            >
              <Plus className="w-4 h-4" /> Launch 3-Tier Campaign
            </SaasButton>
            {onOpenCharts ? (
              <SaasButton variant="secondary" size="md" onClick={onOpenCharts}>
                <TrendingUp className="w-3.5 h-3.5" /> 3D Delivery Curves
              </SaasButton>
            ) : null}
            <span style={{ fontSize: 11.5, color: "#6ee7b7", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 4 }}>
              <ShieldCheck className="w-3.5 h-3.5" /> ${totalBotSavedUsdc.toFixed(2)} saved from bots
            </span>
          </div>
        </div>

        {/* RIGHT COLUMN: Interactive 3D Isometric Holographic Stack */}
        <div className="ads3d-viewport" aria-label="Interactive 3D Campaign Hierarchy Stack">
          <div
            className="ads3d-scene"
            style={{
              transform: `rotateX(${(54 + tilt.rx * 0.45).toFixed(2)}deg) rotateZ(${(-32 + tilt.ry * 0.55).toFixed(2)}deg)`,
            }}
          >
            {/* Glowing 3D Floor Reflection Grid */}
            <div className="ads3d-floor-grid" aria-hidden="true" />

            {/* Orbiting Solana USDC & RISC Zero Proof Ring */}
            <div className="ads3d-orbit-ring" aria-hidden="true">
              <span className="ads3d-orbit-orb ads3d-orbit-orb--emerald" />
              <span className="ads3d-orbit-orb ads3d-orbit-orb--blue" />
              <span className="ads3d-orbit-orb ads3d-orbit-orb--amber" />
            </div>

            {/* Vertical Holographic Proof Beam */}
            <div className="ads3d-beam" aria-hidden="true" />

            {/* 3 Interactive Floating 3D Glass Planes */}
            {layers.map((layer) => {
              const isSelected = activeTier === layer.id;
              return (
                <button
                  key={layer.id}
                  type="button"
                  onClick={() => onSelectTier(layer.id)}
                  className={`ads3d-plane ${layer.floatClass} ${isSelected ? "ads3d-plane--active" : ""}`}
                  style={{
                    ["--ads3d-z" as string]: `${layer.zOffset + (isSelected ? 12 : 0)}px`,
                    ["--ads3d-y" as string]: `${layer.yOffset}px`,
                    ["--ads3d-accent" as string]: layer.accent,
                    ["--ads3d-glow" as string]: layer.glow,
                  }}
                >
                  <div className="ads3d-plane-top">
                    <span className="ads3d-plane-step" style={{ color: layer.accent }}>
                      {layer.step}
                    </span>
                    <span
                      className="ads3d-plane-count"
                      style={{
                        background: `${layer.accent}24`,
                        borderColor: `${layer.accent}77`,
                        color: "#ffffff",
                      }}
                    >
                      {layer.count}
                    </span>
                  </div>
                  <div className="ads3d-plane-title">{layer.title}</div>
                  <div className="ads3d-plane-metric">{layer.metric}</div>
                  {/* Illuminated 3D side edge bar */}
                  <span
                    aria-hidden="true"
                    className="ads3d-plane-edge"
                    style={{
                      background: `linear-gradient(90deg, ${layer.accent}, rgba(255,255,255,0.6), ${layer.accent})`,
                    }}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
