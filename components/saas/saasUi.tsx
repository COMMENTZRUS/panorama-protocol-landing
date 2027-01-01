"use client";

import React from "react";
import Link from "next/link";
import { BarChart3, CheckCircle2, Clapperboard, Globe, Layers, Megaphone, RefreshCw } from "lucide-react";
import type { SaasRole } from "@/lib/saasRoles";

export const SAAS_PAGE_MAIN_STYLE: React.CSSProperties = {
  padding: 0, maxWidth: 1180, width: "100%", minWidth: 0, margin: "0 auto", minHeight: "100vh", boxSizing: "border-box",
};
export const SAAS_KPI_GRID_STYLE: React.CSSProperties = {
  display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(215px, 1fr))", gap: 16,
};
export const SAAS_TWO_COL_GRID_STYLE: React.CSSProperties = {
  display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 320px), 1fr))", gap: 20,
};
export const SAAS_TAB_BAR_STYLE: React.CSSProperties = {
  display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12,
};
export const SAAS_CARD_STYLE: React.CSSProperties = {
  border: "1px solid rgba(243, 235, 221, 0.12)",
  borderRadius: 18,
  background: "linear-gradient(180deg, rgba(25, 14, 66, 0.74) 0%, rgba(12, 6, 35, 0.86) 100%)",
  backdropFilter: "blur(10px)",
  boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.08)",
  padding: 24,
};
export const SAAS_FORM_CARD_STYLE: React.CSSProperties = {
  border: "1px solid rgba(167, 139, 250, 0.24)",
  borderRadius: 18,
  background: "linear-gradient(180deg, rgba(25, 14, 66, 0.78) 0%, rgba(12, 6, 35, 0.88) 100%)",
  backdropFilter: "blur(10px)",
  boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.08)",
  padding: 24,
  display: "grid",
  gap: 16,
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
  width: "100%",
  minWidth: 0,
  boxSizing: "border-box",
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
  if (role === "network") return <Layers className={cls} />;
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

