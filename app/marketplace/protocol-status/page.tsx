"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { getApiBaseUrl } from "@/lib/security";

const API_URL = getApiBaseUrl();
const RAW_POLL_MS = Number(process.env.NEXT_PUBLIC_PROTOCOL_STATUS_POLL_MS || 5000);
const POLL_MS = Number.isFinite(RAW_POLL_MS) && RAW_POLL_MS >= 3000 ? RAW_POLL_MS : 5000;

type StatusSummary = {
  counts?: {
    events?: number;
    settledIntents?: number;
    pendingIntents?: number;
    verifiedProofs?: number;
    optimizerActions?: number;
    attributionRecords?: number;
  };
  updatedAt?: string;
  // Backward-compatible aggregate fields if market-api returns flat counts
  events?: number;
  settledIntents?: number;
  pendingIntents?: number;
  verifiedProofs?: number;
  optimizerActions?: number;
  attributionRecords?: number;
};

const DEMO_SUMMARY = {
  events: 2,
  settledIntents: 1,
  pendingIntents: 1,
  verifiedProofs: 1,
  optimizerActions: 1,
  attributionRecords: 1,
};

export default function ProtocolStatusPage() {
  const [summary, setSummary] = useState<StatusSummary | null>(null);
  const [error, setError] = useState<string>("");

  const load = useCallback(async () => {
    if (!API_URL) {
      setSummary(null);
      return;
    }
    try {
      setError("");
      const res = await fetch(`${API_URL}/v1/status/summary`);
      if (!res.ok) {
        throw new Error(`Failed status fetch (${res.status})`);
      }
      const json = await res.json();
      setSummary(json?.data ?? json ?? null);
    } catch (err: any) {
      setError(err?.message || String(err));
    }
  }, []);

  useEffect(() => {
    void load();
    const timer = setInterval(() => {
      void load();
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [load]);

  const counts = summary?.counts ?? summary;
  const hasLiveData =
    Boolean(counts) &&
    ((counts?.events ?? 0) > 0 ||
      (counts?.settledIntents ?? 0) > 0 ||
      (counts?.pendingIntents ?? 0) > 0 ||
      (counts?.optimizerActions ?? 0) > 0);

  const effective = hasLiveData
    ? {
        events: Number(counts?.events ?? 0),
        settledIntents: Number(counts?.settledIntents ?? 0),
        pendingIntents: Number(counts?.pendingIntents ?? 0),
        verifiedProofs: Number(counts?.verifiedProofs ?? 0),
        optimizerActions: Number(counts?.optimizerActions ?? 0),
        attributionRecords: Number(counts?.attributionRecords ?? 0),
      }
    : DEMO_SUMMARY;

  return (
    <main className="min-h-screen w-full min-w-0 max-w-full overflow-x-hidden bg-main_background text-slate-100 p-4 sm:p-8">
      <div className="mb-6 flex gap-3 flex-wrap">
        <Link
          href="/marketplace"
          className="border border-violet-400/40 text-slate-200 rounded px-3 py-2 text-sm"
        >
          Marketplace
        </Link>
        <Link
          href="/marketplace/protocol-status"
          className="bg-violet-600 text-white rounded px-3 py-2 text-sm font-medium"
        >
          Protocol Status
        </Link>
        <Link href="/roadmap" className="border border-violet-400/40 text-slate-200 rounded px-3 py-2 text-sm">
          Roadmap
        </Link>
        <Link href="/docs#roadmap" className="border border-violet-400/40 text-slate-200 rounded px-3 py-2 text-sm">
          Docs roadmap
        </Link>
      </div>
      <h1 className="text-2xl font-semibold mb-2">Panorama Protocol Status</h1>
      <p className="text-slate-300 mb-6">
        Sanitized public pipeline counters from <code>GET /v1/status/summary</code>. Detailed trace and debug records
        require operator authentication.
      </p>
      <p className="text-slate-400 text-sm mb-4">Auto-refreshing every {Math.round(POLL_MS / 1000)}s.</p>
      {!hasLiveData ? (
        <p className="text-amber-300 text-sm mb-4">
          Showing demo protocol counters until live API summary metrics are available.
        </p>
      ) : null}

      <button
        type="button"
        className="mb-6 bg-violet-600 hover:bg-violet-500 px-4 py-2 rounded"
        onClick={() => void load()}
      >
        Refresh
      </button>

      {error ? <div className="text-red-300 mb-4">Error: {error}</div> : null}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard label="Ingested Events" value={effective.events} />
        <StatCard label="Verified Proofs" value={effective.verifiedProofs} />
        <StatCard label="Settled Intents" value={effective.settledIntents} />
        <StatCard label="Pending Intents" value={effective.pendingIntents} />
        <StatCard label="Optimizer Actions" value={effective.optimizerActions} />
        <StatCard label="Attribution Records" value={effective.attributionRecords} />
      </div>
    </main>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded border border-violet-400/30 bg-violet-900/20 p-4">
      <div className="text-slate-300 text-sm">{label}</div>
      <div className="text-2xl font-semibold mt-1">{value}</div>
    </div>
  );
}
