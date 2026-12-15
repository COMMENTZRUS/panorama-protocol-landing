"use client";

import React from "react";
import Link from "next/link";
import { BarChart3, Clapperboard, Globe, Megaphone, RefreshCw } from "lucide-react";
import type { SaasRole } from "@/lib/saasRoles";

export const SAAS_PAGE_MAIN_STYLE: React.CSSProperties = {
  padding: 0, maxWidth: 1180, width: "100%", minWidth: 0, margin: "0 auto", minHeight: "100vh", boxSizing: "border-box",
};
export const SAAS_KPI_GRID_STYLE: React.CSSProperties = {
  display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12,
};
export const SAAS_TWO_COL_GRID_STYLE: React.CSSProperties = {
  display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 14,
};
export const SAAS_TAB_BAR_STYLE: React.CSSProperties = {
  display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10,
};
export const SAAS_CARD_STYLE: React.CSSProperties = {
  border: "1px solid rgba(243, 235, 221, 0.12)",
  borderRadius: 18,
  background: "linear-gradient(180deg, rgba(25, 14, 66, 0.74) 0%, rgba(12, 6, 35, 0.86) 100%)",
  backdropFilter: "blur(10px)",
  boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.08)",
  padding: 20,
};
export const SAAS_FORM_CARD_STYLE: React.CSSProperties = {
  border: "1px solid rgba(167, 139, 250, 0.24)",
  borderRadius: 18,
  background: "linear-gradient(180deg, rgba(25, 14, 66, 0.78) 0%, rgba(12, 6, 35, 0.88) 100%)",
  backdropFilter: "blur(10px)",
  boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.08)",
  padding: 22,
  display: "grid",
  gap: 14,
};
export const SAAS_SUBCARD_STYLE: React.CSSProperties = {
  border: "1px solid rgba(255,255,255,0.09)",
  borderRadius: 12,
  padding: 12,
  background: "rgba(8, 4, 28, 0.76)",
  display: "grid",
  gap: 6,
};
export const SAAS_INPUT_STYLE: React.CSSProperties = {
  padding: "9px 11px",
  borderRadius: 9,
  border: "1px solid rgba(167, 139, 250, 0.28)",
  background: "#08041c",
  color: "#fff",
};
export const SAAS_INPUT_LG_STYLE: React.CSSProperties = { ...SAAS_INPUT_STYLE, padding: "10px 12px" };
export const SAAS_LABEL_STYLE: React.CSSProperties = { display: "grid", gap: 5, fontSize: 12.5, color: "#e8dff7" };
export const SAAS_TABLE_STYLE: React.CSSProperties = { width: "100%", borderCollapse: "collapse", fontSize: 13 };
export const SAAS_THEAD_ROW_STYLE: React.CSSProperties = { borderBottom: "1px solid rgba(255,255,255,0.1)", color: "#a89dc7", textAlign: "left" };
export const SAAS_TH_STYLE: React.CSSProperties = { padding: "8px 10px" };
export const SAAS_TR_STYLE: React.CSSProperties = { borderBottom: "1px solid rgba(255,255,255,0.07)" };
export const SAAS_TD_STYLE: React.CSSProperties = { padding: "10px" };

export function saasDrawerStyle(accent: string, background = "rgba(18, 10, 52, 0.96)"): React.CSSProperties {
  return { border: `2px solid ${accent}`, borderRadius: 14, background, padding: 18, display: "grid", gap: 12 };
}

export function SaasRoleIcon({ role, size = "sm" }: { role: SaasRole; size?: "sm" | "md" }) {
  const cls = size === "md" ? "w-5 h-5" : "w-4 h-4";
  if (role === "publisher") return <Globe className={cls} />;
  if (role === "advertiser") return <Megaphone className={cls} />;
  return <Clapperboard className={cls} />;
}

