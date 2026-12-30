import Link from "next/link";

export const metadata = {
  title: "Terms of Service & Advertising Policy — Panorama Protocol",
  description:
    "Terms of Service, Self-Serve Advertising & Acceptable Use Policy, AI Agent & MCP Rules, Click Bounties, FTDP Data Unions, Creator Studio & BYO AI Rules, On-Chain Fee & Settlement Disclosures, and DMCA Policy for Panorama Protocol.",
};

export default function TermsPage() {
  return (
    <div className="page">
      <section className="hero">
        <p className="eyebrow">Legal · Unstoppable Code LLC (Wyoming LLC)</p>
        <h1>Terms of Service &amp; Advertising Policy</h1>
        <h2>
          Governing panoramaprotocol.com, the Panorama Ad Marketplace, Publisher/Advertiser/Creator Studios, Hosted MCP
          &amp; AI Agents, FTDP Data Unions, APIs, Split Pools, and Solana smart contract interfaces
        </h2>
        <p className="mt-3 text-xs text-[#a89bc4]">
          Last updated: <time dateTime="2026-12-20">20 December 2026</time> ·{" "}
          <Link href="/privacy" className="text-violet-300 underline">
            Privacy Policy
          </Link>
        </p>
      </section>

      <section className="copy">
        <p>
          These Terms of Service (the &ldquo;<strong>Terms</strong>&rdquo;) form a binding legal agreement between you
          (and any business, publisher, advertiser, creator, or organization you represent) and{" "}
          <strong>Unstoppable Code LLC</strong>, a Wyoming limited liability company (&ldquo;
          <strong>Unstoppable Code</strong>,&rdquo; &ldquo;<strong>we</strong>,&rdquo; &ldquo;<strong>us</strong>
          ,&rdquo; or &ldquo;<strong>our</strong>&rdquo;), governing your access to and use of{" "}
          <a href="https://panoramaprotocol.com">panoramaprotocol.com</a>, our Marketplace,{" "}
          <strong>Publisher Studio</strong>, <strong>Advertiser Studio</strong>, and <strong>Creator Studio</strong>,
          our HTTP APIs, Hosted Remote MCP server (<code>/mcp</code>), embed scripts, Proof of Impression verification
          pipeline, FTDP Data Union bridges, and Solana smart contract interfaces (collectively, the &ldquo;
          <strong>Services</strong>&rdquo;).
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
        <h3 id="agents">3. Automated &amp; AI Campaign Agents, Hosted MCP &amp; x402</h3>
        <p>
          Panorama supports automated bidding, pacing, research, and creative workflows via our built-in optimizer,
          bring-your-own LLM connections (Claude, OpenAI, Gemini, Grok, or OpenRouter), and our 16-tool Hosted Remote
          MCP server (<code>/mcp</code>), including optional Co-Pilot/Autopilot loops, 24-hour spend caps, a 1-click
          Kill Switch, <strong>x402 USDC</strong> pay-per-query Data Union settlements,{" "}
          <strong>KYA (Know Your Agent)</strong> trust scores, and <strong>A2A Deal Room</strong> negotiations.{" "}
          <strong>
            The human individual or legal entity controlling the signing wallet or API credentials is 100% legally and
            financially responsible
          </strong>{" "}
          for all bids, campaign budgets, x402 micro-payments, creative submissions, deal-room offers, and on-chain
          transactions initiated by any automated script or AI agent using those credentials — including unintended
          spend caused by agent misconfiguration or hallucination. KYA trust ratings are informational metrics only and
          do not constitute endorsements, warranties, or financial guarantees.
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
            45% viewport visibility for 0.75 seconds / 750 ms on display ads or playback quartiles on video) and
            verifies cryptographic receipts via RISC Zero zkVM 3.1 (<code>VIEWABILITY_V1</code>,{" "}
            <code>PLAYBACK_QUARTILES_V1</code>, <code>DYNAMIC_RENDER_V1</code>, <code>AGENT_CITATION_V1</code>,{" "}
            <code>HUMAN_TRAFFIC_V1</code>, and <code>CREATOR_ATTRIBUTION_V1</code>)
            before issuing settlement intents. While designed to reduce invalid traffic (IVT), no automated
            verification system can guarantee 100% elimination of sophisticated fraud.
          </li>
          <li>
            <strong>Protocol Fees &amp; On-Chain Governance:</strong> The <code>panorama-market</code> Solana program
            deducts a flat standard protocol fee on paid purchases (currently <strong>3.5% / 350 basis points</strong>{" "}
            on Mainnet-Beta — leaving <strong>96.5% direct</strong> to publishers, creators, Click Bounty teams, and
            verified participating B2B websites &amp; publishers in FTDP Data Unions, with 3.5% to the Fair Trade Data
            Foundation and zero direct consumer USDC payout — subject to an on-chain hard cap of{" "}
            <strong>10% / 1,000 basis points</strong>)
            routed to the protocol treasury. The market administrator retains authority to pause new market activity (
            <code>set_market_paused</code>), rotate settlement or treasury keys, and deactivate non-compliant
            deployments.
          </li>
          <li>
            <strong>Click Bounties &amp; CPA Outcomes:</strong> Brands may escrow USDC for fixed Click Bounties (a set
            number of verified clicks for a fixed payout, solo or split across teams) or CPA Outcome rules. Only clicks
            and conversions passing Panorama&apos;s anti-bot verification qualify for payout; unspent or ineligible
            amounts remain governed by the bounty or campaign settlement rules.
          </li>
          <li>
            <strong>Finality &amp; Disputes:</strong> On-chain Solana transactions (SOL and SPL USDC) are irreversible
            and non-refundable once confirmed, and there are no retroactive clawbacks on settled on-chain payouts.
            Event-level proof or settlement discrepancies may be logged through our dispute workflow (
            <Link href="/disputes"><code>/disputes</code></Link>) referencing the event <code>correlationId</code> prior
            to settlement.
          </li>
          <li>
            <strong>Non-Custodial / Not a Bank:</strong> Smart contract vaults, split pools, and protocol balances are{" "}
            <strong>not</strong> bank accounts or deposits, are <strong>not FDIC- or SIPC-insured</strong>, and earn no
            interest. You are solely responsible for your wallets, private keys, and Solana network fees.
          </li>
        </ul>
      </section>

      <section className="copy">
        <h3 id="data-unions">6. Solana Split Pools, FTDP Data Unions &amp; Creator Studio</h3>
        <ul>
          <li>
            <strong>Permissionless Split Vaults:</strong> Our <code>panorama-splitter</code> Solana program enables
            automatic multi-party SOL/USDC revenue splitting across publishers, creators, referrals (including
            time-bounded member shares that automatically expire at <code>expires_at</code> while preserving previously
            accrued balances), Click Bounty teams, and Data Union claim epochs (<code>claim_merkle_epoch</code>).
          </li>
          <li>
            <strong>Earned Revenue Share — Not Securities or Investment Contracts:</strong> FTDP Data Union query payouts
            (across our 4 canonical zero-PII FTDP v3.6.0 Data Unions, priced from $0.15–$0.50 USDC per query with 96.5%
            routed to verified participating B2B websites &amp; publishers and 3.5% to the Fair Trade Data Foundation,
            with zero direct consumer USDC payout) and any separate custom <code>panorama-splitter</code> community pools
            are earned compensation/revenue shares for verified publishing and privacy-safe cohort signals —{" "}
            <strong>not</strong> corporate dividends, securities, equity, debt, or passive investment contracts. No
            fungible protocol token is offered or promised, and any illustrative CPM, yield, or calculator figures are
            hypothetical estimates only, not guarantees of earnings.
          </li>
          <li>
            <strong>Opt-In Consent &amp; Living History App (v3.6.0):</strong> Data Union operators and publishers enabling
            the single-snippet FTDP signal bridge (or standalone <code>ftdp-snippet.js</code> v1.7.0) must ensure
            participating viewers provide clear, informed, revocable opt-in consent backed by{" "}
            <code>FTDP_CONSENT_V1</code> receipts and versioned regional legal wording (<code>2026-04-v1</code>) before
            contributing zero-PII signals. Users who opt in to the separate <strong>Living History App (v3.6.0)</strong>{" "}
            (<code>du_ai_training_verified</code>) manage preferences under <strong>Settings → Opt-In Consent</strong>{" "}
            (with Quiet OfferBox in the small gift box icon in the bottom-right corner) and may force-revoke consent on
            Solana L1 at any time with signed sub-processor deletion acknowledgments. 100% of the 96.5% FTDP publisher
            pool goes to verified participating B2B websites &amp; publishers (3.5% Fair Trade Data Foundation) — no
            direct consumer USDC payout is promised.
          </li>
          <li>
            <strong>Creator Studio, Paid Video Briefs &amp; Generative AI Studio:</strong> Creators fulfilling paid
            video briefs (RFVs), registering <strong>Creator AI Twins</strong>, or connecting third-party image/video
            providers inside the <strong>Generative AI Studio</strong> (OpenAI, Google Imagen/Veo, fal.ai, Runway,
            Replicate, Luma, Stability, xAI, or a custom HTTPS endpoint) warrant that they hold all necessary rights,
            music/asset licenses, and explicit likeness/voice permissions for every submission, and grant the hiring
            brand the agreed campaign usage license upon approval. You may not create unauthorized deepfakes or
            non-consensual likeness clones. You remain responsible for complying with the terms, usage limits, and API
            billing of any third-party AI provider you connect.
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
    </div>
  );
}
