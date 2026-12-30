"use client";

import Link from "next/link";
import { downloadCsv, rowsToCsv } from "@/lib/csvExport";
import type { AttributionRecord, DisputeRecord, OpsSloPayload, ReconciliationRun } from "@/lib/marketAnalytics";

type Props = {
  apiBase: string;
  slo: OpsSloPayload | null;
  attribution: AttributionRecord[];
  reconciliation: ReconciliationRun[];
  disputes: DisputeRecord[];
};

export function PipelineTab({ apiBase, slo, attribution, reconciliation, disputes }: Props) {
  const lagBad = slo && slo.kpis.avgProofLagSec > slo.targets.avgProofLagSecLt;
  const settleBad = slo && slo.kpis.pendingSettlementIntents > slo.targets.pendingSettlementIntentsLt;

  const exportAttribution = () => {
    const rows: unknown[][] = [
      ["id", "proofEventId", "campaignId", "correlationId", "conversionType", "value", "createdAt"],
      ...attribution.map((a) => [
        a.id,
        a.proofEventId,
        a.campaignId,
        a.correlationId ?? "",
        a.conversionType,
        a.value,
        a.createdAt ?? "",
      ]),
    ];
    downloadCsv("panorama-attribution.csv", rowsToCsv(rows));
  };

  const exportRecon = () => {
    const rows: unknown[][] = [["startedAt", "trigger", "summaryJson"], ...reconciliation.map((r) => [r.startedAt ?? "", r.trigger ?? "", JSON.stringify(r.summary ?? {})])];
    downloadCsv("panorama-reconciliation-runs.csv", rowsToCsv(rows));
  };

  return (
    <div className="space-y-8">
      <section>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <h2 className="text-lg font-medium text-slate-200">SLO &amp; backlog</h2>
          <Link href="/marketplace/protocol-status" className="text-xs text-sky-400 hover:underline">
            Open protocol status
          </Link>
        </div>
        {slo ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div
              className={`rounded border p-3 ${
                lagBad ? "border-amber-500/50 bg-amber-950/25" : "border-violet-400/25 bg-violet-950/25"
              }`}
            >
              <div className="text-slate-400 text-xs">Avg proof lag</div>
              <div className="text-xl font-semibold text-slate-100">{slo.kpis.avgProofLagSec}s</div>
              <div className="text-[10px] text-slate-400">Target under {slo.targets.avgProofLagSecLt}s</div>
              {lagBad ? <div className="text-amber-200 text-xs mt-1">Above target — investigate proof worker / verifier.</div> : null}
            </div>
            <div
              className={`rounded border p-3 ${
                settleBad ? "border-amber-500/50 bg-amber-950/25" : "border-violet-400/25 bg-violet-950/25"
              }`}
            >
              <div className="text-slate-400 text-xs">Pending settlement intents</div>
              <div className="text-xl font-semibold text-slate-100">{slo.kpis.pendingSettlementIntents}</div>
              <div className="text-[10px] text-slate-400">Target under {slo.targets.pendingSettlementIntentsLt}</div>
              {settleBad ? (
                <div className="text-amber-200 text-xs mt-1">Queue high — check settlement service and reconciliation.</div>
              ) : null}
            </div>
            <div className="rounded border border-violet-400/25 bg-violet-950/25 p-3">
              <div className="text-slate-400 text-xs">Proofs pending (global)</div>
              <div className="text-xl font-semibold text-slate-100">{slo.kpis.proofsPending}</div>
            </div>
            <div className="rounded border border-violet-400/25 bg-violet-950/25 p-3">
              <div className="text-slate-400 text-xs">Proofs verified (global)</div>
              <div className="text-xl font-semibold text-slate-100">{slo.kpis.proofsVerified}</div>
            </div>
          </div>
        ) : (
          <p className="text-slate-400 text-sm">No SLO payload.</p>
        )}
      </section>

      <section>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <h2 className="text-lg font-medium text-slate-200">Attribution records</h2>
          <button
            type="button"
            onClick={exportAttribution}
            className="text-xs px-2 py-1 rounded bg-slate-700 text-slate-200 hover:bg-slate-600"
          >
            Export CSV
          </button>
        </div>
        <div className="overflow-x-auto rounded border border-violet-400/25 bg-violet-950/20 text-sm">
          <table className="min-w-full text-left text-slate-200">
            <caption className="sr-only">Verified attribution records and lineage links</caption>
            <thead className="border-b border-violet-400/20 text-slate-300 text-xs uppercase">
              <tr>
                <th scope="col" className="px-3 py-2">Campaign</th>
                <th scope="col" className="px-3 py-2">Proof event</th>
                <th scope="col" className="px-3 py-2">Type</th>
                <th scope="col" className="px-3 py-2 text-right">Value</th>
                <th scope="col" className="px-3 py-2">Lineage</th>
              </tr>
            </thead>
            <tbody>
              {attribution.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-3 py-4 text-slate-400 text-center">
                    No attribution rows.
                  </td>
                </tr>
              ) : (
                [...attribution].reverse().slice(0, 50).map((a) => (
                  <tr key={a.id} className="border-b border-violet-400/10">
                    <td className="px-3 py-2 font-mono text-xs">{a.campaignId}</td>
                    <td className="px-3 py-2 font-mono text-xs">{a.proofEventId}</td>
                    <td className="px-3 py-2">{a.conversionType}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{a.value}</td>
                    <td className="px-3 py-2">
                      {apiBase ? (
                        <a
                          href={`${apiBase}/lineage/${encodeURIComponent(a.proofEventId)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sky-400 text-xs hover:underline"
                        >
                          JSON
                        </a>
                      ) : (
                        <span className="text-slate-400 text-xs">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <h2 className="text-lg font-medium text-slate-200">Reconciliation runs</h2>
          <button
            type="button"
            onClick={exportRecon}
            className="text-xs px-2 py-1 rounded bg-slate-700 text-slate-200 hover:bg-slate-600"
          >
            Export CSV
          </button>
        </div>
        <div className="rounded border border-violet-400/25 bg-violet-950/20 divide-y divide-violet-400/10 text-sm">
          {reconciliation.length === 0 ? (
            <div className="p-4 text-slate-400">No reconciliation runs yet.</div>
          ) : (
            reconciliation.slice(0, 15).map((r) => (
              <div key={String(r.id)} className="px-3 py-2 text-slate-300">
                <span className="text-slate-400 text-xs">{r.startedAt}</span>{" "}
                <span className="text-violet-300">{String(r.trigger || "")}</span>{" "}
                <span className="text-xs font-mono text-slate-400">{JSON.stringify(r.summary || {})}</span>
              </div>
            ))
          )}
        </div>
      </section>

      <section>
        <h2 className="text-lg font-medium text-slate-200 mb-2">Disputes</h2>
        <div className="rounded border border-violet-400/25 bg-violet-950/20 divide-y divide-violet-400/10 text-sm">
          {disputes.length === 0 ? (
            <div className="p-4 text-slate-400">No disputes.</div>
          ) : (
            disputes.slice(0, 20).map((d) => (
              <div key={String(d.id)} className="px-3 py-2 text-slate-300 flex flex-wrap gap-2">
                <span className="text-slate-400 text-xs">{d.createdAt}</span>
                <span className="font-mono text-xs">{d.eventId || "—"}</span>
                <span>{d.reason || ""}</span>
                {d.eventId && apiBase ? (
                  <a
                    href={`${apiBase}/lineage/${encodeURIComponent(String(d.eventId))}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sky-400 text-xs hover:underline"
                  >
                    Lineage
                  </a>
                ) : null}
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
