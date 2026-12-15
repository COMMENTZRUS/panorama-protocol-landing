"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, BookOpen, Layers, Menu, Sparkles, Terminal, X } from "lucide-react";

const NAV_ITEMS = [
  { href: "/v2", label: "Protocol", exact: true },
  { href: "/v2/use-cases", label: "Use Cases" },
  { href: "/v2/docs", label: "Developers" },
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
  const pathname = usePathname() || "/v2";
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string, exact?: boolean) => {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <div className="v2-root">
      <div className="v2-grid-bg" aria-hidden="true" />
      <div className="v2-shell-content">
        {/* Preview Banner */}
        <div
          style={{
            borderBottom: "1px solid rgba(167, 139, 250, 0.22)",
            background: "linear-gradient(90deg, rgba(124, 92, 255, 0.16), rgba(16, 185, 129, 0.12), rgba(124, 92, 255, 0.16))",
            padding: "7px 16px",
            fontSize: 12,
            color: "#e6ddf7",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "center",
            gap: 10,
            textAlign: "center",
          }}
        >
          <span className="v2-live-dot" />
          <span>
            <strong>Solana Mainnet-Beta Live</strong> · Previewing the redesigned Panorama Protocol experience (your classic site remains untouched at{" "}
            <Link href="/" style={{ color: "#a7f3d0", textDecoration: "underline", fontWeight: 600 }}>
              panoramaprotocol.com/
            </Link>
            )
          </span>
        </div>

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
                href="/v2"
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
                href="/v2/docs"
                className="v2-nav-link"
                style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13 }}
              >
                <Terminal className="w-3.5 h-3.5 text-violet-300" />
                API Docs
              </Link>
              <Link
                href="/saas/login"
                className="v2-nav-link"
                style={{ fontSize: 13 }}
              >
                Sign In
              </Link>
              <Link
                href="/saas/signup"
                className="v2-btn-primary"
                style={{ padding: "8px 16px", fontSize: 13.5, borderRadius: 9 }}
              >
                Launch App
                <ArrowUpRight className="w-4 h-4" />
              </Link>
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
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 10 }}>
                  <Link
                    href="/saas/login"
                    onClick={() => setMobileOpen(false)}
                    className="v2-btn-secondary"
                    style={{ padding: "10px 14px", fontSize: 13.5 }}
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/saas/signup"
                    onClick={() => setMobileOpen(false)}
                    className="v2-btn-primary"
                    style={{ padding: "10px 14px", fontSize: 13.5 }}
                  >
                    Launch App
                  </Link>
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
                gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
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
                <Link href="/v2" className="v2-nav-link" style={{ padding: 0 }}>Overview</Link>
                <Link href="/v2/use-cases" className="v2-nav-link" style={{ padding: 0 }}>Use Cases</Link>
                <Link href="/proof-of-impression" className="v2-nav-link" style={{ padding: 0 }}>Proof of Impression</Link>
                <Link href="/data-unions" className="v2-nav-link" style={{ padding: 0 }}>Data Unions</Link>
                <Link href="/roadmap" className="v2-nav-link" style={{ padding: 0 }}>Roadmap</Link>
              </div>

              <div style={{ display: "grid", gap: 10, alignContent: "start" }}>
                <div className="v2-eyebrow" style={{ color: "#f5efe2" }}>Developers</div>
                <Link href="/v2/docs" className="v2-nav-link" style={{ padding: 0 }}>Developer Docs</Link>
                <Link href="/v2/docs#embed-sdk" className="v2-nav-link" style={{ padding: 0 }}>1-Line Embed SDK</Link>
                <Link href="/v2/docs#contracts" className="v2-nav-link" style={{ padding: 0 }}>Solana Programs</Link>
                <Link href="/v2/docs#api-playground" className="v2-nav-link" style={{ padding: 0 }}>API Playground</Link>
                <Link href="/v2/docs#security" className="v2-nav-link" style={{ padding: 0 }}>Security &amp; Audits</Link>
              </div>

              <div style={{ display: "grid", gap: 10, alignContent: "start" }}>
                <div className="v2-eyebrow" style={{ color: "#f5efe2" }}>Apps &amp; Studios</div>
                <Link href="/saas/publisher" className="v2-nav-link" style={{ padding: 0 }}>Publisher Studio</Link>
                <Link href="/saas/advertiser" className="v2-nav-link" style={{ padding: 0 }}>Advertiser Console</Link>
                <Link href="/saas/creator" className="v2-nav-link" style={{ padding: 0 }}>UGC Creator RFV Hub</Link>
                <Link href="/marketplace/splits" className="v2-nav-link" style={{ padding: 0 }}>Solana Split Pools</Link>
                <Link href="/demo" className="v2-nav-link" style={{ padding: 0 }}>Live Sandbox Demo</Link>
              </div>

              <div style={{ display: "grid", gap: 10, alignContent: "start" }}>
                <div className="v2-eyebrow" style={{ color: "#f5efe2" }}>Live Ecosystem</div>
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
              <div>© {new Date().getFullYear()} Panorama Protocol · Open Verifiable Advertising on Solana</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 18 }}>
                <Link href="/terms" style={{ color: "inherit", textDecoration: "none" }}>Terms</Link>
                <Link href="/privacy" style={{ color: "inherit", textDecoration: "none" }}>Privacy</Link>
                <Link href="/" style={{ color: "#a78bfa", textDecoration: "none" }}>Classic Site</Link>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}

export { BookOpen, Layers, Sparkles };
