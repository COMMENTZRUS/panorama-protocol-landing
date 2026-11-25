import Link from "next/link";

export const metadata = {
  title: "Comment Protocol × Panorama — Stars display slot",
  description:
    "What is deployable today for web display vs streaming video, and how to embed the Panorama × Comment Protocol “under the stars” ad reference unit.",
};

export default function CommentProtocolPanoramaPage() {
  return (
    <main className="page">
      <section className="hero">
        <p className="eyebrow">Partner placement</p>
        <h1>Comment Protocol × Panorama</h1>
        <h2>“Under the stars” display slot — what exists today and how to wire it.</h2>
      </section>

      <section className="copy">
        <h3>Is the Panorama ad network “fully built” for display and streaming?</h3>
        <p>
          <strong>Not as a turnkey ad server</strong> comparable to end-to-end managed display + CTV platforms. In
          this repository and the broader Panorama program, you have: marketplace UX, protocol-oriented docs, demo and
          status surfaces, ingestion and auction API sketches, and chain-backed offers when the market stack is deployed.
          <strong> Web display</strong> (browser inventory, signed events, correlation IDs) is farther along as a
          story and in local stack docs than <strong>streaming video pods</strong>, which remain roadmap-style (stick /
          SSAI integrations, separate event contracts).
        </p>
        <p>
          Treat <strong>display web</strong> and <strong>streaming video</strong> as <strong>different inventory
          products</strong>: the 300×250 “under the stars” unit below is display-only. Video ad breaks on CTV need their
          own placement IDs, creatives, and often server-side stitching — not this snippet.
        </p>
        <p>
          Row-level status for this integration vs CTV/SSAI work lives under <strong>Integrations hub</strong> and{" "}
          <strong>UGC &amp; display ad network</strong> on the <Link href="/roadmap">roadmap</Link>.
        </p>
      </section>

      <section className="copy">
        <h3>Can we put a real ad on commentprotocol.com from this repo?</h3>
        <p>
          <strong>No —</strong> Panorama cannot modify or deploy to <code>commentprotocol.com</code> from this
          codebase. Their team (or your fork of their front-end) must paste an embed, iframe, or React slot where you
          want the unit <em>below the stars</em> content. What we <strong>can</strong> ship here is:
        </p>
        <ul>
          <li>
            A <strong>static reference embed</strong> at{" "}
            <a href="/embed/commentprotocol-stars-panorama.html" target="_blank" rel="noopener noreferrer">
              <code>/embed/commentprotocol-stars-panorama.html</code>
            </a>{" "}
            (open raw HTML for copy or iframe <code>src</code>).
          </li>
          <li>
            A <strong>marketplace catalog row</strong> so buyers can jump to{" "}
            <a href="/marketplace?placement=catalog-commentprotocol-stars-hero-display-300x250">Panorama marketplace</a>{" "}
            and reserve the placement (see in-grid “Buy on Panorama” on that listing).
          </li>
        </ul>
      </section>

      <section className="copy">
        <h3>Live preview (same idea as the embed)</h3>
        <p className="docs__prose mb-3">
          Starfield strip + 300×250 card. Production creative would replace the placeholder body.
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
                300×250 · Reference unit for Comment Protocol stars region
              </span>
              <a
                className="mt-4 inline-block rounded-lg bg-violet-300 px-4 py-2 text-sm font-bold text-[#1a0a3a] no-underline hover:bg-violet-200"
                href="/marketplace?placement=catalog-commentprotocol-stars-hero-display-300x250"
              >
                Buy on Panorama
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
        <h3>Embed snippet (iframe)</h3>
        <p className="docs__prose">
          Point <code>src</code> at your deployed Panorama origin so Comment Protocol always loads the latest static
          HTML.
        </p>
        <pre className="docs__flow" style={{ fontSize: "0.78rem" }}>{`<iframe
  title="Panorama display — Comment Protocol stars"
  src="https://panoramaprotocol.com/embed/commentprotocol-stars-panorama.html"
  width="300"
  height="420"
  style="border:0;border-radius:12px;max-width:100%;"
  loading="lazy"
></iframe>`}</pre>
      </section>

      <section className="cta">
        <a href="/marketplace?placement=catalog-commentprotocol-stars-hero-display-300x250">Open marketplace listing</a>
        <a className="cta__secondary" href="/ad-network">
          UGC ad network overview
        </a>
        <Link className="cta__secondary" href="/roadmap">
          Roadmap
        </Link>
      </section>
    </main>
  );
}
