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
    "Authoritative delivery ledger: public site, UGC ad network, integrations, marketplace, SaaS, identity, ingestion, proof and settlement, optimization, trust, and zkRTB research — with near-, mid-, and long-term horizons.",
};

export default function RoadmapPage() {
  return (
    <main className="page roadmap">
      <section className="hero">
        <p className="eyebrow">Delivery status</p>
        <h1>Panorama roadmap</h1>
        <h2>Granular view of what is live, in flight, queued, and exploratory — including the UGC ad network track.</h2>
      </section>

      <section className="copy">
        <p className="docs__prose roadmap__intro">
          This page is the <strong>authoritative roadmap surface</strong> for the Panorama Protocol public program.
          Product pages explain the &quot;why&quot;; here we track discrete deliverables, how we label maturity, and what
          sits on the horizon. For the live display and video surfaces, see{" "}
          <Link href="/demo">Demo</Link> and <Link href="/ad-network">UGC Ad Network</Link>. For HTTP and repository
          context, see the <Link href="/docs">API</Link> page (which includes a shorter roadmap summary that always
          defers here).
        </p>
      </section>

      <section className="copy">
        <h3>How this differs from /docs</h3>
        <p className="docs__prose">
          The <Link href="/docs#roadmap">API page roadmap section</Link> stays high-level for developers scanning
          endpoints and repos. This ledger is the detailed source: every row is a checkable deliverable with status and
          evidence notes. When the two diverge, treat this page as current.
        </p>
      </section>

      <section className="copy">
        <h3>How we label delivery</h3>
        <p className="docs__prose">
          Every row in the ledger below uses one of these statuses. They are intentionally finer than a simple
          &quot;done / not done&quot; so readers can tell production exposure from local-only or research work.
        </p>
        <div className="docs__table-scroll">
          <table className="docs__table roadmap__label-table" aria-label="Roadmap status definitions">
            <thead>
              <tr>
                <th>Status</th>
                <th>What it means</th>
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
        <h3>Master delivery ledger</h3>
        <p className="docs__prose">
          Rows are grouped by <strong>workstream</strong>. Within a group, order is roughly closest to user-visible
          impact first, then deeper systems— not a strict priority ranking across groups.
        </p>
        <div className="docs__table-scroll">
          <table className="docs__table roadmap__ledger" aria-label="Panorama granular roadmap ledger">
            <thead>
              <tr>
                <th>Status</th>
                <th>Deliverable</th>
                <th>Detail &amp; evidence</th>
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
        <h3>Risks &amp; dependencies</h3>
        <ul className="docs__list">
          {risksAndDependencies.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      </section>

      <section className="cta">
        <Link href="/demo">Live demo</Link>
        <Link className="cta__secondary" href="/ad-network">
          UGC Ad Network
        </Link>
        <Link className="cta__secondary" href="/docs">
          API &amp; developer context
        </Link>
        <Link className="cta__secondary" href="/">
          Back to home
        </Link>
      </section>
    </main>
  );
}
