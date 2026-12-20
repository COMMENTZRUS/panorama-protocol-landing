import type { Metadata } from "next";
import { CreatorDashboard } from "@/components/saas/CreatorDashboard";

export const metadata: Metadata = {
  title: "Creator Studio — Paid Video Briefs & Generative AI Studio | Panorama Protocol",
  description:
    "Pick paid brand video briefs, claim Click Bounties, connect your own AI image & video models, register Creator AI Twins, and earn 96.5% direct.",
};

export default function CreatorDashboardPage() {
  return <CreatorDashboard />;
}
