import Link from "next/link";
import { ArrowRight, Sparkles, Terminal } from "lucide-react";
import { V2UseCasesExplorer } from "@/components/v2/V2UseCasesExplorer";

export const metadata = {
  title: "Use Cases & Production Case Studies — Panorama Protocol",
  description:
    "How publishers, ecommerce brands, UGC creators, social communities, zero-PII Data Unions, and autonomous AI agents use Panorama Protocol on Solana.",
};

export default function UseCasesPage() {
  return (
    <div style={{ paddingTop: 56 }}>
      <div className="v2-container" style={{ display: "grid", gap: 40 }}>
        <section style={{ maxWidth: 800, display: "grid", gap: 16 }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <span className="v2-pill v2-pill--emerald">
              <span className="v2-live-dot" /> Mainnet-Beta Integrations &amp; Blueprints
            </span>
            <span className="v2-pill">Live on Solana · Proof of Impression</span>
          </div>
          <h1 className="v2-display" style={{ fontSize: "clamp(2.2rem, 4.4vw, 3.6rem)" }}>
            Built for Verifiable Ad Spend{" "}
            <span className="v2-gradient-text">on Solana Mainnet.</span>
          </h1>
          <p style={{ margin: 0, fontSize: 16.5, lineHeight: 1.65, color: "var(--v2-text-muted)" }}>
            Explore our first-party pilot integrations and open blueprints for news publishers, video apps, ecommerce
            brands, UGC creators, privacy-safe FTDP Data Unions, Click Bounty teams, and AI campaign agents.
          </p>
        </section>

        <V2UseCasesExplorer />

        <section
          className="v2-card"
          style={{
            padding: "32px 28px",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 20,
            borderColor: "rgba(52, 211, 153, 0.3)",
            background: "linear-gradient(135deg, rgba(16, 185, 129, 0.12), rgba(18, 10, 48, 0.88))",
          }}
        >
          <div style={{ maxWidth: 620 }}>
            <h2 style={{ fontSize: 22, fontWeight: 800 }}>Have a Custom Integration or High-Volume Publisher Network?</h2>
            <p style={{ margin: "6px 0 0", fontSize: 14.5, color: "var(--v2-text-muted)", lineHeight: 1.55 }}>
              Start in 30 seconds with just your email or Solana wallet — or check our developer quickstart to wire
              custom ad slots, the 1-snippet FTDP embed, 16 hosted MCP tools, and automatic payout splits directly in
              code.
            </p>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            <Link href="/docs" className="v2-btn-secondary">
              <Terminal className="w-4 h-4 text-violet-300" />
              Developer Docs
            </Link>
            <Link href="/saas/signup" className="v2-btn-emerald">
              <Sparkles className="w-4 h-4" />
              Start Today
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
