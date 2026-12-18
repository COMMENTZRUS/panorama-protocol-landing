"use client";

import React, { useEffect, useId, useMemo, useState } from "react";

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
 * Hex color shading utility for mathematically lit 3D top/side/shadow faces.
 */
function shadeHex(hex: string, factor: number): string {
  const clean = String(hex || "#8b5cf6").replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean.padEnd(6, "8").slice(0, 6);
  const num = Number.parseInt(full, 16);
  if (Number.isNaN(num)) return hex;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  const adj = (ch: number) =>
    factor >= 0
      ? Math.min(255, Math.round(ch + (255 - ch) * factor))
      : Math.max(0, Math.round(ch * (1 + factor)));
  return `rgb(${adj(r)}, ${adj(g)}, ${adj(b)})`;
}

/**
 * Interactive 3D Floating Glass Prism KPI Card with cursor-reactive tilt and specular sheen.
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
  const [tilt, setTilt] = useState<{ rx: number; ry: number; mx: number; my: number; active: boolean }>({
    rx: 0,
    ry: 0,
    mx: 50,
    my: 50,
    active: false,
  });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 9,
      ry: (px - 0.5) * 11,
      mx: Math.round(px * 100),
      my: Math.round(py * 100),
      active: true,
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, mx: 50, my: 50, active: false });
  };

  return (
    <div style={{ perspective: 900 }} onMouseMove={handleMouseMove} onMouseLeave={handleMouseLeave}>
      <div
        className="saas-3d-kpi"
        style={{
          position: "relative",
          overflow: "hidden",
          border: `1px solid ${tilt.active ? `${accent}88` : "rgba(167, 139, 250, 0.3)"}`,
          borderBottom: `3px solid ${accent}88`,
          borderRadius: 16,
          background:
            "linear-gradient(155deg, rgba(44, 21, 108, 0.92) 0%, rgba(18, 9, 50, 0.97) 65%, rgba(10, 5, 32, 0.99) 100%)",
          padding: "16px 18px",
          display: "grid",
          gap: 7,
          transformStyle: "preserve-3d",
          transform: tilt.active
            ? `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) translateY(-2px)`
            : "rotateX(0deg) rotateY(0deg) translateY(0px)",
          boxShadow: tilt.active
            ? `0 18px 34px rgba(4, 2, 18, 0.65), 0 0 26px ${accent}2a, inset 0 1px 0 rgba(255,255,255,0.22)`
            : `0 10px 24px rgba(4, 2, 18, 0.45), inset 0 1px 0 rgba(255,255,255,0.14)`,
          transition: tilt.active
            ? "transform 90ms ease-out, border-color 150ms ease, box-shadow 180ms ease"
            : "transform 360ms cubic-bezier(0.22, 1, 0.36, 1), border-color 220ms ease, box-shadow 260ms ease",
        }}
      >
        {/* Dynamic 3D Specular Spotlight */}
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            background: tilt.active
              ? `radial-gradient(circle at ${tilt.mx}% ${tilt.my}%, ${accent}30 0%, rgba(255,255,255,0.06) 24%, transparent 62%)`
              : `radial-gradient(circle at 85% 12%, ${accent}22 0%, transparent 55%)`,
            pointerEvents: "none",
            transition: "opacity 200ms ease",
          }}
        />
        {/* Subtle top glass bevel edge */}
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            top: 0,
            left: 14,
            right: 14,
            height: 1,
            background: `linear-gradient(90deg, transparent, ${accent}aa, rgba(255,255,255,0.45), transparent)`,
            pointerEvents: "none",
          }}
        />

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
            transform: "translateZ(12px)",
          }}
        >
          <span
            style={{
              fontSize: 12,
              fontWeight: 600,
              color: "#d4c8f6",
              display: "inline-flex",
              alignItems: "center",
              gap: 7,
              minWidth: 0,
            }}
          >
            <span
              style={{
                width: 28,
                height: 28,
                borderRadius: 9,
                background: `linear-gradient(145deg, ${accent}36, rgba(14, 7, 38, 0.9))`,
                border: `1px solid ${accent}66`,
                boxShadow: `0 4px 10px rgba(0,0,0,0.42), inset 0 1px 0 rgba(255,255,255,0.28)`,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                color: accent,
                flexShrink: 0,
              }}
            >
              {icon}
            </span>
            <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{label}</span>
          </span>
          {pill ? (
            <span
              style={{
                fontSize: 10.5,
                fontWeight: 700,
                padding: "2px 8px",
                borderRadius: 999,
                background: `${accent}18`,
                border: `1px solid ${accent}44`,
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
            letterSpacing: "-0.025em",
            fontVariantNumeric: "tabular-nums",
            lineHeight: 1.15,
            textShadow: `0 4px 18px ${accent}38`,
            transform: "translateZ(18px)",
          }}
        >
          {value}
        </div>
        <div style={{ fontSize: 12, color: "#beb0e4", transform: "translateZ(8px)" }}>{subtext}</div>
      </div>
    </div>
  );
}

/**
 * Interactive 3D Isometric Extruded Pillar & Volumetric Trend Ribbon Chart
 * (with seamless 3D / 2D view switcher).
 */