export function SaasBanner({
  variant,
  tone,
  message,
  children,
}: {
  variant?: "success" | "error" | "info";
  tone?: "success" | "error" | "info";
  message?: string | null;
  children?: React.ReactNode;
}) {
  const content = message ?? children;
  if (!content) return null;
  const resolved = variant ?? tone ?? "info";
  const ok = resolved === "success";
  const isInfo = resolved === "info";
  return (
    <div
      role={ok || isInfo ? "status" : "alert"}
      style={{
        borderRadius: 10,
        border: ok
          ? "1px solid #34d399"
          : isInfo
            ? "1px solid #60a5fa"
            : "1px solid #f87171",
        background: ok
          ? "rgba(16,185,129,0.16)"
          : isInfo
            ? "rgba(59,130,246,0.16)"
            : "rgba(239,68,68,0.14)",
        padding: "11px 14px",
        color: ok ? "#a7f3d0" : isInfo ? "#bfdbfe" : "#fecaca",
        fontSize: 13.5,
      }}
    >
      {content}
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
  active,
  accent,
  activeBg = "rgba(59, 130, 246, 0.22)",
  activeColor = "#ffffff",
  shape = "pill",
  onClick,
  children,
}: {
  active: boolean;
  accent: string;
  activeBg?: string;
  activeColor?: string;
  shape?: "pill" | "rect";
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className="saas-interactive-btn"
      style={{
        borderRadius: shape === "pill" ? 999 : 8,
        border: active ? `1px solid ${accent}` : "1px solid #4f3b84",
        padding: shape === "pill" ? "6px 12px" : "6px 11px",
        background: active ? activeBg : "rgba(24,11,60,0.8)",
        boxShadow: active ? `0 4px 14px rgba(4, 2, 18, 0.45), 0 0 12px ${accent}33` : undefined,
        color: active ? activeColor : "#d8ccec",
        fontSize: 12,
        fontWeight: 600,
        cursor: "pointer",
        display: "inline-flex",
        alignItems: "center",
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
      className={props.className ? `saas-interactive-btn ${props.className}` : "saas-interactive-btn"}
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

export interface SaasSidebarNavItem<T extends string = string> {
  id: T;
  label: string;
  hint?: string;
  badge?: string | number;
  icon?: React.ReactNode;
  accent?: string;
}

export interface SaasSidebarNavGroup<T extends string = string> {
  heading: string;
  items: SaasSidebarNavItem<T>[];
}

export interface SaasQuickStep {
  title: string;
  detail: string;
  done?: boolean;
  actionLabel?: string;
  onAction?: () => void;
}

export function SaasSidebarLayout<T extends string>({
  accent,
  groups,
  activeId,
  onSelect,
  quickSteps,
  quickGuideTitle = "Quick Start Guide",
  toolLinks,
  toolsHeading = "On-Chain & Protocol Tools",
  sectionTitle,
  sectionInstruction,
  sectionActions,
  children,
}: {
  accent: string;
  groups: SaasSidebarNavGroup<T>[];
  activeId: T;
  onSelect: (id: T) => void;
  quickSteps?: SaasQuickStep[];
  quickGuideTitle?: string;
  toolLinks?: SaasToolLinkItem[];
  toolsHeading?: string;
  sectionTitle: string;
  sectionInstruction: string;
  sectionActions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="saas-dashboard-layout">
      {/* LEFT STICKY SIDEBAR — matches /docs navigation clarity */}
      <aside className="saas-dashboard-sidebar" aria-label="Dashboard navigation">
        <div
          style={{
            border: "1px solid rgba(243, 235, 221, 0.12)",
            borderRadius: 16,
            background: "linear-gradient(180deg, rgba(24, 13, 62, 0.88) 0%, rgba(11, 5, 34, 0.94) 100%)",
            padding: 14,
            display: "grid",
            gap: 16,
          }}
        >
          {groups.map((group) => (
            <div key={group.heading} style={{ display: "grid", gap: 5 }}>
              <div
                style={{
                  fontSize: 10.5,
                  fontWeight: 800,
                  textTransform: "uppercase",
                  letterSpacing: "0.09em",
                  color: "#9a8cc2",
                  padding: "2px 8px",
                }}
              >
                {group.heading}
              </div>

              {group.items.map((item) => {
                const isActive = item.id === activeId;
                const itemAccent = item.accent || accent;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={isActive ? "page" : undefined}
                    onClick={() => onSelect(item.id)}
                    className="saas-sidebar-nav-btn"
                    style={{
                      border: isActive
                        ? `1px solid ${itemAccent}`
                        : "1px solid transparent",
                      background: isActive
                        ? "linear-gradient(135deg, rgba(139, 92, 246, 0.28), rgba(59, 130, 246, 0.16))"
                        : "transparent",
                      boxShadow: isActive
                        ? `0 6px 18px rgba(4, 2, 18, 0.45), 0 0 14px ${itemAccent}2a, inset 0 1px 0 rgba(255,255,255,0.18)`
                        : undefined,
                      color: isActive ? "#ffffff" : "#d8ccec",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "flex-start", gap: 9, minWidth: 0 }}>
                      {item.icon ? (
                        <span
                          style={{
                            color: isActive ? itemAccent : "#9f90c9",
                            marginTop: 2,
                            flexShrink: 0,
                          }}
                        >
                          {item.icon}
                        </span>
                      ) : null}
                      <div style={{ display: "grid", gap: 2, minWidth: 0 }}>
                        <span style={{ fontSize: 13.5, fontWeight: isActive ? 800 : 600, lineHeight: 1.25 }}>
                          {item.label}
                        </span>
                        {item.hint ? (
                          <span style={{ fontSize: 11.2, color: isActive ? "#d8ccec" : "#9789bf", lineHeight: 1.3 }}>
                            {item.hint}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    {item.badge !== undefined && item.badge !== "" ? (
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 800,
                          padding: "2px 7px",
                          borderRadius: 999,
                          background: isActive ? itemAccent : "rgba(255,255,255,0.08)",
                          color: isActive ? "#120829" : "#d8ccec",
                          flexShrink: 0,
                        }}
                      >
                        {item.badge}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        {/* Simple 3-Step Quick Guide */}
        {quickSteps && quickSteps.length > 0 ? (
          <div
            style={{
              border: "1px solid rgba(167, 139, 250, 0.22)",
              borderRadius: 16,
              background: "rgba(18, 9, 50, 0.86)",
              padding: 15,
              display: "grid",
              gap: 11,
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 800, color: "#f4ecd8", letterSpacing: "0.03em" }}>
              🧭 {quickGuideTitle}
            </div>
            <ol style={{ margin: 0, padding: 0, listStyle: "none", display: "grid", gap: 10 }}>
              {quickSteps.map((step, idx) => (
                <li key={step.title} style={{ display: "flex", gap: 9, alignItems: "flex-start" }}>
                  <span
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: 999,
                      flexShrink: 0,
                      display: "grid",
                      placeItems: "center",
                      fontSize: 11,
                      fontWeight: 800,
                      marginTop: 1,
                      background: step.done ? "rgba(16, 185, 129, 0.22)" : "rgba(255,255,255,0.08)",
                      color: step.done ? "#6ee7b7" : accent,
                      border: step.done ? "1px solid rgba(52, 211, 153, 0.45)" : "1px solid rgba(255,255,255,0.12)",
                    }}
                  >
                    {step.done ? <CheckCircle2 className="w-3 h-3" /> : idx + 1}
                  </span>
                  <div style={{ display: "grid", gap: 2 }}>
                    <span
                      style={{
                        fontSize: 12.2,
                        fontWeight: 700,
                        color: step.done ? "#a7f3d0" : "#ffffff",
                        lineHeight: 1.25,
                      }}
                    >
                      {step.title}
                    </span>
                    <span style={{ fontSize: 11.3, color: "#b4a5dc", lineHeight: 1.38 }}>
                      {step.detail}
                    </span>
                    {step.actionLabel && step.onAction ? (
                      <button
                        type="button"
                        onClick={step.onAction}
                        style={{
                          justifySelf: "start",
                          marginTop: 2,
                          border: "none",
                          padding: 0,
                          background: "transparent",
                          color: accent,
                          fontSize: 11.5,
                          fontWeight: 700,
                          cursor: "pointer",
                          textDecoration: "underline",
                        }}
                      >
                        {step.actionLabel} →
                      </button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        ) : null}

        {/* On-Chain & Advanced Protocol Links */}
        {toolLinks && toolLinks.length > 0 ? (
          <div
            style={{
              border: "1px solid rgba(139, 114, 214, 0.22)",
              borderRadius: 16,
              background: "rgba(14, 7, 40, 0.84)",
              padding: 14,
              display: "grid",
              gap: 8,
            }}
          >
            <div style={{ fontSize: 10.5, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.08em", color: "#9a8cc2" }}>
              {toolsHeading}
            </div>
            <div style={{ display: "grid", gap: 6 }}>
              {toolLinks.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  style={{
                    color: item.color,
                    textDecoration: "none",
                    fontSize: 12.5,
                    fontWeight: 600,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "4px 6px",
                    borderRadius: 8,
                  }}
                >
                  {item.icon}
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        ) : null}
      </aside>

      {/* RIGHT FOCUSED MAIN WORKSPACE */}
      <div className="saas-dashboard-main">
        {/* Crisp Section Header + Plain-English Guidance */}
        <div
          style={{
            border: "1px solid rgba(243, 235, 221, 0.12)",
            borderRadius: 16,
            background: "linear-gradient(135deg, rgba(28, 15, 74, 0.72), rgba(12, 6, 36, 0.86))",
            padding: "16px 20px",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 14,
          }}
        >
          <div style={{ display: "grid", gap: 4, maxWidth: 680 }}>
            <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800, color: "#ffffff", letterSpacing: "-0.01em" }}>
              {sectionTitle}
            </h2>
            <p style={{ margin: 0, fontSize: 13.2, color: "#cfc3ec", lineHeight: 1.48 }}>
              {sectionInstruction}
            </p>
          </div>
          {sectionActions ? (
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
              {sectionActions}
            </div>
          ) : null}
        </div>

        {children}
      </div>
    </div>
  );
}
