"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  ChevronDown,
  Compass,
  Database,
  Layers,
  Map,
  Menu,
  MessageSquare,
  Radio,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Terminal,
  Video,
  X,
} from "lucide-react";
import { SAAS_AUTH_EVENT, SAAS_ROLE_MAP, getSaasSessionUi } from "@/lib/saasRoles";
import { sanitizeNavHref } from "@/lib/security";

const PRIMARY_LINKS = [
  { href: "/", label: "Protocol", exact: true },
  { href: "/demo", label: "Live Demo" },
  { href: "/marketplace", label: "Marketplace" },
  { href: "/docs", label: "Developers" },
];

const USE_CASES_DROPDOWN = [
  {
    href: "/use-cases",
    label: "Use Cases & Case Studies",
    desc: "Publishers, brands, UGC creators, Data Unions & AI agents",
    icon: Sparkles,
    accent: "#a78bfa",
  },
  {
    href: "/ad-network",
    label: "Ad Network",
    desc: "Live verifiable display & video ad delivery",
    icon: Radio,
    accent: "#34d399",
  },
  {
    href: "/saas/creator",
    label: "UGC Creators & RFV",
    desc: "Paid brand video briefs & on-chain rev share",
    icon: Video,
    accent: "#c084fc",
  },
  {
    href: "/user-journey",
    label: "User Journey",
    desc: "Interactive walkthrough for every participant",
    icon: Compass,
    accent: "#60a5fa",
  },
  {
    href: "/about",
    label: "How It Works",
    desc: "Core architecture & transparent ad economics",
    icon: Layers,
    accent: "#f5efe2",
  },
  {
    href: "/proof-of-impression",
    label: "Proof of Impression",
    desc: "RISC Zero zkVM viewability & quartile proofs",
    icon: ShieldCheck,
    accent: "#34d399",
  },
  {
    href: "/data-unions",
    label: "Data Unions",
    desc: "Zero-PII viewer cohorts & unlinkable Merkle claims",
    icon: Database,
    accent: "#34d399",
  },
  {
    href: "/dcommerce",
    label: "dCommerce",
    desc: "Direct ecommerce attribution & self-serve buying",
    icon: ShoppingBag,
    accent: "#fbbf24",
  },
  {
    href: "/integrations/comment-protocol",
    label: "Comment Protocol Guide",
    desc: "Embed widgets & human-verified thread split pools",
    icon: MessageSquare,
    accent: "#93c5fd",
  },
  {
    href: "/roadmap",
    label: "Roadmap",
    desc: "Solana Mainnet milestones & upcoming releases",
    icon: Map,
    accent: "#fbbf24",
  },
];

export function PanoramaLogoMark({ size = 34 }: { size?: number }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 180 180"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="v2LogoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="65%" stopColor="#E4DCFF" />
          <stop offset="100%" stopColor="#A78BFA" />
        </linearGradient>
      </defs>
      <g fill="url(#v2LogoGrad)" fillRule="evenodd">
        <path d="M28 35 L78 35 L120 108 L104 136 L62 63 L12 63 Z" />
        <path d="M77 107 L160 107 L175 134 L62 134 L45 104 Z" />
        <path d="M30 63 L46 91 L17 141 L1 112 Z" />
      </g>
    </svg>
  );
}

