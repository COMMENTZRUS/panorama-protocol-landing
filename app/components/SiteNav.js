"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LEARN_ROUTES = [
  { href: "/about", label: "How It Works" },
  { href: "/user-journey", label: "User Journey" },
  { href: "/proof-of-impression", label: "Proof of Impression" },
  { href: "/data-unions", label: "Data Unions" },
  { href: "/dcommerce", label: "dCommerce" },
  { href: "/integrations/comment-protocol", label: "Comment Protocol Guide" },
];

export default function SiteNav() {
  const pathname = usePathname() || "/";
  const isActive = (href) => pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));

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
          <Link href="/saas/login" className={isActive("/saas/login") ? "site-nav__link--active" : undefined}>
            Login
          </Link>
          <Link href="/marketplace/self-serve" className="site-nav__cta">
            Launch Self-Serve →
          </Link>
        </div>
      </nav>
    </header>
  );
}
