import Link from "next/link";

export default function SiteNav() {
  return (
    <nav className="site-nav" aria-label="Primary">
      <Link href="/" className="site-nav__brand">
        Panorama Protocol
      </Link>
      <div className="site-nav__links">
        <Link href="/">Home</Link>
        <Link href="/docs">Documentation</Link>
        <a href="https://github.com/COMMENTZRUS" target="_blank" rel="noreferrer">
          GitHub
        </a>
      </div>
    </nav>
  );
}
