import { Fragment } from "react";
import Link from "next/link";
import {
  deliveryLabels,
  horizonLater,
  horizonMid,
  horizonNear,
  risksAndDependencies,
  roadmapLedger,
} from "./roadmapData";

export const metadata = {
  title: "Roadmap — Panorama Protocol",
  description:
    "Live status of Panorama Protocol on Solana: what is shipped today, what is in progress, and what comes next across ad serving, RISC Zero proofs, Data Unions, and settlement.",
};

export default function RoadmapPage() {
  return (
    <main className="page roadmap">
      <section className="hero">
        <p className="eyebrow">Delivery Tracker</p>
        <h1>Panorama Roadmap</h1>
        <h2>An honest, item-by-item look at what is live today, what is built on devnet, and what comes next.</h2>
      </section>

      <section className="copy">
        <p className="docs__prose roadmap__intro">
          Every feature below is tagged with its real maturity level so you can tell the difference between something
          running in production today, something working on Solana devnet and local stacks, and early research. To test
          the live ad units yourself, visit <Link href="/demo">the demo</Link> or{" "}
          <Link href="/ad-network">the ad network sandbox</Link>. For endpoints and architecture, see{" "}
          <Link href="/docs">API &amp; docs</Link>.
        </p>
      </section>

      <section className="copy">
        <h3>What each status label means</h3>
        <div className="docs__table-scroll">
          <table className="docs__table roadmap__label-table" aria-label="Roadmap status definitions">
            <thead>
              <tr>
                <th>Status</th>
                <th>Meaning</th>
              </tr>
            </thead>
            <tbody>
              {deliveryLabels.map((row) => (
                <tr key={row.status}>
                  <td>
                    <strong>{row.status}</strong>
                  </td>
                  <td>{row.meaning}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="copy">
        <h3>Delivery ledger by workstream</h3>
        <p className="docs__prose">
          Grouped by layer of the stack, starting with publisher-facing surfaces and moving down into Solana settlement,
          proof verification, and zkRTB research.
        </p>
        <div className="docs__table-scroll">
          <table className="docs__table roadmap__ledger" aria-label="Panorama delivery ledger">
            <thead>
              <tr>
                <th>Status</th>
                <th>Deliverable</th>
                <th>What it covers</th>
              </tr>
            </thead>
            <tbody>
              {roadmapLedger.map((group) => (
                <Fragment key={group.id}>
                  <tr className="roadmap__ledger-group">
                    <td colSpan={3}>
                      <strong className="roadmap__ledger-title">{group.title}</strong>
                      <p className="roadmap__ledger-blurb">{group.blurb}</p>
                    </td>
                  </tr>
                  {group.rows.map((row, idx) => (
                    <tr key={`${group.id}-${idx}-${row.deliverable}`}>
                      <td className="roadmap__ledger-status">
                        <strong>{row.status}</strong>
                      </td>
                      <td>{row.deliverable}</td>
                      <td>{row.detail}</td>
                    </tr>
                  ))}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="copy">
        <h3>{horizonNear.title}</h3>
        <p className="docs__prose">{horizonNear.intro}</p>
        <ul className="docs__list">
          {horizonNear.bullets.map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ul>
      </section>

      <section className="copy">
        <h3>{horizonMid.title}</h3>
        <p className="docs__prose">{horizonMid.intro}</p>
        <ul className="docs__list">
          {horizonMid.bullets.map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ul>
      </section>

      <section className="copy">
        <h3>{horizonLater.title}</h3>
        <p className="docs__prose">{horizonLater.intro}</p>
        <ul className="docs__list">
          {horizonLater.bullets.map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ul>
      </section>

      <section className="copy">
        <h3>Open risks &amp; dependencies</h3>
        <ul className="docs__list">
          {risksAndDependencies.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      </section>

      <section className="cta">
        <Link href="/demo">Try the live demo</Link>
        <Link className="cta__secondary" href="/ad-network">
          Ad network sandbox
        </Link>
        <Link className="cta__secondary" href="/docs">
          API &amp; docs
        </Link>
        <Link className="cta__secondary" href="/">
          Back to home
        </Link>
      </section>
    </main>
  );
}