export function AreaTrendChart({
  points,
  primaryLabel,
  secondaryLabel,
  accent = "#34d399",
  secondaryColor = "#60a5fa",
  height = 228,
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
  const [viewMode, setViewMode] = useState<"3d" | "2d">("3d");
  const rawId = useId();
  const safeId = useMemo(
    () => `chart_${rawId.replace(/[^a-z0-9]/gi, "")}_${accent.replace(/[^a-z0-9]/gi, "")}`,
    [rawId, accent]
  );

  const safePoints = useMemo(
    () => (points.length > 0 ? points : [{ label: "Today", primary: 0, secondary: 0 }]),
    [points]
  );

  const viewW = 640;
  const viewH = Math.max(220, height);
  const padL = 46;
  const padR = 26;
  const padT = 26;
  const padB = 34;
  const innerW = viewW - padL - padR;
  const innerH = viewH - padT - padB;
  const baseY = padT + innerH;

  const maxPrimary = Math.max(1, ...safePoints.map((p) => Number(p.primary || 0)));
  const maxSecondary = Math.max(1, ...safePoints.map((p) => Number(p.secondary || 0)));
  const hasSecondary = Boolean(secondaryLabel && safePoints.some((p) => Number(p.secondary || 0) > 0));

  const n = safePoints.length;
  const stepX = n === 1 ? innerW : innerW / n;
  const barW = Math.max(9, Math.min(28, stepX * (hasSecondary ? 0.38 : 0.52)));
  const secBarW = Math.max(6, Math.min(16, barW * 0.56));
  const isoDx = Math.max(5, Math.min(10, barW * 0.42));
  const isoDy = -Math.max(4, Math.min(7, barW * 0.28));

  const coords = safePoints.map((p, i) => {
    const x =
      n === 1
        ? padL + innerW / 2
        : padL + stepX * i + stepX / 2;
    const primaryVal = Math.max(0, Number(p.primary || 0));
    const secondaryVal = Math.max(0, Number(p.secondary || 0));
    const hPrimary = Math.max(primaryVal > 0 ? 10 : 3, (primaryVal / maxPrimary) * (innerH - 8));
    const y = baseY - hPrimary;
    const secH = secondaryVal > 0 ? Math.max(8, (secondaryVal / maxSecondary) * (innerH * 0.62)) : 0;
    return { x, y, hPrimary, secH, point: p };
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
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${baseY.toFixed(1)} L ${coords[0].x.toFixed(1)} ${baseY.toFixed(1)} Z`
      : "";

  const activeIdx = hoveredIdx !== null ? hoveredIdx : coords.length - 1;
  const activeCoord = coords[activeIdx] || coords[0];
  const gridSteps = [0, 0.25, 0.5, 0.75, 1];

  const accentTop = shadeHex(accent, 0.36);
  const accentSide = shadeHex(accent, -0.42);
  const accentGlow = shadeHex(accent, 0.15);
  const secTop = shadeHex(secondaryColor, 0.35);
  const secSide = shadeHex(secondaryColor, -0.42);

  return (
    <div style={{ display: "grid", gap: 12 }}>
      {/* Header Legend + Live Hover HUD + 3D/2D Switch */}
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
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "#ece6fc", fontWeight: 600 }}>
            <span
              style={{
                width: 11,
                height: 11,
                borderRadius: 3,
                background: `linear-gradient(135deg, ${accentTop}, ${accent})`,
                boxShadow: `0 0 10px ${accent}88`,
              }}
            />
            {primaryLabel}
          </span>
          {secondaryLabel ? (
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "#c9bce9" }}>
              <span
                style={{
                  width: 11,
                  height: 11,
                  borderRadius: 3,
                  background: `linear-gradient(135deg, ${secTop}, ${secondaryColor})`,
                }}
              />
              {secondaryLabel}
            </span>
          ) : null}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          {activeCoord ? (
            <div
              style={{
                padding: "4px 11px",
                borderRadius: 999,
                background: "linear-gradient(135deg, rgba(20, 9, 54, 0.94), rgba(10, 5, 32, 0.96))",
                border: `1px solid ${accent}88`,
                boxShadow: `0 4px 14px rgba(0,0,0,0.4), 0 0 12px ${accent}28`,
                color: "#ffffff",
                fontSize: 11.8,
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

          <div
            role="group"
            aria-label="Chart dimension view"
            style={{
              display: "inline-flex",
              padding: 2,
              borderRadius: 8,
              background: "rgba(9, 4, 28, 0.85)",
              border: "1px solid rgba(167, 139, 250, 0.28)",
            }}
          >
            {(["3d", "2d"] as const).map((m) => {
              const active = viewMode === m;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => setViewMode(m)}
                  style={{
                    border: "none",
                    borderRadius: 6,
                    padding: "2px 8px",
                    fontSize: 10.5,
                    fontWeight: 800,
                    textTransform: "uppercase",
                    cursor: "pointer",
                    background: active ? accent : "transparent",
                    color: active ? "#0e0626" : "#b8a8e8",
                  }}
                >
                  {m}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3D Volumetric Stage Frame */}
      <div
        style={{
          borderRadius: 14,
          border: "1px solid rgba(167, 139, 250, 0.16)",
          background:
            "radial-gradient(ellipse at 50% 105%, rgba(139, 92, 246, 0.16) 0%, rgba(10, 5, 32, 0.72) 68%)",
          padding: "8px 6px 4px",
          boxShadow: "inset 0 1px 0 rgba(255,255,255,0.06), inset 0 -18px 34px rgba(5, 2, 18, 0.55)",
        }}
      >
        <svg
          viewBox={`0 0 ${viewW} ${viewH}`}
          style={{ width: "100%", height: "auto", display: "block", overflow: "visible" }}
          role="img"
          aria-label={`${primaryLabel} 3D trend chart`}
          onMouseLeave={() => setHoveredIdx(null)}
        >
          <defs>
            <linearGradient id={`${safeId}_front`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={accentGlow} stopOpacity="0.96" />
              <stop offset="55%" stopColor={accent} stopOpacity="0.82" />
              <stop offset="100%" stopColor={accentSide} stopOpacity="0.45" />
            </linearGradient>
            <linearGradient id={`${safeId}_front_hot`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
              <stop offset="28%" stopColor={accentTop} stopOpacity="0.98" />
              <stop offset="100%" stopColor={accent} stopOpacity="0.82" />
            </linearGradient>
            <linearGradient id={`${safeId}_sec_front`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={secTop} stopOpacity="0.92" />
              <stop offset="100%" stopColor={secSide} stopOpacity="0.42" />
            </linearGradient>
            <linearGradient id={`${safeId}_area`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={accent} stopOpacity="0.34" />
              <stop offset="100%" stopColor={accent} stopOpacity="0.01" />
            </linearGradient>
            <linearGradient id={`${safeId}_floor`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(167, 139, 250, 0.14)" />
              <stop offset="100%" stopColor="rgba(12, 6, 36, 0.02)" />
            </linearGradient>
            <filter id={`${safeId}_glow`} x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* 3D Isometric Recessed Floor Stage */}
          {viewMode === "3d" ? (
            <g>
              <polygon
                points={`${padL},${baseY} ${padL + isoDx + 8},${baseY + isoDy - 6} ${viewW - padR + isoDx + 8},${baseY + isoDy - 6} ${viewW - padR},${baseY}`}
                fill={`url(#${safeId}_floor)`}
                stroke="rgba(167, 139, 250, 0.2)"
                strokeWidth="1"
              />
            </g>
          ) : null}

          {/* Horizontal Gridlines & Y-Axis Labels */}
          {gridSteps.map((step) => {
            const y = padT + innerH * (1 - step);
            const val = Math.round(maxPrimary * step);
            return (
              <g key={`grid-${step}`}>
                <line
                  x1={padL}
                  y1={y}
                  x2={viewW - padR}
                  y2={y}
                  stroke="rgba(255,255,255,0.08)"
                  strokeDasharray={step === 0 ? undefined : "3 4"}
                />
                {viewMode === "3d" && step > 0 ? (
                  <line
                    x1={padL}
                    y1={y}
                    x2={padL + isoDx + 6}
                    y2={y + isoDy - 4}
                    stroke="rgba(167,139,250,0.14)"
                  />
                ) : null}
                <text
                  x={padL - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  fontSize="10"
                  fill="#9b8cce"
                  fontFamily="monospace"
                >
                  {val >= 1000 ? `${(val / 1000).toFixed(1)}k` : val}
                </text>
              </g>
            );
          })}

          {viewMode === "3d" ? (
            /* TRUE 3D ISOMETRIC EXTRUDED PILLARS */
            <g>
              {/* Soft Ambient Trend Ribbon Behind Pillars */}
              {coords.length > 1 ? (
                <path d={areaPath} fill={`url(#${safeId}_area)`} opacity="0.55" />
              ) : null}

              {coords.map((c, idx) => {
                const isHot = idx === activeIdx;
                const lift = isHot ? -5 : 0;
                const xLeft = hasSecondary ? c.x - barW * 0.72 : c.x - barW / 2;
                const xRight = xLeft + barW;
                const yTop = c.y + lift;
                const yBot = baseY + lift;

                // Optional Secondary 3D Prism beside primary
                const sxLeft = xRight + 3;
                const sxRight = sxLeft + secBarW;
                const syTop = baseY - c.secH + lift;

                return (
                  <g
                    key={`iso-${idx}`}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    style={{ cursor: "pointer", transition: "transform 160ms ease" }}
                  >
                    {/* Ground Cast Shadow */}
                    <ellipse
                      cx={xLeft + barW / 2 + isoDx * 0.6}
                      cy={baseY + 2}
                      rx={barW * 0.65}
                      ry={3.2}
                      fill="rgba(0,0,0,0.45)"
                    />

                    {/* Primary 3D Extruded Pillar */}
                    <g filter={isHot ? `url(#${safeId}_glow)` : undefined}>
                      {/* Front Luminous Face */}
                      <polygon
                        points={`${xLeft},${yTop} ${xRight},${yTop} ${xRight},${yBot} ${xLeft},${yBot}`}
                        fill={isHot ? `url(#${safeId}_front_hot)` : `url(#${safeId}_front)`}
                        stroke={isHot ? "#ffffff" : `${accent}66`}
                        strokeWidth={isHot ? "1.1" : "0.6"}
                      />
                      {/* Top Specular Diamond Cap */}
                      <polygon
                        points={`${xLeft},${yTop} ${xLeft + isoDx},${yTop + isoDy} ${xRight + isoDx},${yTop + isoDy} ${xRight},${yTop}`}
                        fill={isHot ? "#ffffff" : accentTop}
                        fillOpacity={isHot ? "0.94" : "0.88"}
                        stroke="rgba(255,255,255,0.45)"
                        strokeWidth="0.6"
                      />
                      {/* Right Shaded Side Face */}
                      <polygon
                        points={`${xRight},${yTop} ${xRight + isoDx},${yTop + isoDy} ${xRight + isoDx},${yBot + isoDy} ${xRight},${yBot}`}
                        fill={accentSide}
                        fillOpacity={isHot ? "0.95" : "0.82"}
                      />
                    </g>

                    {/* Companion Secondary 3D Mini-Prism (e.g. Verified Clicks) */}
                    {hasSecondary && c.secH > 0 ? (
                      <g>
                        <polygon
                          points={`${sxLeft},${syTop} ${sxRight},${syTop} ${sxRight},${yBot} ${sxLeft},${yBot}`}
                          fill={`url(#${safeId}_sec_front)`}
                          stroke={`${secondaryColor}88`}
                          strokeWidth="0.5"
                        />
                        <polygon
                          points={`${sxLeft},${syTop} ${sxLeft + isoDx * 0.7},${syTop + isoDy * 0.7} ${sxRight + isoDx * 0.7},${syTop + isoDy * 0.7} ${sxRight},${syTop}`}
                          fill={secTop}
                          fillOpacity="0.9"
                        />
                        <polygon
                          points={`${sxRight},${syTop} ${sxRight + isoDx * 0.7},${syTop + isoDy * 0.7} ${sxRight + isoDx * 0.7},${yBot + isoDy * 0.7} ${sxRight},${yBot}`}
                          fill={secSide}
                          fillOpacity="0.86"
                        />
                      </g>
                    ) : null}

                    {/* Wide Invisible Hover Column */}
                    <rect
                      x={c.x - Math.max(14, stepX / 2)}
                      y={padT}
                      width={Math.max(28, stepX)}
                      height={innerH + 18}
                      fill="transparent"
                    />
                  </g>
                );
              })}

              {/* Floating Volumetric Trend Spline */}
              {coords.length > 1 ? (
                <path
                  d={linePath}
                  fill="none"
                  stroke="#ffffff"
                  strokeOpacity="0.58"
                  strokeWidth="1.7"
                  strokeDasharray="4 3"
                  style={{ pointerEvents: "none" }}
                />
              ) : null}
            </g>
          ) : (
            /* CLEAN 2D AREA + GLOWING SPLINE FALLBACK */
            <g>
              {hasSecondary
                ? coords.map((c, idx) =>
                    c.secH > 0 ? (
                      <rect
                        key={`bar2d-${idx}`}
                        x={c.x - 5}
                        y={baseY - c.secH}
                        width={10}
                        height={c.secH}
                        rx={3}
                        fill={secondaryColor}
                        opacity={idx === activeIdx ? 0.85 : 0.42}
                      />
                    ) : null
                  )
                : null}
              {coords.length > 1 ? <path d={areaPath} fill={`url(#${safeId}_area)`} /> : null}
              {coords.length > 1 ? (
                <path
                  d={linePath}
                  fill="none"
                  stroke={accent}
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  filter={`url(#${safeId}_glow)`}
                />
              ) : null}
              {coords.map((c, idx) => {
                const isHot = idx === activeIdx;
                return (
                  <g key={`pt2d-${idx}`} onMouseEnter={() => setHoveredIdx(idx)} style={{ cursor: "pointer" }}>
                    <circle
                      cx={c.x}
                      cy={c.y}
                      r={isHot ? 5.5 : 3.2}
                      fill={isHot ? "#ffffff" : accent}
                      stroke={accent}
                      strokeWidth={isHot ? 2.5 : 1.5}
                    />
                    <rect x={c.x - 16} y={padT} width={32} height={innerH + 16} fill="transparent" />
                  </g>
                );
              })}
            </g>
          )}

          {/* X-Axis Labels */}
          {coords.map((c, idx) => {
            const isHot = idx === activeIdx;
            const showXLabel =
              coords.length <= 7 || idx === 0 || idx === coords.length - 1 || idx % Math.ceil(coords.length / 6) === 0;
            if (!showXLabel) return null;
            return (
              <text
                key={`xlbl-${idx}`}
                x={c.x}
                y={viewH - 8}
                textAnchor="middle"
                fontSize="10"
                fill={isHot ? "#ffffff" : "#9f8fd1"}
                fontWeight={isHot ? "700" : "400"}
                fontFamily="monospace"
              >
                {c.point.label}
              </text>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

/**
 * Helper to generate SVG path for a 3D tilted elliptical donut slice top face.
 */
function buildDonutTopPath(
  cx: number,
  cy: number,
  rxOut: number,
  ryOut: number,
  rxIn: number,
  ryIn: number,
  a0: number,
  a1: number
): string {
  const x0Out = cx + rxOut * Math.cos(a0);
  const y0Out = cy + ryOut * Math.sin(a0);
  const x1Out = cx + rxOut * Math.cos(a1);
  const y1Out = cy + ryOut * Math.sin(a1);
  const x1In = cx + rxIn * Math.cos(a1);
  const y1In = cy + ryIn * Math.sin(a1);
  const x0In = cx + rxIn * Math.cos(a0);
  const y0In = cy + ryIn * Math.sin(a0);
  const large = a1 - a0 > Math.PI ? 1 : 0;
  return [
    `M ${x0Out.toFixed(2)} ${y0Out.toFixed(2)}`,
    `A ${rxOut} ${ryOut} 0 ${large} 1 ${x1Out.toFixed(2)} ${y1Out.toFixed(2)}`,
    `L ${x1In.toFixed(2)} ${y1In.toFixed(2)}`,
    `A ${rxIn} ${ryIn} 0 ${large} 0 ${x0In.toFixed(2)} ${y0In.toFixed(2)}`,
    "Z",
  ].join(" ");
}

/**
 * Helper to generate SVG path for a vertical 3D cylindrical skirt between angles [s0, s1].
 */
function buildCylinderSkirtPath(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  depth: number,
  s0: number,
  s1: number
): string {
  const x0 = cx + rx * Math.cos(s0);
  const y0 = cy + ry * Math.sin(s0);
  const x1 = cx + rx * Math.cos(s1);
  const y1 = cy + ry * Math.sin(s1);
  const large = s1 - s0 > Math.PI ? 1 : 0;
  return [
    `M ${x0.toFixed(2)} ${y0.toFixed(2)}`,
    `A ${rx} ${ry} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`,
    `L ${x1.toFixed(2)} ${(y1 + depth).toFixed(2)}`,
    `A ${rx} ${ry} 0 ${large} 0 ${x0.toFixed(2)} ${(y0 + depth).toFixed(2)}`,
    "Z",
  ].join(" ");
}

/**
 * Intersect angle interval [a0, a1] (within [0, 4*PI]) with target visible half-circle [minA, maxA] mod 2*PI.
 */
function clampAngleIntervalToRange(a0: number, a1: number, minA: number, maxA: number): Array<[number, number]> {
  const segs: Array<[number, number]> = [];
  for (const offset of [0, Math.PI * 2]) {
    const lo = Math.max(a0, minA + offset);
    const hi = Math.min(a1, maxA + offset);
    if (hi - lo > 0.005) segs.push([lo, hi]);
  }
  return segs;
}

/**
 * True 3D Extruded Cylinder Ring / Donut Breakdown Chart with hover elevation and non-overflowing legend.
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
  const rawId = useId();
  const safeId = useMemo(() => `donut3d_${rawId.replace(/[^a-z0-9]/gi, "")}`, [rawId]);
  const total = slices.reduce((sum, s) => sum + Math.max(0, s.value), 0);

  const cx = 110;
  const cy = 78;
  const rxOut = 84;
  const ryOut = 48;
  const rxIn = 46;
  const ryIn = 26;
  const depth = 20;

  // Build normalized segments (re-normalize clamped tiny slices so total sweep never exceeds 2*PI)
  const rawArcs = useMemo(() => {
    const positive = slices.filter((s) => s.value > 0);
    const rawSweeps = positive.map((s) => {
      const frac = total > 0 ? s.value / total : 0;
      return { s, frac, rawSweep: Math.max(0.02, frac * Math.PI * 2) };
    });
    const sweepSum = rawSweeps.reduce((acc, item) => acc + item.rawSweep, 0);
    const scale = sweepSum > 0 ? (Math.PI * 2) / sweepSum : 1;

    let angle = Math.PI * 1.5; // Start at 12 o'clock (in [0..4PI] space shift by +2PI)
    const out: Array<
      DonutSlice & { frac: number; a0: number; a1: number; midA: number; parts: Array<[number, number]> }
    > = [];
    for (const { s, frac, rawSweep } of rawSweeps) {
      const sweep = rawSweep * scale;
      const a0 = angle;
      const a1 = angle + sweep;
      const parts: Array<[number, number]> =
        sweep >= Math.PI * 1.999
          ? [
              [a0, a0 + Math.PI],
              [a0 + Math.PI, a0 + Math.PI * 2 - 0.001],
            ]
          : [[a0, a1]];
      out.push({ ...s, frac, a0, a1, midA: (a0 + a1) / 2, parts });
      angle = a1;
    }
    return out;
  }, [slices, total]);

  const activeSlice = rawArcs.find((a) => a.id === hoveredId) || null;

  return (
    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 18, width: "100%", minWidth: 0, overflow: "hidden" }}>
      {/* True 3D Extruded Ring Stage */}
      <div style={{ position: "relative", width: 220, height: 174, flexShrink: 0, margin: "0 auto" }}>
        <svg viewBox="0 0 220 174" style={{ width: 220, height: 174, display: "block", overflow: "visible" }}>
          <defs>
            <radialGradient id={`${safeId}_shadow`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(0,0,0,0.62)" />
              <stop offset="72%" stopColor="rgba(0,0,0,0.22)" />
              <stop offset="100%" stopColor="rgba(0,0,0,0)" />
            </radialGradient>
            <linearGradient id={`${safeId}_sheen`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(255,255,255,0.34)" />
              <stop offset="45%" stopColor="rgba(255,255,255,0.04)" />
              <stop offset="100%" stopColor="rgba(0,0,0,0.24)" />
            </linearGradient>
          </defs>

          {/* Soft Ground Contact Shadow */}
          <ellipse cx={cx} cy={cy + depth + 16} rx={rxOut + 8} ry={ryOut * 0.74} fill={`url(#${safeId}_shadow)`} />

          {rawArcs.length === 0 ? (
            /* Empty 3D Glass Ring Placeholder */
            <g>
              <path
                d={buildCylinderSkirtPath(cx, cy, rxOut, ryOut, depth, 0, Math.PI)}
                fill="rgba(139, 92, 246, 0.16)"
                stroke="rgba(255,255,255,0.12)"
              />
              <path
                d={buildDonutTopPath(cx, cy, rxOut, ryOut, rxIn, ryIn, 0, Math.PI)}
                fill="rgba(167, 139, 250, 0.18)"
              />
              <path
                d={buildDonutTopPath(cx, cy, rxOut, ryOut, rxIn, ryIn, Math.PI, Math.PI * 2 - 0.001)}
                fill="rgba(167, 139, 250, 0.18)"
              />
            </g>
          ) : (
            <g>
              {/* 1. Inner Concave Bore Walls (back half PI..2PI) */}
              {rawArcs.map((arc) => {
                const isHot = hoveredId === arc.id;
                const liftY = isHot ? -7 : 0;
                const segs = clampAngleIntervalToRange(arc.a0, arc.a1, Math.PI, Math.PI * 2);
                return segs.map(([s0, s1], si) => (
                  <path
                    key={`in-${arc.id}-${si}`}
                    d={buildCylinderSkirtPath(cx, cy + liftY, rxIn, ryIn, depth, s0, s1)}
                    fill={shadeHex(arc.color, -0.52)}
                    style={{ transition: "d 180ms ease, opacity 180ms ease", cursor: "pointer" }}
                    onMouseEnter={() => setHoveredId(arc.id)}
                    onMouseLeave={() => setHoveredId(null)}
                  />
                ));
              })}

              {/* 2. Front Outer Extruded Cylinder Walls (front half 0..PI) */}
              {rawArcs.map((arc) => {
                const isHot = hoveredId === arc.id;
                const liftY = isHot ? -7 : 0;
                const segs = clampAngleIntervalToRange(arc.a0, arc.a1, 0, Math.PI);
                return segs.map(([s0, s1], si) => (
                  <path
                    key={`out-${arc.id}-${si}`}
                    d={buildCylinderSkirtPath(cx, cy + liftY, rxOut, ryOut, depth, s0, s1)}
                    fill={shadeHex(arc.color, isHot ? -0.22 : -0.38)}
                    stroke={isHot ? "rgba(255,255,255,0.38)" : "rgba(8,4,24,0.5)"}
                    strokeWidth="0.7"
                    style={{ transition: "fill 180ms ease", cursor: "pointer" }}
                    onMouseEnter={() => setHoveredId(arc.id)}
                    onMouseLeave={() => setHoveredId(null)}
                  />
                ));
              })}

              {/* 3. Top Specular Slice Faces */}
              {rawArcs.map((arc) => {
                const isHot = hoveredId === arc.id;
                const liftY = isHot ? -7 : 0;
                return (
                  <g
                    key={`top-${arc.id}`}
                    onMouseEnter={() => setHoveredId(arc.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    style={{ cursor: "pointer" }}
                  >
                    {arc.parts.map(([p0, p1], pi) => (
                      <React.Fragment key={`p-${pi}`}>
                        <path
                          d={buildDonutTopPath(cx, cy + liftY, rxOut, ryOut, rxIn, ryIn, p0, p1)}
                          fill={isHot ? shadeHex(arc.color, 0.16) : arc.color}
                          stroke={isHot ? "#ffffff" : "rgba(12, 6, 36, 0.6)"}
                          strokeWidth={isHot ? "1.3" : "0.9"}
                        />
                        <path
                          d={buildDonutTopPath(cx, cy + liftY, rxOut, ryOut, rxIn, ryIn, p0, p1)}
                          fill={`url(#${safeId}_sheen)`}
                          style={{ pointerEvents: "none" }}
                        />
                      </React.Fragment>
                    ))}
                  </g>
                );
              })}
            </g>
          )}
        </svg>

        {/* Floating Center Pedestal KPI Readout */}
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: 78,
            transform: "translate(-50%, -50%)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            pointerEvents: "none",
            padding: "5px 10px",
            borderRadius: 12,
            background: "rgba(12, 6, 34, 0.78)",
            border: `1px solid ${activeSlice ? `${activeSlice.color}77` : "rgba(167,139,250,0.28)"}`,
            boxShadow: "0 6px 16px rgba(0,0,0,0.45)",
            backdropFilter: "blur(6px)",
            maxWidth: 112,
          }}
        >
          <span
            style={{
              fontSize: 16,
              fontWeight: 800,
              color: "#ffffff",
              lineHeight: 1.1,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {activeSlice ? `${Math.round(activeSlice.frac * 100)}%` : centerValue}
          </span>
          <span
            style={{
              fontSize: 10,
              color: activeSlice ? shadeHex(activeSlice.color, 0.4) : "#c4b5ef",
              marginTop: 2,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
              maxWidth: 96,
            }}
          >
            {activeSlice ? activeSlice.label : centerLabel}
          </span>
        </div>
      </div>

      {/* Clean Non-Overflowing Interactive Legend */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 1fr)",
          gap: 7,
          flex: "1 1 180px",
          minWidth: 0,
          maxWidth: "100%",
          overflow: "hidden",
        }}
      >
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
                padding: "6px 9px",
                borderRadius: 9,
                border: isHot ? `1px solid ${s.color}66` : "1px solid rgba(255,255,255,0.06)",
                background: isHot ? "rgba(255,255,255,0.09)" : "rgba(255,255,255,0.03)",
                boxShadow: isHot ? `0 4px 12px ${s.color}22` : "none",
                fontSize: 12.5,
                cursor: "pointer",
                minWidth: 0,
                maxWidth: "100%",
                overflow: "hidden",
                transition: "background 150ms ease, border-color 150ms ease",
              }}
            >
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  minWidth: 0,
                  flex: "1 1 auto",
                  overflow: "hidden",
                  color: isHot ? "#ffffff" : "#e9e2fb",
                }}
              >
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 3,
                    background: `linear-gradient(135deg, ${shadeHex(s.color, 0.35)}, ${s.color})`,
                    boxShadow: `0 0 8px ${s.color}88`,
                    flexShrink: 0,
                  }}
                />
                <span title={s.label} style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {s.label}
                </span>
              </span>
              <span
                style={{
                  color: "#ffffff",
                  fontWeight: 700,
                  flexShrink: 0,
                  whiteSpace: "nowrap",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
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
 * Interactive 3D Holographic Stage & Floating Ad Frame Blueprint (100x50 .. 1200x1200).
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
  const [reducedMotion, setReducedMotion] = useState(false);
  const [rot, setRot] = useState<{ rx: number; ry: number; hovering: boolean }>({
    rx: 8,
    ry: -10,
    hovering: false,
  });

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      setReducedMotion(mq.matches);
      if (mq.matches) {
        setRot({ rx: 0, ry: 0, hovering: false });
      }
    };
    update();
    mq.addEventListener?.("change", update);
    return () => mq.removeEventListener?.("change", update);
  }, []);

  const safeW = Math.min(1200, Math.max(100, Math.round(width || 300)));
  const safeH = Math.min(1200, Math.max(50, Math.round(height || 250)));

  const maxBoxW = filmReel === "vertical" ? 240 : 280;
  const maxBoxH = filmReel === "horizontal" ? 138 : 168;
  const scale = Math.min(maxBoxW / safeW, maxBoxH / safeH, 1);
  const renderW = Math.max(50, Math.round(safeW * scale));
  const renderH = Math.max(26, Math.round(safeH * scale));
  const div = gcd(safeW, safeH);
  const ratioW = Math.round(safeW / div);
  const ratioH = Math.round(safeH / div);
  const ratioStr = ratioW <= 25 && ratioH <= 25 ? `${ratioW}:${ratioH}` : `${(safeW / safeH).toFixed(2)}:1`;
  const frameLabel =
    filmReel === "horizontal" ? "Horizontal Film Reel" : filmReel === "vertical" ? "Vertical Film Reel" : "Clean Frame";

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setRot({
      rx: (0.5 - py) * 24,
      ry: (px - 0.5) * 28,
      hovering: true,
    });
  };

  const adInner = (
    <div
      style={{
        position: "relative",
        width: renderW,
        height: renderH,
        borderRadius: 9,
        border: `2px solid ${accent}`,
        background: `linear-gradient(135deg, ${accent}38 0%, rgba(96, 165, 250, 0.22) 55%, rgba(28, 12, 74, 0.85) 100%)`,
        boxShadow: `0 14px 28px rgba(0,0,0,0.55), 0 0 26px ${accent}38, inset 0 1px 0 rgba(255,255,255,0.45)`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: 6,
        textAlign: "center",
        transition: "width 0.16s ease, height 0.16s ease",
        overflow: "hidden",
      }}
    >
      {/* Glossy Diagonal 3D Glass Reflection */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(125deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.04) 38%, transparent 55%)",
          pointerEvents: "none",
        }}
      />
      <span style={{ position: "relative", fontSize: 11.5, fontWeight: 800, color: "#ffffff", fontFamily: "monospace" }}>
        {safeW}×{safeH}
      </span>
      {renderH >= 48 ? (
        <span style={{ position: "relative", fontSize: 9.5, color: "#e6fffa", marginTop: 2 }}>
          {siteLabel ? siteLabel.slice(0, 24) : "Panorama Verified Ad"}
        </span>
      ) : null}
    </div>
  );

  return (
    <div
      style={{
        border: "1px solid rgba(167, 139, 250, 0.36)",
        borderRadius: 16,
        background:
          "radial-gradient(circle at top, rgba(52, 211, 153, 0.14), rgba(11, 5, 32, 0.96) 72%)",
        padding: 16,
        display: "grid",
        gap: 10,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <span style={{ fontSize: 12, fontWeight: 700, color: accent, letterSpacing: "0.05em", textTransform: "uppercase" }}>
          ✨ Interactive 3D Scaled Ad-Space Preview
        </span>
        <span
          style={{
            fontSize: 11.5,
            fontFamily: "monospace",
            padding: "2px 9px",
            borderRadius: 999,
            background: "rgba(255,255,255,0.08)",
            color: "#ffffff",
          }}
        >
          {safeW} × {safeH} px · Aspect {ratioStr} · {frameLabel}
        </span>
      </div>

      {/* 3D Perspective Holographic Stage */}
      <div
        onMouseMove={handleMove}
        onMouseLeave={() => setRot(reducedMotion ? { rx: 0, ry: 0, hovering: false } : { rx: 8, ry: -10, hovering: false })}
        style={{
          position: "relative",
          minHeight: 224,
          borderRadius: 12,
          border: "1px solid rgba(167, 139, 250, 0.24)",
          background: "radial-gradient(ellipse at 50% 80%, rgba(124, 58, 237, 0.2) 0%, rgba(8, 3, 24, 0.95) 70%)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: 18,
          gap: 12,
          perspective: reducedMotion ? undefined : 900,
          overflow: "hidden",
          cursor: reducedMotion ? "default" : "grab",
        }}
      >
        {/* Receding 3D Floor Blueprint Grid */}
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            left: "-15%",
            right: "-15%",
            bottom: -36,
            height: 120,
            transform: "perspective(360px) rotateX(68deg)",
            backgroundImage:
              "repeating-linear-gradient(0deg, rgba(167,139,250,0.18) 0 1px, transparent 1px 22px), repeating-linear-gradient(90deg, rgba(167,139,250,0.18) 0 1px, transparent 1px 22px)",
            maskImage: "linear-gradient(to top, rgba(0,0,0,0.9), transparent)",
            WebkitMaskImage: "linear-gradient(to top, rgba(0,0,0,0.9), transparent)",
            pointerEvents: "none",
          }}
        />

        {/* Floating 3D Rotatable Ad Frame */}
        <div
          style={{
            position: "relative",
            transformStyle: reducedMotion ? "flat" : "preserve-3d",
            transform: reducedMotion
              ? "none"
              : `rotateX(${rot.rx.toFixed(1)}deg) rotateY(${rot.ry.toFixed(1)}deg) translateZ(16px)`,
            transition: reducedMotion
              ? "none"
              : rot.hovering
                ? "transform 80ms ease-out"
                : "transform 480ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          {filmReel === "horizontal" ? (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 5,
                padding: "7px 9px",
                borderRadius: 13,
                border: "1px solid rgba(180,120,255,0.55)",
                borderBottom: "4px solid rgba(90, 48, 155, 0.9)",
                background: "linear-gradient(180deg, #211334 0%, #2f1b4b 50%, #140b22 100%)",
                boxShadow: "0 20px 36px rgba(0,0,0,0.65)",
              }}
            >
              <div
                style={{
                  height: 8,
                  width: "100%",
                  backgroundImage:
                    "repeating-linear-gradient(90deg, transparent 0px, transparent 6px, rgba(6,2,16,0.92) 6px, rgba(6,2,16,0.92) 12px)",
                }}
              />
              {adInner}
              <div
                style={{
                  height: 8,
                  width: "100%",
                  backgroundImage:
                    "repeating-linear-gradient(90deg, transparent 0px, transparent 6px, rgba(6,2,16,0.92) 6px, rgba(6,2,16,0.92) 12px)",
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
                padding: "9px 7px",
                borderRadius: 13,
                border: "1px solid rgba(180,120,255,0.55)",
                borderBottom: "4px solid rgba(90, 48, 155, 0.9)",
                background: "linear-gradient(90deg, #160c26 0%, #2f1b4b 50%, #140b22 100%)",
                boxShadow: "0 20px 36px rgba(0,0,0,0.65)",
              }}
            >
              <div
                style={{
                  width: 8,
                  backgroundImage:
                    "repeating-linear-gradient(180deg, transparent 0px, transparent 6px, rgba(6,2,16,0.92) 6px, rgba(6,2,16,0.92) 12px)",
                }}
              />
              {adInner}
              <div
                style={{
                  width: 8,
                  backgroundImage:
                    "repeating-linear-gradient(180deg, transparent 0px, transparent 6px, rgba(6,2,16,0.92) 6px, rgba(6,2,16,0.92) 12px)",
                }}
              />
            </div>
          ) : (
            adInner
          )}
        </div>

        {/* Soft Ambient Floor Shadow */}
        <div
          aria-hidden="true"
          style={{
            width: Math.min(260, renderW + 30),
            height: 12,
            borderRadius: "999px",
            background: `radial-gradient(ellipse, ${accent}44 0%, rgba(0,0,0,0.55) 45%, transparent 75%)`,
            filter: "blur(3px)",
            pointerEvents: "none",
          }}
        />

        <span style={{ position: "relative", fontSize: 11, color: "#a898d8" }}>
          {reducedMotion
            ? `Scaled to ${Math.round(scale * 100)}% of real pixels`
            : `Move cursor to inspect 3D angle · Scaled to ${Math.round(scale * 100)}% of real pixels`}
        </span>
      </div>
    </div>
  );
}

