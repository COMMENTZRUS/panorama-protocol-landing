import Link from "next/link";

export const metadata = {
  title: "About — Panorama Protocol",
  description:
    "How Panorama works from ad listing to Solana payout: viewability checks, RISC Zero proofs, and shared receipts for creators, publishers, and advertisers.",
};

export default function AboutPage() {
  return (
    <main className="page">
      <section className="hero">
        <p className="eyebrow">How It Works</p>
        <h1>Following One Ad From Listing to Payout</h1>
        <h2>How creators, publishers, and advertisers coordinate on Panorama without trusting a black box</h2>
      </section>

      <section className="copy">
        <p>
          Think of Panorama as a shared workbench for three groups: <strong>creators and publishers</strong> who have
          real attention to sell, <strong>advertisers</strong> who want verified reach, and <strong>viewers</strong> who
          should not have to trade away their privacy just to load a webpage.
        </p>
        <p>
          In normal ad tech, each party stares at a different dashboard and argues when the numbers do not match. On
          Panorama, one correlation ID follows every ad view from the moment a placement loads to the moment a payout is
          recorded on Solana.
        </p>
      </section>

      <section className="copy about-graphic-card">
        <h3>One impression, four stages</h3>
        <svg
          className="about-flow"
          viewBox="0 0 980 190"
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label="Panorama ad flow from buyers and publishers through Market API, RISC Zero verification, and Solana settlement"
        >
          <rect x="20" y="45" width="210" height="100" rx="14" className="about-flow__box" />
          <rect x="265" y="45" width="210" height="100" rx="14" className="about-flow__box" />
          <rect x="510" y="45" width="210" height="100" rx="14" className="about-flow__box" />
          <rect x="755" y="45" width="210" height="100" rx="14" className="about-flow__box" />

          <text x="125" y="83" textAnchor="middle" className="about-flow__title">
            Buyers &amp; Publishers
          </text>
          <text x="125" y="110" textAnchor="middle" className="about-flow__label">
            list slots &amp; fund ads
          </text>

          <text x="370" y="83" textAnchor="middle" className="about-flow__title">
            Market API
          </text>
          <text x="370" y="110" textAnchor="middle" className="about-flow__label">
            serves ad + token
          </text>

          <text x="615" y="83" textAnchor="middle" className="about-flow__title">
            RISC Zero + Verifier
          </text>
          <text x="615" y="110" textAnchor="middle" className="about-flow__label">
            proves real delivery
          </text>

          <text x="860" y="83" textAnchor="middle" className="about-flow__title">
            Solana Settlement
          </text>
          <text x="860" y="110" textAnchor="middle" className="about-flow__label">
            records verified payout
          </text>

          <path d="M232 95 L258 95" className="about-flow__arrow" />
          <path d="M477 95 L503 95" className="about-flow__arrow" />
          <path d="M722 95 L748 95" className="about-flow__arrow" />

          <path d="M250 95 l-10 -6 v12 z" className="about-flow__arrowhead" />
          <path d="M495 95 l-10 -6 v12 z" className="about-flow__arrowhead" />
          <path d="M740 95 l-10 -6 v12 z" className="about-flow__arrowhead" />
        </svg>
      </section>

      <section className="grid">
        <div className="card">
          <h3>What happens, step by step</h3>
          <ul>
            <li>
              <strong>1) A slot is listed and funded:</strong> A publisher or creator lists an ad placement in the
              marketplace, and an advertiser funds a campaign against it.
            </li>
            <li>
              <strong>2) The ad loads with a signed ticket:</strong> When a visitor opens the page,{" "}
              <code>market-api</code> picks an active campaign and returns the creative along with a signed{" "}
              <code>decisionToken</code>.
            </li>
            <li>
              <strong>3) Delivery is checked, not guessed:</strong> Only after the viewer opts into measurement and the
              ad stays genuinely visible (or a video plays past its quartile mark) does the browser send a signed event
              to <code>/ingest/impression</code>.
            </li>
            <li>
              <strong>4) Proof unlocks Solana settlement:</strong> <code>proof-worker</code> proves the delivery checks
              via RISC Zero, <code>verifier-api</code> validates the receipt, and the settlement worker records the
              payout on Solana through the <code>panorama-market</code> Anchor program.
            </li>
          </ul>
        </div>

        <div className="card">
          <h3>What changes for each side</h3>
          <ul>
            <li>
              <span>Advertisers</span>
              <strong>Pay for checked human views, with one correlation ID tracing every event from load to payout.</strong>
            </li>
            <li>
              <span>Creators &amp; publishers</span>
              <strong>Keep more of each ad dollar and track earnings against shared receipts—not monthly black boxes.</strong>
            </li>
            <li>
              <span>Viewers</span>
              <strong>Raw personal identities stay off-chain; proofs only bind hashed, policy-safe delivery facts.</strong>
            </li>
            <li>
              <span>Developers</span>
              <strong>Integrate with plain HTTP endpoints, Sign-In With Solana (SIWS), and drop-in React or iframe embeds.</strong>
            </li>
          </ul>
        </div>
      </section>

      <section className="copy longTerm">
        <h3>Why this beats screenshots and spreadsheets</h3>
        <p>
          Panorama moves ad operations from &quot;send me a screenshot of your analytics tab&quot; to &quot;here is the
          verified receipt and the Solana settlement record.&quot; Because the listing, impression check, proof, and
          payout all share the same IDs and schemas, teams spend less time reconciling discrepancies and more time
          running campaigns.
        </p>
      </section>

      <section className="copy">
        <h3>What RISC Zero actually does (without the math lecture)</h3>
        <p>
          Think of <strong>RISC Zero</strong> like a tamper-proof notary for software. Normally, if a publisher claims
          &quot;10,000 real people saw your banner for at least one second,&quot; the advertiser either takes their word
          for it or demands raw user logs—which creates a privacy nightmare.
        </p>
        <p>
          RISC Zero lets Panorama run the viewability check off-chain and output a compact math receipt proving that the
          exact rules ran on valid inputs and passed. The advertiser gets cryptographic confidence that the views were
          real, while the viewer&apos;s personal details stay out of the receipt and off the blockchain.
        </p>
      </section>

      <section className="copy">
        <h3>See it running</h3>
        <p>
          Want to watch a real display unit fire a viewability-checked impression? Try the{" "}
          <Link href="/demo">live demo</Link>, or check the <Link href="/roadmap">roadmap</Link> for what is live today
          versus what is shipping next.
        </p>
      </section>

      <section className="cta">
        <Link href="/demo">Watch a Live Ad Fire →</Link>
        <Link className="cta__secondary" href="/marketplace">
          Explore Marketplace
        </Link>
        <Link className="cta__secondary" href="/#pilot">
          Run a Pilot
        </Link>
      </section>
    </main>
  );
}
