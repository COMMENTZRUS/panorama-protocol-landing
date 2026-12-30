"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  fetchPublisherAnalytics,
  type PublisherAnalyticsPayload,
} from "@/lib/marketAnalytics";

const DEFAULT_PUBLISHER = "pub_topnews_network";

export default function PublisherAnalyticsContent() {
  const [publisherId, setPublisherId] = useState(DEFAULT_PUBLISHER);
  const [publisherKey, setPublisherKey] = useState("");
  const [data, setData] = useState<PublisherAnalyticsPayload | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const reqIdRef = useRef(0);

  const load = useCallback(async (targetPublisherId: string, key?: string) => {
    if (!targetPublisherId.trim()) return;
    const reqId = ++reqIdRef.current;
    setLoading(true);
    setError("");
    try {
      const payload = await fetchPublisherAnalytics(targetPublisherId.trim(), {
        publisherKey: key?.trim() || undefined,
      });
      if (reqId !== reqIdRef.current) return;
      setData(payload);
    } catch (e: unknown) {
      if (reqId !== reqIdRef.current) return;
      setError(e instanceof Error ? e.message : String(e));
      setData(null);
    } finally {
      if (reqId === reqIdRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(DEFAULT_PUBLISHER);
  }, [load]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void load(publisherId, publisherKey);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-100">Publisher analytics</h1>
        <p className="text-slate-400 text-sm mt-1">
          Read-only rollup from{" "}
          <code className="text-violet-300">
            GET /v1/publisher/:publisherId/analytics
          </code>
          . Optional API key when{" "}
          <code className="text-violet-300">PUBLISHER_ANALYTICS_KEYS</code> is
          configured on market-api.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid gap-3 sm:grid-cols-2 rounded border border-violet-400/25 bg-violet-950/20 p-4"
      >
        <label className="text-xs text-slate-400">
          Publisher ID
          <input
            className="mt-1 w-full bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm text-slate-100 font-mono"
            value={publisherId}
            onChange={(e) => setPublisherId(e.target.value)}
          />
        </label>
        <label className="text-xs text-slate-400">
          Publisher key (optional)
          <input
            type="password"
            autoComplete="off"
            className="mt-1 w-full bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm text-slate-100 font-mono"
            value={publisherKey}
            onChange={(e) => setPublisherKey(e.target.value)}
            placeholder="X-Panorama-Publisher-Key"
          />
        </label>
        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={loading}
            className="text-sm px-3 py-1.5 rounded bg-violet-600 text-white hover:bg-violet-500 disabled:opacity-50"
          >
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>
      </form>

      {error ? (
        <p className="text-red-300 text-sm" role="alert">
          {error}
        </p>
      ) : null}

      {loading && !data ? (
        <p className="text-slate-400 text-sm">Loading publisher analytics…</p>
      ) : null}

      {data ? (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              ["Impressions", data.totals.impressions],
              ["Clicks", data.totals.clicks],
              ["CTR", `${(data.totals.ctr * 100).toFixed(2)}%`],
              ["Proof coverage", `${(data.totals.proofCoverage * 100).toFixed(1)}%`],
            ].map(([label, value]) => (
              <div
                key={String(label)}
                className="rounded border border-violet-400/20 bg-black/20 p-3"
              >
                <div className="text-xs text-slate-400">{label}</div>
                <div className="text-lg font-semibold tabular-nums">{value}</div>
              </div>
            ))}
          </div>
          <div className="overflow-x-auto rounded border border-violet-400/25 bg-violet-950/20">
            <table className="min-w-full text-left text-sm text-slate-200">
              <caption className="sr-only">Publisher placements impressions, clicks, and CTR</caption>
              <thead className="border-b border-violet-400/20 text-slate-300 text-xs uppercase">
                <tr>
                  <th scope="col" className="px-3 py-2">Placement</th>
                  <th scope="col" className="px-3 py-2 text-right">Imps</th>
                  <th scope="col" className="px-3 py-2 text-right">Clicks</th>
                  <th scope="col" className="px-3 py-2 text-right">CTR</th>
                </tr>
              </thead>
              <tbody>
                {data.placements.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-3 py-4 text-center text-slate-400">
                      No placements found for this publisher.
                    </td>
                  </tr>
                ) : (
                  data.placements.map((p) => (
                    <tr key={p.placementId} className="border-b border-violet-400/10">
                      <td className="px-3 py-2">
                        <div>{p.name}</div>
                        <div className="text-xs font-mono text-slate-400">
                          {p.placementId}
                        </div>
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {p.impressions}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {p.clicks}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {(p.ctr * 100).toFixed(2)}%
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-slate-400">Updated {data.updatedAt}</p>
        </>
      ) : null}

      <p className="text-xs text-slate-400">
        Operator tools:{" "}
        <Link href="/marketplace/operator" className="text-sky-400 hover:underline">
          /marketplace/operator
        </Link>
        {" · "}
        <Link href="/marketplace/analytics" className="text-sky-400 hover:underline">
          /marketplace/analytics
        </Link>
      </p>
    </div>
  );
}
