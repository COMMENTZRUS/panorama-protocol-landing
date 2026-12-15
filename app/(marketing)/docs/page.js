import { V2DocsPortal } from "@/components/v2/V2DocsPortal";

export const metadata = {
  title: "Developer Documentation & Live API Playground — Panorama Protocol",
  description:
    "Complete Panorama Protocol developer docs on Solana Mainnet-Beta: 1-line embed SDK, SIWS auth, RISC Zero Proof-of-Impression, O(1) Revenue Splitter, and live API playground.",
};

export default function DocsPage() {
  return <V2DocsPortal />;
}
