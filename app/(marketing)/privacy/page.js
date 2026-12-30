import Link from "next/link";

export const metadata = {
  title: "Privacy Policy — Panorama Protocol",
  description:
    "How Unstoppable Code LLC handles ad-delivery data (no personal viewer info on the Proof of Impression pipeline), optional FTDP Data Union signals, Creator Studio tools, AI agents, and account data on Panorama Protocol.",
};

export default function PrivacyPage() {
  return (
    <div className="page">
      <section className="hero">
        <p className="eyebrow">Privacy · Unstoppable Code LLC (Wyoming LLC)</p>
        <h1>Privacy Policy</h1>
        <h2>
          Zero personal viewer info on our Proof of Impression pipeline — plus plain-English disclosures for
          advertisers, publishers, creators, Data Union members, and AI agents
        </h2>
        <p className="mt-3 text-xs text-[#a89bc4]">
          Last updated: <time dateTime="2026-12-20">20 December 2026</time> ·{" "}
          <Link href="/terms" className="text-violet-300 underline">
            Terms of Service &amp; Ad Policy
          </Link>
        </p>
      </section>

      <section className="copy">
        <p>
          This Privacy Policy explains how <strong>Unstoppable Code LLC</strong>, a Wyoming limited liability company
          operating <strong>Panorama Protocol</strong> (&ldquo;<strong>we</strong>,&rdquo; &ldquo;<strong>us</strong>
          ,&rdquo; or &ldquo;<strong>our</strong>&rdquo;), handles information across{" "}
          <a href="https://panoramaprotocol.com">panoramaprotocol.com</a>, our Marketplace,{" "}
          <strong>Publisher Studio</strong>, <strong>Advertiser Studio</strong>, and <strong>Creator Studio</strong>,
          our HTTP APIs and Hosted MCP server, our embed scripts, optional FTDP Data Union integrations, and our Proof
          of Impression verification pipeline (the &ldquo;<strong>Services</strong>&rdquo;).
        </p>
        <p>
          When we say &ldquo;<strong>PII</strong>&rdquo; (personally identifiable information), we mean details that
          can identify you as an individual — such as your name, email address, phone number, IP address, or home
          address.
        </p>
      </section>

      <section className="copy">
        <h3>1. Ad Viewers: Zero Personal Info on the Proof Pipeline</h3>
        <ul>
          <li>
            <strong>No Third-Party Cross-Site Tracking Cookies:</strong> Panorama does not deploy third-party
            advertising cookies or build cross-site surveillance dossiers on web viewers.
          </li>
          <li>
            <strong>PII-Free Proof Inputs (All 6 Proof Types):</strong> When a publisher site reports a display view (
            <code>VIEWABILITY_V1</code>), video playback milestone (<code>PLAYBACK_QUARTILES_V1</code>), live dynamic
            ad render (<code>DYNAMIC_RENDER_V1</code>), AI assistant citation (<code>AGENT_CITATION_V1</code>),
            zero-biometric human traffic cohort (<code>HUMAN_TRAFFIC_V1</code>), or clean-room creator attribution
            lift proof (<code>CREATOR_ATTRIBUTION_V1</code>), our
            pipeline processes only placement IDs, campaign IDs, signed <code>decisionToken</code>s, timestamps,
            visibility/playback numbers, and cryptographic hashes. Raw viewer names, emails, or personal profiles are{" "}
            <strong>never</strong> placed into RISC Zero 3.1 proofs or written to the Solana blockchain.
          </li>
          <li>
            <strong>Bot Shield for Click Bounties &amp; CPA Outcomes:</strong> Verified clicks and conversion outcomes
            are checked for real human timing and anti-bot signals using anonymous, event-scoped checks rather than
            cross-site viewer tracking profiles.
          </li>
          <li>
            <strong>Optional First-Party Frequency Key (<code>viewerKey</code>):</strong> A publisher may optionally
            supply a pseudonymous, publisher-scoped first-party <code>viewerKey</code> (max 128 characters) to limit how
            often one site visitor sees the same ad or rotate tied bids. Publishers are responsible for obtaining any
            viewer consent required by local law before supplying a <code>viewerKey</code>.
          </li>
          <li>
            <strong>Optional FTDP Data Union Signals (Single Snippet &amp; Living History App v3.6.0):</strong> Publishers can
            opt in to contribute aggregate, zero-PII page-category and viewability trends to an FTDP Data Union using
            the exact same ad-space embed snippet (or the standalone <code>ftdp-snippet.js</code> v1.7.0). Those signals
            are gated by <code>FTDP_CONSENT_V1</code> receipts and strip cookies, IP addresses, user IDs, and full URLs —
            requests missing consent or containing PII fields are rejected. Users who separately install the opt-in{" "}
            <strong>Living History App (v3.6.0)</strong> (contributing to <code>du_ai_training_verified</code>) manage
            their Opt-In Consent under <strong>Settings → Opt-In Consent</strong> (with Quiet OfferBox accessible from
            the small gift box icon in the bottom-right corner), can force-revoke consent directly on Solana L1 at any
            time, and receive verifiable chain-of-custody deletion certificates across Panorama and its sub-processors.
            Panorama publishes its machine-verifiable{" "}
            <a href="/.well-known/ftdp-consent.json">FTDP Consent Manifest (<code>/.well-known/ftdp-consent.json</code>)</a>,
            propagates Post-SSL consent headers (<code>X-FTDP-Consent-Proof</code>, <code>X-FTDP-Receipt</code>,{" "}
            <code>X-FTDP-Manifest</code>), serves versioned regional legal wording (<code>2026-04-v1</code>), and
            checks FTDP Send-Gate before outbound email/SMS blasts. Optional PII records sent to FTDP{" "}
            <code>POST /v1/records</code> can be client-side encrypted with a user-held 32+ char{" "}
            <code>x-ftdp-user-vault-key</code> header (<code>v1-client:</code> AES-256-GCM envelope).
          </li>
          <li>
            <strong>Unlinkable Split &amp; FTDP Data Union Payouts:</strong> Canonical FTDP Data Union query pools route
            96.5% to verified participating B2B websites &amp; publishers and 3.5% to the Fair Trade Data Foundation
            (with zero direct consumer USDC payout). Separate custom <code>panorama-splitter</code> community pools use
            aggregated signals and cryptographic claim lists so eligible participants can collect earned revenue shares
            to fresh, unlinkable Solana payout wallets.
          </li>
        </ul>
      </section>

      <section className="copy">
        <h3>2. Advertisers, Publishers, Creators &amp; AI Agents</h3>
        <p>
          When you sign in to <strong>Publisher Studio</strong>, <strong>Advertiser Studio</strong>, or{" "}
          <strong>Creator Studio</strong>, connect a wallet to the Marketplace, configure an AI agent, or submit a
          pilot inquiry, we collect the account and operational data needed to run those business tools:
        </p>
        <ul>
          <li>
            <strong>Email &amp; Solana Wallet Sign-In:</strong> Account sign-in powered by{" "}
            <a href="https://www.privy.io/privacy" rel="noopener noreferrer">
              Privy
            </a>{" "}
            (email or Solana wallet such as Phantom, Solflare, or Backpack, with an automatic embedded payout wallet for
            email users) plus Sign-In With Solana (wallet public keys and single-use login codes).
          </li>
          <li>
            <strong>Business &amp; Pilot Inquiries:</strong> Name, work email, website/domain, role, and message details
            you voluntarily submit through our Pilot Request form or by email.
          </li>
          <li>
            <strong>Studios, Click Bounties &amp; Paid Video Briefs:</strong> Domains, ad-slot settings, FTDP Data
            Union selections, uploaded banners/videos, Click Bounty budgets, CPA Outcome rules, creator brief
            submissions, payout wallet addresses, auction records, and settlement receipts.
          </li>
          <li>
            <strong>Generative AI Studio &amp; Creator AI Twins:</strong> If you use <strong>Creator Studio</strong>{" "}
            to connect your own image/video AI provider (OpenAI, Google Imagen/Veo, fal.ai, Runway, Replicate, Luma,
            Stability, xAI, or a custom HTTPS endpoint) or register a Creator AI Twin, we store your configured provider
            settings and generated asset metadata needed to fulfill briefs. When you send prompts to a connected
            external AI provider, that provider processes them under its own privacy policy.
          </li>
          <li>
            <strong>AI Campaign Agents, Hosted MCP, KYA &amp; A2A Deal Room:</strong> If you enable the built-in
            optimizer, connect your own LLM provider (Claude, OpenAI, Gemini, Grok, or OpenRouter), or connect external
            agents to our 16-tool Hosted Remote MCP server (<code>/mcp</code>), we process agent configuration, 24-hour
            spend caps, Co-Pilot/Autopilot logs, Kill Switch state, x402 USDC payment records,{" "}
            <strong>KYA (Know Your Agent)</strong> trust scores, and <strong>A2A Deal Room</strong> negotiation
            messages.
          </li>
          <li>
            <strong>Infrastructure &amp; Security Logs:</strong> Standard HTTP request logs (such as IP address, user
            agent, timestamps, and rate-limit counters) processed by our hosting, CDN, and API infrastructure solely for
            security, DDoS mitigation, and fraud prevention.
          </li>
          <li>
            <strong>Compliance &amp; Tax Records:</strong> Where required by law (OFAC sanctions screening or IRS Form
            W-9 / W-8BEN reporting), we may collect and retain verification and tax records.
          </li>
        </ul>
      </section>

      <section className="copy">
        <h3>3. How We Use &amp; Share Information</h3>
        <p>
          We use the information above to run ad auctions, verify Proof of Impression receipts, settle Solana payouts
          (including Click Bounties, CPA Outcomes, creator briefs, and x402 USDC Data Union queries), operate AI agent
          guardrails, prevent bot/click fraud and abusive ads, respond to support inquiries, and comply with legal
          obligations. We share data only with infrastructure providers necessary to run the Services (such as Privy,
          Vercel, Railway, Neon Postgres, FTDP node infrastructure when you opt in, and Solana RPC nodes), any
          third-party AI model provider you explicitly connect, or when required by law. We do <strong>not</strong>{" "}
          sell personal information to third-party data brokers.
        </p>
      </section>

      <section className="copy">
        <h3>4. Retention, Deletion Hooks &amp; On-Chain Permanence</h3>
        <p>
          We retain off-chain account, campaign, and security records only as long as needed to operate the Services and
          satisfy legal, tax, and audit obligations. Our API supports off-chain deletion hooks (including{" "}
          <code>DELETE /events/:id</code> and <code>DELETE /accounts/:accountAddress</code>) for eligible records.
        </p>
        <p>
          <strong>Blockchain Permanence:</strong> Public Solana transactions, wallet addresses, offer registrations,
          access grants, and on-chain settlement/Merkle claim receipts are permanent and publicly readable by design and
          cannot be erased or altered by Unstoppable Code LLC.
        </p>
      </section>

      <section className="copy">
        <h3>5. Your Privacy Rights &amp; Children</h3>
        <p>
          Depending on your jurisdiction (including GDPR, UK GDPR, and California CCPA/CPRA), you may request access to,
          correction of, or deletion of off-chain personal data we hold about you by contacting us below. The Services
          are business/developer tools not directed to children under <strong>13</strong> (and Marketplace/SaaS accounts
          require users to be at least <strong>18</strong>).
        </p>
      </section>

      <section className="copy">
        <h3>6. Contact</h3>
        <p>
          <strong>Unstoppable Code LLC</strong> (Wyoming Limited Liability Company)
          <br />
          Email: <a href="mailto:hello@unstoppablecode.com">hello@unstoppablecode.com</a>
          <br />
          See also:{" "}
          <Link href="/terms">Terms of Service</Link> ·{" "}
          <Link href="/terms#ad-policy">Advertising Policy</Link> ·{" "}
          <Link href="/terms#dmca">DMCA Notice</Link>
        </p>
      </section>
    </div>
  );
}
