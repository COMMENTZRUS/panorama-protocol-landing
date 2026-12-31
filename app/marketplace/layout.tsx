import "@fontsource/roboto/300.css";
import "@fontsource/roboto/400.css";
import "@fontsource/roboto/500.css";
import "@fontsource/roboto/700.css";
import "../v2/v2.css";
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import Header from "@/components/Header";
import { V2Footer, V2Header } from "@/components/v2/V2Shell";
import { ReduxProvider, SolanaProvider, QueryProvider } from "@/providers";
import { MUIProvider } from "@/providers/MUIProvider";
import { Alerts } from "@/components/Modals/Alerts";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Panorama Marketplace — Ads, Click Bounties & FTDP Data Unions",
  description:
    "Browse live Click Bounties, 4 canonical zero-PII FTDP v3.6.0 Data Unions ($0.15–$0.50 USDC/query, 96.5% direct), AI agent deal-room offers, and verified Solana ad placements.",
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export default function MarketplaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className={`${inter.className} v2-root min-h-screen w-full min-w-0 overflow-x-hidden`}>
      <div className="v2-grid-bg" aria-hidden="true" />
      <div className="v2-shell-content">
        <ReduxProvider>
          <MUIProvider>
            <QueryProvider>
              <SolanaProvider>
                <V2Header />
                <Header />
                <Alerts />
                <div className="min-w-0 flex-1">{children}</div>
                <V2Footer />
              </SolanaProvider>
            </QueryProvider>
          </MUIProvider>
        </ReduxProvider>
      </div>
    </div>
  );
}
