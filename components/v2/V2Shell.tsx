"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Menu, Terminal, X } from "lucide-react";
import { SAAS_AUTH_EVENT, SAAS_ROLE_MAP, getSaasSessionUi } from "@/lib/saasRoles";
import { sanitizeNavHref } from "@/lib/security";

const NAV_ITEMS = [
  { href: "/", label: "Protocol", exact: true },
  { href: "/use-cases", label: "Use Cases" },
  { href: "/docs", label: "Developers" },
  { href: "/demo", label: "Live Demo" },
  { href: "/marketplace", label: "Marketplace" },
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

  const isActive = (href: string, exact?: boolean) => {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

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
            <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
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
                {NAV_ITEMS.map((item) => (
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
              style={{ background: "rgba(9, 4, 28, 0.98)", padding: "14px 20px 20px" }}
            >
              <div style={{ display: "grid", gap: 6 }}>
                {NAV_ITEMS.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`v2-nav-link ${isActive(item.href, item.exact) ? "v2-nav-link--active" : ""}`}
                    style={{ padding: "10px 12px" }}
                  >
                    {item.label}
                  </Link>
                ))}
                <div style={{ display: "grid", gridTemplateColumns: storedAuth?.authenticated ? "1fr" : "1fr 1fr", gap: 8, marginTop: 10 }}>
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
                <div className="v2-eyebrow" style={{ color: "#f5efe2" }}>Protocol</div>
                <Link href="/" className="v2-nav-link" style={{ padding: 0 }}>Overview</Link>
                <Link href="/use-cases" className="v2-nav-link" style={{ padding: 0 }}>Use Cases</Link>
                <Link href="/proof-of-impression" className="v2-nav-link" style={{ padding: 0 }}>Proof of Impression</Link>
                <Link href="/data-unions" className="v2-nav-link" style={{ padding: 0 }}>Data Unions</Link>
                <Link href="/roadmap" className="v2-nav-link" style={{ padding: 0 }}>Roadmap</Link>
              </div>

              <div style={{ display: "grid", gap: 10, alignContent: "start" }}>
                <div className="v2-eyebrow" style={{ color: "#f5efe2" }}>Developers</div>
                <Link href="/docs" className="v2-nav-link" style={{ padding: 0 }}>Developer Docs</Link>
                <Link href="/docs#embed-sdk" className="v2-nav-link" style={{ padding: 0 }}>1-Line Embed SDK</Link>
                <Link href="/docs#contracts" className="v2-nav-link" style={{ padding: 0 }}>Solana Programs</Link>
                <Link href="/docs#api-playground" className="v2-nav-link" style={{ padding: 0 }}>API Playground</Link>
                <Link href="/docs#security" className="v2-nav-link" style={{ padding: 0 }}>Security &amp; Audits</Link>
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
