import Link from "next/link";
import { DisputesClient } from "./DisputesClient";

export const metadata = {
  title: "Proof & Settlement Disputes — Panorama Protocol",
  description:
    "Submit pre-settlement event-level Proof of Impression or Solana payout discrepancies referencing your eventId and correlationId, or verify daily Arweave and Solana audit receipts independently.",
};

export default function DisputesPage() {
  return (
    <main className="page">
      <section className="hero">
        <p className="eyebrow">⚖️ Verification &amp; Settlement Review</p>
        <h1>Proof &amp; Settlement Disputes</h1>
        <h2>
          Log an event-level Proof of Impression, Click Bounty, or pre-settlement payout discrepancy referencing its{" "}
          <code>eventId</code> and <code>correlationId</code>.
        </h2>
        <p className="mt-3 text-xs text-[#b8aed0]">
          Governed by{" "}
          <Link href="/terms#settlement" className="text-violet-300 underline">
            Terms of Service §5
          </Link>{" "}
          ·{" "}
          <Link href="/docs#audit-receipts" className="text-violet-300 underline">
            Daily Audit Receipts Docs
          </Link>
        </p>
      </section>

      <section className="copy">
        <h3>Before you file: how settlement finality works</h3>
        <ul>
          <li>
            <strong>Pre-settlement review window:</strong> Submit event-level discrepancies referencing the event{" "}
            <code>eventId</code> and <code>correlationId</code> <em>before</em> on-chain Solana settlement clears. Once
            confirmed on Solana Mainnet-Beta, SOL and SPL USDC transfers are irreversible with no retroactive clawbacks.
          </li>
          <li>
            <strong>Zero-PII dispute packets:</strong> Only include event identifiers, placement/campaign IDs, Arweave
            or Solscan receipt links, and factual discrepancies. Never include viewer emails, IP addresses, or personal
            data.
          </li>
          <li>
            <strong>Independent offline verification:</strong> Any advertiser or publisher can audit daily RFC-6962
            Merkle receipts and RISC Zero proofs offline without trusting Panorama&apos;s database using our open CLI:{" "}
            <code>node scripts/verify-campaign.mjs --tx &lt;SOLANA_MEMO_TX&gt; --reveal &lt;reveal.json&gt;</code>.
          </li>
        </ul>
      </section>

      <DisputesClient />

      <section className="grid">
        <div className="card">
          <h3>Where to find your IDs</h3>
          <ul>
            <li>
              <strong><code>correlationId</code> &amp; <code>eventId</code>:</strong> Shown in your Proof of Impression
              receipt payload, Publisher/Advertiser Studio event logs, or <code>GET /v1/display/events</code>.
            </li>
            <li>
              <strong>Daily Arweave &amp; Solscan anchors:</strong> Listed inside your Studio dashboard and via{" "}
              <code>GET /v1/audit/receipts</code>.
            </li>
          </ul>
        </div>
        <div className="card">
          <h3>Related protocol resources</h3>
          <ul>
            <li>
              <Link href="/terms#settlement" className="text-violet-300 underline">
                Terms of Service — Section 5 (Settlement &amp; Disputes)
              </Link>
            </li>
            <li>
              <Link href="/marketplace/protocol-status" className="text-violet-300 underline">
                Live Protocol Status &amp; Pipeline Health
              </Link>
            </li>
            <li>
              <Link href="/docs#audit-receipts" className="text-violet-300 underline">
                Developer Docs — Independent Receipt Verification
              </Link>
            </li>
            <li>
              Direct contact:{" "}
              <a href="mailto:hello@unstoppablecode.com?subject=Panorama%20Protocol%20Dispute" className="text-violet-300 underline">
                hello@unstoppablecode.com
              </a>
            </li>
          </ul>
        </div>
      </section>
    </main>
  );
}
