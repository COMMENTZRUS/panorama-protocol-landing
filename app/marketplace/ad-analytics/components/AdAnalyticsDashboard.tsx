"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSelector } from "react-redux";
import { StoreStateType } from "@/types/store";
import {
  fetchAuctionDecisions,
  fetchDisplayAnalytics,
  fetchOpsSlo,
  getMarketApiUrl,
  type AuctionDecisionSnapshot,
  type DisplayAnalyticsPayload,
  type OpsSloPayload,
} from "@/lib/marketAnalytics";

import { parsePollIntervalMs } from "@/lib/security";

const POLL_MS = parsePollIntervalMs(
  process.env.NEXT_PUBLIC_PROTOCOL_STATUS_POLL_MS,
  30_000,
  10_000
);
const VISIBILITY_REFRESH_MIN_GAP_MS = 10_000;

function formatPct(x: number, digits = 2) {
  if (!Number.isFinite(x)) return "—";
  return `${(x * 100).toFixed(digits)}%`;
}

function formatNum(x: number) {
  return new Intl.NumberFormat().format(x);
}

function sloOk(slo: OpsSloPayload | null): boolean {
  if (!slo) return true;
  const { kpis, targets } = slo;
  return (
    kpis.avgProofLagSec <= targets.avgProofLagSecLt &&
    kpis.pendingSettlementIntents <= targets.pendingSettlementIntentsLt
  );
}

