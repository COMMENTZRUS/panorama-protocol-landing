import { FtdpExplainer } from "@/components/v2/FtdpExplainer";

export const metadata = {
  title: "FTDP — Fair Trade Data Protocol × Panorama Protocol",
  description:
    "How Panorama Protocol works with Fair Trade Data Protocol (FTDP): user-controlled consent switches, encrypted private vaults, RISC Zero Proof of Impression, and instant 96.5% fair payouts on Solana (3.5% protocol fee).",
};

export default function FtdpPage() {
  return <FtdpExplainer />;
}
