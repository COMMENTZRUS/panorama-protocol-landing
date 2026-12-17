"use client";

import React, { useId, useMemo, useState } from "react";

export interface TrendPoint {
  label: string;
  primary: number;
  secondary?: number;
  subLabel?: string;
}

export interface DonutSlice {
  id: string;
  label: string;
  value: number;
  color: string;
  detail?: string;
}

/**
 * Glassmorphic KPI card with subtle accent glow and optional delta pill.
 */
export function KpiGlowCard({
  icon,
  label,
  value,
  subtext,
  accent,
  pill,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  subtext: React.ReactNode;
  accent: string;
  pill?: string;
}) {
  return (
    <div
      style={{
        position: "relative",
        overflow: "hidden",
        border: "1px solid rgba(139, 114, 214, 0.35)",
        borderRadius: 16,
        background:
          "linear-gradient(160deg, rgba(40, 19, 98, 0.92) 0%, rgba(19, 9, 50, 0.96) 100%)",
        padding: "16px 18px",
        display: "grid",
        gap: 6,
      }}
    >
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          top: -28,
          right: -28,
          width: 96,
          height: 96,
          borderRadius: "999px",
          background: accent,
          opacity: 0.14,
          filter: "blur(22px)",
          pointerEvents: "none",
        }}
      />
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <span
          style={{
            fontSize: 12,
            fontWeight: 600,
            color: "#cbbef0",
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          <span
            style={{
              width: 26,
              height: 26,
              borderRadius: 8,
              background: "rgba(255,255,255,0.07)",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              color: accent,
            }}
          >
            {icon}
          </span>
          {label}
        </span>
        {pill ? (
          <span
            style={{
              fontSize: 10.5,
              fontWeight: 700,
              padding: "2px 8px",
              borderRadius: 999,
              background: "rgba(255,255,255,0.08)",
              color: accent,
              whiteSpace: "nowrap",
              flexShrink: 0,
            }}
          >
            {pill}
          </span>
        ) : null}
      </div>
      <div
        style={{
          fontSize: 28,
          fontWeight: 800,
          color: "#ffffff",
          letterSpacing: "-0.02em",
          fontVariantNumeric: "tabular-nums",
          lineHeight: 1.15,
        }}
      >
        {value}
      </div>
      <div style={{ fontSize: 12, color: "#b9abdf" }}>{subtext}</div>
    </div>
  );
}

/**
 * Interactive SVG Area + Glowing Line Trend Chart with hover tooltip & optional secondary bars.
 */
