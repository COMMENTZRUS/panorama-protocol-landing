import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Cpu,
  Eye,
  Globe,
  Lock,
  ShieldCheck,
  Sparkles,
  Split,
  Terminal,
} from "lucide-react";

export const metadata = {
  title: "About Panorama Protocol — Verifiable Advertising on Solana",
  description:
    "Our mission, core values, RISC Zero Proof-of-Impression architecture, and live Solana Mainnet ecosystem operated by Unstoppable Code LLC.",
};

const CORE_VALUES = [
  {
    icon: Eye,
    accent: "#34d399",
    title: "🛡️ Verify Before Payout",
    body: "Advertisers shouldn't pay for hidden iframes, instant-fire pixels, or bot farms. Every impression is viewability-gated and backed by RISC Zero Proof-of-Impression before settlement.",
  },
  {
    icon: Lock,
    accent: "#a78bfa",
    title: "🔒 Zero PII On-Chain",
    body: "Better measurement should never mean worse privacy. No third-party tracking cookies, no raw viewer emails or profiles in zkVM journals, and zero personal data written to Solana.",
  },
  {
    icon: Split,
    accent: "#60a5fa",
    title: "⚡ Direct, Programmable Settlement",
    body: "Publishers, UGC creators, communities, and opt-in Data Unions keep 95–97% of ad spend with sub-second Solana finality and O(1) constant-compute split vaults.",
  },
  {
    icon: Globe,
    accent: "#fbbf24",
    title: "🌍 100% Permissionless & Open",
    body: "No sales gatekeepers or opaque spreadsheets. Anyone can create custom ad spaces, bid on live inventory, verify receipts, or connect autonomous AI agents via OpenAPI 3.",
  },
];

const LIFECYCLE_STAGES = [
  {
    step: "01",
    title: "📐 Listing & Auction",
    body: "A publisher creates a custom-dimension ad space with a minimum floor CPM and display frame style. Advertisers bid directly against live slots via dashboard or SIWS API.",
  },
  {
    step: "02",
    title: "🎫 Signed Decision Ticket",
    body: "When a visitor loads the page, market-api selects the winning campaign and returns the creative, live slot config, and a single-use HMAC-signed decisionToken.",
  },
  {
    step: "03",
    title: "🛡️ Viewability & zkVM Proof",
    body: "Only after the ad stays >=45% visible for 750ms (or video plays past its quartile mark) does the browser redeem the token. RISC Zero proves the delivery rules honestly without exposing viewer PII.",
  },
  {
    step: "04",
    title: "💸 Solana O(1) Settlement",
    body: "Verified receipts unlock transparent settlement through panorama-market and panorama-splitter on Solana Mainnet-Beta — routing SOL or USDC directly to publishers, creators, and Data Unions.",
  },
];

