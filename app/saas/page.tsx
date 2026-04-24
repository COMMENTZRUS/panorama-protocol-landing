import { Header } from "@/components/saas/Header";
import { Footer } from "@/components/saas/Footer";

export default function SaasHome() {
  return (
    <main style={{ padding: 0, maxWidth: 980, margin: "0 auto", minHeight: "100vh" }}>
      <Header />
      <section style={{ padding: 24 }}>
        <h1 style={{ fontSize: 28, marginBottom: 8, color: "#f4ecd8" }}>Panorama Protocol SaaS</h1>
        <p style={{ marginBottom: 12, color: "#d8ccec" }}>
          Operator console shell (auth, dashboards, and integrations ship next). Env readout below is for wiring
          Railway → Vercel sync.
        </p>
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
