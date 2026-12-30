"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSelector } from "react-redux";
import { StoreStateType } from "@/types/store";
import { downloadCsv, rowsToCsv } from "@/lib/csvExport";
import {
  fetchDashboardSummary,
  getMarketApiUrl,
  type AttributionRecord,
  type CampaignRecord,
  type CampaignRollupRow,
  type CreativeRollupRow,
  type DisputeRecord,
  type DisplayAnalyticsPayload,
  type DisplayAnalyticsQuery,
  type DisplayPlacementRow,
  type OpsSloPayload,
  type OptimizerActionRecord,
  type ReconciliationRun,
} from "@/lib/marketAnalytics";
import { PipelineTab } from "./PipelineTab";
import { parsePollIntervalMs } from "@/lib/security";

const POLL_MS = parsePollIntervalMs(
  process.env.NEXT_PUBLIC_PROTOCOL_STATUS_POLL_MS,
  30_000,
  10_000
);
const VISIBILITY_REFRESH_MIN_GAP_MS = 10_000;
const SAVED_VIEW_KEY = "panorama.analytics.savedView.v1";

type TabId = "overview" | "placements" | "campaigns" | "activity" | "pipeline";

function formatPct(x: number, digits = 2) {
  if (!Number.isFinite(x)) return "—";
  return `${(x * 100).toFixed(digits)}%`;
}

function formatNum(x: number) {
  return new Intl.NumberFormat().format(x);
}

function formatMoney(x: number | null | undefined) {
  if (x == null || !Number.isFinite(x)) return "—";
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 4 }).format(x);
}

function useFilteredRollups(
  display: DisplayAnalyticsPayload | null,
  placementId: string,
  campaignId: string,
  search: string
) {
  return useMemo(() => {
    if (!display) {
      return {
        placements: [] as DisplayPlacementRow[],
        campaignRollup: [] as CampaignRollupRow[],
        creativeRollup: [] as CreativeRollupRow[],
        recent: [] as DisplayAnalyticsPayload["recent"],
      };
    }
    const q = search.trim().toLowerCase();
    const matchText = (parts: (string | null | undefined)[]) =>
      !q || parts.some((p) => String(p || "").toLowerCase().includes(q));

    const placements = (display.placements || []).filter(
      (p) => (!placementId || p.placementId === placementId) && matchText([p.name, p.placementId])
    );
    const campaignRollup = (display.campaignRollup || []).filter(
      (c) => (!campaignId || c.campaignId === campaignId) && matchText([c.name, c.campaignId])
    );
    const creativeRollup = (display.creativeRollup || []).filter(
      (cr) =>
        (!campaignId || cr.campaignId === campaignId) &&
        (!placementId || true) &&
        matchText([cr.title, cr.creativeId, cr.campaignId])
    );
    const recent = (display.recent || []).filter(
      (r) =>
        (!placementId || r.slotId === placementId) &&
        (!campaignId || r.campaignId === campaignId) &&
        matchText([r.id, r.slotId, r.campaignId, r.type])
    );
    return { placements, campaignRollup, creativeRollup, recent };
  }, [display, placementId, campaignId, search]);
}

