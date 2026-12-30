import Link from "next/link";
import { ArrowRight, Download, ExternalLink, Film, Play, Sparkles } from "lucide-react";
import { resolveCdnAssetUrl } from "@/lib/cdnAssets";

export const metadata = {
  title: "How Stablecoins (USDC) Flow Through Panorama Protocol — Live Animation",
  description:
    "Watch how real USDC flows through Panorama Protocol — 96.5% direct to publishers, creators, Click Bounty teams, and FTDP Data Unions (3.5% protocol fee), protected by RISC Zero 3.1 proofs and automatic Solana splits.",
};

export default function StablecoinFlowsPage() {
  return (
    <div style={{ paddingTop: 34, paddingBottom: 68 }}>
      <section>
        <div className="v2-container" style={{ display: "grid", gap: 22 }}>
          {/* Header */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 16 }}>
            <div style={{ display: "grid", gap: 8, maxWidth: 780 }}>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                <span className="v2-pill v2-pill--emerald">
                  <Play className="w-3 h-3" /> ✨ Live Looping 3D Animation
                </span>
                <span className="v2-pill">💵 96.5% Real USDC Direct · 3.5% Protocol Fee</span>
              </div>
              <h1 className="v2-display" style={{ fontSize: "clamp(1.9rem, 3.6vw, 2.85rem)", lineHeight: 1.1 }}>
                How Stablecoins Flow Through{" "}
                <span className="v2-gradient-text">Panorama Protocol</span>
              </h1>
              <p style={{ margin: 0, fontSize: 15, lineHeight: 1.6, color: "var(--v2-text-muted)" }}>
                Publishers, UGC creators, FTDP Data Unions, and Click Bounty teams earn from verified, privacy-safe
                attention on the left — while brands and AI agents pay real USDC straight through Panorama&apos;s fraud
                shield and automatic Solana payout splits on the right.
              </p>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              <a
                href="/media/stablecoin-flows-deck.html"
                target="_blank"
                rel="noopener noreferrer"
                className="v2-btn-primary"
              >
                <Sparkles className="w-4 h-4" />
                Open Full 6-Slide Interactive Deck
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <Link href="/saas/advertiser?tab=bounties" className="v2-btn-emerald">
                🎯 Start Your First Click Bounty
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Cinema Autoplaying Looping MP4 Frame */}
          <div
            className="v2-card"
            style={{
              padding: 12,
              borderRadius: 24,
              borderColor: "rgba(167, 139, 250, 0.5)",
              background: "linear-gradient(155deg, rgba(36, 16, 94, 0.9), rgba(16, 8, 46, 0.96))",
              boxShadow: "0 24px 64px rgba(6, 2, 22, 0.65)",
            }}
          >
            <video
              aria-label="Panorama Protocol master stablecoin flow animation showing ad budgets, RISC Zero proofs, and instant 96.5% Solana USDC payouts"
              autoPlay
              loop
              muted
              playsInline
              controls
              poster={resolveCdnAssetUrl("/media/panorama-master-flow-poster.webp")}
              style={{
                width: "100%",
                height: "auto",
                borderRadius: 16,
                display: "block",
                background: "#16093b",
              }}
            >
              <source src={resolveCdnAssetUrl("/media/panorama-master-flow.mp4")} type="video/mp4" />
            </video>
          </div>

          {/* Download & Share Bar */}
          <div
            className="v2-card"
            style={{
              padding: "16px 20px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 12,
            }}
          >
            <div style={{ display: "grid", gap: 2 }}>
              <strong style={{ color: "#ffffff", fontSize: 14.5 }}>Share or Embed This Animation Anywhere</strong>
              <span style={{ color: "var(--v2-text-muted)", fontSize: 13 }}>
                Download the HD looping MP4 (for X/Twitter, Discord &amp; pitch decks), looping GIF, or open the full 6-slide animated playbook.
              </span>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              <a href="/media/panorama-master-flow.mp4" download className="v2-btn-secondary">
                <Download className="w-3.5 h-3.5 text-emerald-300" />
                Download HD MP4
              </a>
              <a href="/media/panorama-master-flow.gif" download className="v2-btn-secondary">
                <Film className="w-3.5 h-3.5 text-violet-300" />
                Download Looping GIF
              </a>
              <a
                href="/media/stablecoin-flows-deck.html"
                target="_blank"
                rel="noopener noreferrer"
                className="v2-btn-secondary"
              >
                <ExternalLink className="w-3.5 h-3.5 text-sky-300" />
                6-Slide Interactive HTML
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
