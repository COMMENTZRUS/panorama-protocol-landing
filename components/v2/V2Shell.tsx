"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  Bot,
  ChevronDown,
  Compass,
  Database,
  Layers,
  LogOut,
  Map,
  Megaphone,
  Menu,
  MessageSquare,
  Newspaper,
  Radio,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Video,
  X,
} from "lucide-react";
import { SAAS_AUTH_EVENT, SAAS_ROLE_MAP, getSaasSessionUi } from "@/lib/saasRoles";
import { sanitizeNavHref } from "@/lib/security";

export interface V2AuthOverride {
  authenticated: boolean;
  displayLabel?: string;
  roleHref?: string;
  roleLabel?: string;
  onLogout?: (() => void | Promise<void>) | null;
}

const ABOUT_DROPDOWN = [
  {
    href: "/about",
    label: "🏛️ About Panorama",
    desc: "Our mission, how ads are verified & transparent 96.5% payouts",
    icon: Layers,
    accent: "#a78bfa",
  },
  {
    href: "/for-publishers",
    label: "📰 For Publishers",
    desc: "Keep 96.5% with 1-line embeds + automatic FTDP data earnings",
    icon: Newspaper,
    accent: "#34d399",
  },
  {
    href: "/for-advertisers",
    label: "📣 For Advertisers",
    desc: "Verified human views, Click Bounties, AI agents & creator videos",
    icon: Megaphone,
    accent: "#60a5fa",
  },
  {
    href: "/for-creators",
    label: "🎬 For UGC Creators",
    desc: "Paid brand video briefs, Click Bounties, AI studio & 96.5% payouts",
    icon: Video,
    accent: "#c084fc",
  },
  {
    href: "/for-data-unions",
    label: "🔐 For Data Unions",
    desc: "Privacy-safe opt-in data feeds earning 96.5% per AI query",
    icon: Database,
    accent: "#fbbf24",
  },
  {
    href: "/agentic-ad-commerce",
    label: "🤖 Agentic Ad Commerce",
    desc: "AI campaign agents, 15 MCP tools, AI chat ads & instant USDC pay",
    icon: Bot,
    accent: "#34d399",
  },
];

const USE_CASES_DROPDOWN = [
  {
    href: "/use-cases",
    label: "✨ Use Cases & Case Studies",
    desc: "Publishers, brands, UGC creators, Data Unions & AI agents",
    icon: Sparkles,
    accent: "#a78bfa",
  },
  {
    href: "/ad-network",
    label: "📡 Ad Network",
    desc: "Live verified display, video, dynamic & AI chat ad delivery",
    icon: Radio,
    accent: "#34d399",
  },
  {
    href: "/saas/creator",
    label: "🎥 Creator Studio",
    desc: "Paid brand video briefs, Click Bounties & Generative AI Studio",
    icon: Video,
    accent: "#c084fc",
  },
  {
    href: "/user-journey",
    label: "🧭 User Journey",
    desc: "Simple walkthrough for every website, brand, creator & viewer",
    icon: Compass,
    accent: "#60a5fa",
  },
  {
    href: "/proof-of-impression",
    label: "🛡️ Proof of Impression",
    desc: "How we verify real human views, video watches & AI citations",
    icon: ShieldCheck,
    accent: "#34d399",
  },
  {
    href: "/human-traffic",
    label: "🛡️ Verified Human Traffic",
    desc: "Zero-biometric HUMAN_TRAFFIC_V1 bot shield via RISC Zero & FTDP v3.6.0",
    icon: ShieldCheck,
    accent: "#34d399",
  },
  {
    href: "/data-unions",
    label: "🤝 Data Unions",
    desc: "6 opt-in privacy-safe data feeds earning 96.5% from AI queries",
    icon: Database,
    accent: "#34d399",
  },
  {
    href: "/dcommerce",
    label: "🛍️ dCommerce",
    desc: "Direct ecommerce, Click Bounties & pay-per-result campaigns",
    icon: ShoppingBag,
    accent: "#fbbf24",
  },
  {
    href: "/integrations/comment-protocol",
    label: "💬 Comment Protocol Guide",
    desc: "Monetize comment sections & share revenue with verified writers",
    icon: MessageSquare,
    accent: "#93c5fd",
  },
  {
    href: "/roadmap",
    label: "🗺️ Roadmap",
    desc: "What is live today on Solana & what is shipping next",
    icon: Map,
    accent: "#fbbf24",
  },
];

