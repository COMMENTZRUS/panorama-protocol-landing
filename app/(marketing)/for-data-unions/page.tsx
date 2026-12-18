import { AudienceLandingTemplate } from "@/components/v2/AudienceLandingTemplate";

export const metadata = {
  title: "For Data Unions — Panorama Protocol",
  description:
    "Pool opt-in zero-PII cohort signals, enforce Sybil caps and BigInt lamport conservation, and distribute ad revenue via double-hashed unlinkable Solana Merkle claims.",
};

export default function ForDataUnionsPage() {
  return (
    <AudienceLandingTemplate
      spec={{
        badge: "🔐 For Data Unions & Privacy Cohorts",
        accent: "#fbbf24",
        headline: "Monetize Collective Attention With",
        gradientHighlight: "Zero Personal Data On-Chain.",
        subtitle:
          "Empower communities, wallets, and apps to pool opt-in, privacy-safe cohort signals, sell permissioned access via panorama-market on Solana, and distribute revenue shares through unlinkable Merkle epoch claims.",
        primaryCta: { label: "🔀 Deploy Data Union Split", href: "/marketplace/splits" },
        secondaryCta: { label: "🛒 Explore Data Marketplace", href: "/marketplace" },
        stats: [
          { label: "🔒 Raw PII On-Chain", value: "0 Bytes", sub: "Identities never touch the ledger" },
          { label: "🌳 Merkle Security", value: "Double-Hashed", sub: "Claimant-signed + PDA replay guard" },
          { label: "🛡️ Sybil Defense", value: "Per-Wallet Cap", sub: "Bounded valueScore + BigInt math" },
          { label: "⚡ Access Control", value: "Anchor PDAs", sub: "Audited grants & renewals on Solana" },
        ],
        featuresHeading: "Cryptographic Privacy Meets Collective Bargaining Power",
        featuresSub:
          "Give users real ownership over the value their attention generates — without building another surveillance database.",
        features: [
          {
            eyebrow: "🌳 ENGINE 5 · ZERO-PII DATA UNION",
            title: "Unlinkable Merkle Epoch Claims",
            body: "Opt-in union members contribute anonymized cohort signals and claim epoch revenue shares to fresh Solana payout addresses using double-hashed Merkle proofs and EpochClaimReceipt anti-griefing PDAs.",
            accent: "#34d399",
          },
          {
            eyebrow: "🛡️ SYBIL & CONSERVATION MATH",
            title: "Audit-Hardened Weighting Engine",
            body: "Engine 5 bounds every contributor's valueScore, enforces strict per-wallet Sybil caps, and uses exact BigInt floor micro-units so every single lamport is conserved across thousands of members.",
            accent: "#a78bfa",
          },
          {
            eyebrow: "💸 x402 PAY-PER-QUERY AI AGENT FEEDS",
            title: "Monetize Zero-PII Cohort Signals Per Query (96.5% Split)",
            body: "Expose your FTDP Data Union at GET /v1/x402/data-unions/:id/query so external AI agents & brands pay $0.01–$0.025 USDC per live trend query via HTTP 402 — streaming 96.5% directly to contributing sites and 3.5% to the protocol.",
            accent: "#60a5fa",
          },
          {
            eyebrow: "🔌 1-SNIPPET AUTOMATIC FTDP BRIDGE",
            title: "Consent-Gated Signals Built Into Every Ad Space",
            body: "Publishers don't install a second script: Panorama's single panorama-display-loader.js embed automatically emits zero-PII category & engagement signals whenever FTDP consent is ON — rejecting raw IPs, emails, or cookies at the API edge.",
            accent: "#fbbf24",
          },
        ],
        stepsHeading: "Launch an Opt-In Data Union on Solana",
        steps: [
          {
            num: "01",
            title: "Define Your Cohort & Pool",
            desc: "Register a Data Union split pool (Engine 5) with transparent steward/member basis points and Sybil caps.",
          },
          {
            num: "02",
            title: "Enroll Opt-In Members",
            desc: "Collect explicit user consent and compute bounded, PII-free cohort value scores off-chain.",
          },
          {
            num: "03",
            title: "List Offers or Route Ad Spend",
            desc: "Monetize cohort targeting through Panorama ad campaigns or direct panorama-market access grants.",
          },
          {
            num: "04",
            title: "Publish Epoch Root & Claim",
            desc: "Compute deterministic Merkle roots via /v1/splits/:id/compute-epoch so members self-claim SOL or USDC in O(1) compute.",
          },
        ],
        proofBanner: {
          eyebrow: "Deep-Dive Specification",
          title: "Inspect the Full Data Unions Guide & Audited Smart Contracts",
          body: "Read our complete privacy architecture on /data-unions or inspect the double-hashed Merkle leaf and EpochClaimReceipt verification specs in the Developer Docs.",
          linkLabel: "Read Data Unions Overview",
          linkHref: "/data-unions",
        },
        closingTitle: "Turn Passive Audiences Into Sovereign Data Unions",
        closingBody:
          "Deploy an audited Solana Mainnet Data Union split pool today or inspect the Merkle epoch API in our developer playground.",
      }}
    />
  );
}
