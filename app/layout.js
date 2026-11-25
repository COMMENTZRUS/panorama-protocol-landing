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
  title: "Panorama Protocol — Verifiable Advertising on Solana",
  description:
    "An open ad network where every view is checked with RISC Zero Proof of Impression and settled transparently on Solana—with zero PII stored on-chain.",
  openGraph: {
    title: "Panorama Protocol — Verifiable Advertising on Solana",
    description:
      "Every ad view is checked for real visibility via RISC Zero before anyone gets paid on Solana.",
    url: "https://panoramaprotocol.com",
    siteName: "Panorama Protocol",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Panorama Protocol — Verifiable Advertising on Solana",
    description:
      "Test your own ad live: viewability-checked delivery, RISC Zero receipts, and Solana settlement.",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${inter.variable} ${baloo2.variable}`}>
      <body className={inter.className}>{children}</body>
    </html>
  );
}
