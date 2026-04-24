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
        <Link href="/about">About</Link>
        <Link href="/docs">Docs</Link>
        <Link href="/api">API</Link>
        <Link href="/roadmap">Roadmap</Link>
        <Link href="/ad-network">Ad Network</Link>
        <Link href="/data-unions">Data Unions</Link>
        <Link href="/proof-of-impression">Proof of Impression</Link>
        <Link href="/dcommerce">dCommerce</Link>
        <Link href="/demo">Demo</Link>
        <Link href="/marketplace">Marketplace</Link>
        <Link href="/saas">SaaS</Link>
      </div>
    </nav>
  );
}