/**
 * Tiny 3D-beveled proportional wireframe thumbnail for tables & advertiser inventory cards.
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
        padding: "3px 8px",
        borderRadius: 8,
        background: "linear-gradient(145deg, rgba(255,255,255,0.09), rgba(14,7,38,0.85))",
        border: "1px solid rgba(255,255,255,0.12)",
        boxShadow: "0 3px 8px rgba(0,0,0,0.32), inset 0 1px 0 rgba(255,255,255,0.14)",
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
          borderRadius: 3,
          border: `1.5px solid ${accent}`,
          borderBottomWidth: 2.5,
          background: `linear-gradient(135deg, ${accent}40, ${accent}18)`,
          boxShadow: `0 0 8px ${accent}44`,
          display: "inline-block",
          flexShrink: 0,
        }}
      />
      {safeW}×{safeH}
    </span>
  );
}

/**
 * 3D-beveled aspect-ratio frame badge for UGC Creator RFV cards (9:16, 16:9, 1:1).
 */
export function AspectRatioFrameBadge({ format }: { format: string }) {
  const lower = String(format || "").toLowerCase();
  const isVertical =
    lower.includes("9:16") || lower.includes("vertical") || lower.includes("reels") || lower.includes("tiktok");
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
        padding: "3px 9px",
        borderRadius: 8,
        background: "linear-gradient(145deg, rgba(236, 72, 153, 0.22), rgba(28, 10, 56, 0.9))",
        border: "1px solid rgba(244, 114, 182, 0.44)",
        boxShadow: "0 4px 10px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.16)",
        color: "#fbcfe8",
        fontSize: 11.5,
        fontWeight: 700,
      }}
    >
      <span
        style={{
          width: w,
          height: h,
          borderRadius: 3,
          border: "1.5px solid #f472b6",
          borderBottomWidth: 2.5,
          background: "rgba(244, 114, 182, 0.22)",
          display: "inline-block",
        }}
      />
      {tag}
    </span>
  );
}
