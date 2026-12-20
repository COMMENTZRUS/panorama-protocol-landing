import type { Metadata } from "next";
import { AdvertiserDashboard } from "@/components/saas/AdvertiserDashboard";

export const metadata: Metadata = {
  title: "Advertiser Studio — Click Bounties, Bids & AI Agents | Panorama Protocol",
  description:
    "Launch verified ad campaigns, fixed-price Click Bounties, CPA outcomes, paid creator briefs, and guarded AI campaign agents.",
};

export default function AdvertiserDashboardPage() {
  return <AdvertiserDashboard />;
}
