import SelfServePortal from "@/components/marketplace/SelfServePortal";

export const metadata = {
  title: "Self-Serve Onboarding — Panorama Protocol",
  description:
    "100% self-service onboarding on Solana Mainnet-Beta: register your publisher site, launch wallet-owned ad campaigns, deploy O(1) split pools, or post on-chain comments permissionlessly.",
};

export default function SelfServePage() {
  return <SelfServePortal />;
}
