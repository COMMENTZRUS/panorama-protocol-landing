import type { Metadata } from "next";
import { PrivyProvider } from "@/providers/PrivyProvider";

export const metadata: Metadata = {
  title: "Panorama SaaS",
};

export default function SaasLayout({ children }: { children: React.ReactNode }) {
  return (
    <PrivyProvider>
      <div
        style={{ minHeight: "100vh", background: "#21124b" }}
        className="w-full min-w-0 overflow-x-hidden"
      >
        {children}
      </div>
    </PrivyProvider>
  );
}
