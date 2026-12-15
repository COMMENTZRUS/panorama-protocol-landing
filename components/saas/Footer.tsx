import Link from "next/link";

export function Footer(): JSX.Element {
  return (
    <footer
      style={{
        padding: 16,
        borderTop: "1px solid #4f3b84",
        marginTop: 24,
        fontSize: 12,
        opacity: 0.9,
        color: "#d8ccec",
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "space-between",
        gap: 10,
      }}
    >
      <span>© {new Date().getFullYear()} Unstoppable Code LLC · Panorama Protocol</span>
      <span style={{ display: "inline-flex", gap: 12, flexWrap: "wrap" }}>
        <Link href="/terms" style={{ color: "#d8ccec", textDecoration: "underline" }}>
          Terms of Service
        </Link>
        <Link href="/terms#ad-policy" style={{ color: "#d8ccec", textDecoration: "underline" }}>
          Ad Policy
        </Link>
        <Link href="/privacy" style={{ color: "#d8ccec", textDecoration: "underline" }}>
          Privacy Policy
        </Link>
      </span>
    </footer>
  );
}



