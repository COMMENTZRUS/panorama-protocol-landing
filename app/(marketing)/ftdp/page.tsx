import { FtdpExplainer } from "@/components/v2/FtdpExplainer";

export const metadata = {
  title: "FTDP — Fair Trade Data Protocol × Panorama Protocol",
  description:
    "How Panorama Protocol works with Fair Trade Data Protocol (FTDP): Verified Permission manifest (/.well-known/ftdp-consent.json), regional 2026-04-v1 legal wording, instant deletion certificates, user-controlled consent switches, RISC Zero Proof of Impression, and instant 96.5% fair payouts on Solana.",
};

export default function FtdpPage() {
  return <FtdpExplainer />;
}
