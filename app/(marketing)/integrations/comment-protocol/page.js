import Link from "next/link";

export const metadata = {
  title: "Comment Protocol × Panorama — Integration Guide",
  description:
    "Publisher integration guide for the 300×250 Comment Protocol 'Under the Stars' display slot on Panorama: live preview, iframe embed, and marketplace booking.",
};

export default function CommentProtocolPanoramaPage() {
  return (
    <main className="page">
      <section className="hero">
        <p className="eyebrow">Publisher Integration Guide</p>
        <h1>Comment Protocol × Panorama</h1>
        <h2>Wiring the 300×250 &quot;Under the Stars&quot; display slot into Comment Protocol</h2>
      </section>

      <section className="copy">
        <h3>Slot scope: Web display (300×250)</h3>
        <p>
          This integration places a standard <strong>300×250 banner ad</strong> directly beneath the Comment Protocol
          starfield header. It uses Panorama&apos;s live display system: <code>GET /v1/display/ads</code> picks the
          winning ad and attaches a signed ticket (<code>decisionToken</code>), and <code>/ingest/impression</code>{" "}
          records the view once a real human actually sees it on screen.
        </p>
        <p>
          <strong>Note on streaming video:</strong> Web display banners and Connected TV (CTV) / server-side stitched
          video pods are separate inventory products. Video ad breaks require their own placement IDs and quartile
          manifests (<code>PLAYBACK_QUARTILES_V1</code>) rather than this 300×250 display snippet.
        </p>
      </section>

      <section className="copy">
        <h3>Permissionless Solana Mainnet-Beta Comment Registry</h3>
        <p className="docs__prose">
          <strong>No approval is needed to comment on-chain.</strong> The live Mainnet-Beta{" "}
          <code>comment-protocol</code> program has an open public <code>AppRegistry</code> already provisioned so any
          Solana wallet can immediately call <code>create_user_profile</code>, <code>post_comment_direct</code>,{" "}
          <code>vote_comment</code>, and <code>delete_comment</code>:
        </p>
        <ul>
          <li>
            <strong>Program ID:</strong> <code>3ft8KQ6hA98SdfH3j8RDVpfpFCHpzoZn4zsVRUzVaPdY</code>
          </li>
          <li>
            <strong>Mainnet Config PDA (<code>commentzrus-mainnet</code>):</strong>{" "}
            <code>FJ1YaWtKidE3Y7JTmMkyaYVnSrZUP13B6LKPBN7gdG4R</code>
          </li>
          <li>
            <strong>Public Open AppRegistry (<code>panorama-public</code>):</strong>{" "}
            <code>DQQSVhyd1B12Via1UKnyYe2HDa1EkVehBTZDMLzJCvcg</code>
          </li>
          <li>
            <strong>TopNews AppRegistry (<code>topnews</code>):</strong>{" "}
            <code>6jB5PZknyVmU3rAjJDQSvEtxo5hcPoVBRYcFkwdDxnEW</code>
          </li>
        </ul>
      </section>

      <section className="copy">
        <h3>Three steps to go live</h3>
        <ul>
          <li>
            <strong>1) Reference the placement ID:</strong> The slot is registered in the Panorama catalog as{" "}
            <code>catalog-commentprotocol-stars-hero-display-300x250</code>. Advertisers can reserve it directly on the{" "}
            <Link href="/marketplace?placement=catalog-commentprotocol-stars-hero-display-300x250">
              Panorama marketplace
            </Link>
            .
          </li>
          <li>
            <strong>2) Drop the embed into Comment Protocol:</strong> Paste the 1-line snippet from{" "}
            <Link href="/saas/publisher">Publisher Studio</Link> (which also includes optional, zero-PII FTDP Data
            Union signals — no second script needed), or mount the hosted iframe snippet below /{" "}
            <a href="/embed/commentprotocol-stars-panorama.html" target="_blank" rel="noopener noreferrer">
              <code>/embed/commentprotocol-stars-panorama.html</code>
            </a>{" "}
            beneath the stars region.
          </li>
          <li>
            <strong>3) Verify live delivery:</strong> Point the embed at your production <code>market-api</code> origin.
            Once traffic hits the slot, verified impressions and clicks automatically roll into the shared analytics
            board on <Link href="/demo">/demo</Link>.
          </li>
        </ul>
      </section>

      <section className="copy">
        <h3>Slot preview</h3>
        <p className="docs__prose mb-3">
          How the 300×250 display card sits beneath the starfield. Active advertiser creatives replace the default
          booking card automatically once a campaign is live.
        </p>
        <div
          className="rounded-2xl border border-[rgba(241,230,210,0.22)] overflow-hidden"
          style={{
            background: "radial-gradient(circle at 50% 0%, #2a1f52 0%, #0f0828 55%, #050210 100%)",
          }}
        >
          <div className="relative h-28 overflow-hidden" aria-hidden="true">
            {[8, 22, 38, 55, 72, 88, 14, 64].map((left, i) => (
              <span
                key={i}
                className="absolute rounded-full bg-white/80 w-0.5 h-0.5"
                style={{
                  left: `${left}%`,
                  top: `${20 + (i % 3) * 18}%`,
                  animation: `pulse-star 3.5s ease-in-out ${i * 0.15}s infinite`,
                }}
              />
            ))}
          </div>
          <div className="flex flex-col items-center gap-3 px-3 pb-5 pt-2">
            <div
              className="flex w-full max-w-[300px] h-[250px] flex-col items-center justify-center rounded-xl border border-[rgba(241,230,210,0.28)] p-4 text-center"
              style={{
                background: "linear-gradient(165deg, rgba(40,20,90,0.95), rgba(12,6,40,0.98))",
              }}
            >
              <strong className="text-sm tracking-wide text-[#f3ebdd]">Panorama display slot</strong>
              <span className="mt-2 text-xs text-[#dccfb5] leading-snug">
                300×250 · Comment Protocol &quot;Under the Stars&quot; placement
              </span>
              <a
                className="mt-4 inline-block rounded-lg bg-violet-300 px-4 py-2 text-sm font-bold text-[#1a0a3a] no-underline hover:bg-violet-200"
                href="/marketplace?placement=catalog-commentprotocol-stars-hero-display-300x250"
              >
                Book this placement
              </a>
            </div>
          </div>
        </div>
        <style>{`
          @keyframes pulse-star {
            0%, 100% { opacity: 0.35; }
            50% { opacity: 1; }
          }
        `}</style>
      </section>

      <section className="copy">
        <h3>Comment Thread Revenue Pools (Comment-to-Earn without spam)</h3>
        <p className="docs__prose">
          Instead of treating comment sections as a moderation cost center, any Comment Protocol placement can route its
          verified Panorama ad settlement straight into a{" "}
          <strong>
            <Link href="/marketplace/splits">Comment Thread SplitPool</Link>
          </strong>{" "}
          on Solana (<code>pool_kind = 3</code>):
        </p>
        <ul>
          <li>
            <strong>50% Host Website:</strong> Rewards the publisher hosting the page and ad slot (e.g., TopNews).
          </li>
          <li>
            <strong>26.5% Original Author:</strong> Pays the writer or creator who sparked the discussion.
          </li>
          <li>
            <strong>20% Top-Upvoted Verified Commenters:</strong> Paid out through weekly verified claim lists — bots
            and low-signal replies below the minimum upvote threshold (<code>minUpvotes</code>) earn $0, and per-person
            caps stop upvote brigading.
          </li>
          <li>
            <strong>3.5% Protocol Fee:</strong> Standard Panorama fee supporting open verification and proving
            infrastructure.
          </li>
        </ul>
      </section>

      <section className="copy">
        <h3>Iframe embed snippet</h3>
        <p className="docs__prose">
          <strong>Production live delivery:</strong> Use the 1-line <code>panorama-display-loader.js</code> snippet from{" "}
          <Link href="/saas/publisher">Publisher Studio</Link> for live auctions, Proof of Impression verification, and
          optional FTDP Data Union signals. The iframe below hosts{" "}
          <code>/embed/commentprotocol-stars-panorama.html</code>, which is a <strong>static visual placeholder</strong>{" "}
          (no JS ad loader).
        </p>
        <pre className="docs__flow" style={{ fontSize: "0.78rem" }}>{`<iframe
  title="Panorama display — Comment Protocol stars"
  src="https://panoramaprotocol.com/embed/commentprotocol-stars-panorama.html"
  width="300"
  height="420"
  sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
  style="border:0;border-radius:12px;max-width:100%;"
  loading="lazy"
></iframe>`}</pre>
      </section>

      <section className="cta">
        <a href="/marketplace?placement=catalog-commentprotocol-stars-hero-display-300x250">Open marketplace listing</a>
        <Link className="cta__secondary" href="/demo">
          Live analytics board
        </Link>
        <Link className="cta__secondary" href="/roadmap">
          Roadmap
        </Link>
      </section>
    </main>
  );
}