export default function AboutPage() {
  return (
    <div style={{ paddingTop: 56 }}>
      <div className="v2-container" style={{ display: "grid", gap: 60 }}>
        {/* HERO */}
        <section style={{ maxWidth: 840, display: "grid", gap: 18 }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <span className="v2-pill v2-pill--emerald">
              <span className="v2-live-dot" /> 🌟 About Panorama Protocol
            </span>
            <span className="v2-pill">🏢 Operated by Unstoppable Code LLC · Wyoming</span>
          </div>

          <h1 className="v2-display" style={{ fontSize: "clamp(2.2rem, 4.5vw, 3.8rem)" }}>
            Rebuilding the Open Web&apos;s Ad Economy{" "}
            <span className="v2-gradient-text">Without Black Boxes or Creepy Surveillance.</span>
          </h1>

          <p style={{ margin: 0, fontSize: 17, lineHeight: 1.65, color: "var(--v2-text-muted)" }}>
            Online advertising runs on &ldquo;trust me&rdquo; spreadsheets where middlemen take 30%–50%, bots drain
            campaign budgets, publishers wait 90 days to get paid, and viewers are tracked across the internet. Panorama
            replaces that broken stack with shared cryptographic receipts and direct Solana settlement.
          </p>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, paddingTop: 4 }}>
            <Link href="/saas/signup" className="v2-btn-primary">
              Start Today
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link href="/demo" className="v2-btn-secondary">
              Watch a Live Ad Fire
              <ArrowUpRight className="w-4 h-4 text-emerald-300" />
            </Link>
            <Link href="/docs" className="v2-btn-secondary">
              <Terminal className="w-4 h-4 text-violet-300" />
              Developer Docs
            </Link>
          </div>
        </section>

        {/* THE "WHY" OF PANORAMA IN PLAIN ENGLISH FOR CREATORS */}
        <section
          className="v2-card"
          style={{
            padding: 28,
            display: "grid",
            gap: 18,
            borderColor: "rgba(192, 132, 252, 0.34)",
            background: "linear-gradient(135deg, rgba(139, 92, 246, 0.12), rgba(16, 185, 129, 0.06))",
          }}
        >
          <div style={{ maxWidth: 760, display: "grid", gap: 10 }}>
            <div className="v2-eyebrow" style={{ color: "#c084fc" }}>💡 Why We Built Panorama (In Plain English)</div>
            <h2 style={{ fontSize: "clamp(1.5rem, 2.8vw, 2.15rem)", fontWeight: 800, margin: 0 }}>
              Because Creators Do the Work — Yet Middlemen Take Half the Paycheck
            </h2>
            <p style={{ margin: 0, fontSize: 15.5, lineHeight: 1.68, color: "var(--v2-text-muted)" }}>
              If you make videos, write articles, run a podcast, or build an online community, you already know how
              unfair today&apos;s ad system feels. Brands spend billions to reach your audience, but by the time that
              money passes through Big Tech platforms, ad exchanges, and talent agencies,{" "}
              <strong style={{ color: "#ffffff" }}>up to half of it vanishes before it reaches you</strong>. Worse, a
              black-box algorithm can cut your payouts or demonetize you without warning — and if you shoot a viral ad
              for a brand, you usually only get paid one flat fee while the brand keeps all the upside.
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 14 }}>
            {[
              {
                title: "💰 Keep 95–97% of Ad Revenue",
                body: "No bloated ad-tech middlemen or 30% agency cuts. Brands pay straight into open payout vaults that send almost every dollar to creators and publishers.",
              },
              {
                title: "🔁 Paid Upfront + Ongoing Royalties",
                body: "Earn an upfront bounty when a brand approves your video, then keep earning automatically every time real viewers watch it.",
              },
              {
                title: "🤝 Built for Co-Creators & Clippers",
                body: "Worked with an editor, co-host, or community clipper? Split revenue automatically the moment money arrives — no manual invoicing.",
              },
              {
                title: "✉️ Zero Crypto Headaches",
                body: "You don't need to know anything about blockchains or seed phrases. Sign in with your email and Panorama sets up your payout account automatically.",
              },
            ].map((item) => (
              <div
                key={item.title}
                style={{
                  padding: 18,
                  borderRadius: 12,
                  background: "rgba(11, 5, 34, 0.55)",
                  border: "1px solid rgba(167, 139, 250, 0.2)",
                  display: "grid",
                  gap: 6,
                  alignContent: "start",
                }}
              >
                <div style={{ fontSize: 15, fontWeight: 800, color: "#ffffff" }}>{item.title}</div>
                <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.58, color: "var(--v2-text-muted)" }}>
                  {item.body}
                </p>
              </div>
            ))}
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            <Link href="/for-creators" className="v2-btn-primary">
              🎬 Read the Creator Breakdown
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link href="/saas/signup" className="v2-btn-secondary">
              ✉️ Create a Free Creator Account
            </Link>
          </div>
        </section>

        {/* CORE VALUES */}
        <section style={{ display: "grid", gap: 22 }}>
          <div style={{ maxWidth: 680 }}>
            <div className="v2-eyebrow">Our Principles</div>
            <h2 style={{ fontSize: "clamp(1.65rem, 3vw, 2.35rem)", fontWeight: 800, marginTop: 6 }}>
              Four Non-Negotiable Values Behind Every Line of Code
            </h2>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 16 }}>
            {CORE_VALUES.map((v) => {
              const Icon = v.icon;
              return (
                <div key={v.title} className="v2-card v2-card--interactive" style={{ padding: 24, display: "grid", gap: 12, alignContent: "start" }}>
                  <div
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: 11,
                      display: "grid",
                      placeItems: "center",
                      background: "rgba(139,92,246,0.16)",
                      border: `1px solid ${v.accent}55`,
                      color: v.accent,
                    }}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 style={{ fontSize: 18.5, fontWeight: 800, color: "#ffffff" }}>{v.title}</h3>
                  <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: "var(--v2-text-muted)" }}>{v.body}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* HOW ONE IMPRESSION TRAVELS */}
        <section style={{ display: "grid", gap: 22 }}>
          <div style={{ maxWidth: 720 }}>
            <div className="v2-eyebrow" style={{ color: "#6ee7b7" }}>How It Works</div>
            <h2 style={{ fontSize: "clamp(1.65rem, 3vw, 2.35rem)", fontWeight: 800, marginTop: 6 }}>
              Following One Ad From Listing to Solana Payout
            </h2>
            <p style={{ margin: "8px 0 0", fontSize: 15, lineHeight: 1.6, color: "var(--v2-text-muted)" }}>
              Instead of each side staring at conflicting dashboards, one correlation ID follows every impression from
              decision to zkVM receipt to Solana settlement.
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 14 }}>
            {LIFECYCLE_STAGES.map((st) => (
              <div key={st.step} className="v2-card" style={{ padding: 22, display: "grid", gap: 8, alignContent: "start" }}>
                <span className="v2-mono" style={{ fontSize: 12, fontWeight: 700, color: "#a78bfa" }}>STAGE {st.step}</span>
                <h3 style={{ fontSize: 17, fontWeight: 800, color: "#ffffff" }}>{st.title}</h3>
                <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6, color: "var(--v2-text-muted)" }}>{st.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* RISC ZERO EXPLAINER IN PLAIN ENGLISH */}
        <section className="v2-card" style={{ padding: 28, display: "grid", gap: 14 }}>
          <div className="v2-eyebrow" style={{ color: "#a78bfa" }}>Plain-English Cryptography</div>
          <h2 style={{ fontSize: 22, fontWeight: 800 }}>What RISC Zero Actually Does (Without the Math Lecture)</h2>
          <p style={{ margin: 0, fontSize: 15, lineHeight: 1.68, color: "var(--v2-text-muted)" }}>
            Think of <strong style={{ color: "#ffffff" }}>RISC Zero</strong> like a tamper-proof notary for software.
            Normally, if a publisher claims &ldquo;10,000 real people saw your banner for at least one second,&rdquo;
            the advertiser either takes their word for it or demands invasive user tracking logs — creating a massive
            privacy problem.
          </p>
          <p style={{ margin: 0, fontSize: 15, lineHeight: 1.68, color: "var(--v2-text-muted)" }}>
            RISC Zero lets Panorama run the viewability check off-chain and output a compact mathematical receipt
            proving that the exact rules (<code className="v2-mono" style={{ color: "#6ee7b7" }}>VIEWABILITY_V1</code>{" "}
            and <code className="v2-mono" style={{ color: "#a78bfa" }}>PLAYBACK_QUARTILES_V1</code>) ran on valid
            inputs and passed. Advertisers get cryptographic proof that views were real, while viewers&apos; personal
            details stay completely out of the receipt and off the blockchain.
          </p>
        </section>

        {/* BUILT FOR EACH AUDIENCE */}
        <section style={{ display: "grid", gap: 18 }}>
          <div className="v2-eyebrow" style={{ color: "#fbbf24" }}>Explore By Role</div>
          <h2 style={{ fontSize: "clamp(1.6rem, 2.8vw, 2.2rem)", fontWeight: 800 }}>
            Dedicated Studios &amp; Primitives for Every Participant
          </h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 14 }}>
            {[
              { label: "📰 For Publishers", href: "/for-publishers", desc: "1-line embeds, custom W×H dimensions, film-reel styles & live pause/floor controls.", accent: "#34d399" },
              { label: "📣 For Advertisers", href: "/for-advertisers", desc: "Verified impressions, live CTR analytics & direct UGC Creator Request-for-Video briefs.", accent: "#60a5fa" },
              { label: "🎬 For UGC Creators", href: "/for-creators", desc: "Paid brand video briefs, instant approval bounties & ongoing Solana revenue splits.", accent: "#c084fc" },
              { label: "🔐 For Data Unions", href: "/for-data-unions", desc: "Zero-PII opt-in cohorts, Sybil-capped weighting & unlinkable Merkle epoch claims.", accent: "#fbbf24" },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="v2-card v2-card--interactive"
                style={{ padding: 20, textDecoration: "none", display: "grid", gap: 8, alignContent: "space-between" }}
              >
                <div style={{ display: "grid", gap: 6 }}>
                  <div style={{ fontSize: 16.5, fontWeight: 800, color: item.accent }}>{item.label}</div>
                  <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55, color: "var(--v2-text-muted)" }}>{item.desc}</p>
                </div>
                <span style={{ fontSize: 13, fontWeight: 700, color: "#ffffff", display: "inline-flex", alignItems: "center", gap: 4, paddingTop: 4 }}>
                  Explore <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* GOVERNANCE, SECURITY & OPERATOR DISCLOSURE */}
        <section
          className="v2-card"
          style={{
            padding: "28px 28px",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 20,
            borderColor: "rgba(167, 139, 250, 0.3)",
          }}
        >
          <div style={{ maxWidth: 660, display: "grid", gap: 8 }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              <span className="v2-pill v2-pill--emerald">
                <ShieldCheck className="w-3.5 h-3.5" /> Post-Audit Verified (Dec 2026)
              </span>
              <span className="v2-pill">
                <Cpu className="w-3.5 h-3.5" /> Solana Mainnet-Beta
              </span>
            </div>
            <h3 style={{ fontSize: 20, fontWeight: 800 }}>Operated by Unstoppable Code LLC</h3>
            <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6, color: "var(--v2-text-muted)" }}>
              Panorama Protocol&apos;s web portals, self-serve APIs, and Proof-of-Impression services are operated by{" "}
              <strong style={{ color: "#ffffff" }}>Unstoppable Code LLC</strong> (Wyoming LLC). Review our{" "}
              <Link href="/terms" style={{ color: "#a78bfa" }}>Terms of Service &amp; Advertising Policy</Link> and{" "}
              <Link href="/privacy" style={{ color: "#a78bfa" }}>Privacy Policy</Link>, or inspect our live programs on{" "}
              <Link href="/docs#contracts" style={{ color: "#6ee7b7" }}>Solana Mainnet</Link>.
            </p>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            <Link href="/#pilot" className="v2-btn-secondary">
              Run a Pilot
            </Link>
            <Link href="/saas/signup" className="v2-btn-emerald">
              <Sparkles className="w-4 h-4" />
              Start Today
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
