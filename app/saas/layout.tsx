import type { Metadata } from "next";
import "../v2/v2.css";
import { PrivyProvider } from "@/providers/PrivyProvider";

export const metadata: Metadata = {
  title: "Panorama Workspaces — Publisher, Advertiser & Creator Studios",
  description:
    "Sign in with email or a Solana wallet to open Publisher Studio, Advertiser Studio, or Creator Studio — keep 96.5% direct on ads, Click Bounties, FTDP Data Unions, and paid creator video briefs.",
};

export default function SaasLayout({ children }: { children: React.ReactNode }) {
  return (
    <PrivyProvider>
      <div className="v2-root w-full min-w-0">
        <div className="v2-grid-bg" aria-hidden="true" />
        <div className="v2-shell-content">{children}</div>
      </div>
    </PrivyProvider>
  );
}
