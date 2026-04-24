import { Header } from "@/components/saas/Header";
import { Footer } from "@/components/saas/Footer";
import Link from "next/link";

export default function SaasHome() {
  return (
    <main
      style={{
        padding: 0,
        maxWidth: 980,
        width: "100%",
        minWidth: 0,
        margin: "0 auto",
        minHeight: "100vh",
        boxSizing: "border-box",
      }}
    >
      <Header />
      <section style={{ padding: "clamp(16px, 4vw, 24px)", overflowWrap: "anywhere" }}>
        <h1 style={{ fontSize: 28, marginBottom: 8, color: "#f4ecd8" }}>Panorama Protocol SaaS</h1>
        <p style={{ marginBottom: 12, color: "#d8ccec" }}>
          Operator console shell (auth, dashboards, and integrations ship next). Env readout below is for wiring
          Railway → Vercel sync.
        </p>
        <div style={{ display: "flex", gap: 10, marginBottom: 18, flexWrap: "wrap" }}>
          <Link
            href="/saas/login"
            style={{
              border: "1px solid #6d58a8",
              borderRadius: 8,
              padding: "8px 13px",
              color: "#f4ecd8",
              textDecoration: "none",
              fontWeight: 600,
            }}
          >
            Login
          </Link>
          <Link
            href="/saas/signup"
            style={{
              borderRadius: 8,
              padding: "8px 13px",
              background: "#f4ecd8",
              color: "#231253",
              textDecoration: "none",
              fontWeight: 700,
            }}
          >
            Sign up
          </Link>
        </div>
        <ul style={{ lineHeight: 1.8, color: "#f4ecd8" }}>
          <li>API URL: {process.env.NEXT_PUBLIC_API_URL || "not set"}</li>
          <li>Access Server: {process.env.NEXT_PUBLIC_ACCESS_SERVER_URL || "not set"}</li>
          <li>Stream API: {process.env.NEXT_PUBLIC_STREAM_API_URL || "not set"}</li>
          <li>Middleware API: {process.env.NEXT_PUBLIC_MIDDLEWARE_API_URL || "not set"}</li>
        </ul>
      </section>
      <Footer />
    </main>
  );
}
