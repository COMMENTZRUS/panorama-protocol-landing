import { Fragment } from "react";
import Link from "next/link";
import RoadmapGraphic from "@/components/marketing/RoadmapGraphic";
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
    "Live status of Panorama Protocol: what is live today across our 3 self-serve studios, Click Bounties, 4 canonical FTDP v3.6.0 Data Unions, AI campaign agents, RISC Zero 3.1 verification, and Solana payouts — plus what comes next.",
};

function statusBadgeClass(status) {
  switch (status) {
    case "Live Now":
      return "inline-block rounded-full border border-emerald-400/45 bg-emerald-500/20 px-2.5 py-0.5 text-xs font-bold text-emerald-200 whitespace-nowrap";
    case "Implemented":
      return "inline-block rounded-full border border-cyan-400/45 bg-cyan-500/20 px-2.5 py-0.5 text-xs font-bold text-cyan-200 whitespace-nowrap";
    case "In progress":
      return "inline-block rounded-full border border-amber-400/50 bg-amber-500/20 px-2.5 py-0.5 text-xs font-bold text-amber-200 whitespace-nowrap";
    case "Upcoming":
      return "inline-block rounded-full border border-violet-400/45 bg-violet-500/20 px-2.5 py-0.5 text-xs font-bold text-violet-200 whitespace-nowrap";
    default:
      return "inline-block rounded-full border border-pink-400/45 bg-pink-500/20 px-2.5 py-0.5 text-xs font-bold text-pink-200 whitespace-nowrap";
  }
}

export default function RoadmapPage() {
  const allRows = roadmapLedger.flatMap((g) => g.rows);
  const counts = {
    liveNow: allRows.filter((r) => r.status === "Live Now").length,
    implemented: allRows.filter((r) => r.status === "Implemented").length,
    inProgress: allRows.filter((r) => r.status === "In progress").length,
    upcoming: allRows.filter((r) => r.status === "Upcoming").length,
    research: allRows.filter((r) => r.status === "Research").length,
  };

  return (
    <div className="page roadmap">
      <section className="hero">
        <p className="eyebrow">🗺️ Delivery Tracker · ⚡ Live on Solana Mainnet-Beta</p>
        <h1>Panorama Roadmap 🚀</h1>
        <h2>
          A clear, honest look at what is live today across our studios, Click Bounties, Data Unions, and AI agents — and what comes next.
        </h2>
      </section>

      <RoadmapGraphic counts={counts} />

      <section className="copy">
        <p className="docs__prose roadmap__intro">
          Every feature below is tagged with its real maturity level so you can tell the difference between something
          running live on <code>panoramaprotocol.com</code> and Solana Mainnet-Beta today, something built and ready for
          production operator rollout, and longer-term research. Try the live{" "}
          <Link href="/demo">ad + splitter demo</Link>, explore the{" "}
          <Link href="/marketplace">Solana marketplace</Link>, or inspect the{" "}
          <Link href="/marketplace/splits">7-Archetype Split Hub</Link>.
        </p>
      </section>

      <section className="copy">
        <h3>What each status label means</h3>
        <div className="docs__table-scroll">
          <table className="docs__table roadmap__label-table" aria-label="Roadmap status definitions">
            <caption className="sr-only">Roadmap status label definitions</caption>
            <thead>
              <tr>
                <th scope="col">Status</th>
                <th scope="col">Meaning</th>
              </tr>
            </thead>
            <tbody>
              {deliveryLabels.map((row) => (
                <tr key={row.status}>
                  <td>
                    <span className={statusBadgeClass(row.status)}>{row.status}</span>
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
          Grouped by layer of the platform — from publisher ad slots, Click Bounties, and creator tools to AI agents,
          FTDP Data Unions, instant Solana payouts, and future research.
        </p>
        <div className="docs__table-scroll">
          <table className="docs__table roadmap__ledger" aria-label="Panorama delivery ledger">
            <caption className="sr-only">Panorama Protocol delivery ledger grouped by workstream</caption>
            <thead>
              <tr>
                <th scope="col">Status</th>
                <th scope="col">Deliverable</th>
                <th scope="col">What it covers</th>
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
                        <span className={statusBadgeClass(row.status)}>{row.status}</span>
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
        <Link href="/saas/signup">Start Free Studio</Link>
        <Link className="cta__secondary" href="/ftdp">
          FTDP × Panorama Guide
        </Link>
        <Link className="cta__secondary" href="/marketplace">
          Explore Marketplace
        </Link>
        <Link className="cta__secondary" href="/use-cases">
          Use Cases
        </Link>
        <Link className="cta__secondary" href="/docs">
          API &amp; docs
        </Link>
      </section>
    </div>
  );
}
