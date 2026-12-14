"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SAAS_AUTH_EVENT, SAAS_ROLE_MAP, getSaasSessionUi } from "@/lib/saasRoles";

const LEARN_ROUTES = [
  { href: "/about", label: "How It Works" },
  { href: "/user-journey", label: "User Journey" },
  { href: "/proof-of-impression", label: "Proof of Impression" },
  { href: "/data-unions", label: "Data Unions" },
  { href: "/dcommerce", label: "dCommerce" },
  { href: "/integrations/comment-protocol", label: "Comment Protocol Guide" },
];

export default function SiteNav({ authOverride = null } = {}) {
  const pathname = usePathname() || "/";
  const [storedAuth, setStoredAuth] = useState(null);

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

  const isActive = (href) => pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));

  const resolvedAuth =
    authOverride !== null
      ? authOverride
      : storedAuth?.authenticated
        ? {
            authenticated: true,
            displayLabel: storedAuth.label,
            roleHref: SAAS_ROLE_MAP[storedAuth.role]?.href || "/saas/publisher",
            roleLabel: SAAS_ROLE_MAP[storedAuth.role]?.shortLabel || "Dashboard",
            onLogout: null,
          }
        : { authenticated: false };

  const shortLabel =
    resolvedAuth.displayLabel && resolvedAuth.displayLabel.length > 22
      ? `${resolvedAuth.displayLabel.slice(0, 19)}…`
      : resolvedAuth.displayLabel || "Account";

  return (
    <header className="site-nav-wrap">
      <nav className="site-nav" aria-label="Primary">
        <Link href="/" className="site-nav__brand" aria-label="Panorama Protocol">
          <span className="site-nav__brand-line">Panorama</span>
          <span className="site-nav__brand-line">Protocol</span>
        </Link>
        <div className="site-nav__links">
          <Link href="/demo" className={isActive("/demo") ? "site-nav__link--active" : undefined}>
            Live Demo
          </Link>
          <Link href="/ad-network" className={isActive("/ad-network") ? "site-nav__link--active" : undefined}>
            Ad Network
          </Link>
          <Link href="/marketplace" className={isActive("/marketplace") ? "site-nav__link--active" : undefined}>
            Marketplace
          </Link>
          <details className="site-nav__dropdown">
            <summary className="site-nav__dropdown-trigger">Learn ▾</summary>
            <div className="site-nav__dropdown-menu">
              {LEARN_ROUTES.map((item) => (
                <Link key={item.href} href={item.href}>
                  {item.label}
                </Link>
              ))}
            </div>
          </details>
          <Link href="/docs" className={isActive("/docs") ? "site-nav__link--active" : undefined}>
            API
          </Link>
          <Link href="/roadmap" className={isActive("/roadmap") ? "site-nav__link--active" : undefined}>
            Roadmap
          </Link>

          {resolvedAuth.authenticated ? (
            <>
              <Link
                href={resolvedAuth.roleHref || "/saas/publisher"}
                className="site-nav__cta"
                title={`Signed in as ${resolvedAuth.displayLabel || "Panorama Member"}`}
              >
                {isActive("/saas") ? `${shortLabel}` : "My Dashboard →"}
              </Link>
              {typeof resolvedAuth.onLogout === "function" ? (
                <button
                  type="button"
                  onClick={() => void resolvedAuth.onLogout()}
                  style={{
                    borderRadius: 999,
                    border: "1px solid rgba(255,255,255,0.28)",
                    padding: "6px 12px",
                    background: "transparent",
                    color: "#f4ecd8",
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Log out
                </button>
              ) : null}
            </>
          ) : (
            <>
              <Link href="/saas/login" className={isActive("/saas/login") ? "site-nav__link--active" : undefined}>
                Login
              </Link>
              <Link href="/saas/signup" className="site-nav__cta">
                Start Today →
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