export function V2Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "/";
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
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
    setDropdownOpen(false);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!dropdownOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDropdownOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [dropdownOpen]);

  const isActive = (href: string, exact?: boolean) => {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const isUseCasesDropdownActive = USE_CASES_DROPDOWN.some((item) => isActive(item.href));

  const roleKey = storedAuth?.role as keyof typeof SAAS_ROLE_MAP | undefined;
  const dashboardHref = sanitizeNavHref(roleKey ? SAAS_ROLE_MAP[roleKey]?.href : "/saas/publisher") || "/saas/publisher";

  return (
    <div className="v2-root">
      <div className="v2-grid-bg" aria-hidden="true" />
      <div className="v2-shell-content">
        {/* Sticky Navigation */}
        <header className="v2-header">
          <div
            className="v2-container"
            style={{
              height: 68,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 16,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
              <Link
                href="/"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 10,
                  textDecoration: "none",
                  color: "#ffffff",
                }}
                aria-label="Panorama Protocol Home"
              >
                <PanoramaLogoMark size={32} />
                <div style={{ display: "grid", lineHeight: 1.05 }}>
                  <span style={{ fontSize: 17, fontWeight: 800, letterSpacing: "-0.02em", color: "#f5efe2" }}>
                    Panorama
                  </span>
                  <span
                    className="v2-mono"
                    style={{ fontSize: 9.5, fontWeight: 600, letterSpacing: "0.22em", color: "#a78bfa" }}
                  >
                    PROTOCOL
                  </span>
                </div>
              </Link>

              <nav aria-label="Primary" className="hidden md:flex items-center gap-1">
                <Link
                  href="/"
                  className={`v2-nav-link ${isActive("/", true) ? "v2-nav-link--active" : ""}`}
                >
                  Protocol
                </Link>

                {/* Use Cases & Learn Mega-Dropdown */}
                <div ref={dropdownRef} style={{ position: "relative" }}>
                  <button
                    type="button"
                    aria-expanded={dropdownOpen}
                    aria-haspopup="menu"
                    onClick={() => setDropdownOpen((v) => !v)}
                    className={`v2-nav-link ${isUseCasesDropdownActive || dropdownOpen ? "v2-nav-link--active" : ""}`}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 5,
                      border: "none",
                      background: isUseCasesDropdownActive || dropdownOpen ? undefined : "transparent",
                      cursor: "pointer",
                    }}
                  >
                    Use Cases &amp; Learn
                    <ChevronDown
                      className="w-3.5 h-3.5"
                      style={{
                        transform: dropdownOpen ? "rotate(180deg)" : "rotate(0deg)",
                        transition: "transform 0.15s ease",
                      }}
                    />
                  </button>

                  {dropdownOpen ? (
                    <div
                      role="menu"
                      style={{
                        position: "absolute",
                        top: "calc(100% + 10px)",
                        left: -24,
                        width: 600,
                        maxWidth: "calc(100vw - 32px)",
                        borderRadius: 16,
                        border: "1px solid rgba(167, 139, 250, 0.28)",
                        background: "rgba(11, 5, 34, 0.98)",
                        backdropFilter: "blur(20px)",
                        boxShadow: "0 24px 64px -16px rgba(0, 0, 0, 0.85), inset 0 1px 0 rgba(255,255,255,0.08)",
                        padding: 12,
                        display: "grid",
                        gridTemplateColumns: "1fr 1fr",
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
                            onClick={() => setDropdownOpen(false)}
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

                {PRIMARY_LINKS.slice(1).map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`v2-nav-link ${isActive(item.href, item.exact) ? "v2-nav-link--active" : ""}`}
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
            </div>

            <div className="hidden md:flex items-center gap-2.5">
              <Link
                href="/docs#api-playground"
                className="v2-nav-link"
                style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13 }}
              >
                <Terminal className="w-3.5 h-3.5 text-violet-300" />
                API Playground
              </Link>

              {storedAuth?.authenticated ? (
                <Link
                  href={dashboardHref}
                  className="v2-btn-primary"
                  style={{ padding: "8px 16px", fontSize: 13.5, borderRadius: 9 }}
                >
                  My Dashboard
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              ) : (
                <>
                  <Link href="/saas/login" className="v2-nav-link" style={{ fontSize: 13 }}>
                    Login
                  </Link>
                  <Link
                    href="/saas/signup"
                    className="v2-btn-primary"
                    style={{ padding: "8px 16px", fontSize: 13.5, borderRadius: 9 }}
                  >
                    Start Today
                    <ArrowUpRight className="w-4 h-4" />
                  </Link>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="md:hidden inline-flex items-center justify-center rounded-lg border border-white/15 bg-white/5 p-2 text-white cursor-pointer"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

          {mobileOpen ? (
            <div
              className="md:hidden border-t border-white/10"
              style={{
                background: "rgba(9, 4, 28, 0.98)",
                padding: "14px 20px 20px",
                maxHeight: "calc(100vh - 68px)",
                overflowY: "auto",
              }}
            >
              <div style={{ display: "grid", gap: 6 }}>
                {PRIMARY_LINKS.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`v2-nav-link ${isActive(item.href, item.exact) ? "v2-nav-link--active" : ""}`}
                    style={{ padding: "9px 12px" }}
                  >
                    {item.label}
                  </Link>
                ))}

                <div className="v2-eyebrow" style={{ marginTop: 10, paddingLeft: 12, fontSize: 10.5, color: "#8c81ad" }}>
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

                <div style={{ display: "grid", gridTemplateColumns: storedAuth?.authenticated ? "1fr" : "1fr 1fr", gap: 8, marginTop: 12 }}>
                  {storedAuth?.authenticated ? (
                    <Link
                      href={dashboardHref}
                      onClick={() => setMobileOpen(false)}
                      className="v2-btn-primary"
                      style={{ padding: "10px 14px", fontSize: 13.5 }}
                    >
                      My Dashboard →
                    </Link>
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

        {/* Main Content */}
        <main>{children}</main>

        {/* Institutional Web3 Footer */}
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
                gridTemplateColumns: "repeat(auto-fit, minmax(185px, 1fr))",
                gap: 32,
                paddingBottom: 40,
                borderBottom: "1px solid rgba(255,255,255,0.07)",
              }}
            >
              <div style={{ display: "grid", gap: 12, alignContent: "start", maxWidth: 280 }}>
                <div style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
                  <PanoramaLogoMark size={28} />
                  <span style={{ fontSize: 16, fontWeight: 800, color: "#f5efe2" }}>Panorama Protocol</span>
                </div>
                <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6, color: "var(--v2-text-muted)" }}>
                  Verifiable advertising, cryptographic Proof-of-Impression via RISC Zero, and O(1) Solana revenue splits
                  with zero PII on-chain.
                </p>
                <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: "#6ee7b7" }}>
                  <span className="v2-live-dot" />
                  <span className="v2-mono">Solana Mainnet-Beta</span>
                </div>
              </div>

              <div style={{ display: "grid", gap: 10, alignContent: "start" }}>
                <div className="v2-eyebrow" style={{ color: "#f5efe2" }}>Use Cases &amp; Learn</div>
                <Link href="/use-cases" className="v2-nav-link" style={{ padding: 0 }}>Use Cases &amp; Case Studies</Link>
                <Link href="/about" className="v2-nav-link" style={{ padding: 0 }}>How It Works</Link>
                <Link href="/user-journey" className="v2-nav-link" style={{ padding: 0 }}>User Journey</Link>
                <Link href="/ad-network" className="v2-nav-link" style={{ padding: 0 }}>Ad Network</Link>
                <Link href="/proof-of-impression" className="v2-nav-link" style={{ padding: 0 }}>Proof of Impression</Link>
                <Link href="/data-unions" className="v2-nav-link" style={{ padding: 0 }}>Data Unions</Link>
                <Link href="/dcommerce" className="v2-nav-link" style={{ padding: 0 }}>dCommerce</Link>
                <Link href="/roadmap" className="v2-nav-link" style={{ padding: 0 }}>Roadmap</Link>
              </div>

              <div style={{ display: "grid", gap: 10, alignContent: "start" }}>
                <div className="v2-eyebrow" style={{ color: "#f5efe2" }}>Developers</div>
                <Link href="/docs" className="v2-nav-link" style={{ padding: 0 }}>Developer Docs</Link>
                <Link href="/docs#embed-sdk" className="v2-nav-link" style={{ padding: 0 }}>1-Line Embed SDK</Link>
                <Link href="/docs#contracts" className="v2-nav-link" style={{ padding: 0 }}>Solana Programs</Link>
                <Link href="/docs#api-playground" className="v2-nav-link" style={{ padding: 0 }}>API Playground</Link>
                <Link href="/docs#security" className="v2-nav-link" style={{ padding: 0 }}>Security &amp; Audits</Link>
                <Link href="/integrations/comment-protocol" className="v2-nav-link" style={{ padding: 0 }}>Comment Protocol Guide</Link>
              </div>

              <div style={{ display: "grid", gap: 10, alignContent: "start" }}>
                <div className="v2-eyebrow" style={{ color: "#f5efe2" }}>Studios &amp; Apps</div>
                <Link href="/saas/publisher" className="v2-nav-link" style={{ padding: 0 }}>Publisher Studio</Link>
                <Link href="/saas/advertiser" className="v2-nav-link" style={{ padding: 0 }}>Advertiser Console</Link>
                <Link href="/saas/creator" className="v2-nav-link" style={{ padding: 0 }}>UGC Creator RFV Hub</Link>
                <Link href="/marketplace/splits" className="v2-nav-link" style={{ padding: 0 }}>Solana Split Pools</Link>
                <Link href="/demo" className="v2-nav-link" style={{ padding: 0 }}>Live Sandbox Demo</Link>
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
      </div>
    </div>
  );
}
