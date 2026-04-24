"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4010";
const POLL_MS = Number(process.env.NEXT_PUBLIC_PROTOCOL_STATUS_POLL_MS || 5000);

type Snapshot = {
  events?: { id?: string; type?: string; timestamp?: string; correlationId?: string }[];
  settlementIntents?: { status?: string; txRef?: string; eventId?: string; correlationId?: string }[];
  proofs?: Record<
    string,
    { eventId?: string; status?: string; proofHash?: string; correlationId?: string; verifiedAt?: string }
  >;
  optimizerActions?: { id?: string; type?: string; reason?: string; createdAt?: string }[];
  attributionRecords?: { id?: string; proofEventId?: string; campaignId?: string; correlationId?: string }[];
};

const DEMO_STATE: Snapshot = {
  events: [
    { id: "evt_demo_001", type: "impression_signed", timestamp: new Date().toISOString(), correlationId: "demo-corr-001" },
    { id: "evt_demo_002", type: "click_verified", timestamp: new Date().toISOString(), correlationId: "demo-corr-002" },
  ],
  settlementIntents: [
    { status: "settled_dry_run", txRef: "dryrun:settle_001", eventId: "evt_demo_001", correlationId: "demo-corr-001" },
    { status: "created", txRef: "-", eventId: "evt_demo_002", correlationId: "demo-corr-002" },
  ],
  proofs: {
    evt_demo_001: {
      eventId: "evt_demo_001",
      status: "verified",
      proofHash: "demo-proof-hash-001",
      correlationId: "demo-corr-001",
      verifiedAt: new Date().toISOString(),
    },
  },
  optimizerActions: [{ id: "opt_demo_001", type: "tighten_pacing", reason: "budget_near_cap", createdAt: new Date().toISOString() }],
  attributionRecords: [{ id: "attr_demo_001", proofEventId: "evt_demo_001", campaignId: "cmp_demo_01", correlationId: "demo-corr-001" }],
};

