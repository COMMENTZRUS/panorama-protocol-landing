"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ShieldCheck, X } from "lucide-react";
import { DisplayAdAnalyticsLive } from "@/components/ad-network";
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

type StageKey =
  | "events"
  | "verifiedProofs"
  | "settledIntents"
  | "pendingIntents"
  | "optimizerActions"
  | "attributionRecords";

const STAGE_DETAILS: Record<
  StageKey,
  { label: string; owner: string; checks: string; privacy: string }
> = {
  events: {
    label: "Ingested Events",
    owner: "market-api (:4010) · POST /ingest/impression & /ingest/click",
    checks: "Validates signed decisionToken, correlationId, placementId, and consent-gated viewability/quartile context.",
    privacy: "Zero raw IP addresses, cookies, or wallet identities stored in event journals.",
  },
  verifiedProofs: {
    label: "Verified Proofs",
    owner: "proof-worker → risc0-prover (:4020) → verifier-api (:4011)",
    checks: "Runs VIEWABILITY_V1 / PLAYBACK_QUARTILES_V1 rules and confirms receipts against allowed image IDs.",
    privacy: "Only hashed, policy-safe delivery inputs enter the RISC Zero guest journal.",
  },
  settledIntents: {
    label: "Settled Intents",
    owner: "settlement worker (svm / svmSim / dryRun) → Solana panorama-market",
    checks: "Records verified payout receipts on Solana via Anchor record_settlement or SPL Memo.",
    privacy: "On-chain PDAs store hashed intent/event/proof digests—never viewer profiles.",
  },
  pendingIntents: {
    label: "Pending Intents",
    owner: "market-api settlement queue",
    checks: "Verified batches awaiting Solana transaction confirmation or retry with idempotency keys.",
    privacy: "Same PII-free settlement payload structure as settled intents.",
  },
  optimizerActions: {
    label: "Optimizer Actions",
    owner: "optimizer-agent",
    checks: "Evaluates verified campaign delivery and applies bounded pacing/budget adjustments within safety caps.",
    privacy: "Operates purely on aggregated campaign performance counts.",
  },
  attributionRecords: {
    label: "Attribution Records",
    owner: "market-api attribution ledger",
    checks: "Links verified impressions and clicks to downstream campaign conversions by correlationId.",
    privacy: "Cohort-level and correlation-scoped—no cross-site user profiling.",
  },
};