export function SaasCard({
  children, style, dashedAccent, overflowX,
}: {
  children: React.ReactNode; style?: React.CSSProperties; dashedAccent?: string; overflowX?: boolean;
}) {
  return (
    <div
      style={{
        ...SAAS_CARD_STYLE,
        ...(dashedAccent ? { border: `1px dashed ${dashedAccent}` } : {}),
        ...(overflowX ? { overflowX: "auto" } : {}),
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export function SaasBanner({ variant, message }: { variant: "success" | "error"; message: string | null }) {
  if (!message) return null;
  const ok = variant === "success";
  return (
    <div
      role={ok ? "status" : "alert"}
      style={{
        borderRadius: 10,
        border: ok ? "1px solid #34d399" : "1px solid #f87171",
        background: ok ? "rgba(16,185,129,0.16)" : "rgba(239,68,68,0.14)",
        padding: "11px 14px",
        color: ok ? "#a7f3d0" : "#fecaca",
        fontSize: 13.5,
      }}
    >
      {message}
    </div>
  );
}

export function SaasTabButton({
  active, accent, activeBg, onClick, icon, children,
}: {
  active: boolean; accent: string; activeBg: string; onClick: () => void; icon?: React.ReactNode; children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      style={{
        borderRadius: 10,
        border: active ? `1px solid ${accent}` : "1px solid #4f3b84",
        padding: "9px 15px",
        background: active ? activeBg : "rgba(31,14,78,0.7)",
        color: "#ffffff",
        fontWeight: 700,
        cursor: "pointer",
        fontSize: 13.5,
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
      }}
    >
      {icon}
      {children}
    </button>
  );
}

export function SaasFilterPill({
  active, accent, activeBg, activeColor, shape = "pill", onClick, children,
}: {
  active: boolean; accent: string; activeBg: string; activeColor: string; shape?: "pill" | "rect"; onClick: () => void; children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      style={{
        borderRadius: shape === "pill" ? 999 : 8,
        border: active ? `1px solid ${accent}` : "1px solid #4f3b84",
        padding: shape === "pill" ? "5px 12px" : "6px 11px",
        background: active ? activeBg : "rgba(24,11,60,0.8)",
        color: active ? activeColor : "#d8ccec",
        fontSize: 12,
        fontWeight: 600,
        cursor: "pointer",
      }}
    >
      {children}
    </button>
  );
}

const BADGE_TONES = {
  active: { bg: "rgba(16,185,129,0.18)", color: "#6ee7b7" },
  paused: { bg: "rgba(245,158,11,0.18)", color: "#fcd34d" },
  info: { bg: "rgba(59,130,246,0.18)", color: "#93c5fd" },
  danger: { bg: "rgba(239,68,68,0.18)", color: "#fca5a5" },
  neutral: { bg: "rgba(139,114,214,0.22)", color: "#d8ccec" },
  pink: { bg: "rgba(236,72,153,0.18)", color: "#f9a8d4" },
} as const;

export function SaasStatusBadge({
  tone, children, style,
}: {
  tone: keyof typeof BADGE_TONES; children: React.ReactNode; style?: React.CSSProperties;
}) {
  const colors = BADGE_TONES[tone];
  return (
    <span style={{ display: "inline-block", fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 999, background: colors.bg, color: colors.color, ...style }}>
      {children}
    </span>
  );
}

export type SaasButtonVariant = "primary" | "secondary" | "warning" | "danger" | "ghost" | "cream";

const BUTTON_VARIANTS: Record<SaasButtonVariant, React.CSSProperties> = {
  primary: { border: "none", background: "#34d399", color: "#092119", fontWeight: 800 },
  cream: { border: "none", background: "#f4ecd8", color: "#1b0d42", fontWeight: 800 },
  warning: { border: "1px solid #fbbf24", background: "rgba(245,158,11,0.12)", color: "#fcd34d", fontWeight: 600 },
  danger: { border: "1px solid rgba(248,113,113,0.5)", background: "rgba(239,68,68,0.12)", color: "#fca5a5", fontWeight: 600 },
  ghost: { border: "1px solid #5e499c", background: "transparent", color: "#d8ccec", fontWeight: 600 },
  secondary: { border: "1px solid #5e499c", background: "rgba(255,255,255,0.06)", color: "#f4ecd8", fontWeight: 600 },
};

export function SaasButton({
  variant = "secondary", size = "sm", accentBg, accentColor, style, disabled, children, ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: SaasButtonVariant; size?: "sm" | "md" | "lg"; accentBg?: string; accentColor?: string;
}) {
  const padding = size === "lg" ? "11px 18px" : size === "md" ? "9px 14px" : "5px 9px";
  const fontSize = size === "lg" ? 14 : size === "md" ? 13 : 12;
  const borderRadius = size === "lg" ? 10 : size === "md" ? 9 : 7;
  const base = variant === "primary"
    ? { ...BUTTON_VARIANTS.primary, ...(accentBg ? { background: accentBg } : {}), ...(accentColor ? { color: accentColor } : {}) }
    : BUTTON_VARIANTS[variant];
  return (
    <button
      type="button"
      disabled={disabled}
      {...props}
      style={{
        borderRadius, padding, fontSize,
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.65 : 1,
        display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 5,
        ...base, ...style,
      }}
    >
      {children}
    </button>
  );
}

export function SaasBenchmarksToggle({
  active, onClick, inactiveLabel = "Network Benchmarks",
}: {
  active: boolean; onClick: () => void; inactiveLabel?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      style={{
        borderRadius: 9,
        border: active ? "1px solid #60a5fa" : "1px solid #5e499c",
        padding: "8px 12px",
        background: active ? "rgba(59,130,246,0.18)" : "transparent",
        color: active ? "#bfdbfe" : "#d8ccec",
        cursor: "pointer",
        fontSize: 12.5,
        fontWeight: 600,
        display: "inline-flex",
        alignItems: "center",
        gap: 5,
      }}
    >
      <BarChart3 className="w-3.5 h-3.5" />
      {active ? "Hide Network Benchmarks" : inactiveLabel}
    </button>
  );
}

export function SaasRangeControl({
  label, valueDisplay, valueColor, min, max, step, value, onChange,
}: {
  label: string; valueDisplay: string; valueColor: string; min: number; max: number; step: number; value: number; onChange: (v: number) => void;
}) {
  return (
    <label style={{ display: "grid", gap: 3 }}>
      <span style={{ display: "flex", justifyContent: "space-between" }}>
        <span>{label}</span>
        <strong style={{ color: valueColor }}>{valueDisplay}</strong>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

export function SaasRefreshButton({
  onClick, label = "Refresh", loading = false,
}: {
  onClick: () => void; label?: string; loading?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      style={{
        borderRadius: 9, border: "1px solid #5e499c", padding: "8px 12px", background: "transparent",
        color: "#d8ccec", cursor: loading ? "wait" : "pointer", fontSize: 12.5,
        display: "inline-flex", alignItems: "center", gap: 5, opacity: loading ? 0.7 : 1,
      }}
    >
      <RefreshCw className={`w-3.5 h-3.5${loading ? " animate-spin" : ""}`} />
      {label}
    </button>
  );
}

export interface SaasToolLinkItem {
  href: string;
  label: string;
  color: string;
  icon?: React.ReactNode;
}

export function SaasToolsStrip({ heading, links }: { heading: string; links: SaasToolLinkItem[] }) {
  return (
    <div
      style={{
        border: "1px solid rgba(139, 114, 214, 0.28)", borderRadius: 14, background: "rgba(17, 8, 46, 0.82)",
        padding: "14px 16px", display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10, fontSize: 12.5,
      }}
    >
      <span style={{ color: "#b8a8e8", fontWeight: 600 }}>{heading}</span>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
        {links.map((item) => (
          <Link key={item.href} href={item.href} style={{ color: item.color, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 4 }}>
            {item.icon}
            {item.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
