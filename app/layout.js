import "./globals.css";
import SiteNav from "./components/SiteNav";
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
  title: "Panorama Protocol",
  description: "AdTech's next frontier for privacy-preserving programmable advertising.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${inter.variable} ${baloo2.variable}`}>
      <body className={inter.className}>
        <SiteNav />
        {children}
      </body>
    </html>
  );
}
