import Link from "next/link";

export default function SiteNav() {
  return (
    <nav className="site-nav" aria-label="Primary">
      <Link href="/" className="site-nav__brand" aria-label="Panorama Protocol">
        <span className="site-nav__brand-line">Panorama</span>
        <span className="site-nav__brand-line">Protocol</span>
      </Link>
      <div className="site-nav__links">
        <Link href="/">Home</Link>
        <details className="site-nav__dropdown">
          <summary className="site-nav__dropdown-trigger">About ▾</summary>
          <div className="site-nav__dropdown-menu">
            <Link href="/about">Overview</Link>
            <Link href="/data-unions">Data Unions</Link>
            <Link href="/dcommerce">dCommerce</Link>
            <Link href="/ad-network">UGC Ad Network</Link>
            <Link href="/integrations/comment-protocol">Comment Protocol × Panorama</Link>
          </div>
        </details>
        <Link href="/proof-of-impression">Proof of Impression</Link>
        <Link href="/docs">API</Link>
        <Link href="/roadmap">Roadmap</Link>
        <Link href="/demo">Demo</Link>
        <Link href="/marketplace">Marketplace</Link>
        <Link href="/saas/login">Login</Link>
      </div>
    </nav>
  );
}
