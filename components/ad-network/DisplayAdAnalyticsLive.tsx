"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Activity, BarChart3, ExternalLink, RefreshCw, ShieldCheck, X } from "lucide-react";
import { sanitizeExternalUrl } from "@/lib/security";

export type DisplayPlacementAnalytics = {
  placementId: string;
  name: string;
  publisherId: string | null;
  partnerSiteUrl: string | null;
  impressions: number;
  clicks: number;
  proofsPending: number;
  proofsVerified: number;
  lastImpressionAt: string | null;
};

export type DisplayRecentEvent = {
  id: string;
  type: string;
  slotId: string;
  campaignId: string | null;
  correlationId: string | null;
  receivedAt: string | null;
  proofStatus: string | null;
  decisionId: string | null;
};

type AnalyticsResponse = {
  updatedAt: string;
  totals: {
    impressions: number;
    clicks: number;
    proofsPending: number;
    proofsVerified: number;
  };
  placements: DisplayPlacementAnalytics[];
  recent: DisplayRecentEvent[];
};

function truncateCorr(s: string | null, max = 14) {
  if (!s) return "—";
  if (s.length <= max) return s;
  return `${s.slice(0, 8)}…${s.slice(-4)}`;
}

const VISIBILITY_REFRESH_MIN_GAP_MS = 10_000;

