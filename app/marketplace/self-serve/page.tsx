import SelfServePortal from "@/components/marketplace/SelfServePortal";

export const metadata = {
  title: "Self-Serve Onboarding — Panorama Protocol",
  description:
    "Launch on your own in minutes: register your website, start ad campaigns or Click Bounties, set up automatic Solana payout splits, or post on-chain comments without waiting for approval.",
};

export default function SelfServePage() {
  return (
    <main className="min-h-screen w-full min-w-0 max-w-full overflow-x-hidden">
      <SelfServePortal />
    </main>
  );
}
