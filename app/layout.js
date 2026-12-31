import "./globals.css";
import { Baloo_2, Inter } from "next/font/google";
import Script from "next/script";

const FTDP_DEPLOYMENT_ID =
  (process.env.NEXT_PUBLIC_FTDP_DEPLOYMENT_ID || "").trim() ||
  "0x2d3cfdb77981f7a74f6868c91bbe65ec4e5973dcca55fb25ea8212d7ee1fdd78";

const FTDP_CONTRIBUTOR_SOLANA_WALLET =
  (process.env.NEXT_PUBLIC_FTDP_CONTRIBUTOR_SOLANA_WALLET || "").trim() ||
  "dga7yi2pqYoMghGa21GrikdGiHNXZirx9gKSHfGRFmr";

const FTDP_SNIPPET_INTEGRITY =
  (process.env.NEXT_PUBLIC_FTDP_SNIPPET_INTEGRITY || "").trim();

const FTDP_INIT_CONFIG = {
  endpoint: "https://ftdp-node-production.up.railway.app",
  deploymentId: FTDP_DEPLOYMENT_ID,
  namespace: "panoramaprotocol.com",
  consentFlags: "11",
  payoutRail: "solana-usdc",
  contributorSolanaWallet: FTDP_CONTRIBUTOR_SOLANA_WALLET,
  cookieBridge: false,
  autoCapture: {
    pageViews: true,
    clicks: true,
    scrollDepth: true,
    forms: false,
    cookies: false,
    ecommerce: true,
  },
  compliance: {
    plan: "free-community",
    policyVersion: "2026-04-v1",
    jurisdiction: "AUTO",
    defaultListSlug: "default-contacts",
  },
};

const FTDP_INIT_SCRIPT = `(function initFtdp(attempts){if(window.__panoramaFtdpInitialized)return;var hasGpc=typeof navigator!=="undefined"&&navigator.globalPrivacyControl===true;if(hasGpc){window.__panoramaFtdpInitialized=true;return;}if(window.FTDP&&typeof window.FTDP.init==="function"){window.__panoramaFtdpInitialized=true;var cfg=${JSON.stringify(FTDP_INIT_CONFIG).replace(/</g, "\\u003c")};var isProtectedRoute=/^\\/(saas|marketplace)(\\/|$)/.test((window.location&&window.location.pathname)||"");cfg.autoCapture.forms=false;cfg.autoCapture.cookies=false;if(isProtectedRoute){cfg.autoCapture.forms=false;cfg.autoCapture.cookies=false;cfg.autoCapture.clicks=false;cfg.autoCapture.scrollDepth=false;cfg.autoCapture.ecommerce=false;}if(hasGpc){cfg.consentFlags="00";cfg.autoCapture.pageViews=false;cfg.autoCapture.forms=false;cfg.autoCapture.cookies=false;cfg.autoCapture.clicks=false;cfg.autoCapture.scrollDepth=false;cfg.autoCapture.ecommerce=false;return;}window.FTDP.init(cfg);return;}if(attempts<200){setTimeout(function(){initFtdp(attempts+1);},50);}})(0);`;

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const baloo2 = Baloo_2({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-baloo2",
  display: "swap",
});

export const metadata = {
  metadataBase: new URL("https://panoramaprotocol.com"),
  alternates: {
    canonical: "./",
  },
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
    shortcut: "/favicon.ico",
  },
  title: "Panorama Protocol — Verified Ads, Click Bounties & Creator Payouts",
  description:
    "Earn 96.5% on website ads and privacy-safe data feeds, pay only for verified human clicks, commission UGC creators, and run AI ad agents with instant USDC payouts.",
  openGraph: {
    title: "Panorama Protocol — Verified Ads, Click Bounties & Creator Payouts",
    description:
      "Pay only for real views and verified human clicks. Publishers, creators, and data contributors keep 96.5% — with zero personal tracking.",
    siteName: "Panorama Protocol",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Panorama Protocol — Verified Ads, Click Bounties & Creator Payouts",
    description:
      "Pay only for real views and verified human clicks. Keep 96.5% with instant USDC & SOL payouts and zero creepy tracking.",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${inter.variable} ${baloo2.variable}`}>
      <body className={inter.className}>
        {children}
        <Script
          src="https://fairtradedata.org/sdk/ftdp-snippet.js"
          strategy="afterInteractive"
          crossOrigin="anonymous"
          integrity={FTDP_SNIPPET_INTEGRITY || undefined}
        />
        <Script id="ftdp-init" strategy="afterInteractive">
          {FTDP_INIT_SCRIPT}
        </Script>
      </body>
    </html>
  );
}
