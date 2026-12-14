import type { Metadata } from "next";
import { PublisherDashboard } from "@/components/saas/PublisherDashboard";

export const metadata: Metadata = {
  title: "Publisher Dashboard — Revenue & Ad Space Statistics | Panorama Protocol",
};

export default function PublisherDashboardPage() {
  return <PublisherDashboard />;
}