export function PanoramaLogoMark({ size = 34 }: { size?: number }) {
  const gradId = useId();
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={Math.round(size * 0.85)}
      height={size}
      viewBox="26 0 126 178"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="65%" stopColor="#E4DCFF" />
          <stop offset="100%" stopColor="#A78BFA" />
        </linearGradient>
      </defs>
      <g fill={`url(#${gradId})`} fillRule="evenodd" transform="rotate(90 88 88)">
        <path d="M28 35 L78 35 L120 108 L104 136 L62 63 L12 63 Z" />
        <path d="M77 107 L160 107 L175 134 L62 134 L45 104 Z" />
        <path d="M30 63 L46 91 L17 141 L1 112 Z" />
      </g>
    </svg>
  );
}

export function V2Header({ authOverride = null }: { authOverride?: V2AuthOverride | null } = {}) {
  const pathname = usePathname() || "/";
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<null | "about" | "learn">(null);
  const navRef = useRef<HTMLElement | null>(null);
  const [storedAuth, setStoredAuth] = useState<{ authenticated: boolean; role?: string; label?: string } | null>(null);

  useEffect(() => {
    const sync = () => setStoredAuth(getSaasSessionUi());
    sync();
    window.addEventListener(SAAS_AUTH_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(SAAS_AUTH_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [pathname]);

  useEffect(() => {
    setOpenMenu(null);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!openMenu) return;
    const onPointerDown = (e: PointerEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenu(null);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [openMenu]);

  const isActive = (href: string, exact?: boolean) => {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const isAboutActive = ABOUT_DROPDOWN.some((item) => isActive(item.href));
  const isLearnActive = USE_CASES_DROPDOWN.some((item) => isActive(item.href) && item.href !== "/about" && item.href !== "/ftdp");

  const resolvedAuth: V2AuthOverride =
    authOverride !== null
      ? authOverride
      : storedAuth?.authenticated
        ? {
            authenticated: true,
            displayLabel: storedAuth.label,
            roleHref:
              SAAS_ROLE_MAP[storedAuth.role as keyof typeof SAAS_ROLE_MAP]?.href || "/saas/publisher",
            roleLabel:
              SAAS_ROLE_MAP[storedAuth.role as keyof typeof SAAS_ROLE_MAP]?.shortLabel || "Dashboard",
            onLogout: null,
          }
        : { authenticated: false };

  const dashboardHref = sanitizeNavHref(resolvedAuth.roleHref) || "/saas/publisher";
  const shortLabel =
    resolvedAuth.displayLabel && resolvedAuth.displayLabel.length > 20
      ? `${resolvedAuth.displayLabel.slice(0, 17)}…`
      : resolvedAuth.displayLabel || "My Dashboard";

  return (
    <header className="v2-header">
      <div className="v2-container v2-header-inner">
        <div className="v2-header-left">
          <Link
            href="/"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 7,
              textDecoration: "none",
              color: "#ffffff",
              flexShrink: 0,
            }}
            aria-label="Panorama Protocol Home"
          >
            <PanoramaLogoMark size={25} />
            <div style={{ display: "grid", lineHeight: 1.05 }}>
              <span style={{ fontSize: 14.5, fontWeight: 800, letterSpacing: "-0.02em", color: "#f5efe2" }}>
                Panorama
              </span>
              <span
                className="v2-mono"
                style={{ fontSize: 8, fontWeight: 600, letterSpacing: "0.2em", color: "#a78bfa" }}
              >
                PROTOCOL
              </span>
            </div>
          </Link>

          <nav ref={navRef} aria-label="Primary" className="v2-desktop-nav">
            {/* About Dropdown: About Panorama + For Publishers / Advertisers / UGC Creators / Data Unions */}
            <div style={{ position: "relative" }}>
              <button
                type="button"
                aria-expanded={openMenu === "about"}
                aria-haspopup="menu"
                onClick={() => setOpenMenu((m) => (m === "about" ? null : "about"))}
                className={`v2-nav-link ${isAboutActive || openMenu === "about" ? "v2-nav-link--active" : ""}`}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                  border: "none",
                  background: isAboutActive || openMenu === "about" ? undefined : "transparent",
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                About
                <ChevronDown
                  className="w-3.5 h-3.5"
                  style={{
                    transform: openMenu === "about" ? "rotate(180deg)" : "rotate(0deg)",
                    transition: "transform 0.15s ease",
                  }}
                />
              </button>

              {openMenu === "about" ? (
                <div
                  role="menu"
                  style={{
                    position: "absolute",
                    top: "calc(100% + 10px)",
                    left: -16,
                    width: 340,
                    maxWidth: "calc(100vw - 32px)",
                    borderRadius: 16,
                    border: "1px solid rgba(167, 139, 250, 0.28)",
                    background: "rgba(11, 5, 34, 0.98)",
                    backdropFilter: "blur(20px)",
                    boxShadow: "0 24px 64px -16px rgba(0, 0, 0, 0.85), inset 0 1px 0 rgba(255,255,255,0.08)",
                    padding: 10,
                    display: "grid",
                    gap: 4,
                    zIndex: 80,
                  }}
                >
                  {ABOUT_DROPDOWN.map((item) => {
                    const Icon = item.icon;
                    const active = isActive(item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        role="menuitem"
                        onClick={() => setOpenMenu(null)}
                        style={{
                          display: "flex",
                          alignItems: "flex-start",
                          gap: 11,
                          padding: "10px 11px",
                          borderRadius: 11,
                          textDecoration: "none",
                          background: active ? "rgba(139, 92, 246, 0.18)" : "transparent",
                          border: active ? "1px solid rgba(167, 139, 250, 0.32)" : "1px solid transparent",
                          transition: "background-color 0.15s ease",
                        }}
                        className="hover:bg-white/5"
                      >
                        <span
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: 9,
                            display: "grid",
                            placeItems: "center",
                            flexShrink: 0,
                            background: "rgba(139,92,246,0.14)",
                            border: `1px solid ${item.accent}44`,
                            color: item.accent,
                            marginTop: 1,
                          }}
                        >
                          <Icon className="w-4 h-4" />
                        </span>
                        <span style={{ display: "grid", gap: 2 }}>
                          <span style={{ fontSize: 13.5, fontWeight: 700, color: "#ffffff" }}>{item.label}</span>
                          <span style={{ fontSize: 11.5, lineHeight: 1.35, color: "#a89dc7" }}>{item.desc}</span>
                        </span>
                      </Link>
                    );
                  })}
                </div>
              ) : null}
            </div>

            {/* Use Cases & Learn Mega-Dropdown */}
            <div style={{ position: "relative" }}>
              <button
                type="button"
                aria-expanded={openMenu === "learn"}
                aria-haspopup="menu"
                onClick={() => setOpenMenu((m) => (m === "learn" ? null : "learn"))}
                className={`v2-nav-link ${isLearnActive || openMenu === "learn" ? "v2-nav-link--active" : ""}`}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                  border: "none",
                  background: isLearnActive || openMenu === "learn" ? undefined : "transparent",
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                Use Cases &amp; Learn
                <ChevronDown
                  className="w-3.5 h-3.5"
                  style={{
                    transform: openMenu === "learn" ? "rotate(180deg)" : "rotate(0deg)",
                    transition: "transform 0.15s ease",
                  }}
                />
              </button>

              {openMenu === "learn" ? (
                <div
                  role="menu"
                  style={{
                    position: "absolute",
                    top: "calc(100% + 10px)",
                    left: -40,
                    width: "min(600px, calc(100vw - 32px))",
                    maxWidth: "calc(100vw - 32px)",
                    borderRadius: 16,
                    border: "1px solid rgba(167, 139, 250, 0.28)",
                    background: "rgba(11, 5, 34, 0.98)",
                    backdropFilter: "blur(20px)",
                    boxShadow: "0 24px 64px -16px rgba(0, 0, 0, 0.85), inset 0 1px 0 rgba(255,255,255,0.08)",
                    padding: 12,
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))",
                    gap: 6,
                    zIndex: 80,
                  }}
                >
                  {USE_CASES_DROPDOWN.map((item) => {
                    const Icon = item.icon;
                    const active = isActive(item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        role="menuitem"
                        onClick={() => setOpenMenu(null)}
                        style={{
                          display: "flex",
                          alignItems: "flex-start",
                          gap: 10,
                          padding: "10px 11px",
                          borderRadius: 11,
                          textDecoration: "none",
                          background: active ? "rgba(139, 92, 246, 0.18)" : "transparent",
                          border: active ? "1px solid rgba(167, 139, 250, 0.32)" : "1px solid transparent",
                          transition: "background-color 0.15s ease",
                        }}
                        className="hover:bg-white/5"
                      >
                        <span
                          style={{
                            width: 30,
                            height: 30,
                            borderRadius: 8,
                            display: "grid",
                            placeItems: "center",
                            flexShrink: 0,
                            background: "rgba(139,92,246,0.14)",
                            border: `1px solid ${item.accent}44`,
                            color: item.accent,
                            marginTop: 1,
                          }}
                        >
                          <Icon className="w-4 h-4" />
                        </span>
                        <span style={{ display: "grid", gap: 2 }}>
                          <span style={{ fontSize: 13, fontWeight: 700, color: "#ffffff" }}>{item.label}</span>
                          <span style={{ fontSize: 11.5, lineHeight: 1.35, color: "#a89dc7" }}>{item.desc}</span>
                        </span>
                      </Link>
                    );
                  })}
                </div>
              ) : null}
            </div>

            <Link
              href="/demo"
              className={`v2-nav-link ${isActive("/demo") ? "v2-nav-link--active" : ""}`}
            >
              Live Demo
            </Link>
            <Link
              href="/marketplace"
              className={`v2-nav-link ${isActive("/marketplace") ? "v2-nav-link--active" : ""}`}
            >
              Marketplace
            </Link>
            <Link
              href="/docs"
              className={`v2-nav-link ${isActive("/docs") ? "v2-nav-link--active" : ""}`}
            >
              Developers
            </Link>
            <Link
              href="/ftdp"
              className={`v2-nav-link ${isActive("/ftdp") ? "v2-nav-link--active" : ""}`}
            >
              FTDP
            </Link>
          </nav>
        </div>

        <div className="v2-desktop-auth">
          {resolvedAuth.authenticated ? (
            <>
              <Link
                href={dashboardHref}
                className="v2-btn-primary"
                style={{ padding: "6px 12px", fontSize: 12.5, borderRadius: 8, whiteSpace: "nowrap" }}
                title={resolvedAuth.displayLabel || "Open Dashboard"}
              >
                {isActive("/saas") ? shortLabel : "My Dashboard"}
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
              {typeof resolvedAuth.onLogout === "function" ? (
                <button
                  type="button"
                  onClick={() => void resolvedAuth.onLogout?.()}
                  className="v2-btn-secondary"
                  style={{ padding: "6px 10px", fontSize: 12, borderRadius: 8, whiteSpace: "nowrap" }}
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Log out
                </button>
              ) : null}
            </>
          ) : (
            <>
              <Link href="/saas/login" className="v2-nav-link" style={{ fontSize: 12.5 }}>
                Login
              </Link>
              <Link
                href="/saas/signup"
                className="v2-btn-primary"
                style={{ padding: "6px 13px", fontSize: 12.5, borderRadius: 8, whiteSpace: "nowrap" }}
              >
                Start Today
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle navigation menu"
          className="v2-mobile-toggle items-center justify-center rounded-lg border border-white/15 bg-white/5 p-2 text-white cursor-pointer"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen ? (
        <div
          className="v2-mobile-drawer border-t border-white/10"
          style={{
            background: "rgba(9, 4, 28, 0.98)",
            padding: "14px 20px 20px",
            maxHeight: "calc(100vh - 58px)",
            overflowY: "auto",
          }}
        >
          <div style={{ display: "grid", gap: 6 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4 }}>
              {[
                { href: "/", label: "Home" },
                { href: "/demo", label: "Live Demo" },
                { href: "/marketplace", label: "Marketplace" },
                { href: "/docs", label: "Developers" },
                { href: "/ftdp", label: "FTDP" },
              ].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`v2-nav-link ${isActive(item.href, item.href === "/") ? "v2-nav-link--active" : ""}`}
                  style={{ padding: "8px 10px" }}
                >
                  {item.label}
                </Link>
              ))}
            </div>

            <div className="v2-eyebrow" style={{ marginTop: 10, paddingLeft: 10, fontSize: 10.5, color: "#6ee7b7" }}>
              About
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4 }}>
              {ABOUT_DROPDOWN.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`v2-nav-link ${isActive(item.href) ? "v2-nav-link--active" : ""}`}
                  style={{ padding: "8px 10px", fontSize: 13 }}
                >
                  {item.label}
                </Link>
              ))}
            </div>

            <div className="v2-eyebrow" style={{ marginTop: 10, paddingLeft: 10, fontSize: 10.5, color: "#8c81ad" }}>
              Use Cases &amp; Learn
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4 }}>
              {USE_CASES_DROPDOWN.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`v2-nav-link ${isActive(item.href) ? "v2-nav-link--active" : ""}`}
                  style={{ padding: "8px 10px", fontSize: 13 }}
                >
                  {item.label}
                </Link>
              ))}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 12 }}>
              {resolvedAuth.authenticated ? (
                <>
                  <Link
                    href={dashboardHref}
                    onClick={() => setMobileOpen(false)}
                    className="v2-btn-primary"
                    style={{
                      padding: "10px 14px",
                      fontSize: 13.5,
                      gridColumn: typeof resolvedAuth.onLogout === "function" ? undefined : "1 / -1",
                    }}
                  >
                    {isActive("/saas") ? shortLabel : "My Dashboard →"}
                  </Link>
                  {typeof resolvedAuth.onLogout === "function" ? (
                    <button
                      type="button"
                      onClick={() => {
                        setMobileOpen(false);
                        void resolvedAuth.onLogout?.();
                      }}
                      className="v2-btn-secondary"
                      style={{ padding: "10px 14px", fontSize: 13.5 }}
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Log out
                    </button>
                  ) : null}
                </>
              ) : (
                <>
                  <Link
                    href="/saas/login"
                    onClick={() => setMobileOpen(false)}
                    className="v2-btn-secondary"
                    style={{ padding: "10px 14px", fontSize: 13.5 }}
                  >
                    Login
                  </Link>
                  <Link
                    href="/saas/signup"
                    onClick={() => setMobileOpen(false)}
                    className="v2-btn-primary"
                    style={{ padding: "10px 14px", fontSize: 13.5 }}
                  >
                    Start Today
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}

export function V2Footer() {
  return (
    <footer
      style={{
        marginTop: 96,
        borderTop: "1px solid var(--v2-border)",
        background: "rgba(6, 2, 20, 0.88)",
        padding: "56px 0 40px",
      }}
    >
      <div className="v2-container">
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            gap: 32,
            paddingBottom: 40,
            borderBottom: "1px solid rgba(255,255,255,0.07)",
          }}
        >
          <div style={{ display: "grid", gap: 12, alignContent: "start", maxWidth: 270 }}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
              <PanoramaLogoMark size={28} />
              <span style={{ fontSize: 16, fontWeight: 800, color: "#f5efe2" }}>Panorama Protocol</span>
            </div>
            <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6, color: "var(--v2-text-muted)" }}>
              Verified ads, Click Bounties, privacy-safe Data Unions, and instant 96.5% payouts — with zero personal
              tracking.
            </p>
            <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: "#6ee7b7" }}>
              <span className="v2-live-dot" />
              <span className="v2-mono">Live on Solana</span>
            </div>
          </div>

          <div style={{ display: "grid", gap: 10, alignContent: "start" }}>
            <div className="v2-eyebrow" style={{ color: "#f5efe2" }}>About</div>
            <Link href="/about" className="v2-nav-link" style={{ padding: 0 }}>About Panorama</Link>
            <Link href="/for-publishers" className="v2-nav-link" style={{ padding: 0 }}>For Publishers</Link>
            <Link href="/for-advertisers" className="v2-nav-link" style={{ padding: 0 }}>For Advertisers</Link>
            <Link href="/for-creators" className="v2-nav-link" style={{ padding: 0 }}>For UGC Creators</Link>
            <Link href="/for-data-unions" className="v2-nav-link" style={{ padding: 0 }}>For Data Unions</Link>
            <Link href="/agentic-ad-commerce" className="v2-nav-link" style={{ padding: 0 }}>Agentic Ad Commerce</Link>
            <Link href="/ftdp" className="v2-nav-link" style={{ padding: 0 }}>FTDP × Panorama</Link>
          </div>

          <div style={{ display: "grid", gap: 10, alignContent: "start" }}>
            <div className="v2-eyebrow" style={{ color: "#f5efe2" }}>Use Cases &amp; Learn</div>
            <Link href="/use-cases" className="v2-nav-link" style={{ padding: 0 }}>Use Cases &amp; Case Studies</Link>
            <Link href="/demo" className="v2-nav-link" style={{ padding: 0 }}>Interactive Demo</Link>
            <Link href="/user-journey" className="v2-nav-link" style={{ padding: 0 }}>User Journey</Link>
            <Link href="/ad-network" className="v2-nav-link" style={{ padding: 0 }}>Ad Network</Link>
            <Link href="/proof-of-impression" className="v2-nav-link" style={{ padding: 0 }}>Proof of Impression</Link>
            <Link href="/data-unions" className="v2-nav-link" style={{ padding: 0 }}>Data Unions</Link>
            <Link href="/dcommerce" className="v2-nav-link" style={{ padding: 0 }}>dCommerce</Link>
            <Link href="/roadmap" className="v2-nav-link" style={{ padding: 0 }}>Roadmap</Link>
          </div>

          <div style={{ display: "grid", gap: 10, alignContent: "start" }}>
            <div className="v2-eyebrow" style={{ color: "#f5efe2" }}>Developers &amp; Studios</div>
            <Link href="/marketplace" className="v2-nav-link" style={{ padding: 0 }}>Live Marketplace</Link>
            <Link href="/docs" className="v2-nav-link" style={{ padding: 0 }}>Developer Docs</Link>
            <Link href="/docs#api-playground" className="v2-nav-link" style={{ padding: 0 }}>API Playground</Link>
            <Link href="/saas/publisher" className="v2-nav-link" style={{ padding: 0 }}>Publisher Studio</Link>
            <Link href="/saas/advertiser" className="v2-nav-link" style={{ padding: 0 }}>Advertiser Studio</Link>
            <Link href="/saas/creator" className="v2-nav-link" style={{ padding: 0 }}>Creator Studio</Link>
            <Link href="/marketplace/self-serve" className="v2-nav-link" style={{ padding: 0 }}>Self-Serve Setup</Link>
            <Link href="/marketplace/splits" className="v2-nav-link" style={{ padding: 0 }}>Automatic Revenue Splits</Link>
            <Link href="/marketplace/protocol-status" className="v2-nav-link" style={{ padding: 0 }}>Network Status</Link>
          </div>

          <div style={{ display: "grid", gap: 10, alignContent: "start" }}>
            <div className="v2-eyebrow" style={{ color: "#f5efe2" }}>Ecosystem &amp; Legal</div>
            <a href="https://topnews.network" target="_blank" rel="noopener noreferrer" className="v2-nav-link" style={{ padding: 0 }}>
              TopNews.network ↗
            </a>
            <a href="https://streamy.rocks" target="_blank" rel="noopener noreferrer" className="v2-nav-link" style={{ padding: 0 }}>
              Streamy.rocks ↗
            </a>
            <a href="https://ratemy.video" target="_blank" rel="noopener noreferrer" className="v2-nav-link" style={{ padding: 0 }}>
              RateMy.video ↗
            </a>
            <a href="https://commentprotocol.com" target="_blank" rel="noopener noreferrer" className="v2-nav-link" style={{ padding: 0 }}>
              CommentProtocol.com ↗
            </a>
            <Link href="/terms" className="v2-nav-link" style={{ padding: 0, color: "#dcd4f4" }}>
              Terms of Service &amp; Ad Policy
            </Link>
            <Link href="/privacy" className="v2-nav-link" style={{ padding: 0, color: "#dcd4f4" }}>
              Privacy Policy
            </Link>
          </div>
        </div>

        <div
          style={{
            paddingTop: 22,
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            fontSize: 12.5,
            color: "var(--v2-text-dim)",
          }}
        >
          <div>© {new Date().getFullYear()} Panorama Protocol · Operated by Unstoppable Code LLC</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 18 }}>
            <Link href="/terms" style={{ color: "#c8bee2", textDecoration: "none" }}>Terms of Service</Link>
            <Link href="/privacy" style={{ color: "#c8bee2", textDecoration: "none" }}>Privacy Policy</Link>
            <Link href="/about" style={{ color: "inherit", textDecoration: "none" }}>About</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

export function V2Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="v2-root">
      <div className="v2-grid-bg" aria-hidden="true" />
      <div className="v2-shell-content">
        <V2Header />
        <main>{children}</main>
        <V2Footer />
      </div>
    </div>
  );
}
