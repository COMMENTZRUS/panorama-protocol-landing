import type { Metadata } from "next";
import "../v2/v2.css";
import { PrivyProvider } from "@/providers/PrivyProvider";

export const metadata: Metadata = {
  title: "Panorama Workspaces — Publisher, Advertiser & Creator Studios",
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
