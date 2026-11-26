import "@fontsource/roboto/300.css";
import "@fontsource/roboto/400.css";
import "@fontsource/roboto/500.css";
import "@fontsource/roboto/700.css";
import type { Metadata } from "next";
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
            </SolanaProvider>
          </QueryProvider>
        </MUIProvider>
      </ReduxProvider>
    </div>
  );
}
