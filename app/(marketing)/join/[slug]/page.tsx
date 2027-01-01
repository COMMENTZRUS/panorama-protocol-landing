import { JoinNetworkClient } from "./JoinNetworkClient";

export const metadata = {
  title: "Join Verified Ad Network — Panorama Protocol",
  description:
    "Review transparent on-chain payout splits and join a custom ad network running on Panorama Protocol's RISC Zero + Solana USDC rails.",
};

export default function JoinNetworkPage({ params }: { params: { slug: string } }) {
  return (
    <div className="v2-container" style={{ paddingTop: 36, paddingBottom: 64 }}>
      <JoinNetworkClient slug={params.slug} />
    </div>
  );
}
