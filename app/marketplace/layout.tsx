import "@fontsource/roboto/300.css";
import "@fontsource/roboto/400.css";
import "@fontsource/roboto/500.css";
import "@fontsource/roboto/700.css";
import type { Metadata } from "next";
import Link from "next/link";
import { Inter } from "next/font/google";
import Header from "@/components/Header";
import { ReduxProvider, SolanaProvider, QueryProvider } from "@/providers";
import { MUIProvider } from "@/providers/MUIProvider";
import { Alerts } from "@/components/Modals/Alerts";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Panorama Marketplace",
  icons: [{ rel: "icon", url: "/favicon.svg" }],
};

export default function MarketplaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      className={`${inter.className} min-h-screen w-full min-w-0 overflow-x-hidden bg-main_background text-foreground`}
    >
      <ReduxProvider>
        <MUIProvider>
          <QueryProvider>
            <SolanaProvider>
              <Header />
              <Alerts />
              {children}
              <footer className="mt-10 border-t border-white/10 px-6 py-5 text-center text-xs text-slate-400">
                <span>© {new Date().getFullYear()} Unstoppable Code LLC (Wyoming LLC) · Panorama Protocol</span>
                <span className="mx-2 opacity-50">·</span>
                <Link href="/terms" className="underline underline-offset-2 hover:text-white">
                  Terms of Service
                </Link>
                <span className="mx-2 opacity-50">·</span>
                <Link href="/terms#ad-policy" className="underline underline-offset-2 hover:text-white">
                  Ad Policy
                </Link>
                <span className="mx-2 opacity-50">·</span>
                <Link href="/privacy" className="underline underline-offset-2 hover:text-white">
                  Privacy Policy
                </Link>
                <span className="mx-2 opacity-50">·</span>
                <Link href="/terms#dmca" className="underline underline-offset-2 hover:text-white">
                  DMCA
                </Link>
              </footer>
            </SolanaProvider>
          </QueryProvider>
        </MUIProvider>
      </ReduxProvider>
    </div>
  );
}
