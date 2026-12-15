import type { Metadata } from "next";
import "./v2.css";
import { V2Shell } from "@/components/v2/V2Shell";

export const metadata: Metadata = {
  title: {
    default: "Panorama Protocol — Verifiable Advertising Infrastructure on Solana",
    template: "%s — Panorama Protocol",
  },
  description:
    "Cryptographic Proof-of-Impression via RISC Zero zkVM, O(1) Solana Revenue Splits, and permissionless self-serve advertising with zero PII on-chain.",
};

export default function V2Layout({ children }: { children: React.ReactNode }) {
  return <V2Shell>{children}</V2Shell>;
}
