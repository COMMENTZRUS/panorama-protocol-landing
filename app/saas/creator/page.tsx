import type { Metadata } from "next";
import { CreatorDashboard } from "@/components/saas/CreatorDashboard";

export const metadata: Metadata = {
  title: "UGC Creator Dashboard — Request for Video (RFV) Board | Panorama Protocol",
};

export default function CreatorDashboardPage() {
  return <CreatorDashboard />;
}