export function AreaTrendChart({
  points,
  primaryLabel,
  secondaryLabel,
  accent = "#34d399",
  secondaryColor = "#60a5fa",
  height = 210,
  valuePrefix = "",
  valueSuffix = "",
}: {
  points: TrendPoint[];
  primaryLabel: string;
  secondaryLabel?: string;
  accent?: string;
  secondaryColor?: string;
  height?: number;
  valuePrefix?: string;
  valueSuffix?: string;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const rawId = useId();
  const gradId = useMemo(
    () => `grad_${rawId.replace(/[^a-z0-9]/gi, "")}_${accent.replace(/[^a-z0-9]/gi, "")}`,
    [rawId, accent]
  );

  const safePoints = useMemo(
    () => (points.length > 0 ? points : [{ label: "Today", primary: 0, secondary: 0 }]),
    [points]
  );

  const viewW = 640;
  const viewH = height;
  const padL = 42;
  const padR = 16;
  const padT = 18;
  const padB = 30;
  const innerW = viewW - padL - padR;
  const innerH = viewH - padT - padB;

  const maxPrimary = Math.max(1, ...safePoints.map((p) => Number(p.primary || 0)));
  const maxSecondary = Math.max(1, ...safePoints.map((p) => Number(p.secondary || 0)));

  const coords = safePoints.map((p, i) => {
    const x =
      safePoints.length === 1
        ? padL + innerW / 2
        : padL + (i / (safePoints.length - 1)) * innerW;
    const y = padT + innerH - (Number(p.primary || 0) / maxPrimary) * innerH;
    const secH = ((Number(p.secondary || 0) / maxSecondary) * innerH) * 0.65;
    return { x, y, secH, point: p };
  });

  const linePath = coords
    .map((c, idx) => {
      if (idx === 0) return `M ${c.x.toFixed(1)} ${c.y.toFixed(1)}`;
      const prev = coords[idx - 1];
      const cx = ((prev.x + c.x) / 2).toFixed(1);
      return `C ${cx} ${prev.y.toFixed(1)}, ${cx} ${c.y.toFixed(1)}, ${c.x.toFixed(1)} ${c.y.toFixed(1)}`;
    })
    .join(" ");

  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padT + innerH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padT + innerH).toFixed(1)} Z`
      : "";

  const activeIdx = hoveredIdx !== null ? hoveredIdx : coords.length - 1;
  const activeCoord = coords[activeIdx] || coords[0];
  const gridSteps = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div style={{ display: "grid", gap: 10 }}>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          fontSize: 12.5,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "#e9e2fb", fontWeight: 600 }}>
            <span style={{ width: 10, height: 10, borderRadius: 999, background: accent }} />
            {primaryLabel}
          </span>
          {secondaryLabel ? (
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "#c9bce9" }}>
              <span style={{ width: 10, height: 10, borderRadius: 3, background: secondaryColor, opacity: 0.75 }} />
              {secondaryLabel}
            </span>
          ) : null}
        </div>
        {activeCoord ? (
          <div
            style={{
              padding: "4px 10px",
              borderRadius: 999,
              background: "rgba(15, 6, 40, 0.85)",
              border: `1px solid ${accent}`,
              color: "#ffffff",
              fontSize: 12,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            <strong style={{ color: accent }}>{activeCoord.point.label}</strong>:{" "}
            {valuePrefix}
            {Number(activeCoord.point.primary || 0).toLocaleString()}
            {valueSuffix}
            {secondaryLabel !== undefined && activeCoord.point.secondary !== undefined
              ? ` · ${Number(activeCoord.point.secondary || 0).toLocaleString()} ${secondaryLabel.toLowerCase()}`
              : ""}
            {activeCoord.point.subLabel ? ` · ${activeCoord.point.subLabel}` : ""}
          </div>
        ) : null}
      </div>

      <svg
        viewBox={`0 0 ${viewW} ${viewH}`}
        style={{ width: "100%", height: "auto", display: "block", overflow: "visible" }}
        role="img"
        aria-label={`${primaryLabel} trend chart`}
        onMouseLeave={() => setHoveredIdx(null)}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accent} stopOpacity="0.42" />
            <stop offset="100%" stopColor={accent} stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Horizontal dashed gridlines */}
        {gridSteps.map((ratio) => {
          const gy = padT + innerH - ratio * innerH;
          const val = Math.round(maxPrimary * ratio);
          return (
            <g key={ratio}>
              <line
                x1={padL}
                y1={gy}
                x2={viewW - padR}
                y2={gy}
                stroke="rgba(255,255,255,0.09)"
                strokeDasharray="4 4"
              />
              <text
                x={padL - 8}
                y={gy + 4}
                textAnchor="end"
                fontSize="10"
                fill="#9f8fd1"
                fontFamily="monospace"
              >
                {val}
              </text>
            </g>
          );
        })}

        {/* Optional secondary bars */}
        {secondaryLabel
          ? coords.map((c, idx) => (
              <rect
                key={`bar-${idx}`}
                x={c.x - 6}
                y={padT + innerH - c.secH}
                width={12}
                height={Math.max(0, c.secH)}
                rx={3}
                fill={secondaryColor}
                opacity={hoveredIdx === idx ? 0.72 : 0.34}
              />
            ))
          : null}

        {/* Smooth Area + Line */}
        {areaPath ? <path d={areaPath} fill={`url(#${gradId})`} /> : null}
        {linePath ? (
          <path
            d={linePath}
            fill="none"
            stroke={accent}
            strokeWidth={2.75}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : null}

        {/* Interactive Points + X-axis labels */}
        {coords.map((c, idx) => {
          const isHot = idx === activeIdx;
          const showXLabel =
            coords.length <= 7 || idx === 0 || idx === coords.length - 1 || idx % Math.ceil(coords.length / 6) === 0;
          return (
            <g
              key={`pt-${idx}`}
              onMouseEnter={() => setHoveredIdx(idx)}
              style={{ cursor: "pointer" }}
            >
              {isHot ? (
                <line
                  x1={c.x}
                  y1={padT}
                  x2={c.x}
                  y2={padT + innerH}
                  stroke={accent}
                  strokeOpacity="0.35"
                  strokeDasharray="3 3"
                />
              ) : null}
              <circle
                cx={c.x}
                cy={c.y}
                r={isHot ? 5.5 : 3}
                fill={isHot ? "#ffffff" : accent}
                stroke={accent}
                strokeWidth={isHot ? 2.5 : 1.5}
              />
              {/* Invisible wide hit target for smooth hovering */}
              <rect
                x={c.x - 16}
                y={padT}
                width={32}
                height={innerH + 16}
                fill="transparent"
              />
              {showXLabel ? (
                <text
                  x={c.x}
                  y={viewH - 8}
                  textAnchor="middle"
                  fontSize="10"
                  fill={isHot ? "#ffffff" : "#9f8fd1"}
                  fontFamily="monospace"
                >
                  {c.point.label}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/**
 * Interactive SVG Donut Breakdown Chart with center KPI and hoverable legend.
 */
export function DonutBreakdownChart({
  slices,
  centerValue,
  centerLabel,
}: {
  slices: DonutSlice[];
  centerValue: string;
  centerLabel: string;
}) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const total = slices.reduce((sum, s) => sum + Math.max(0, s.value), 0);
  const radius = 56;
  const circumference = 2 * Math.PI * radius;

  let cumulative = 0;
  const arcs = slices
    .filter((s) => s.value > 0)
    .map((s) => {
      const frac = total > 0 ? s.value / total : 0;
      const dashLen = frac * circumference;
      const offset = -cumulative * circumference;
      cumulative += frac;
      return { ...s, frac, dashLen, offset };
    });

  const activeSlice = arcs.find((a) => a.id === hoveredId) || null;

  return (
    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 18, width: "100%", minWidth: 0, overflow: "hidden" }}>
      <div style={{ position: "relative", width: 148, height: 148, flexShrink: 0 }}>
        <svg viewBox="0 0 148 148" style={{ width: 148, height: 148, transform: "rotate(-90deg)" }}>
          <circle
            cx="74"
            cy="74"
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="16"
          />
          {arcs.map((arc) => (
            <circle
              key={arc.id}
              cx="74"
              cy="74"
              r={radius}
              fill="none"
              stroke={arc.color}
              strokeWidth={hoveredId === arc.id ? 20 : 16}
              strokeDasharray={`${arc.dashLen} ${circumference}`}
              strokeDashoffset={arc.offset}
              style={{ transition: "stroke-width 0.15s ease", cursor: "pointer" }}
              onMouseEnter={() => setHoveredId(arc.id)}
              onMouseLeave={() => setHoveredId(null)}
            />
          ))}
        </svg>
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            pointerEvents: "none",
            padding: 12,
          }}
        >
          <span style={{ fontSize: 18, fontWeight: 800, color: "#ffffff", lineHeight: 1.1 }}>
            {activeSlice ? `${Math.round(activeSlice.frac * 100)}%` : centerValue}
          </span>
          <span style={{ fontSize: 10.5, color: "#b8a8e8", marginTop: 2 }}>
            {activeSlice ? activeSlice.label.slice(0, 16) : centerLabel}
          </span>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 7, flex: "1 1 180px", minWidth: 0, maxWidth: "100%", overflow: "hidden" }}>
        {slices.map((s) => {
          const pct = total > 0 ? Math.round((s.value / total) * 100) : 0;
          const isHot = hoveredId === s.id;
          return (
            <div
              key={s.id}
              onMouseEnter={() => setHoveredId(s.id)}
              onMouseLeave={() => setHoveredId(null)}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
                padding: "5px 8px",
                borderRadius: 8,
                background: isHot ? "rgba(255,255,255,0.09)" : "rgba(255,255,255,0.03)",
                fontSize: 12.5,
                cursor: "default",
                minWidth: 0,
                maxWidth: "100%",
                overflow: "hidden",
              }}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: 7, minWidth: 0, flex: "1 1 auto", overflow: "hidden", color: "#e9e2fb" }}>
                <span style={{ width: 9, height: 9, borderRadius: 999, background: s.color, flexShrink: 0 }} />
                <span title={s.label} style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.label}</span>
              </span>
              <span style={{ color: "#ffffff", fontWeight: 700, flexShrink: 0, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>
                {s.detail || `${pct}%`}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

/**
 * Interactive Blueprint Preview for Custom Publisher Ad Space Dimensions (100x50 .. 1200x1200).
 */
export function AdDimensionBlueprint({
  width,
  height,
  siteLabel,
  accent = "#34d399",
  filmReel = "none",
}: {
  width: number;
  height: number;
  siteLabel?: string;
  accent?: string;
  filmReel?: "horizontal" | "vertical" | "none";
}) {
  const safeW = Math.min(1200, Math.max(100, Math.round(width || 300)));
  const safeH = Math.min(1200, Math.max(50, Math.round(height || 250)));

  // Fit inside a 290x185 visual viewport while preserving true aspect ratio
  const maxBoxW = filmReel === "vertical" ? 250 : 290;
  const maxBoxH = filmReel === "horizontal" ? 148 : 175;
  const scale = Math.min(maxBoxW / safeW, maxBoxH / safeH, 1);
  const renderW = Math.max(46, Math.round(safeW * scale));
  const renderH = Math.max(24, Math.round(safeH * scale));
  const div = gcd(safeW, safeH);
  const ratioW = Math.round(safeW / div);
  const ratioH = Math.round(safeH / div);
  const ratioStr = ratioW <= 25 && ratioH <= 25 ? `${ratioW}:${ratioH}` : `${(safeW / safeH).toFixed(2)}:1`;
  const frameLabel =
    filmReel === "horizontal" ? "Horizontal Film Reel" : filmReel === "vertical" ? "Vertical Film Reel" : "Clean Frame";

  const adInner = (
    <div
      style={{
        width: renderW,
        height: renderH,
        borderRadius: 8,
        border: `2px solid ${accent}`,
        background: "linear-gradient(135deg, rgba(52, 211, 153, 0.2), rgba(96, 165, 250, 0.16))",
        boxShadow: `0 0 24px rgba(52, 211, 153, 0.22)`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: 6,
        textAlign: "center",
        transition: "width 0.15s ease, height 0.15s ease",
        overflow: "hidden",
      }}
    >
      <span style={{ fontSize: 11, fontWeight: 800, color: "#ffffff", fontFamily: "monospace" }}>
        {safeW}×{safeH}
      </span>
      {renderH >= 48 ? (
        <span style={{ fontSize: 9.5, color: "#d1fae5", marginTop: 2 }}>
          {siteLabel ? siteLabel.slice(0, 24) : "Panorama Verified Ad"}
        </span>
      ) : null}
    </div>
  );

  return (
    <div
      style={{
        border: "1px solid rgba(139, 114, 214, 0.4)",
        borderRadius: 14,
        background:
          "radial-gradient(circle at top, rgba(52, 211, 153, 0.12), rgba(11, 5, 32, 0.96) 70%)",
        padding: 16,
        display: "grid",
        gap: 10,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <span style={{ fontSize: 12, fontWeight: 700, color: accent, letterSpacing: "0.05em", textTransform: "uppercase" }}>
          Live Scaled Ad-Space Preview
        </span>
        <span
          style={{
            fontSize: 11.5,
            fontFamily: "monospace",
            padding: "2px 8px",
            borderRadius: 999,
            background: "rgba(255,255,255,0.08)",
            color: "#ffffff",
          }}
        >
          {safeW} × {safeH} px · Aspect {ratioStr} · {frameLabel}
        </span>
      </div>

      {/* Simulated Webpage Canvas */}
      <div
        style={{
          minHeight: 205,
          borderRadius: 10,
          border: "1px dashed rgba(255,255,255,0.16)",
          background:
            "repeating-linear-gradient(0deg, rgba(255,255,255,0.025) 0 1px, transparent 1px 20px), repeating-linear-gradient(90deg, rgba(255,255,255,0.025) 0 1px, transparent 1px 20px)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: 14,
          gap: 8,
        }}
      >
        {filmReel === "horizontal" ? (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 5,
              padding: "6px 8px",
              borderRadius: 12,
              border: "1px solid rgba(180,120,255,0.45)",
              background: "linear-gradient(180deg, #1a1026 0%, #2a1840 50%, #140c1f 100%)",
            }}
          >
            <div
              style={{
                height: 8,
                width: "100%",
                backgroundImage:
                  "repeating-linear-gradient(90deg, transparent 0px, transparent 6px, rgba(6,2,16,0.9) 6px, rgba(6,2,16,0.9) 12px)",
              }}
            />
            {adInner}
            <div
              style={{
                height: 8,
                width: "100%",
                backgroundImage:
                  "repeating-linear-gradient(90deg, transparent 0px, transparent 6px, rgba(6,2,16,0.9) 6px, rgba(6,2,16,0.9) 12px)",
              }}
            />
          </div>
        ) : filmReel === "vertical" ? (
          <div
            style={{
              display: "flex",
              flexDirection: "row",
              alignItems: "stretch",
              gap: 5,
              padding: "8px 6px",
              borderRadius: 12,
              border: "1px solid rgba(180,120,255,0.45)",
              background: "linear-gradient(90deg, #140c1f 0%, #2a1840 50%, #140c1f 100%)",
            }}
          >
            <div
              style={{
                width: 8,
                backgroundImage:
                  "repeating-linear-gradient(180deg, transparent 0px, transparent 6px, rgba(6,2,16,0.9) 6px, rgba(6,2,16,0.9) 12px)",
              }}
            />
            {adInner}
            <div
              style={{
                width: 8,
                backgroundImage:
                  "repeating-linear-gradient(180deg, transparent 0px, transparent 6px, rgba(6,2,16,0.9) 6px, rgba(6,2,16,0.9) 12px)",
              }}
            />
          </div>
        ) : (
          adInner
        )}
        <span style={{ fontSize: 11, color: "#9f8fd1" }}>
          Scaled to {Math.round(scale * 100)}% of real browser pixels · Responsive max-width on mobile
        </span>
      </div>
    </div>
  );
}

/**
 * Tiny proportional wireframe thumbnail for tables & advertiser inventory cards.
 */
export function MiniDimensionThumb({
  width,
  height,
  accent = "#60a5fa",
}: {
  width: number;
  height: number;
  accent?: string;
}) {
  const safeW = Math.min(1200, Math.max(100, Number(width || 300)));
  const safeH = Math.min(1200, Math.max(50, Number(height || 250)));
  const scale = Math.min(44 / safeW, 28 / safeH);
  const w = Math.max(12, Math.round(safeW * scale));
  const h = Math.max(8, Math.round(safeH * scale));

  return (
    <span
      title={`${safeW} × ${safeH} px`}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: "3px 7px",
        borderRadius: 7,
        background: "rgba(255,255,255,0.06)",
        border: "1px solid rgba(255,255,255,0.1)",
        fontSize: 11.5,
        fontFamily: "monospace",
        color: "#e9e2fb",
        whiteSpace: "nowrap",
      }}
    >
      <span
        style={{
          width: w,
          height: h,
          borderRadius: 2,
          border: `1.5px solid ${accent}`,
          background: `${accent}26`,
          display: "inline-block",
          flexShrink: 0,
        }}
      />
      {safeW}×{safeH}
    </span>
  );
}

/**
 * Visual aspect-ratio frame badge for UGC Creator RFV cards (9:16, 16:9, 1:1).
 */
export function AspectRatioFrameBadge({ format }: { format: string }) {
  const lower = String(format || "").toLowerCase();
  const isVertical = lower.includes("9:16") || lower.includes("vertical") || lower.includes("reels") || lower.includes("tiktok");
  const isSquare = lower.includes("1:1") || lower.includes("square");
  const w = isVertical ? 11 : isSquare ? 14 : 18;
  const h = isVertical ? 18 : isSquare ? 14 : 11;
  const tag = isVertical ? "9:16" : isSquare ? "1:1" : "16:9";

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: "3px 8px",
        borderRadius: 7,
        background: "rgba(236, 72, 153, 0.14)",
        border: "1px solid rgba(244, 114, 182, 0.35)",
        color: "#fbcfe8",
        fontSize: 11.5,
        fontWeight: 700,
      }}
    >
      <span
        style={{
          width: w,
          height: h,
          borderRadius: 2,
          border: "1.5px solid #f472b6",
          display: "inline-block",
        }}
      />
      {tag}
    </span>
  );
}