export function DisplayAdAnalyticsLive({
  apiUrl,
  pollMs = 30000,
  title = "Live display analytics",
}: {
  apiUrl: string;
  pollMs?: number;
  title?: string;
}) {
  const safeApiBase = sanitizeExternalUrl(apiUrl);
  const base = safeApiBase ? safeApiBase.replace(/\/$/, "") : "";
  const effectivePollMs = Number.isFinite(pollMs) && pollMs >= 10_000 ? pollMs : 30_000;
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<DisplayRecentEvent | null>(null);
  const inFlightRef = useRef(false);
  const lastFetchedAtRef = useRef(0);

  const load = useCallback(async () => {
    if (inFlightRef.current) return;
    if (!base) {
      setLoading(false);
      setError("NEXT_PUBLIC_API_URL is not configured");
      return;
    }
    inFlightRef.current = true;
    lastFetchedAtRef.current = Date.now();
    try {
      setError(null);
      const res = await fetch(`${base}/v1/display/analytics`, {
        cache: "no-store",
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const json = (await res.json()) as { data?: AnalyticsResponse };
      if (!json?.data) throw new Error("Invalid analytics payload");
      setData(json.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      inFlightRef.current = false;
      setLoading(false);
    }
  }, [base]);

  useEffect(() => {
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
    const t = setInterval(pollIfVisible, effectivePollMs);
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", onVisibilityChange);
    }
    return () => {
      clearInterval(t);
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", onVisibilityChange);
      }
    };
  }, [load, effectivePollMs]);

  return (
    <section className="demo-analytics" aria-label={title}>
      <header className="demo-analytics__header">
        <div className="demo-analytics__title-row">
          <BarChart3 className="demo-analytics__icon" size={22} aria-hidden />
          <div>
            <h3 className="demo-analytics__title">{title}</h3>
            <p className="demo-analytics__subtitle">
              Live rollup from <code className="demo-analytics__code">GET /v1/display/analytics</code>. Click any
              recent event row below to inspect its proof receipt and correlation ID.
            </p>
          </div>
        </div>
        <button
          type="button"
          className="demo-analytics__refresh"
          onClick={() => void load()}
          disabled={loading && !data}
        >
          <RefreshCw size={16} aria-hidden />
          Refresh
        </button>
      </header>

      {error ? (
        <div className="demo-analytics__error" role="alert">
          <strong>Live API unreachable:</strong> {error}. If you are running an ad blocker (like Brave Shields or
          uBlock) or browsing without a local <code>market-api</code> running, the live board stays paused while the
          sandbox receipt preview above continues to work locally.
        </div>
      ) : null}

      {data ? (
        <>
          <div className="demo-analytics__totals" role="group" aria-label="Totals across tracked placements">
            <div className="demo-analytics__stat">
              <Activity size={18} aria-hidden />
              <span className="demo-analytics__stat-label">Impressions</span>
              <span className="demo-analytics__stat-value">{data.totals.impressions}</span>
            </div>
            <div className="demo-analytics__stat">
              <span className="demo-analytics__stat-label">Clicks</span>
              <span className="demo-analytics__stat-value">{data.totals.clicks}</span>
            </div>
            <div className="demo-analytics__stat">
              <span className="demo-analytics__stat-label">Proof pending</span>
              <span className="demo-analytics__stat-value">{data.totals.proofsPending}</span>
            </div>
            <div className="demo-analytics__stat">
              <span className="demo-analytics__stat-label">Proof verified</span>
              <span className="demo-analytics__stat-value">{data.totals.proofsVerified}</span>
            </div>
            <div className="demo-analytics__updated">
              Updated <time dateTime={data.updatedAt}>{new Date(data.updatedAt).toLocaleString()}</time>
            </div>
          </div>

          <div className="docs__table-scroll demo-analytics__scroll">
            <table className="docs__table demo-analytics__table" aria-label="Per-placement display metrics">
              <caption className="sr-only">Per-placement display ad impressions, clicks, and RISC Zero proof status</caption>
              <thead>
                <tr>
                  <th scope="col">Placement</th>
                  <th scope="col">Partner</th>
                  <th scope="col">Impr.</th>
                  <th scope="col">Clicks</th>
                  <th scope="col">Proof</th>
                  <th scope="col">Last impression</th>
                </tr>
              </thead>
              <tbody>
                {data.placements.map((row) => (
                  <tr key={row.placementId}>
                    <td>
                      <div className="demo-analytics__cell-title">{row.name}</div>
                      <code className="demo-analytics__mono">{row.placementId}</code>
                    </td>
                    <td>
                      {(() => {
                        const safePartnerUrl = sanitizeExternalUrl(row.partnerSiteUrl);
                        if (!safePartnerUrl) {
                          return <span className="demo-analytics__muted">Panorama demo</span>;
                        }
                        return (
                          <a
                            href={safePartnerUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="demo-analytics__link"
                          >
                            {safePartnerUrl.replace(/^https?:\/\//, "")}
                            <ExternalLink size={12} className="demo-analytics__ext" aria-hidden />
                          </a>
                        );
                      })()}
                    </td>
                    <td>{row.impressions}</td>
                    <td>{row.clicks}</td>
                    <td>
                      <span className="demo-analytics__pill demo-analytics__pill--pending">{row.proofsPending} pend.</span>{" "}
                      <span className="demo-analytics__pill demo-analytics__pill--ok">{row.proofsVerified} ok</span>
                    </td>
                    <td className="demo-analytics__muted">
                      {row.lastImpressionAt ? new Date(row.lastImpressionAt).toLocaleString() : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h4 className="demo-analytics__recent-title">Recent events (click any row to inspect receipt)</h4>
          <div className="docs__table-scroll demo-analytics__scroll">
            <table className="docs__table demo-analytics__table demo-analytics__table--dense" aria-label="Recent impressions and clicks">
              <caption className="sr-only">Recent display ad impressions and clicks with correlation and proof status</caption>
              <thead>
                <tr>
                  <th scope="col">Time</th>
                  <th scope="col">Type</th>
                  <th scope="col">Placement</th>
                  <th scope="col">Correlation</th>
                  <th scope="col">Proof</th>
                </tr>
              </thead>
              <tbody>
                {data.recent.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="demo-analytics__muted">
                      No display events yet. Scroll the live slot above into view to record one.
                    </td>
                  </tr>
                ) : (
                  data.recent.map((r) => {
                    const isSelected = selectedEvent?.id === r.id;
                    return (
                      <tr
                        key={r.id}
                        onClick={() => setSelectedEvent(isSelected ? null : r)}
                        className={`cursor-pointer transition hover:bg-violet-500/15 ${
                          isSelected ? "bg-violet-500/20" : ""
                        }`}
                      >
                        <td className="demo-analytics__muted">
                          {r.receivedAt ? new Date(r.receivedAt).toLocaleString() : "—"}
                        </td>
                        <td>{r.type}</td>
                        <td>
                          <code className="demo-analytics__mono">{r.slotId}</code>
                        </td>
                        <td className="font-mono text-[11px]">{truncateCorr(r.correlationId)}</td>
                        <td>{r.proofStatus || "—"}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {selectedEvent ? (
            <div
              className="mt-4 rounded-xl border border-violet-400/40 bg-[#120733]/95 p-4 text-xs text-violet-100"
              role="region"
              aria-label="Event receipt inspector"
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-semibold text-sm text-emerald-200">
                  <ShieldCheck size={16} aria-hidden />
                  Receipt Inspector · {selectedEvent.id}
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedEvent(null)}
                  className="rounded-md border border-white/15 p-1 text-violet-200 hover:bg-white/10 cursor-pointer"
                  aria-label="Close receipt inspector"
                >
                  <X size={14} />
                </button>
              </div>
              <dl className="grid gap-2 sm:grid-cols-2">
                <div>
                  <dt className="text-violet-300/80">Placement</dt>
                  <dd className="font-mono break-all">{selectedEvent.slotId}</dd>
                </div>
                <div>
                  <dt className="text-violet-300/80">Campaign</dt>
                  <dd className="font-mono break-all">{selectedEvent.campaignId || "—"}</dd>
                </div>
                <div>
                  <dt className="text-violet-300/80">Decision ID</dt>
                  <dd className="font-mono break-all">{selectedEvent.decisionId || "—"}</dd>
                </div>
                <div>
                  <dt className="text-violet-300/80">Correlation ID</dt>
                  <dd className="font-mono break-all">{selectedEvent.correlationId || "—"}</dd>
                </div>
                <div>
                  <dt className="text-violet-300/80">Verification status</dt>
                  <dd className="font-semibold text-emerald-300">{selectedEvent.proofStatus || "pending"}</dd>
                </div>
                <div>
                  <dt className="text-violet-300/80">Privacy guarantee</dt>
                  <dd>0 PII fields stored (no IP, cookies, or wallet identity)</dd>
                </div>
              </dl>
              <div className="mt-3 flex flex-wrap gap-3 border-t border-white/10 pt-2.5">
                <Link href="/marketplace/protocol-status" className="text-violet-300 underline">
                  Inspect pipeline counters →
                </Link>
              </div>
            </div>
          ) : null}
        </>
      ) : loading ? (
        <p className="demo-analytics__muted">Loading analytics…</p>
      ) : null}
    </section>
  );
}
