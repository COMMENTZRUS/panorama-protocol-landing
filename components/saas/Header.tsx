import Link from "next/link";

export function Header(): JSX.Element {
  return (
    <header
      style={{
        padding: 16,
        borderBottom: "1px solid #4f3b84",
        background: "#2b1761",
        display: "flex",
        justifyContent: "space-between",
        color: "#f4ecd8",
      }}
    >
      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
        <img src="/favicon.svg" width={30} height={30} alt="Panorama Protocol" />
        <strong>Panorama SaaS</strong>
      </div>
      <nav style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
        <Link href="/" style={{ color: "#f4ecd8" }}>
          Marketing
        </Link>
        <Link href="/marketplace" style={{ color: "#f4ecd8" }}>
          Marketplace
        </Link>
        <Link href="/docs" style={{ color: "#f4ecd8" }}>
          Docs
        </Link>
        <Link href="/marketplace/protocol-status" style={{ color: "#f4ecd8" }}>
          Protocol status
        </Link>
        <Link
          href="/saas/login"
          style={{
            color: "#f4ecd8",
            border: "1px solid #6d58a8",
            borderRadius: 8,
            padding: "7px 12px",
            textDecoration: "none",
          }}
        >
          Login
        </Link>
        <Link
          href="/saas/signup"
          style={{
            color: "#25114d",
            background: "#f4ecd8",
            borderRadius: 8,
            padding: "7px 12px",
            textDecoration: "none",
            fontWeight: 700,
          }}
        >
          Sign up
        </Link>
      </nav>
    </header>
  );
}



