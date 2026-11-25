"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Activity, BarChart3, ExternalLink, RefreshCw } from "lucide-react";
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

export function DisplayAdAnalyticsLive({
  apiUrl,
  pollMs = 4000,
  title = "Live display analytics",
}: {
  apiUrl: string;
  pollMs?: number;
  title?: string;
}) {
  const safeApiBase = sanitizeExternalUrl(apiUrl);
  const base = safeApiBase ? safeApiBase.replace(/\/$/, "") : "";
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!base) {
      setLoading(false);
      setError("NEXT_PUBLIC_API_URL is not configured");
      return;
    }
    try {
      setError(null);
      const res = await fetch(`${base}/v1/display/analytics`);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const json = (await res.json()) as { data?: AnalyticsResponse };
      if (!json?.data) throw new Error("Invalid analytics payload");
      setData(json.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [base]);

  useEffect(() => {
    void load();
    const t = setInterval(() => void load(), pollMs);
    return () => clearInterval(t);
  }, [load, pollMs]);

  return (
    <section className="demo-analytics" aria-label={title}>
      <header className="demo-analytics__header">
        <div className="demo-analytics__title-row">
          <BarChart3 className="demo-analytics__icon" size={22} aria-hidden />
          <div>
            <h3 className="demo-analytics__title">{title}</h3>
            <p className="demo-analytics__subtitle">
              Pulled from <code className="demo-analytics__code">GET /v1/display/analytics</code> on your{" "}
              <code className="demo-analytics__code">market-api</code>. When Comment Protocol or TopNews embeds the
              same placement IDs against this API, counts appear here in near real time.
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
          <strong>Cannot load analytics.</strong> {error} — ensure <code>market-api</code> is running and{" "}
          <code>NEXT_PUBLIC_API_URL</code> matches its origin (e.g. <code>http://localhost:4010</code>).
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
              <thead>
                <tr>
                  <th>Placement</th>
                  <th>Partner</th>
                  <th>Impr.</th>
                  <th>Clicks</th>
                  <th>Proof</th>
                  <th>Last impression</th>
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

          <h4 className="demo-analytics__recent-title">Recent events (all tracked placements)</h4>
          <div className="docs__table-scroll demo-analytics__scroll">
            <table className="docs__table demo-analytics__table demo-analytics__table--dense" aria-label="Recent impressions and clicks">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Type</th>
                  <th>Placement</th>
                  <th>Correlation</th>
                  <th>Proof</th>
                </tr>
              </thead>
              <tbody>
                {data.recent.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="demo-analytics__muted">
                      No display events yet. Fire an impression from the live slot above or from an embedded partner
                      unit.
                    </td>
                  </tr>
                ) : (
                  data.recent.map((r) => (
                    <tr key={r.id}>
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
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      ) : loading ? (
        <p className="demo-analytics__muted">Loading analytics…</p>
      ) : null}
    </section>
  );
}
