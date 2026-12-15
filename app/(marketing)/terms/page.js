import Link from "next/link";

export const metadata = {
  title: "Terms of Service & Advertising Policy — Panorama Protocol",
  description:
    "Terms of Service, Self-Serve Advertising & Acceptable Use Policy, Publisher & Data Union Rules, On-Chain Settlement Disclosures, and DMCA Policy for Panorama Protocol, operated by Unstoppable Code LLC.",
};

export default function TermsPage() {
  return (
    <main className="page">
      <section className="hero">
        <p className="eyebrow">Legal · Unstoppable Code LLC (Wyoming LLC)</p>
        <h1>Terms of Service &amp; Advertising Policy</h1>
        <h2>
          Governing panoramaprotocol.com, the Panorama Ad Marketplace, SaaS Portals, APIs, Split Pools, and Solana
          smart contract interfaces
        </h2>
        <p className="mt-3 text-xs text-[#a89bc4]">
          Last updated: <time dateTime="2026-12-15">15 December 2026</time> ·{" "}
          <Link href="/privacy" className="text-violet-300 underline">
            Privacy Policy
          </Link>
        </p>
      </section>

      <section className="copy">
        <p>
          These Terms of Service (the &ldquo;<strong>Terms</strong>&rdquo;) form a binding legal agreement between you
          (and any business, publisher, advertiser, or organization you represent) and{" "}
          <strong>Unstoppable Code LLC</strong>, a Wyoming limited liability company (&ldquo;
          <strong>Unstoppable Code</strong>,&rdquo; &ldquo;<strong>we</strong>,&rdquo; &ldquo;<strong>us</strong>
          ,&rdquo; or &ldquo;<strong>our</strong>&rdquo;), governing your access to and use of{" "}
          <a href="https://panoramaprotocol.com">panoramaprotocol.com</a>, our Marketplace and SaaS dashboards, our
          HTTP APIs, embed scripts, Proof of Impression verification pipeline, and Solana smart contract interfaces
          (collectively, the &ldquo;<strong>Services</strong>&rdquo;).
        </p>
        <p>
          By accessing the Services, signing in via Privy or Sign-In With Solana (SIWS), embedding ad tags, uploading
          creatives, launching campaigns, or interacting with Panorama smart contracts, you agree to these Terms and our{" "}
          <Link href="/privacy">Privacy Policy</Link>.
        </p>
      </section>

      <section className="copy">
        <h3 id="eligibility">1. Eligibility &amp; OFAC Sanctions Compliance</h3>
        <ul>
          <li>
            <strong>Age &amp; Authority:</strong> You must be at least <strong>18 years old</strong> (or the age of
            majority in your jurisdiction) and legally authorized to bind yourself or your organization to use the
            Marketplace, SaaS portals, APIs, or settlement features.
          </li>
          <li>
            <strong>Sanctions Compliance:</strong> You represent and warrant that neither you, your organization, nor
            any Solana wallet address you use is located in, organized in, or a resident of any jurisdiction subject to
            comprehensive U.S. OFAC sanctions, or listed on the OFAC Specially Designated Nationals (SDN) list or any
            comparable restricted-party list. We may block wallets, API keys, placements, or access to comply with
            applicable sanctions and export-control laws.
          </li>
        </ul>
      </section>

      <section className="copy">
        <h3 id="ad-policy">2. Advertiser Terms &amp; Acceptable Use Policy</h3>
        <p>
          Panorama provides self-service ad placement tools, creative hosting (<code>/creatives/upload</code>), and
          real-time auction delivery. As an advertiser or campaign operator, you are solely responsible for all ad
          creatives, landing pages (<code>clickUrl</code>), dynamic render endpoints, and claims promoted through the
          Services.
        </p>
        <ul>
          <li>
            <strong>Prohibited Ad Content:</strong> You may not upload, link, or promote: (a) scams, phishing sites,
            wallet drainers, malicious scripts, or malware; (b) fraudulent, misleading, or unsubstantiated financial,
            crypto, or earnings claims; (c) illegal goods, illegal gambling, unlicensed regulated products, weapons,
            or controlled substances; (d) child sexual exploitation or abuse material (CSAM), non-consensual intimate
            imagery, or hate/violent extremist content; or (e) counterfeit goods or third-party copyrighted/trademarked
            media you lack permission to use.
          </li>
          <li>
            <strong>FTC &amp; Advertising Law Compliance:</strong> You warrant that every campaign complies with FTC
            truth-in-advertising rules, applicable endorsement/sponsorship disclosures, and all laws in the
            jurisdictions where your ads are displayed.
          </li>
          <li>
            <strong>Immediate Enforcement:</strong> Unstoppable Code LLC reserves the right to pause, suspend, or remove
            any creative, line item, campaign, or placement immediately and without prior notice or refund if we
            reasonably believe it violates these Terms, poses a security risk, or attracts legal complaints.
          </li>
        </ul>
      </section>

      <section className="copy">
        <h3 id="agents">3. Automated &amp; AI Bidding Agents</h3>
        <p>
          Panorama&apos;s open HTTP API supports automated bidding, pacing, and creative workflows operated by software
          or AI agents.{" "}
          <strong>
            The human individual or legal entity controlling the signing wallet or API credentials is 100% legally and
            financially responsible
          </strong>{" "}
          for all bids, campaign budgets, creative submissions, and on-chain transactions initiated by any automated
          script or AI agent using those credentials—including unintended spend caused by agent misconfiguration or
          hallucination.
        </p>
      </section>

      <section className="copy">
        <h3 id="publishers">4. Publisher Terms, Anti-Fraud &amp; Viewer Consent</h3>
        <ul>
          <li>
            <strong>Prohibited Traffic &amp; Fraud:</strong> Publishers may not generate artificial impressions or
            clicks via bots, click farms, incentivized forced clicks, hidden/zero-pixel iframes, ad stacking, or
            tampering with viewability scripts or <code>decisionToken</code> payloads. Violations may result in
            immediate suspension and forfeiture of unsettled claims.
          </li>
          <li>
            <strong>Privacy &amp; Viewer Consent Responsibility:</strong> Publishers embedding Panorama scripts or SDKs
            are solely responsible for providing legally required privacy disclosures and obtaining any viewer consent
            or opt-out signals required by applicable laws (such as GDPR, UK GDPR, ePrivacy, or U.S. state privacy
            laws) before loading ads or passing an optional first-party <code>viewerKey</code>.
          </li>
          <li>
            <strong>No Child-Directed Sites (COPPA):</strong> You may not deploy Panorama ad tags or Data Union widgets
            on websites, apps, or channels directed primarily to children under 13 (or the applicable digital consent
            age in your jurisdiction).
          </li>
        </ul>
      </section>

      <section className="copy">
        <h3 id="settlement">5. Proof of Impression, Protocol Fees &amp; Solana Settlement</h3>
        <ul>
          <li>
            <strong>Proof of Impression Heuristics:</strong> Panorama checks viewability and playback criteria (such as
            45% viewport visibility for 750 ms on display ads or playback quartiles on video) and verifies cryptographic
            receipts via RISC Zero (<code>VIEWABILITY_V1</code>, <code>PLAYBACK_QUARTILES_V1</code>,{" "}
            <code>DYNAMIC_RENDER_V1</code>) before issuing settlement intents. While designed to reduce invalid traffic
            (IVT), no automated verification system can guarantee 100% elimination of sophisticated fraud.
          </li>
          <li>
            <strong>Protocol Fees &amp; On-Chain Governance:</strong> The <code>panorama-market</code> Solana program
            deducts a flat protocol fee on paid purchases (currently <strong>2.5% / 250 bps</strong> on Mainnet-Beta,
            subject to an on-chain hard cap of <strong>10% / 1,000 bps</strong>) routed to the protocol treasury. The
            market administrator retains authority to pause new market activity (<code>set_market_paused</code>),
            rotate settlement or treasury keys, and deactivate non-compliant deployments.
          </li>
          <li>
            <strong>Finality &amp; Disputes:</strong> On-chain Solana transactions (SOL and SPL USDC) are irreversible
            and non-refundable once confirmed, and there are no retroactive clawbacks on settled on-chain payouts.
            Event-level proof or settlement discrepancies may be logged through our dispute workflow (
            <code>/disputes</code>) referencing the event <code>correlationId</code> prior to settlement.
          </li>
          <li>
            <strong>Non-Custodial / Not a Bank:</strong> Smart contract vaults, split pools, and protocol balances are{" "}
            <strong>not</strong> bank accounts or deposits, are <strong>not FDIC- or SIPC-insured</strong>, and earn no
            interest. You are solely responsible for your wallets, private keys, and Solana network fees.
          </li>
        </ul>
      </section>

      <section className="copy">
        <h3 id="data-unions">6. Solana Split Pools &amp; Opt-In Data Unions</h3>
        <ul>
          <li>
            <strong>Permissionless Split Vaults:</strong> Our <code>panorama-splitter</code> Solana program enables
            constant-time O(1) SOL/USDC revenue splitting across publishers, creators, referrals (including time-bounded
            member shares that automatically expire at <code>expires_at</code> while preserving previously accrued
            balances), and Data Union Merkle epochs (<code>claim_merkle_epoch</code>).
          </li>
          <li>
            <strong>Earned Revenue Share — Not Securities or Investment Contracts:</strong> Data Union payouts are
            earned compensation/revenue shares for opt-in attention and privacy-safe cohort signals—
            <strong>not</strong> corporate dividends, securities, equity, debt, or passive investment contracts. No
            fungible protocol token is offered or promised, and any illustrative CPM, yield, or calculator figures
            (including on the homepage calculator) are hypothetical estimates only, not guarantees of earnings.
          </li>
          <li>
            <strong>Opt-In Consent:</strong> Data Union operators must ensure every participating member provides clear,
            informed, revocable opt-in consent before contributing cohort signals.
          </li>
        </ul>
      </section>

      <section className="copy">
        <h3 id="taxes">7. Taxes &amp; Compliance Reporting</h3>
        <p>
          Advertisers, publishers, creators, and Data Union claimants are solely responsible for determining, reporting,
          and paying all federal, state, local, and international taxes arising from ad spend, revenue splits, and
          digital asset payouts. Where Unstoppable Code LLC directly disburses reportable payments to a U.S. or
          non-U.S. recipient, we reserve the right to require a valid <strong>IRS Form W-9</strong> (for Form
          1099-NEC/1099-MISC reporting at applicable IRS thresholds, such as $2,000 per calendar year starting in 2026)
          or <strong>IRS Form W-8BEN / W-8BEN-E</strong> (and applicable withholding) before release.
        </p>
      </section>

      <section className="copy">
        <h3 id="dmca">8. Intellectual Property, On-Chain Permanence &amp; DMCA Policy</h3>
        <ul>
          <li>
            <strong>On-Chain Immutability:</strong> Wallet addresses, offer hashes, settlement records, and Merkle
            claim receipts written to Solana are public and permanent by design and cannot be erased.
          </li>
          <li>
            <strong>DMCA Takedowns:</strong> We comply with the Digital Millennium Copyright Act (17 U.S.C. § 512). To
            report allegedly infringing ad creatives or hosted assets, email our DMCA Designated Agent at{" "}
            <a href="mailto:hello@unstoppablecode.com?subject=DMCA%20Takedown%20Notice%20-%20Panorama%20Protocol">
              hello@unstoppablecode.com
            </a>{" "}
            with: (1) identification of the copyrighted work; (2) the exact URL, creative ID, or placement ID of the
            allegedly infringing material; (3) your contact details; (4) a good-faith belief statement; (5) a statement
            under penalty of perjury of accuracy and authority; and (6) your signature. We may terminate repeat
            infringers.
          </li>
        </ul>
      </section>

      <section className="copy">
        <h3>9. Disclaimers, Limitation of Liability &amp; Governing Law</h3>
        <p>
          THE SERVICES, SMART CONTRACTS, RISC ZERO PROVERS, APIS, AND SPLIT VAULTS ARE PROVIDED &ldquo;
          <strong>AS IS</strong>&rdquo; AND &ldquo;<strong>AS AVAILABLE</strong>&rdquo; WITHOUT WARRANTIES OF ANY KIND,
          EXPRESS OR IMPLIED. WE DO NOT GUARANTEE AD FILL RATES, REVENUE LEVELS, RPC/BLOCKCHAIN UPTIME, OR THE VALUE OR
          PEG OF SOL OR USDC.
        </p>
        <p>
          TO THE MAXIMUM EXTENT PERMITTED BY LAW, UNSTOPPABLE CODE LLC SHALL NOT BE LIABLE FOR INDIRECT, INCIDENTAL,
          SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES OR LOSS OF PROFITS, DATA, OR DIGITAL ASSETS. OUR AGGREGATE
          LIABILITY SHALL NOT EXCEED THE GREATER OF <strong>$100 USD</strong> OR THE PROTOCOL FEES YOU ACTUALLY PAID TO
          UNSTOPPABLE CODE LLC IN THE 12 MONTHS PRECEDING THE CLAIM.
        </p>
        <p>
          You agree to indemnify Unstoppable Code LLC against any third-party claims arising from your ad creatives,
          landing pages, publisher properties, AI bidding agents, violation of these Terms, or failure to obtain viewer
          consent. These Terms are governed by the laws of the <strong>State of Wyoming</strong>, without regard to
          conflict-of-law principles, with exclusive venue in the state or federal courts located in Wyoming.
        </p>
        <p>
          <strong>Contact:</strong> Unstoppable Code LLC (Wyoming LLC) ·{" "}
          <a href="mailto:hello@unstoppablecode.com">hello@unstoppablecode.com</a>
        </p>
      </section>
    </main>
  );
}
