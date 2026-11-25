import Link from "next/link";

export default function SiteNav() {
  return (
    <nav className="site-nav" aria-label="Primary">
      <Link href="/" className="site-nav__brand" aria-label="Panorama Protocol">
        <span className="site-nav__brand-line">Panorama</span>
        <span className="site-nav__brand-line">Protocol</span>
      </Link>
      <div className="site-nav__links">
        <Link href="/demo">Live Demo</Link>
        <Link href="/ad-network">Ad Network</Link>
        <Link href="/marketplace">Marketplace</Link>
        <details className="site-nav__dropdown">
          <summary className="site-nav__dropdown-trigger">Learn ▾</summary>
          <div className="site-nav__dropdown-menu">
            <Link href="/about">How It Works</Link>
            <Link href="/proof-of-impression">Proof of Impression</Link>
            <Link href="/data-unions">Data Unions</Link>
            <Link href="/dcommerce">dCommerce</Link>
            <Link href="/integrations/comment-protocol">Comment Protocol Guide</Link>
          </div>
        </details>
        <Link href="/docs">API</Link>
        <Link href="/roadmap">Roadmap</Link>
        <Link href="/saas/login">Login</Link>
        <Link
          href="/#pilot"
          className="rounded-lg bg-[#f1e6d2] px-3 py-1.5 text-xs font-bold !text-[#180548] no-underline hover:bg-[#fff5e7] transition"
        >
          Run a Pilot →
        </Link>
      </div>
    </nav>
  );
}
