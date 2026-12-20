import type { Metadata } from "next";
import { PublisherDashboard } from "@/components/saas/PublisherDashboard";

export const metadata: Metadata = {
  title: "Publisher Studio — Ads, FTDP Data Unions & Revenue | Panorama Protocol",
  description:
    "Manage ad slots, grab your 1-line snippet with built-in FTDP Data Union opt-in, track verified views, and keep 96.5% direct on Solana.",
};

export default function PublisherDashboardPage() {
  return <PublisherDashboard />;
}
