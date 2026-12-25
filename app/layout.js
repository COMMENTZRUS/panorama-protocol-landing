import "./globals.css";
import { Baloo_2, Inter } from "next/font/google";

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
      <body className={inter.className}>{children}</body>
    </html>
  );
}