export default function AnalyticsContent() {
  const { isConnected, isAuth } = useSelector((s: StoreStateType) => s.auth);
  const [tab, setTab] = useState<TabId>("overview");
  const [display, setDisplay] = useState<DisplayAnalyticsPayload | null>(null);
  const [slo, setSlo] = useState<OpsSloPayload | null>(null);
  const [campaigns, setCampaigns] = useState<CampaignRecord[]>([]);
  const [optimizerActions, setOptimizerActions] = useState<OptimizerActionRecord[]>([]);
  const [attribution, setAttribution] = useState<AttributionRecord[]>([]);
  const [reconciliation, setReconciliation] = useState<ReconciliationRun[]>([]);
  const [disputes, setDisputes] = useState<DisputeRecord[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadedOnce, setLoadedOnce] = useState(false);

  const [filterPlacement, setFilterPlacement] = useState("");
  const [filterCampaign, setFilterCampaign] = useState("");
  const [filterSearch, setFilterSearch] = useState("");
  const [filterFrom, setFilterFrom] = useState("");
  const [filterTo, setFilterTo] = useState("");
  const [granularity, setGranularity] = useState<"hour" | "day">("day");
  const hydratedRef = useRef(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const requestIdRef = useRef(0);
  const lastFetchedAtRef = useRef(0);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SAVED_VIEW_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        setFilterPlacement(String(parsed?.placementId || ""));
        setFilterCampaign(String(parsed?.campaignId || ""));
        setFilterSearch(String(parsed?.search || ""));
        setFilterFrom(String(parsed?.from || ""));
        setFilterTo(String(parsed?.to || ""));
        setGranularity(parsed?.granularity === "hour" ? "hour" : "day");
      }
    } catch (_err) {
      // ignore invalid saved view payload
    } finally {
      hydratedRef.current = true;
    }
  }, []);

  useEffect(() => {
    if (!hydratedRef.current) return;
    const payload = {
      placementId: filterPlacement,
      campaignId: filterCampaign,
      search: filterSearch,
      from: filterFrom,
      to: filterTo,
      granularity,
    };
    try {
      localStorage.setItem(SAVED_VIEW_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage quota/availability errors
    }
  }, [filterPlacement, filterCampaign, filterSearch, filterFrom, filterTo, granularity]);

  const load = useCallback(async () => {
    if (!isConnected || !isAuth) return;
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const requestId = ++requestIdRef.current;
    lastFetchedAtRef.current = Date.now();
    setLoading(true);
    setError("");
    try {
      const analyticsQuery: DisplayAnalyticsQuery = {
        placementId: filterPlacement || undefined,
        campaignId: filterCampaign || undefined,
        from: filterFrom || undefined,
        to: filterTo || undefined,
        granularity,
      };
      const summary = await fetchDashboardSummary(analyticsQuery, {
        signal: controller.signal,
      });
      if (requestId !== requestIdRef.current || controller.signal.aborted) {
        return;
      }
      setDisplay(summary.display);
      setSlo(summary.slo);
      setCampaigns(summary.campaigns);
      setOptimizerActions(summary.optimizerActions);
      setAttribution(summary.attribution);
      setReconciliation(summary.reconciliation);
      setDisputes(summary.disputes);
      setLoadedOnce(true);
    } catch (e: unknown) {
      if (
        requestId !== requestIdRef.current ||
        controller.signal.aborted ||
        (e instanceof Error && e.name === "AbortError")
      ) {
        return;
      }
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      if (requestId === requestIdRef.current) {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
        }
        setLoading(false);
      }
    }
  }, [isConnected, isAuth, filterPlacement, filterCampaign, filterFrom, filterTo, granularity]);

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
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", onVisibilityChange);
      }
    };
  }, [isConnected, isAuth, load]);

  const filtered = useFilteredRollups(display, "", "", filterSearch);
  const apiBase = getMarketApiUrl();

  if (!isConnected) {
    return (
      <div className="rounded border border-amber-500/40 bg-amber-950/30 p-6 text-center text-slate-200">
        Connect your wallet from the home page to open analytics.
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
      <div className="rounded border border-amber-500/40 bg-amber-950/30 p-6 text-center text-slate-200">
        Complete wallet sign-in (nonce challenge) to load performance data. If you use local dev bypass, refresh after
        connecting.
        <div className="mt-4">
          <Link href="/marketplace" className="text-sky-400 hover:underline">
            Go home
          </Link>
        </div>
      </div>
    );
  }

  const totals = display?.totals;
  const overallCtr =
    totals && totals.impressions > 0 ? totals.clicks / totals.impressions : 0;

  const recentOptimizer = [...optimizerActions].reverse().slice(0, 12);

  const placementOptions = display?.placements?.map((p) => p.placementId) || [];
  const campaignOptions = Array.from(
    new Set([
      ...(display?.campaignRollup?.map((c) => c.campaignId) || []),
      ...(display?.recent?.map((r) => r.campaignId).filter(Boolean) as string[]),
    ])
  );

  return (
    <div className="w-full max-w-6xl mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-100">Ad &amp; campaign analytics</h1>
          <p className="text-slate-400 text-sm mt-1">
            Display rollups, campaign book, delivery, and pipeline health. Refreshes every {Math.round(POLL_MS / 1000)}
            s.{" "}
            <Link href="/marketplace/operator" className="text-sky-400 hover:underline">
              Operator console
            </Link>
          </p>
          {display && (display.schemaVersion ?? 0) > 0 ? (
            <p className="text-[10px] text-slate-400 mt-1">API schema v{display.schemaVersion}</p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={() => load()}
          disabled={loading}
          className="bg-violet-600 hover:bg-violet-500 disabled:opacity-50 px-4 py-2 rounded text-sm text-white"
        >
          {loading ? "Loading…" : "Refresh"}
        </button>
      </div>

      <nav className="flex flex-wrap gap-2 mb-4 border-b border-violet-400/20 pb-2">
        {(
          [
            ["overview", "Overview"],
            ["placements", "Placements"],
            ["campaigns", "Campaigns & creatives"],
            ["activity", "Activity"],
            ["pipeline", "Pipeline"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-3 py-1.5 rounded text-sm font-medium transition ${
              tab === id ? "bg-violet-600 text-white" : "text-slate-300 hover:bg-violet-950/50"
            }`}
          >
            {label}
          </button>
        ))}
      </nav>

      <div className="mb-4 flex flex-wrap gap-3 items-end rounded border border-violet-400/20 bg-violet-950/15 p-3">
        <label className="text-xs text-slate-400 flex flex-col gap-1">
          Placement
          <select
            className="bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm text-slate-200 min-w-[200px]"
            value={filterPlacement}
            onChange={(e) => setFilterPlacement(e.target.value)}
          >
            <option value="">All</option>
            {placementOptions.map((id) => (
              <option key={id} value={id}>
                {id}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-slate-400 flex flex-col gap-1">
          Campaign id
          <select
            className="bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm text-slate-200 min-w-[220px]"
            value={filterCampaign}
            onChange={(e) => setFilterCampaign(e.target.value)}
          >
            <option value="">All</option>
            {campaignOptions.map((id) => (
              <option key={id} value={id}>
                {id}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-slate-400 flex flex-col gap-1 flex-1 min-w-[160px]">
          Search
          <input
            className="bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm text-slate-200 w-full"
            placeholder="name, id, slot…"
            value={filterSearch}
            onChange={(e) => setFilterSearch(e.target.value)}
          />
        </label>
        <label className="text-xs text-slate-400 flex flex-col gap-1">
          From
          <input
            type="datetime-local"
            className="bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm text-slate-200"
            value={filterFrom}
            onChange={(e) => setFilterFrom(e.target.value)}
          />
        </label>
        <label className="text-xs text-slate-400 flex flex-col gap-1">
          To
          <input
            type="datetime-local"
            className="bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm text-slate-200"
            value={filterTo}
            onChange={(e) => setFilterTo(e.target.value)}
          />
        </label>
        <label className="text-xs text-slate-400 flex flex-col gap-1">
          Granularity
          <select
            className="bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm text-slate-200"
            value={granularity}
            onChange={(e) => setGranularity(e.target.value === "hour" ? "hour" : "day")}
          >
            <option value="day">day</option>
            <option value="hour">hour</option>
          </select>
        </label>
        <button
          type="button"
          className="text-xs text-sky-400 hover:underline self-end mb-1"
          onClick={() => {
            setFilterPlacement("");
            setFilterCampaign("");
            setFilterSearch("");
            setFilterFrom("");
            setFilterTo("");
            setGranularity("day");
          }}
        >
          Clear filters
        </button>
      </div>

      {error ? <div className="mb-4 text-red-300 text-sm">Error: {error}</div> : null}

      {loading && !loadedOnce ? (
        <div className="space-y-3 animate-pulse">
          <div className="h-10 bg-slate-800 rounded" />
          <div className="h-40 bg-slate-800/80 rounded" />
          <div className="h-40 bg-slate-800/60 rounded" />
        </div>
      ) : null}

      {loadedOnce && tab === "overview" ? (
        <OverviewTab
          display={display}
          slo={slo}
          totals={totals}
          overallCtr={overallCtr}
          campaignCount={campaigns.length}
        />
      ) : null}
      {loadedOnce && tab === "placements" ? <PlacementsTab rows={filtered.placements} /> : null}
      {loadedOnce && tab === "campaigns" ? (
        <CampaignsTab
          campaignRollup={filtered.campaignRollup}
          creativeRollup={filtered.creativeRollup}
          campaigns={campaigns}
        />
      ) : null}
      {loadedOnce && tab === "activity" ? (
        <ActivityTab recentFiltered={filtered.recent} recentOptimizer={recentOptimizer} apiBase={apiBase} />
      ) : null}
      {loadedOnce && tab === "pipeline" ? (
        <PipelineTab
          apiBase={apiBase}
          slo={slo}
          attribution={attribution}
          reconciliation={reconciliation}
          disputes={disputes}
        />
      ) : null}

      <p className="mt-10 text-xs text-slate-400">
        Protocol pipeline:{" "}
        <Link href="/marketplace/protocol-status" className="text-sky-400 hover:underline">
          Protocol status
        </Link>
      </p>
    </div>
  );
}

function OverviewTab({
  display,
  slo,
  totals,
  overallCtr,
  campaignCount,
}: {
  display: DisplayAnalyticsPayload | null;
  slo: OpsSloPayload | null;
  totals: DisplayAnalyticsPayload["totals"] | undefined;
  overallCtr: number;
  campaignCount: number;
}) {
  const lagBad = slo && slo.kpis.avgProofLagSec > slo.targets.avgProofLagSecLt;
  const settleBad = slo && slo.kpis.pendingSettlementIntents > slo.targets.pendingSettlementIntentsLt;

  return (
    <>
      {(lagBad || settleBad) && slo ? (
        <div className="mb-4 rounded border border-amber-500/40 bg-amber-950/30 px-4 py-3 text-sm text-amber-100">
          <strong className="font-medium">SLO attention:</strong>{" "}
          {lagBad ? `Proof lag ${slo.kpis.avgProofLagSec}s exceeds ${slo.targets.avgProofLagSecLt}s. ` : ""}
          {settleBad
            ? `Pending settlements ${slo.kpis.pendingSettlementIntents} exceeds ${slo.targets.pendingSettlementIntentsLt}. `
            : ""}
          See <span className="text-sky-300">Pipeline</span> tab.
        </div>
      ) : null}
      <section className="mb-8">
        <h2 className="text-lg font-medium text-slate-200 mb-3">Network overview</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <Kpi label="Campaigns (book)" value={formatNum(campaignCount)} hint="GET /campaigns" />
          <Kpi label="Display impressions" value={totals ? formatNum(totals.impressions) : "—"} hint="display placements" />
          <Kpi label="Display clicks" value={totals ? formatNum(totals.clicks) : "—"} hint="display placements" />
          <Kpi label="Display CTR" value={totals ? formatPct(overallCtr, 3) : "—"} hint="clicks / imps" />
          <Kpi
            label="Proof verified (display)"
            value={totals ? formatNum(totals.proofsVerified) : "—"}
            hint="on impressions"
          />
          <Kpi label="Proof pending (display)" value={totals ? formatNum(totals.proofsPending) : "—"} hint="on impressions" />
          <Kpi label="Events (all types)" value={slo ? formatNum(slo.kpis.eventsTotal) : "—"} hint="ops /slo" />
          <Kpi
            label="Avg proof lag"
            value={slo ? `${slo.kpis.avgProofLagSec}s` : "—"}
            hint={slo ? `target under ${slo.targets.avgProofLagSecLt}s` : undefined}
          />
          <Kpi
            label="Pending settlements"
            value={slo ? formatNum(slo.kpis.pendingSettlementIntents) : "—"}
            hint={slo ? `target under ${slo.targets.pendingSettlementIntentsLt}` : undefined}
          />
        </div>
        {display?.updatedAt ? (
          <p className="text-xs text-slate-400 mt-2">Rollup updated: {display.updatedAt}</p>
        ) : null}
      </section>
    </>
  );
}

function PlacementsTab({ rows }: { rows: DisplayPlacementRow[] }) {
  const exportCsv = () => {
    const header = [
      "placementId",
      "name",
      "lifecycleStatus",
      "impressions",
      "clicks",
      "ctr",
      "proofsVerified",
      "proofsPending",
      "proofCoverage",
      "lastImpressionAt",
      "flags",
    ];
    const dataRows = rows.map((row) => [
      row.placementId,
      row.name,
      row.lifecycleStatus,
      row.impressions,
      row.clicks,
      row.ctr,
      row.proofsVerified,
      row.proofsPending,
      row.proofCoverage,
      row.lastImpressionAt ?? "",
      (row.anomalyFlags || []).join(";"),
    ]);
    downloadCsv("panorama-placements.csv", rowsToCsv([header, ...dataRows]));
  };

  return (
    <section>
      <div className="flex justify-between items-center mb-3">
        <h2 className="text-lg font-medium text-slate-200">Placements</h2>
        <button
          type="button"
          onClick={exportCsv}
          className="text-xs px-2 py-1 rounded bg-slate-700 text-slate-200 hover:bg-slate-600"
        >
          Export CSV
        </button>
      </div>
      <div className="overflow-x-auto rounded border border-violet-400/25 bg-violet-950/20">
        <table className="min-w-full text-left text-sm text-slate-200">
          <caption className="sr-only">Display placements delivery and proof metrics</caption>
          <thead className="border-b border-violet-400/20 text-slate-300 text-xs uppercase tracking-wide">
            <tr>
              <th scope="col" className="px-3 py-2">Placement</th>
              <th scope="col" className="px-3 py-2">Status</th>
              <th scope="col" className="px-3 py-2 text-right">Imps</th>
              <th scope="col" className="px-3 py-2 text-right">Clicks</th>
              <th scope="col" className="px-3 py-2 text-right">CTR</th>
              <th scope="col" className="px-3 py-2 text-right">Verified</th>
              <th scope="col" className="px-3 py-2 text-right">Pending</th>
              <th scope="col" className="px-3 py-2 text-right">Coverage</th>
              <th scope="col" className="px-3 py-2">Last impression</th>
              <th scope="col" className="px-3 py-2">Flags</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={10} className="px-3 py-6 text-slate-400 text-center">
                  No rows match filters.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.placementId} className="border-b border-violet-400/10 hover:bg-black/20">
                  <td className="px-3 py-2">
                    <div className="font-medium text-slate-100">{row.name}</div>
                    <div className="text-xs text-slate-400 font-mono">{row.placementId}</div>
                  </td>
                  <td className="px-3 py-2">
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-xs">{row.lifecycleStatus}</span>
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatNum(row.impressions)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatNum(row.clicks)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatPct(row.ctr, 3)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatNum(row.proofsVerified)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatNum(row.proofsPending)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatPct(row.proofCoverage, 1)}</td>
                  <td className="px-3 py-2 text-xs text-slate-400 whitespace-nowrap">{row.lastImpressionAt || "—"}</td>
                  <td className="px-3 py-2 text-xs text-amber-200/90">{(row.anomalyFlags || []).join(", ") || "—"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function CampaignsTab({
  campaignRollup,
  creativeRollup,
  campaigns,
}: {
  campaignRollup: CampaignRollupRow[];
  creativeRollup: CreativeRollupRow[];
  campaigns: CampaignRecord[];
}) {
  const exportCampaigns = () => {
    const h = [
      "campaignId",
      "name",
      "status",
      "budget",
      "spend",
      "targetCpa",
      "impressions",
      "clicks",
      "ctr",
      "proofsVerified",
      "proofsPending",
      "proofCoverage",
      "effectiveCpc",
      "effectiveCpi",
    ];
    const rows = campaignRollup.map((row) => [
      row.campaignId,
      row.name,
      row.status,
      row.budget,
      row.spend,
      row.targetCpa ?? "",
      row.impressions,
      row.clicks,
      row.ctr,
      row.proofsVerified,
      row.proofsPending,
      row.proofCoverage,
      row.effectiveCpc ?? "",
      row.effectiveCpi ?? "",
    ]);
    downloadCsv("panorama-campaign-rollup.csv", rowsToCsv([h, ...rows]));
  };

  const exportCreatives = () => {
    const h = ["creativeId", "title", "campaignId", "impressions", "clicks", "ctr"];
    const rows = creativeRollup.map((row) => [row.creativeId, row.title, row.campaignId ?? "", row.impressions, row.clicks, row.ctr]);
    downloadCsv("panorama-creatives.csv", rowsToCsv([h, ...rows]));
  };

  return (
    <div className="space-y-10">
      <section>
        <div className="flex flex-wrap justify-between items-center gap-2 mb-1">
          <h2 className="text-lg font-medium text-slate-200">Campaign delivery</h2>
          <button
            type="button"
            onClick={exportCampaigns}
            className="text-xs px-2 py-1 rounded bg-slate-700 text-slate-200 hover:bg-slate-600"
          >
            Export CSV
          </button>
        </div>
        <p className="text-xs text-slate-400 mb-3">
          Merged book state with display metrics. Registered campaigns: {campaigns.length}.
        </p>
        <div className="overflow-x-auto rounded border border-violet-400/25 bg-violet-950/20">
          <table className="min-w-full text-left text-sm text-slate-200">
            <caption className="sr-only">Campaign delivery, budget spend, and proof verification rollup</caption>
            <thead className="border-b border-violet-400/20 text-slate-300 text-xs uppercase tracking-wide">
              <tr>
                <th scope="col" className="px-3 py-2">Campaign</th>
                <th scope="col" className="px-3 py-2">Status</th>
                <th scope="col" className="px-3 py-2 min-w-[140px]">Budget</th>
                <th scope="col" className="px-3 py-2 text-right">Spend</th>
                <th scope="col" className="px-3 py-2 text-right">Target CPA</th>
                <th scope="col" className="px-3 py-2 text-right">Imps</th>
                <th scope="col" className="px-3 py-2 text-right">Clicks</th>
                <th scope="col" className="px-3 py-2 text-right">CTR</th>
                <th scope="col" className="px-3 py-2 text-right">Verified</th>
                <th scope="col" className="px-3 py-2 text-right">Pending</th>
                <th scope="col" className="px-3 py-2 text-right">Coverage</th>
                <th scope="col" className="px-3 py-2 text-right">CPC</th>
                <th scope="col" className="px-3 py-2 text-right">CPI</th>
              </tr>
            </thead>
            <tbody>
              {campaignRollup.length === 0 ? (
                <tr>
                  <td colSpan={13} className="px-3 py-6 text-slate-400 text-center">
                    No rows match filters.
                  </td>
                </tr>
              ) : (
                campaignRollup.map((row) => (
                  <tr key={row.campaignId} className="border-b border-violet-400/10 hover:bg-black/20">
                    <td className="px-3 py-2">
                      <div className="font-medium text-slate-100">{row.name}</div>
                      <div className="text-xs text-slate-400 font-mono">{row.campaignId}</div>
                    </td>
                    <td className="px-3 py-2">
                      <span className="rounded bg-slate-800 px-2 py-0.5 text-xs">{row.status}</span>
                    </td>
                    <td className="px-3 py-2">
                      <BudgetBar spend={row.spend} budget={row.budget} />
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatMoney(row.spend)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {row.targetCpa != null ? formatMoney(row.targetCpa) : "—"}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatNum(row.impressions)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatNum(row.clicks)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatPct(row.ctr, 3)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatNum(row.proofsVerified)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatNum(row.proofsPending)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatPct(row.proofCoverage, 1)}</td>
                    <td className="px-3 py-2 text-right tabular-nums text-slate-300">{formatMoney(row.effectiveCpc)}</td>
                    <td className="px-3 py-2 text-right tabular-nums text-slate-300">{formatMoney(row.effectiveCpi)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <div className="flex flex-wrap justify-between items-center gap-2 mb-1">
          <h2 className="text-lg font-medium text-slate-200">Creative performance</h2>
          <button
            type="button"
            onClick={exportCreatives}
            className="text-xs px-2 py-1 rounded bg-slate-700 text-slate-200 hover:bg-slate-600"
          >
            Export CSV
          </button>
        </div>
        <p className="text-xs text-slate-400 mb-3">Events with creativeId only.</p>
        <div className="overflow-x-auto rounded border border-violet-400/25 bg-violet-950/20">
          <table className="min-w-full text-left text-sm text-slate-200">
            <caption className="sr-only">Creative performance impressions, clicks, and CTR</caption>
            <thead className="border-b border-violet-400/20 text-slate-300 text-xs uppercase tracking-wide">
              <tr>
                <th scope="col" className="px-3 py-2">Creative</th>
                <th scope="col" className="px-3 py-2">Campaign</th>
                <th scope="col" className="px-3 py-2 text-right">Imps</th>
                <th scope="col" className="px-3 py-2 text-right">Clicks</th>
                <th scope="col" className="px-3 py-2 text-right">CTR</th>
              </tr>
            </thead>
            <tbody>
              {creativeRollup.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-3 py-6 text-slate-400 text-center">
                    No rows match filters.
                  </td>
                </tr>
              ) : (
                creativeRollup.map((row) => (
                  <tr key={row.creativeId} className="border-b border-violet-400/10 hover:bg-black/20">
                    <td className="px-3 py-2">
                      <div className="font-medium text-slate-100">{row.title}</div>
                      <div className="text-xs text-slate-400 font-mono">{row.creativeId}</div>
                    </td>
                    <td className="px-3 py-2 text-xs font-mono text-slate-400">{row.campaignId || "—"}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatNum(row.impressions)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatNum(row.clicks)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatPct(row.ctr, 3)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function ActivityTab({
  recentFiltered,
  recentOptimizer,
  apiBase,
}: {
  recentFiltered: DisplayAnalyticsPayload["recent"];
  recentOptimizer: OptimizerActionRecord[];
  apiBase: string;
}) {
  const exportEvents = () => {
    const h = ["id", "type", "slotId", "campaignId", "receivedAt", "proofStatus", "decisionId"];
    const rows = recentFiltered.map((r) => [
      r.id,
      r.type,
      r.slotId,
      r.campaignId ?? "",
      r.receivedAt ?? "",
      r.proofStatus ?? "",
      r.decisionId ?? "",
    ]);
    downloadCsv("panorama-recent-display-events.csv", rowsToCsv([h, ...rows]));
  };

  return (
    <div className="space-y-8">
      <section>
        <div className="flex flex-wrap justify-between items-center gap-2 mb-2">
          <h2 className="text-lg font-medium text-slate-200">Recent display events</h2>
          <button
            type="button"
            onClick={exportEvents}
            className="text-xs px-2 py-1 rounded bg-slate-700 text-slate-200 hover:bg-slate-600"
          >
            Export CSV
          </button>
        </div>
        <p className="text-xs text-slate-400 mb-2">Filtered slice (max 40 from API, then client filters).</p>
        <div className="rounded border border-violet-400/25 bg-violet-950/20 divide-y divide-violet-400/10 max-h-72 overflow-y-auto">
          {recentFiltered.length === 0 ? (
            <div className="p-4 text-slate-400 text-sm">No recent events.</div>
          ) : (
            recentFiltered.map((r) => (
              <div key={r.id} className="px-3 py-2 text-xs font-mono text-slate-300 flex flex-wrap gap-x-3 gap-y-1 items-center">
                <span className="text-slate-400">{r.receivedAt || "-"}</span>
                <span>{r.type}</span>
                <span>{r.slotId}</span>
                <span className="text-violet-300/90">{r.campaignId || "—"}</span>
                <span className="text-slate-400">proof:{r.proofStatus || "none"}</span>
                {apiBase ? (
                  <a
                    href={`${apiBase}/lineage/${encodeURIComponent(r.id)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sky-400 hover:underline ml-auto"
                  >
                    lineage
                  </a>
                ) : null}
              </div>
            ))
          )}
        </div>
      </section>

      <section>
        <h2 className="text-lg font-medium text-slate-200 mb-2">Optimizer actions</h2>
        <p className="text-xs text-slate-400 mb-2">Latest decisions from GET /optimizer/actions.</p>
        <div className="rounded border border-violet-400/25 bg-violet-950/20 divide-y divide-violet-400/10">
          {recentOptimizer.length === 0 ? (
            <div className="p-4 text-slate-400 text-sm">No optimizer actions recorded.</div>
          ) : (
            recentOptimizer.map((a) => (
              <div key={a.id} className="px-3 py-2 text-sm text-slate-300 flex flex-wrap gap-x-3 gap-y-1">
                <span className="text-slate-400 text-xs">{a.createdAt}</span>
                <span className="font-medium text-sky-300/90">{a.type}</span>
                <span className="text-slate-400">{a.reason}</span>
                <span className="text-xs font-mono text-slate-400">{a.campaignId || "—"}</span>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}

function BudgetBar({ spend, budget }: { spend: number; budget: number }) {
  const pct = budget > 0 ? Math.min(100, (spend / budget) * 100) : spend > 0 ? 100 : 0;
  const over = budget > 0 && spend > budget;
  return (
    <div className="min-w-[120px]">
      <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${over ? "bg-amber-500" : "bg-violet-500"}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="text-[10px] text-slate-400 mt-0.5 tabular-nums">
        {formatPct(budget > 0 ? spend / budget : 0, 1)} of budget
      </div>
    </div>
  );
}

function Kpi({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded border border-violet-400/25 bg-violet-950/25 p-3">
      <div className="text-slate-400 text-xs">{label}</div>
      <div className="text-xl font-semibold text-slate-100 mt-1">{value}</div>
      {hint ? <div className="text-[10px] text-slate-400 mt-1">{hint}</div> : null}
    </div>
  );
}