export default function AdAnalyticsDashboard() {
  const { isConnected, isAuth } = useSelector((s: StoreStateType) => s.auth);
  const [display, setDisplay] = useState<DisplayAnalyticsPayload | null>(null);
  const [slo, setSlo] = useState<OpsSloPayload | null>(null);
  const [decisions, setDecisions] = useState<AuctionDecisionSnapshot[]>([]);
  const [placementFilter, setPlacementFilter] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadedOnce, setLoadedOnce] = useState(false);
  const [error, setError] = useState("");
  const inFlightRef = useRef(false);
  const lastFetchedAtRef = useRef(0);

  const load = useCallback(async () => {
    if (!isConnected || !isAuth || inFlightRef.current) return;
    inFlightRef.current = true;
    lastFetchedAtRef.current = Date.now();
    setLoading(true);
    setError("");
    try {
      const [d, s, dec] = await Promise.allSettled([
        fetchDisplayAnalytics({
          placementId: placementFilter || undefined,
          recentLimit: 25,
        }),
        fetchOpsSlo(),
        fetchAuctionDecisions({ limit: 12, placementId: placementFilter || undefined }),
      ]);
      if (d.status === "fulfilled") setDisplay(d.value);
      else setError(d.reason instanceof Error ? d.reason.message : String(d.reason));
      if (s.status === "fulfilled") setSlo(s.value);
      if (dec.status === "fulfilled") setDecisions(dec.value);
      setLoadedOnce(true);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      inFlightRef.current = false;
      setLoading(false);
    }
  }, [isConnected, isAuth, placementFilter]);

  useEffect(() => {
    if (!isConnected || !isAuth) return;
    const pollIfVisible = () => {
      if (typeof document !== "undefined" && document.hidden) return;
      void load();
    };
    const onVisibilityChange = () => {
      if (typeof document !== "undefined" && document.hidden) return;
      if (Date.now() - lastFetchedAtRef.current < VISIBILITY_REFRESH_MIN_GAP_MS) return;
      void load();
    };
    pollIfVisible();
    const t = setInterval(pollIfVisible, POLL_MS);
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", onVisibilityChange);
    }
    return () => {
      clearInterval(t);
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", onVisibilityChange);
      }
    };
  }, [isConnected, isAuth, load]);

  const totals = display?.totals;
  const overallCtr =
    totals && totals.impressions > 0 ? totals.clicks / totals.impressions : 0;

  const placementIds = useMemo(
    () => display?.placements?.map((p) => p.placementId) || [],
    [display?.placements]
  );

  const apiBase = getMarketApiUrl();

  if (!isConnected) {
    return (
      <div className="rounded-xl border border-amber-500/30 bg-amber-950/25 p-8 text-center text-slate-200 max-w-lg mx-auto">
        Connect your wallet to load ad analytics.
        <div className="mt-4">
          <Link href="/marketplace" className="text-sky-400 hover:underline">
            Go home
          </Link>
        </div>
      </div>
    );
  }

  if (!isAuth) {
    return (
      <div className="rounded-xl border border-amber-500/30 bg-amber-950/25 p-8 text-center text-slate-200 max-w-lg mx-auto">
        Sign in with the nonce challenge to read market API data.
        <div className="mt-4">
          <Link href="/marketplace" className="text-sky-400 hover:underline">
            Go home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-6xl mx-auto space-y-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs uppercase tracking-widest text-violet-300/90 mb-1">Analytics</p>
          <h1 className="text-3xl font-semibold text-slate-50 tracking-tight">Ad analytics</h1>
          <p className="text-slate-400 text-sm mt-2 max-w-xl">
            Live display performance by placement, proof health, and recent auction decisions.
            {apiBase ? (
              <>
                {" "}API: <span className="text-slate-400 font-mono text-xs break-all">{apiBase}</span>
              </>
            ) : null}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter analytics by placement"
            value={placementFilter}
            onChange={(e) => setPlacementFilter(e.target.value)}
            className="bg-slate-900/80 border border-slate-600/60 rounded-lg px-3 py-2 text-sm text-slate-200 min-w-[220px]"
          >
            <option value="">All placements</option>
            {placementIds.map((id) => (
              <option key={id} value={id}>
                {id}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 px-4 py-2 text-sm font-medium text-white"
          >
            {loading ? "Refreshing…" : "Refresh"}
          </button>
          <Link
            href="/marketplace/analytics"
            className="rounded-lg border border-slate-600/60 px-4 py-2 text-sm text-slate-200 hover:bg-slate-800/60"
          >
            Full analytics
          </Link>
        </div>
      </header>

      {error ? (
        <div className="rounded-lg border border-red-500/40 bg-red-950/30 px-4 py-3 text-sm text-red-200">{error}</div>
      ) : null}

      {slo ? (
        <div
          className={`rounded-xl border px-4 py-3 flex flex-wrap items-center gap-4 text-sm ${
            sloOk(slo)
              ? "border-emerald-500/30 bg-emerald-950/20 text-emerald-100"
              : "border-amber-500/40 bg-amber-950/25 text-amber-100"
          }`}
        >
          <span className="font-medium">Ops SLO</span>
          <span>
            Avg proof lag: <strong>{slo.kpis.avgProofLagSec}s</strong> (target &lt; {slo.targets.avgProofLagSecLt}s)
          </span>
          <span>
            Pending settlements: <strong>{formatNum(slo.kpis.pendingSettlementIntents)}</strong> (max{" "}
            {slo.targets.pendingSettlementIntentsLt})
          </span>
          <span className="text-slate-400">Events: {formatNum(slo.kpis.eventsTotal)}</span>
        </div>
      ) : null}

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          { label: "Impressions", value: formatNum(totals?.impressions ?? 0), hint: "Display" },
          { label: "Clicks", value: formatNum(totals?.clicks ?? 0), hint: "Engagement" },
          { label: "CTR", value: formatPct(overallCtr), hint: "All placements" },
          {
            label: "Proofs verified",
            value: formatNum(totals?.proofsVerified ?? 0),
            hint: `${formatNum(totals?.proofsPending ?? 0)} pending`,
          },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-xl border border-slate-700/50 bg-gradient-to-br from-slate-900/90 to-slate-950/90 p-4 sm:p-5 shadow-lg shadow-black/20"
          >
            <p className="text-xs text-slate-400 uppercase tracking-wide">{card.hint}</p>
            <p className="text-2xl sm:text-3xl font-semibold text-white mt-1 tabular-nums">{card.value}</p>
            <p className="text-sm text-slate-400 mt-1">{card.label}</p>
          </div>
        ))}
      </section>

      <section className="rounded-xl border border-slate-700/50 overflow-hidden bg-slate-900/40">
        <div className="px-4 py-3 border-b border-slate-700/50 flex items-center justify-between">
          <h2 className="text-lg font-medium text-slate-100">Placements</h2>
          {display?.updatedAt ? (
            <span className="text-xs text-slate-400">Updated {new Date(display.updatedAt).toLocaleString()}</span>
          ) : null}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <caption className="sr-only">Display ad placements performance metrics and anomaly flags</caption>
            <thead className="bg-slate-950/60 text-slate-300">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">Placement</th>
                <th scope="col" className="px-4 py-3 font-medium">Status</th>
                <th scope="col" className="px-4 py-3 font-medium text-right">Impr.</th>
                <th scope="col" className="px-4 py-3 font-medium text-right">Clicks</th>
                <th scope="col" className="px-4 py-3 font-medium text-right">CTR</th>
                <th scope="col" className="px-4 py-3 font-medium text-right">Proof %</th>
                <th scope="col" className="px-4 py-3 font-medium">Flags</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {loading && !loadedOnce ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-slate-400">
                    Loading placements…
                  </td>
                </tr>
              ) : (display?.placements || []).length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-slate-400">
                    No placements found for the current filter.
                  </td>
                </tr>
              ) : (
                (display?.placements || []).map((row) => (
                <tr key={row.placementId} className="hover:bg-slate-800/30">
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-100">{row.name}</div>
                    <div className="text-xs text-slate-400 font-mono">{row.placementId}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                        row.lifecycleStatus === "active"
                          ? "bg-emerald-500/15 text-emerald-300"
                          : row.lifecycleStatus === "draft"
                            ? "bg-slate-500/20 text-slate-300"
                            : "bg-amber-500/15 text-amber-200"
                      }`}
                    >
                      {row.lifecycleStatus}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-slate-200">{formatNum(row.impressions)}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-slate-200">{formatNum(row.clicks)}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-slate-200">{formatPct(row.ctr)}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-slate-200">{formatPct(row.proofCoverage)}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {(row.anomalyFlags || []).length === 0 ? (
                        <span className="text-slate-400 text-xs">—</span>
                      ) : (
                        row.anomalyFlags.map((f) => (
                          <span
                            key={f}
                            className="rounded bg-rose-500/15 text-rose-200 text-xs px-2 py-0.5 border border-rose-500/25"
                          >
                            {f}
                          </span>
                        ))
                      )}
                    </div>
                  </td>
                </tr>
              ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid lg:grid-cols-2 gap-6">
        <section className="rounded-xl border border-slate-700/50 bg-slate-900/40 p-4">
          <h2 className="text-lg font-medium text-slate-100 mb-3">Recent auction decisions</h2>
          <ul className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
            {decisions.length === 0 ? (
              <li className="text-slate-400 text-sm">No decisions recorded yet. Traffic bid-requests will appear here.</li>
            ) : (
              decisions.map((d) => (
                <li
                  key={d.id}
                  className="rounded-lg border border-slate-700/40 bg-slate-950/50 px-3 py-2 text-sm flex flex-wrap justify-between gap-2"
                >
                  <span className="text-slate-300 font-mono text-xs">{d.placementId}</span>
                  <span className="text-slate-400 text-xs">
                    {(d.winners || []).length} winner(s) · {d.scoredOffers ?? "?"} scored
                  </span>
                  <span className="text-slate-400 text-xs w-full">
                    {d.createdAt ? new Date(d.createdAt).toLocaleString() : ""}
                  </span>
                </li>
              ))
            )}
          </ul>
        </section>

        <section className="rounded-xl border border-slate-700/50 bg-slate-900/40 p-4">
          <h2 className="text-lg font-medium text-slate-100 mb-3">Recent ad events</h2>
          <ul className="space-y-2 max-h-[320px] overflow-y-auto text-sm">
            {(display?.recent || []).length === 0 ? (
              <li className="text-slate-400">No recent impressions or clicks in this window.</li>
            ) : (
              (display?.recent || []).map((r) => (
                <li
                  key={r.id}
                  className="flex flex-wrap items-baseline justify-between gap-2 rounded-lg border border-slate-800/60 px-3 py-2"
                >
                  <span className="text-violet-300 font-medium">{r.type}</span>
                  <span className="text-slate-400 font-mono text-xs truncate max-w-[180px]">{r.slotId}</span>
                  <span className="text-slate-400 text-xs">{r.proofStatus || "—"}</span>
                </li>
              ))
            )}
          </ul>
        </section>
      </div>
    </div>
  );
}
