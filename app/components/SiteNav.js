"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SAAS_AUTH_EVENT, SAAS_ROLE_MAP, getSaasSessionUi } from "@/lib/saasRoles";
import { sanitizeNavHref } from "@/lib/security";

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
  const dropdownRef = useRef(null);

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

  const closeDropdown = () => {
    if (dropdownRef.current?.open) {
      dropdownRef.current.open = false;
    }
  };

  useEffect(() => {
    closeDropdown();
  }, [pathname]);

  useEffect(() => {
    const onPointerDown = (event) => {
      const el = dropdownRef.current;
      if (el?.open && !el.contains(event.target)) {
        el.open = false;
      }
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        closeDropdown();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const isActive = (href) => pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
  const isLearnActive = LEARN_ROUTES.some((item) => isActive(item.href));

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

  const safeRoleHref = sanitizeNavHref(resolvedAuth.roleHref) || "/saas/publisher";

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
          <details ref={dropdownRef} className="site-nav__dropdown">
            <summary
              className={`site-nav__dropdown-trigger${isLearnActive ? " site-nav__link--active" : ""}`}
            >
              Learn ▾
            </summary>
            <div className="site-nav__dropdown-menu">
              {LEARN_ROUTES.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={closeDropdown}
                  className={isActive(item.href) ? "site-nav__link--active" : undefined}
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </details>
          <Link href="/docs" className={isActive("/docs") ? "site-nav__link--active" : undefined}>
            Docs
          </Link>
          <Link href="/roadmap" className={isActive("/roadmap") ? "site-nav__link--active" : undefined}>
            Roadmap
          </Link>

          {resolvedAuth.authenticated ? (
            <>
              <Link
                href={safeRoleHref}
                className="site-nav__cta"
                title={`Signed in as ${resolvedAuth.displayLabel || "Panorama Member"}`}
              >
                {isActive("/saas") ? `${shortLabel}` : "My Dashboard →"}
              </Link>
              {typeof resolvedAuth.onLogout === "function" ? (
                <button
                  type="button"
                  onClick={() => void resolvedAuth.onLogout()}
                  className="rounded-full border border-white/30 bg-transparent px-3 py-1.5 text-xs font-semibold text-[#f4ecd8] hover:bg-white/10 transition cursor-pointer whitespace-nowrap"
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