export default function ProtocolStatusPage() {
  const [state, setState] = useState<Snapshot | null>(null);
  const [error, setError] = useState<string>("");
  const [selectedCorrelation, setSelectedCorrelation] = useState<string>("");

  async function load() {
    try {
      setError("");
      const res = await fetch(`${API_URL}/debug/state`);
      if (!res.ok) {
        throw new Error(`Failed status fetch (${res.status})`);
      }
      const data = await res.json();
      setState(data);
    } catch (err: any) {
      setError(err?.message || String(err));
    }
  }

  useEffect(() => {
    load();
    const timer = setInterval(() => {
      load();
    }, POLL_MS);
    return () => clearInterval(timer);
  }, []);

  const hasLiveData =
    !!state &&
    ((state.events && state.events.length > 0) ||
      (state.settlementIntents && state.settlementIntents.length > 0) ||
      (state.optimizerActions && state.optimizerActions.length > 0));

  const effectiveState = hasLiveData ? state : DEMO_STATE;

  const events = effectiveState?.events?.length || 0;
  const settled =
    effectiveState?.settlementIntents?.filter((x) => String(x.status || "").startsWith("settled"))
      .length || 0;
  const optimizerActions = effectiveState?.optimizerActions?.length || 0;
  const attribution = effectiveState?.attributionRecords?.length || 0;
  const pending =
    effectiveState?.settlementIntents?.filter((x) => String(x.status || "") === "created").length || 0;

  const allCorrelations = Array.from(
    new Set(
      [
        ...(effectiveState?.events || []).map((x) => String(x.correlationId || "").trim()),
        ...(effectiveState?.settlementIntents || []).map((x) => String(x.correlationId || "").trim()),
        ...Object.values(effectiveState?.proofs || {}).map((x) => String(x?.correlationId || "").trim()),
        ...(effectiveState?.attributionRecords || []).map((x) => String(x.correlationId || "").trim()),
      ].filter(Boolean)
    )
  )
    .slice(-20)
    .reverse();

  const corrMatch = (value?: string) => {
    if (!selectedCorrelation) return true;
    return String(value || "").trim() === selectedCorrelation;
  };

  const recentOptimizer = (effectiveState?.optimizerActions || []).slice(-5).reverse();
  const recentSettled = (effectiveState?.settlementIntents || [])
    .filter((x) => corrMatch(x.correlationId))
    .filter((x) => String(x.status || "").startsWith("settled"))
    .slice(-5)
    .reverse();
  const recentEvents = (effectiveState?.events || [])
    .filter((x) => corrMatch(x.correlationId))
    .slice(-5)
    .reverse();
  const recentProofs = Object.values(effectiveState?.proofs || {})
    .filter((x) => corrMatch(x?.correlationId))
    .filter((x) => x && String(x.status || "") === "verified")
    .slice(-5)
    .reverse();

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
      <p className="text-slate-300 mb-6">Live local stack health and pipeline counters.</p>
      <p className="text-slate-400 text-sm mb-4">Auto-refreshing every {Math.round(POLL_MS / 1000)}s.</p>
      {!hasLiveData ? (
        <p className="text-amber-300 text-sm mb-4">
          Showing demo protocol data until live API events are available.
        </p>
      ) : null}

      <button
        className="mb-6 bg-violet-600 hover:bg-violet-500 px-4 py-2 rounded"
        onClick={load}
      >
        Refresh
      </button>

      {error ? <div className="text-red-300">Error: {error}</div> : null}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <StatCard label="Ingested Events" value={events} />
        <StatCard label="Settled Intents" value={settled} />
        <StatCard label="Pending Intents" value={pending} />
        <StatCard label="Optimizer Actions" value={optimizerActions} />
        <StatCard label="Attribution Records" value={attribution} />
      </div>

      <div className="mt-4 rounded border border-violet-400/30 bg-violet-900/20 p-4">
        <div className="text-slate-200 font-medium mb-2">Trace Explorer</div>
        <div className="text-xs text-slate-300 mb-2">
          Click a correlation ID to filter events, proofs, settlements, and attribution.
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            className={`px-2 py-1 rounded text-xs ${
              selectedCorrelation ? "bg-slate-700 text-slate-100" : "bg-violet-600 text-white"
            }`}
            onClick={() => setSelectedCorrelation("")}
          >
            All traces
          </button>
          {allCorrelations.map((corr) => (
            <button
              key={corr}
              className={`px-2 py-1 rounded text-xs ${
                selectedCorrelation === corr
                  ? "bg-violet-600 text-white"
                  : "bg-black/30 text-slate-200 hover:bg-black/40"
              }`}
              onClick={() => setSelectedCorrelation(corr)}
            >
              {truncateCorr(corr)}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-6">
        <FeedCard
          title="Recent Events"
          rows={recentEvents.map(
            (e) =>
              `${e.type || "event"} · ${e.id || "-"} · corr:${truncateCorr(e.correlationId)}`
          )}
        />
        <FeedCard
          title="Recent Settlements"
          rows={recentSettled.map(
            (s) => `${s.eventId || "-"} · ${s.txRef || "-"} · corr:${truncateCorr(s.correlationId)}`
          )}
        />
        <FeedCard
          title="Recent Proofs"
          rows={recentProofs.map(
            (p) => `${p.eventId || "-"} · ${p.status || "-"} · corr:${truncateCorr(p.correlationId)}`
          )}
        />
        <FeedCard
          title="Optimizer Decisions"
          rows={recentOptimizer.map((o) => `${o.type || "action"} · ${o.reason || "-"}`)}
        />
        <FeedCard
          title="Attribution"
          rows={(effectiveState?.attributionRecords || [])
            .filter((a) => corrMatch(a.correlationId))
            .slice(-5)
            .reverse()
            .map(
              (a) =>
                `${a.proofEventId || "-"} · ${a.campaignId || "-"} · corr:${truncateCorr(a.correlationId)}`
            )}
        />
      </div>
    </main>
  );
}

function truncateCorr(value?: string) {
  const corr = String(value || "").trim();
  if (!corr) return "-";
  if (corr.length <= 16) return corr;
  return `${corr.slice(0, 8)}...${corr.slice(-6)}`;
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded border border-violet-400/30 bg-violet-900/20 p-4">
      <div className="text-slate-300 text-sm">{label}</div>
      <div className="text-2xl font-semibold mt-1">{value}</div>
    </div>
  );
}

function FeedCard({ title, rows }: { title: string; rows: string[] }) {
  return (
    <div className="rounded border border-violet-400/30 bg-violet-900/20 p-4">
      <div className="text-slate-200 font-medium mb-2">{title}</div>
      {rows.length === 0 ? (
        <div className="text-slate-300 text-sm">No data yet.</div>
      ) : (
        <div className="space-y-2">
          {rows.map((row, idx) => (
            <div
              key={`${title}-${idx}`}
              className="text-xs text-slate-300 bg-black/20 rounded px-2 py-1 break-words"
            >
              {row}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

