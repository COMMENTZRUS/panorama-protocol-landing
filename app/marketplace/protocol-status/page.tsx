"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ShieldCheck, X } from "lucide-react";
import { DisplayAdAnalyticsLive } from "@/components/ad-network";
import {
  ProtocolStatusSummary,
  normalizeProtocolStatusSummary,
} from "@/lib/marketAnalytics";
import { resolveSaasApiUrl } from "@/lib/saasRoles";

const API_URL = resolveSaasApiUrl();
const RAW_POLL_MS = Number(process.env.NEXT_PUBLIC_PROTOCOL_STATUS_POLL_MS || 30000);
const POLL_MS = Number.isFinite(RAW_POLL_MS) && RAW_POLL_MS >= 10000 ? RAW_POLL_MS : 30000;
const VISIBILITY_REFRESH_MIN_GAP_MS = 10000;

const DEMO_SUMMARY = {
  events: 2,
  verifiedProofs: 1,
  settledIntents: 1,
  pendingIntents: 1,
  campaignsActive: 1,
  placementsActive: 1,
};

type StageKey =
  | "events"
  | "verifiedProofs"
  | "settledIntents"
  | "pendingIntents"
  | "campaignsActive"
  | "placementsActive";

const STAGE_DETAILS: Record<
  StageKey,
  { label: string; owner: string; checks: string; privacy: string }
> = {
  events: {
    label: "Incoming Ad Events",
    owner: "Panorama API (views & clicks)",
    checks: "Checks the signed ad ticket, placement ID, and real screen-visibility / playback numbers.",
    privacy: "No cookies, IP addresses, or personal viewer profiles stored in event records.",
  },
  verifiedProofs: {
    label: "Verified Proofs",
    owner: "Proof worker → RISC Zero 3.1 prover & verifier",
    checks:
      "Checks VIEWABILITY_V1, PLAYBACK_QUARTILES_V1, DYNAMIC_RENDER_V1, AGENT_CITATION_V1, HUMAN_TRAFFIC_V1, and CREATOR_ATTRIBUTION_V1 rules against allowed proof keys.",
    privacy: "Only anonymous, hashed delivery numbers enter the math proof.",
  },
  settledIntents: {
    label: "Paid Payouts",
    owner: "Settlement worker → Solana panorama-market",
    checks: "Sends 96.5% direct payouts (3.5% fee) and records verified receipts on Solana.",
    privacy: "On-chain records store hashed receipt IDs — never personal viewer details.",
  },
  pendingIntents: {
    label: "Queued Payouts",
    owner: "Panorama payout queue",
    checks: "Verified batches waiting for Solana confirmation or safe automatic retry.",
    privacy: "Same zero-personal-data format as completed payouts.",
  },
  campaignsActive: {
    label: "Active Campaigns",
    owner: "Advertiser Ads Manager & optimizer",
    checks: "Tracks live advertiser campaigns actively bidding across verified inventory within safety caps.",
    privacy: "Works strictly from aggregate campaign counts.",
  },
  placementsActive: {
    label: "Active Placements",
    owner: "Publisher & creator ad inventory",
    checks: "Tracks live verified display, video, dynamic, and agent placements receiving traffic.",
    privacy: "Scoped to publisher placement IDs — never tracks visitors across sites.",
  },
};

export default function ProtocolStatusPage() {
  const [summary, setSummary] = useState<ProtocolStatusSummary | null>(null);
  const [error, setError] = useState<string>("");
  const [selectedStage, setSelectedStage] = useState<StageKey | null>("verifiedProofs");
  const inFlightRef = useRef(false);
  const lastFetchedAtRef = useRef(0);

  const load = useCallback(async () => {
    if (inFlightRef.current) return;
    if (!API_URL) {
      setSummary(null);
      return;
    }
    inFlightRef.current = true;
    lastFetchedAtRef.current = Date.now();
    try {
      setError("");
      const res = await fetch(`${API_URL}/v1/status/summary`, { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setSummary((json?.data ?? json ?? null) as ProtocolStatusSummary | null);
        return;
      }
      if (res.status === 404) {
        const analyticsRes = await fetch(`${API_URL}/v1/display/analytics`, { cache: "no-store" });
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
            totals: {
              eventsTotal: impressions + clicks,
              proofsVerified: verifiedProofs,
              proofsPending: pendingIntents,
              settlementIntentsSettled: verifiedProofs,
              settlementIntentsPending: pendingIntents,
              campaignsActive: Array.isArray(data?.campaignRollup) ? data.campaignRollup.length : 0,
              placementsActive: Array.isArray(data?.placements) ? data.placements.length : 0,
            },
          });
          return;
        }
      }
      throw new Error(`Failed status fetch (${res.status})`);
    } catch (err: any) {
      setError(err?.message || String(err));
    } finally {
      inFlightRef.current = false;
    }
  }, []);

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
    const timer = setInterval(pollIfVisible, POLL_MS);
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", onVisibilityChange);
    }
    return () => {
      clearInterval(timer);
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", onVisibilityChange);
      }
    };
  }, [load]);

  const normalized = normalizeProtocolStatusSummary(summary);
  const hasLiveData = normalized.hasLiveData;

  const effective: Record<StageKey, number> = hasLiveData
    ? {
        events: normalized.events,
        verifiedProofs: normalized.verifiedProofs,
        settledIntents: normalized.settledIntents,
        pendingIntents: normalized.pendingIntents,
        campaignsActive: normalized.campaignsActive,
        placementsActive: normalized.placementsActive,
      }
    : DEMO_SUMMARY;

  const activeStageMeta = selectedStage ? STAGE_DETAILS[selectedStage] : null;

  return (
    <main className="min-h-screen w-full min-w-0 max-w-full overflow-x-hidden bg-main_background text-slate-100 p-4 sm:p-8">
      <h1 className="text-2xl font-semibold mb-2">Panorama Protocol Status</h1>
      <p className="text-slate-300 mb-4">
        Live public pipeline counters from <code>GET /v1/status/summary</code>. Click any counter card or recent event
        row below to see how each step verifies real views and clicks without storing personal viewer info.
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