export default function ProtocolStatusPage() {
  const [summary, setSummary] = useState<StatusSummary | null>(null);
  const [error, setError] = useState<string>("");
  const [selectedStage, setSelectedStage] = useState<StageKey | null>("verifiedProofs");

  const load = useCallback(async () => {
    if (!API_URL) {
      setSummary(null);
      return;
    }
    try {
      setError("");
      const res = await fetch(`${API_URL}/v1/status/summary`);
      if (res.ok) {
        const json = await res.json();
        setSummary(json?.data ?? json ?? null);
        return;
      }
      if (res.status === 404) {
        const analyticsRes = await fetch(`${API_URL}/v1/display/analytics`);
        if (analyticsRes.ok) {
          const analyticsJson = await analyticsRes.json();
          const data = analyticsJson?.data ?? analyticsJson;
          const totals = data?.totals ?? {};
          const impressions = Number(totals.impressions ?? 0);
          const clicks = Number(totals.clicks ?? 0);
          const verifiedProofs = Number(totals.proofsVerified ?? 0);
          const pendingIntents = Number(totals.proofsPending ?? 0);
          setSummary({
            updatedAt: data?.updatedAt,
            counts: {
              events: impressions + clicks,
              verifiedProofs,
              settledIntents: verifiedProofs,
              pendingIntents,
              optimizerActions: 0,
              attributionRecords: clicks,
            },
          });
          return;
        }
      }
      throw new Error(`Failed status fetch (${res.status})`);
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

  const effective: Record<StageKey, number> = hasLiveData
    ? {
        events: Number(counts?.events ?? 0),
        settledIntents: Number(counts?.settledIntents ?? 0),
        pendingIntents: Number(counts?.pendingIntents ?? 0),
        verifiedProofs: Number(counts?.verifiedProofs ?? 0),
        optimizerActions: Number(counts?.optimizerActions ?? 0),
        attributionRecords: Number(counts?.attributionRecords ?? 0),
      }
    : DEMO_SUMMARY;

  const activeStageMeta = selectedStage ? STAGE_DETAILS[selectedStage] : null;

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
        <Link
          href="/marketplace/splits"
          className="border border-violet-400/40 text-slate-200 rounded px-3 py-2 text-sm"
        >
          Revenue Splits &amp; Data Unions
        </Link>
        <Link href="/demo" className="border border-violet-400/40 text-slate-200 rounded px-3 py-2 text-sm">
          Live Demo
        </Link>
        <Link href="/roadmap" className="border border-violet-400/40 text-slate-200 rounded px-3 py-2 text-sm">
          Roadmap
        </Link>
      </div>

      <h1 className="text-2xl font-semibold mb-2">Panorama Protocol Status</h1>
      <p className="text-slate-300 mb-4">
        Sanitized public pipeline counters from <code>GET /v1/status/summary</code>. Click any counter card or recent
        event row below to inspect how that stage verifies delivery without storing PII.
      </p>
      <div className="mb-5 flex flex-wrap items-center gap-3 text-sm">
        <button
          type="button"
          className="bg-violet-600 hover:bg-violet-500 px-4 py-1.5 rounded font-medium cursor-pointer"
          onClick={() => void load()}
        >
          Refresh
        </button>
        <span className="text-slate-400">Auto-refreshing every {Math.round(POLL_MS / 1000)}s.</span>
        {!hasLiveData ? (
          <span className="text-amber-300 text-xs">
            Showing sample counters until live API summary metrics respond.
          </span>
        ) : null}
      </div>

      {error ? <div className="text-red-300 mb-4 text-sm">API status note: {error}</div> : null}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        {(Object.keys(STAGE_DETAILS) as StageKey[]).map((key) => (
          <StatCard
            key={key}
            label={STAGE_DETAILS[key].label}
            value={effective[key]}
            selected={selectedStage === key}
            onSelect={() => setSelectedStage(selectedStage === key ? null : key)}
          />
        ))}
      </div>

      {selectedStage && activeStageMeta ? (
        <section
          className="mb-8 rounded-xl border border-violet-400/40 bg-violet-950/35 p-4 text-sm"
          aria-label="Pipeline stage inspector"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-semibold text-emerald-200">
              <ShieldCheck size={16} aria-hidden />
              Stage Inspector: {activeStageMeta.label} ({effective[selectedStage]})
            </div>
            <button
              type="button"
              onClick={() => setSelectedStage(null)}
              className="rounded border border-white/15 p-1 text-slate-300 hover:bg-white/10 cursor-pointer"
              aria-label="Close stage inspector"
            >
              <X size={14} />
            </button>
          </div>
          <dl className="grid gap-2 text-xs sm:grid-cols-3">
            <div>
              <dt className="text-violet-300/80 mb-0.5">Owned by</dt>
              <dd className="font-mono text-slate-100">{activeStageMeta.owner}</dd>
            </div>
            <div>
              <dt className="text-violet-300/80 mb-0.5">What it verifies</dt>
              <dd className="text-slate-200">{activeStageMeta.checks}</dd>
            </div>
            <div>
              <dt className="text-violet-300/80 mb-0.5">Privacy boundary</dt>
              <dd className="text-emerald-200/90">{activeStageMeta.privacy}</dd>
            </div>
          </dl>
        </section>
      ) : null}

      <DisplayAdAnalyticsLive
        apiUrl={API_URL}
        pollMs={POLL_MS}
        title="Live placement activity & click-to-inspect receipts"
      />
    </main>
  );
}

function StatCard({
  label,
  value,
  selected,
  onSelect,
}: {
  label: string;
  value: number;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`text-left rounded-lg border p-4 transition cursor-pointer ${
        selected
          ? "border-emerald-400/60 bg-violet-900/45 shadow-md"
          : "border-violet-400/30 bg-violet-900/20 hover:border-violet-300/60"
      }`}
    >
      <div className="flex items-center justify-between text-slate-300 text-sm">
        <span>{label}</span>
        <span className="text-[11px] text-violet-300/80">{selected ? "Inspecting" : "Inspect →"}</span>
      </div>
      <div className="text-2xl font-semibold mt-1 text-white">{value}</div>
    </button>
  );
}
