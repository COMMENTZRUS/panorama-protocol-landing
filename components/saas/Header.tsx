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
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <img src="/favicon.svg" width={28} height={28} alt="Panorama" />
        <strong>Panorama SaaS</strong>
      </div>
      <nav style={{ display: "flex", gap: 16 }}>
        <a href="/" style={{ color: "#f4ecd8" }}>
          Marketing
        </a>
        <a href="/marketplace" style={{ color: "#f4ecd8" }}>
          Marketplace
        </a>
        <a href="/docs" style={{ color: "#f4ecd8" }}>
          Docs
        </a>
        <a href="/marketplace/protocol-status" style={{ color: "#f4ecd8" }}>
          Protocol status
        </a>
      </nav>
    </header>
  );
}



