import Link from "next/link";

export const metadata = {
  title: "Privacy Policy — Panorama Protocol",
  description:
    "How Unstoppable Code LLC handles ad-delivery telemetry (Zero Viewer PII on the Proof of Impression pipeline) and operator/advertiser/publisher account data on Panorama Protocol.",
};

export default function PrivacyPage() {
  return (
    <main className="page">
      <section className="hero">
        <p className="eyebrow">Privacy · Unstoppable Code LLC (Wyoming LLC)</p>
        <h1>Privacy Policy</h1>
        <h2>
          Zero raw viewer PII on our Proof of Impression pipeline—plus clear disclosures for advertiser, publisher, and
          operator accounts
        </h2>
        <p className="mt-3 text-xs text-[#a89bc4]">
          Last updated: <time dateTime="2026-12-15">15 December 2026</time> ·{" "}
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
          <a href="https://panoramaprotocol.com">panoramaprotocol.com</a>, our Marketplace and SaaS dashboards, our
          HTTP APIs, and our Proof of Impression delivery pipeline (the &ldquo;<strong>Services</strong>&rdquo;).
        </p>
      </section>

      <section className="copy">
        <h3>1. Ad Viewers: Zero Raw Viewer PII on the Proof Pipeline</h3>
        <ul>
          <li>
            <strong>No Third-Party Cross-Site Tracking Cookies:</strong> Panorama does not deploy third-party
            advertising cookies or build cross-site surveillance dossiers on web viewers.
          </li>
          <li>
            <strong>PII-Free Proof Inputs:</strong> When a publisher site reports a viewable display impression or video
            playback quartile, our pipeline processes placement IDs, campaign IDs, signed <code>decisionToken</code>s,
            timestamps, viewability metrics, and cryptographic hashes. Raw viewer names, emails, or personal profiles
            are <strong>never</strong> placed into RISC Zero journals or written to the Solana blockchain.
          </li>
          <li>
            <strong>Optional First-Party Frequency Key (<code>viewerKey</code>):</strong> A publisher may optionally
            supply a pseudonymous, publisher-scoped first-party <code>viewerKey</code> (max 128 characters) to enforce
            per-viewer frequency caps or rotate tied bids. Publishers are responsible for obtaining any viewer consent
            required by local law before supplying a <code>viewerKey</code>.
          </li>
          <li>
            <strong>Unlinkable Data Union Claims:</strong> Opt-in Data Union cohorts use aggregated signals and
            domain-separated SHA-256 Merkle proofs so members can claim revenue shares to fresh, unlinkable Solana payout
            wallets.
          </li>
        </ul>
      </section>

      <section className="copy">
        <h3>2. Advertisers, Publishers &amp; Portal Operators</h3>
        <p>
          When you sign up for our SaaS portals, connect a wallet to the Marketplace, or submit a pilot inquiry, we
          collect the account and operational data needed to provide those business tools:
        </p>
        <ul>
          <li>
            <strong>Authentication &amp; Wallets:</strong> Operator sign-in via{" "}
            <a href="https://www.privy.io/privacy" rel="noopener noreferrer">
              Privy
            </a>{" "}
            (email, social login, or wallet) and Sign-In With Solana (Ed25519 public keys and single-use nonces).
          </li>
          <li>
            <strong>Business &amp; Pilot Inquiries:</strong> Name, work email, website/domain, role, and message details
            you voluntarily submit through our Pilot Request form (<code>/#pilot</code>) or by email.
          </li>
          <li>
            <strong>Campaign &amp; Publisher Configuration:</strong> Domains, placement settings, uploaded ad creative
            files, payout wallet addresses, auction snapshots, and settlement records.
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
          We use the information above to operate ad auctions, verify Proof of Impression receipts, settle Solana
          payouts, prevent bot/click fraud and abusive ads, respond to pilot/support inquiries, and comply with legal
          obligations. We share data only with infrastructure providers necessary to run the Services (such as Privy,
          Vercel, database/hosting providers, and Solana RPC nodes) or when required by law. We do{" "}
          <strong>not</strong> sell personal information to third-party data brokers.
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
    </main>
  );
}
