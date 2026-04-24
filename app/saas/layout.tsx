import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Panorama SaaS",
};

export default function SaasLayout({ children }: { children: React.ReactNode }) {
  return <div style={{ minHeight: "100vh", background: "#21124b" }}>{children}</div>;
}
