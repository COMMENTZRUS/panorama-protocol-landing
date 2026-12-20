import { V2DocsPortal } from "@/components/v2/V2DocsPortal";

export const metadata = {
  title: "Developer Documentation & Live API Playground — Panorama Protocol",
  description:
    "Complete Panorama Protocol developer docs on Solana Mainnet-Beta: 1-line embed SDK with built-in FTDP Data Unions, Privy ES256 & SIWS auth, RISC Zero 3.1 proofs (all 4 guests), Click Bounties, Creator Gen-AI Studio, Hosted Remote MCP (15 tools, 3 resources), x402 USDC, and live API playground.",
};

export default function DocsPage() {
  return <V2DocsPortal />;
}
