import type { Metadata } from "next";
import { AdvertiserDashboard } from "@/components/saas/AdvertiserDashboard";

export const metadata: Metadata = {
  title: "Advertiser Dashboard — CTR Analytics & Ad Space Bidding | Panorama Protocol",
};

export default function AdvertiserDashboardPage() {
  return <AdvertiserDashboard />;
}
