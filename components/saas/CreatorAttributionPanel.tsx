"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ExternalLink,
  Lock,
  Plus,
  Scale,
  ShieldCheck,
  Sparkles,
  Split,
  Trash2,
  Upload,
} from "lucide-react";
import type { WorkspaceUserContext } from "@/components/saas/WorkspaceShell";
import { FtdpZeroPiiBadge } from "@/components/saas/FtdpZeroPiiBadge";
import { FtdpLegalConsentBox } from "@/components/saas/FtdpLegalConsentBox";
import { DonutBreakdownChart, KpiGlowCard } from "@/components/saas/DashboardCharts";
import {
  SAAS_FORM_CARD_STYLE,
  SAAS_INPUT_STYLE,
  SAAS_KPI_GRID_STYLE,
  SAAS_LABEL_STYLE,
  SAAS_SUBCARD_STYLE,
  SAAS_TABLE_STYLE,
  SAAS_TD_STYLE,
  SAAS_THEAD_ROW_STYLE,
  SAAS_TH_STYLE,
  SAAS_TR_STYLE,
  SAAS_TWO_COL_GRID_STYLE,
  SaasBanner,
  SaasButton,
  SaasCard,
  SaasFilterPill,
  SaasStatusBadge,
} from "@/components/saas/saasUi";
import {
  CreatorAttributionCampaign,
  CreatorAttributionChannel,
  CreatorAttributionModel,
  CreatorAttributionSimulationPayload,
  getErrorMessage,
  saasFetchJson,
} from "@/lib/saasApi";
import {
  HashedCohortBuildResult,
  MAX_COHORT_CSV_BYTES,
  buildHashedCohortRows,
} from "@/lib/creatorAttributionHash";
import {
  isNonZeroSolanaAddress,
  sanitizeArweaveUrl,
  sanitizeExternalUrl,
  sanitizeSolscanTxUrl,
} from "@/lib/security";

export interface CreatorAttributionPanelProps {
  ctx: WorkspaceUserContext;
  apiUrl: string;
  ownerHeaders?: Record<string, string>;
  mode?: "creator" | "advertiser";
  onDataMutated?: () => void;
}

const CHANNEL_LABELS: Record<CreatorAttributionChannel, string> = {
  youtube: "YouTube",
  podcast: "Podcast",
  newsletter: "Newsletter / Substack",
  ugc: "UGC Video",
};

const MODEL_META: Record<
  CreatorAttributionModel,
  { label: string; desc: string }
> = {
  position_based: {
    label: "Position-Based (40 / 20 / 40)",
    desc: "40% discovery intro · 20% mid-funnel assist · 40% final closer",
  },
  time_decay: {
    label: "Time-Decay",
    desc: "Weighted toward touchpoints closest to purchase while still crediting discovery",
  },
  equal_multi_touch: {
    label: "Equal Multi-Touch",
    desc: "Every verified touchpoint in the buyer journey earns equal credit",
  },
};

const DONUT_COLORS = ["#f472b6", "#60a5fa", "#34d399", "#fbbf24", "#a78bfa", "#2dd4bf"];
const FTDP_CLEAN_ROOM_SPEC_URL = "https://fairtradedata.org/#data-attacks";

function shortHex(raw: string | null | undefined): string {
  const s = String(raw || "").trim();
  if (!s) return "pending";
  return s.length <= 16 ? s : `${s.slice(0, 8)}…${s.slice(-6)}`;
}

interface RosterDraft {
  handle: string;
  channel: CreatorAttributionChannel;
  role: "intro" | "assist" | "closer";
  wallet: string;
}

export function CreatorAttributionPanel({
  ctx,
  apiUrl,
  ownerHeaders,
  mode = "creator",
  onDataMutated,
}: CreatorAttributionPanelProps) {
  const accent = mode === "advertiser" ? "#60a5fa" : "#34d399";
  const [campaigns, setCampaigns] = useState<CreatorAttributionCampaign[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Interactive Sandbox Simulator state
  const [viewSource, setViewSource] = useState<"campaign" | "simulator">("campaign");
  const [simModel, setSimModel] = useState<CreatorAttributionModel>("position_based");
  const [simBudget, setSimBudget] = useState<number>(10000);
  const [simLoading, setSimLoading] = useState(false);
  const [simResult, setSimResult] = useState<CreatorAttributionSimulationPayload | null>(null);
  const simBudgetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Clean-room launcher state
  const [showCreateForm, setShowCreateForm] = useState(mode === "advertiser");
  const [brandName, setBrandName] = useState("");
  const [title, setTitle] = useState("");
  const [model, setModel] = useState<CreatorAttributionModel>("position_based");
  const [roasBudgetUsdc, setRoasBudgetUsdc] = useState("10000");
  const [minK, setMinK] = useState("10");
  const [creating, setCreating] = useState(false);
  const [roster, setRoster] = useState<RosterDraft[]>([
    { handle: "@newsletter_lead", channel: "newsletter", role: "intro", wallet: "" },
    { handle: "@podcast_host", channel: "podcast", role: "assist", wallet: "" },
    { handle: "@youtube_closer", channel: "youtube", role: "closer", wallet: "" },
  ]);

  // Browser-side salted email hasher state
  const [rawEmailText, setRawEmailText] = useState("");
  const [cohortRole, setCohortRole] = useState<"creator" | "brand">(
    mode === "advertiser" ? "brand" : "creator"
  );
  const [cohortCreatorId, setCohortCreatorId] = useState("");
  const [cohortChannel, setCohortChannel] = useState<CreatorAttributionChannel>("newsletter");
  const [cohortTopic, setCohortTopic] = useState("web3");
  const [cohortRevenue, setCohortRevenue] = useState("120");
  const [hashedPreview, setHashedPreview] = useState<HashedCohortBuildResult | null>(null);
  const [hashing, setHashing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [proving, setProving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadCampaigns = useCallback(async () => {
    if (!ctx.isAuthenticated) {
      setCampaigns([]);
      setSelectedId("");
      return;
    }
    setLoading(true);
    try {
      const json = await saasFetchJson<{ data?: CreatorAttributionCampaign[] }>(
        `${apiUrl}/v1/creator-attribution/campaigns`,
        {
          headers: ownerHeaders,
          fallbackError: "Could not load creator attribution campaigns",
        }
      );
      const list = Array.isArray(json?.data) ? json.data : [];
      setCampaigns(list);
      setSelectedId((prev) => (prev && list.some((c) => c.id === prev) ? prev : list[0]?.id || ""));
    } catch (err) {
      setError(getErrorMessage(err, "Could not load attribution rooms"));
    } finally {
      setLoading(false);
    }
  }, [apiUrl, ctx.isAuthenticated, ownerHeaders]);

  useEffect(() => {
    void loadCampaigns();
  }, [loadCampaigns]);

  const activeCampaign = useMemo(
    () => campaigns.find((c) => c.id === selectedId) || campaigns[0] || null,
    [campaigns, selectedId]
  );
  const activeCampaignId = activeCampaign?.id || "";

  // P1-13: Clear stale hashed preview & raw email buffer whenever the active clean room changes
  useEffect(() => {
    setHashedPreview(null);
    setRawEmailText("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }, [activeCampaignId]);

  // M14: Clear stale hashedPreview whenever cohort metadata changes so per-row metadata never desyncs from POST body
  useEffect(() => {
    setHashedPreview(null);
  }, [cohortRole, cohortChannel, cohortTopic, cohortRevenue, cohortCreatorId]);

  // P1-13: Re-sync cohortCreatorId & cohortChannel whenever activeCampaign changes and current ID is absent
  useEffect(() => {
    if (!activeCampaign || activeCampaign.creators.length === 0) {
      setCohortCreatorId("");
      return;
    }
    const existsInRoom = activeCampaign.creators.some((c) => c.creatorId === cohortCreatorId);
    if (!existsInRoom) {
      setCohortCreatorId(activeCampaign.creators[0].creatorId);
      setCohortChannel(activeCampaign.creators[0].channel);
    }
  }, [activeCampaign, cohortCreatorId]);

  useEffect(() => {
    return () => {
      if (simBudgetTimerRef.current) clearTimeout(simBudgetTimerRef.current);
    };
  }, []);

  const runSimulator = useCallback(
    async (targetModel = simModel, targetBudget = simBudget) => {
      setViewSource("simulator");
      setSimLoading(true);
      setError(null);
      try {
        const json = await saasFetchJson<{ data?: CreatorAttributionSimulationPayload }>(
          `${apiUrl}/v1/creator-attribution/simulate`,
          {
            method: "POST",
            body: { model: targetModel, budgetUsdc: targetBudget },
            fallbackError: "Could not run attribution simulator",
          }
        );
        if (json?.data) setSimResult(json.data);
      } catch (err) {
        setError(getErrorMessage(err, "Simulator unavailable"));
      } finally {
        setSimLoading(false);
      }
    },
    [apiUrl, simBudget, simModel]
  );

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ctx.isAuthenticated) {
      ctx.openLogin();
      return;
    }
    setError(null);
    setNotice(null);
    const cleanedCreators = roster
      .map((r, idx) => ({
        creatorId: `cr_${idx + 1}_${r.channel}`,
        handle: r.handle.trim() || `@creator_${idx + 1}`,
        channel: r.channel,
        role: r.role,
        wallet: r.wallet.trim(),
      }))
      .filter((c) => c.wallet.length > 0);
    if (cleanedCreators.length === 0) {
      setError("Add at least one creator Solana payout wallet.");
      return;
    }
    const invalidCreator = cleanedCreators.find((c) => !isNonZeroSolanaAddress(c.wallet));
    if (invalidCreator) {
      setError(
        `Invalid Solana payout wallet for ${invalidCreator.handle}. Enter a valid non-zero Base58 Solana address.`
      );
      return;
    }
    setCreating(true);
    try {
      const json = await saasFetchJson<{ data?: CreatorAttributionCampaign }>(
        `${apiUrl}/v1/creator-attribution/campaigns`,
        {
          method: "POST",
          headers: ownerHeaders,
          body: {
            brandName: brandName.trim(),
            title: title.trim(),
            attributionModel: model,
            roasBudgetUsdc: Number(roasBudgetUsdc),
            minK: Math.max(10, Number(minK) || 10),
            creators: cleanedCreators,
          },
          fallbackError: "Failed to create attribution clean room",
        }
      );
      setNotice(
        `Created FTDP Data Clean Room "${json?.data?.title || title}" with per-room cryptographic hashing salt!`
      );
      setBrandName("");
      setTitle("");
      setShowCreateForm(false);
      await loadCampaigns();
      if (json?.data?.id) setSelectedId(json.data.id);
      onDataMutated?.();
    } catch (err) {
      setError(getErrorMessage(err, "Could not create clean room"));
    } finally {
      setCreating(false);
    }
  };

  const handleHashLocally = async (textOverride?: string) => {
    const salt = activeCampaign?.hashingSalt;
    if (!salt) {
      setError("Select or create an attribution clean room first to get its unique hashingSalt.");
      return;
    }
    const sourceText = textOverride !== undefined ? textOverride : rawEmailText;
    if (!sourceText.trim()) {
      setError("Paste emails or drop a CSV file first.");
      return;
    }
    setHashing(true);
    setError(null);
    setNotice(null);
    try {
      const built = await buildHashedCohortRows({
        rawText: sourceText,
        hashingSalt: salt,
        segment: `${cohortChannel}_cohort`,
        topic: cohortTopic,
        exposed: cohortRole === "creator",
        converted: cohortRole === "brand",
        revenueUsdc: cohortRole === "brand" ? Number(cohortRevenue) || 0 : undefined,
      });
      if (built.uniqueHashedCount === 0) {
        setError("No valid email rows found in CSV/text input.");
        setHashedPreview(null);
        return;
      }
      setHashedPreview(built);
      // Immediately clear raw emails from React state once hashed strictly in browser
      setRawEmailText("");
      setNotice(
        built.truncatedCount > 0
          ? `0 raw emails transmitted — ${built.uniqueHashedCount} salted SHA-256 hashes ready locally (${built.truncatedCount.toLocaleString()} additional unique email(s) exceeded the 2,000-row cap).`
          : `0 raw emails transmitted — ${built.uniqueHashedCount} salted SHA-256 hashes ready locally in your browser.`
      );
    } catch (err) {
      setError(getErrorMessage(err, "Local WebCrypto hashing failed"));
    } finally {
      setRawEmailText("");
      setHashing(false);
    }
  };

  const handleCsvFile = (file: File | null | undefined) => {
    if (!file) return;
    if (file.size > MAX_COHORT_CSV_BYTES) {
      setError(
        "CSV file exceeds the 5 MB browser hashing limit. Split the file into smaller cohorts and try again."
      );
      return;
    }
    if (!activeCampaign?.hashingSalt) {
      setError("Select or create an attribution clean room first to get its unique hashingSalt.");
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => {
      setError("Could not read the CSV file locally in your browser.");
    };
    reader.onload = () => {
      const txt = typeof reader.result === "string" ? reader.result : "";
      void handleHashLocally(txt);
    };
    reader.readAsText(file);
  };

  const handleUploadHashedCohort = async () => {
    if (!ctx.isAuthenticated) {
      ctx.openLogin();
      return;
    }
    if (!activeCampaign || !hashedPreview || hashedPreview.rows.length === 0) return;
    setUploading(true);
    setError(null);
    setNotice(null);
    try {
      await saasFetchJson(
        `${apiUrl}/v1/creator-attribution/campaigns/${encodeURIComponent(activeCampaign.id)}/cohorts`,
        {
          method: "POST",
          headers: ownerHeaders,
          body: {
            role: cohortRole,
            ...(cohortRole === "creator" && cohortCreatorId ? { creatorId: cohortCreatorId } : {}),
            channel: cohortChannel,
            label: `${cohortRole}-${cohortChannel}-${Date.now()}`,
            rows: hashedPreview.rows,
          },
          fallbackError: "Could not upload hashed cohort",
        }
      );
      setNotice(
        `Uploaded ${hashedPreview.uniqueHashedCount} salted SHA-256 hashes (0 raw emails left your browser).`
      );
      setHashedPreview(null);
      await loadCampaigns();
      onDataMutated?.();
    } catch (err) {
      setError(getErrorMessage(err, "Hashed cohort upload failed"));
    } finally {
      setUploading(false);
    }
  };

  const handleProveAndAllocate = async () => {
    if (!ctx.isAuthenticated) {
      ctx.openLogin();
      return;
    }
    if (!activeCampaign) return;
    setProving(true);
    setError(null);
    setNotice(null);
    try {
      const json = await saasFetchJson<{
        data?: { matchedConverters?: number; verifiedLiftBps?: number; epoch?: { epochIndex?: number } };
      }>(
        `${apiUrl}/v1/creator-attribution/campaigns/${encodeURIComponent(activeCampaign.id)}/prove-and-allocate`,
        {
          method: "POST",
          headers: ownerHeaders,
          body: { attributionModel: activeCampaign.attributionModel },
          fallbackError: "Could not prove attribution & stage split epoch",
        }
      );
      setNotice(
        `Staged Solana MultiSplitter Epoch #${json?.data?.epoch?.epochIndex ?? 0} and queued CREATOR_ATTRIBUTION_V1 ZK proof (${json?.data?.matchedConverters ?? 0} matched converters, 0 raw emails exposed)!`
      );
      setViewSource("campaign");
      await loadCampaigns();
      onDataMutated?.();
    } catch (err) {
      setError(getErrorMessage(err, "Attribution proof failed"));
    } finally {
      setProving(false);
    }
  };

  const specHref = sanitizeExternalUrl(FTDP_CLEAN_ROOM_SPEC_URL);
  const hasCampaignComparison = Boolean(activeCampaign?.legacyLastClickComparison?.length);
  const showingSimulator =
    viewSource === "simulator" || (!hasCampaignComparison && Boolean(simResult?.comparison?.length));
  const activeComparison = showingSimulator
    ? simResult?.comparison || []
    : activeCampaign?.legacyLastClickComparison || [];
  const activeBudgetDisplay = showingSimulator
    ? simResult?.budgetUsdc ?? simBudget
    : activeCampaign?.roasBudgetUsdc ?? simBudget;
  const activeDonutSlices = activeComparison.map((row, idx) => ({
    id: row.creatorId,
    label: `${row.handle} (${CHANNEL_LABELS[row.channel] || row.channel})`,
    value: Math.max(0.01, row.fairTradeUsdc),
    color: DONUT_COLORS[idx % DONUT_COLORS.length],
    detail: `$${row.fairTradeUsdc.toLocaleString()} (${(row.fairTradeWeightBps / 100).toFixed(1)}%)`,
  }));

  const arweaveHref = sanitizeArweaveUrl(activeCampaign?.latestProof?.arweaveUrl);
  const solscanHref = sanitizeSolscanTxUrl(activeCampaign?.latestProof?.solanaExplorerUrl);

  const totalAllocatedUsdc = useMemo(() => {
    let sum = 0;
    for (const c of campaigns) {
      for (const a of c.allocations || []) {
        sum += Number(a.amountUsdc || 0);
      }
    }
    return sum;
  }, [campaigns]);

  const myEarnedUsdc = useMemo(() => {
    const wallet = (ctx.solanaWallet || "").trim();
    if (!wallet) return 0;
    let sum = 0;
    for (const c of campaigns) {
      for (const a of c.allocations || []) {
        if (a.wallet === wallet) {
          sum += Number(a.amountUsdc || 0);
        }
      }
    }
    return sum;
  }, [campaigns, ctx.solanaWallet]);

  return (
    <div data-testid="creator-attribution-panel" style={{ display: "grid", gap: 20 }}>
      {/* Plain-English Header + Zero-PII FTDP Badge */}
      <SaasCard style={{ display: "grid", gap: 14 }}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: 12,
          }}
        >
          <div style={{ display: "grid", gap: 6, maxWidth: 680 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <SaasStatusBadge tone="active">CREATOR_ATTRIBUTION_V1 · ZK</SaasStatusBadge>
              <SaasStatusBadge tone="info">0 Raw Emails · k ≥ 10</SaasStatusBadge>
              <SaasStatusBadge tone="neutral">FTDP Data Clean Rooms</SaasStatusBadge>
            </div>
            <h2 style={{ margin: 0, fontSize: 20, color: "#ffffff" }}>
              Fair-Trade Creator, Podcast &amp; Newsletter Attribution
            </h2>
            <p style={{ margin: 0, fontSize: 13.5, color: "#d8ccec", lineHeight: 1.55 }}>
              Prove your YouTube, podcast, or Substack ROI mathematically without ever sharing your
              subscribers&apos; emails. Subscriber lists are hashed strictly in your browser using a
              per-room salt, matched inside FTDP Data Clean Rooms, and split automatically across
              every contributing creator on Solana — no last-click pixel theft.
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <SaasButton
              variant="primary"
              size="md"
              accentBg={accent}
              accentColor="#091a1c"
              onClick={() => void runSimulator()}
              disabled={simLoading}
            >
              <Scale className="w-4 h-4" />
              {simLoading ? "Simulating…" : "Try Attribution Simulator"}
            </SaasButton>
            <SaasButton
              variant="secondary"
              size="md"
              onClick={() => setShowCreateForm((v) => !v)}
            >
              <Plus className="w-4 h-4" />
              {showCreateForm ? "Hide Room Form" : "Launch Attribution Clean Room"}
            </SaasButton>
          </div>
        </div>
        <FtdpZeroPiiBadge apiUrl={apiUrl} compact showRevocationStatus />
        <FtdpLegalConsentBox
          apiUrl={apiUrl}
          compact
          showSendGateNote
          purposes="creator_attribution,advertising_verified"
          title="Creator & Brand Attribution Consent Wording (FTDP 2026-04-v1)"
        />
      </SaasCard>

      <SaasBanner variant="success" message={notice} />
      <SaasBanner variant="error" message={error} />

      {/* KPI Summary Strip */}
      <div style={SAAS_KPI_GRID_STYLE}>
        <KpiGlowCard
          icon={<Lock className="w-4 h-4" />}
          label="Active Clean Rooms"
          value={`${campaigns.length}`}
          subtext={loading ? "Syncing rooms…" : "Private FTDP rooms scoped to your account"}
          accent={accent}
          pill="0 Raw PII"
        />
        <KpiGlowCard
          icon={<ShieldCheck className="w-4 h-4" />}
          label="Privacy Odometer"
          value={
            activeCampaign
              ? `${activeCampaign.odometer.remainingEpsilon.toFixed(2)} ε left`
              : "1.00 ε budget"
          }
          subtext={`k ≥ ${activeCampaign?.minK ?? 10} floor · per-key limit ${activeCampaign?.odometer.perKeyLimit ?? 3}`}
          accent="#a78bfa"
          pill="zCDP Safe"
        />
        <KpiGlowCard
          icon={<Sparkles className="w-4 h-4" />}
          label={mode === "advertiser" ? "Total ROAS Allocated" : "Attributed ROAS Earned"}
          value={
            mode === "advertiser"
              ? `$${totalAllocatedUsdc.toLocaleString(undefined, { maximumFractionDigits: 2 })}`
              : ctx.solanaWallet
                ? `$${myEarnedUsdc.toLocaleString(undefined, { maximumFractionDigits: 2 })}`
                : "$0"
          }
          subtext={
            mode === "advertiser"
              ? "Exact BigInt USDC split across creators (0 dust)"
              : ctx.solanaWallet
                ? "Exact BigInt USDC split to your linked wallet (0 dust)"
                : "Link a Solana wallet to view your attributed payouts"
          }
          accent="#fbbf24"
          pill="Multi-Touch"
        />
        <KpiGlowCard
          icon={<Split className="w-4 h-4" />}
          label="Raw Emails Transmitted"
          value="0"
          subtext="100% browser-side WebCrypto SHA-256"
          accent="#34d399"
          pill="Verified"
        />
      </div>

      {/* Create Brand + Creator Collective Clean Room Form */}
      {showCreateForm ? (
        <form onSubmit={handleCreateCampaign} data-ftdp-ignore="true" style={SAAS_FORM_CARD_STYLE}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: 17, color: "#ffffff" }}>
                Launch Creator Attribution Clean Room
              </h3>
              <p style={{ margin: "2px 0 0", fontSize: 12.5, color: "#b8a8e8" }}>
                Pairs a brand ROAS budget (USDC) with an FTDP Clean Room hashingSalt and Solana MultiSplitter pool.
              </p>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 10 }}>
            <label style={SAAS_LABEL_STYLE}>
              Brand Name *
              <input
                required
                type="text"
                value={brandName}
                onChange={(e) => setBrandName(e.target.value)}
                placeholder="e.g. Acme Coffee"
                style={SAAS_INPUT_STYLE}
              />
            </label>
            <label style={SAAS_LABEL_STYLE}>
              Campaign Title *
              <input
                required
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Q1 Podcast & Substack Launch"
                style={SAAS_INPUT_STYLE}
              />
            </label>
            <label style={SAAS_LABEL_STYLE}>
              ROAS Budget (USDC) *
              <input
                required
                type="number"
                min={1}
                max={1000000}
                value={roasBudgetUsdc}
                onChange={(e) => setRoasBudgetUsdc(e.target.value)}
                style={SAAS_INPUT_STYLE}
              />
            </label>
            <label style={SAAS_LABEL_STYLE}>
              k-Anonymity Floor (≥ 10)
              <input
                required
                type="number"
                min={10}
                max={10000}
                value={minK}
                onChange={(e) => setMinK(e.target.value)}
                style={SAAS_INPUT_STYLE}
              />
            </label>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
            <span style={{ fontSize: 12, color: "#b8a8e8", fontWeight: 700 }}>Attribution Model:</span>
            {(Object.keys(MODEL_META) as CreatorAttributionModel[]).map((m) => (
              <SaasFilterPill
                key={m}
                active={model === m}
                accent={accent}
                activeBg="rgba(52, 211, 153, 0.2)"
                activeColor="#a7f3d0"
                onClick={() => setModel(m)}
              >
                {MODEL_META[m].label}
              </SaasFilterPill>
            ))}
          </div>

          <div style={{ display: "grid", gap: 8 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 12.5, color: "#e8dff7", fontWeight: 700 }}>
                Participating Creators (Solana Payout Wallets)
              </span>
              <SaasButton
                variant="ghost"
                size="sm"
                onClick={() =>
                  setRoster((prev) => [
                    ...prev,
                    { handle: "", channel: "ugc", role: "assist", wallet: "" },
                  ])
                }
              >
                <Plus className="w-3.5 h-3.5" /> Add Creator
              </SaasButton>
            </div>
            {roster.map((row, idx) => (
              <div
                key={idx}
                style={{
                  display: "grid",
                  gridTemplateColumns: "minmax(120px, 1fr) 130px 100px minmax(200px, 2fr) auto",
                  gap: 8,
                  alignItems: "center",
                }}
              >
                <input
                  type="text"
                  value={row.handle}
                  onChange={(e) =>
                    setRoster((prev) => prev.map((it, i) => (i === idx ? { ...it, handle: e.target.value } : it)))
                  }
                  placeholder="@handle"
                  style={SAAS_INPUT_STYLE}
                />
                <select
                  value={row.channel}
                  onChange={(e) =>
                    setRoster((prev) =>
                      prev.map((it, i) =>
                        i === idx ? { ...it, channel: e.target.value as CreatorAttributionChannel } : it
                      )
                    )
                  }
                  style={SAAS_INPUT_STYLE}
                >
                  <option value="newsletter">Newsletter</option>
                  <option value="podcast">Podcast</option>
                  <option value="youtube">YouTube</option>
                  <option value="ugc">UGC Video</option>
                </select>
                <select
                  value={row.role}
                  onChange={(e) =>
                    setRoster((prev) =>
                      prev.map((it, i) =>
                        i === idx ? { ...it, role: e.target.value as "intro" | "assist" | "closer" } : it
                      )
                    )
                  }
                  style={SAAS_INPUT_STYLE}
                >
                  <option value="intro">Intro</option>
                  <option value="assist">Assist</option>
                  <option value="closer">Closer</option>
                </select>
                <input
                  type="text"
                  value={row.wallet}
                  onChange={(e) =>
                    setRoster((prev) => prev.map((it, i) => (i === idx ? { ...it, wallet: e.target.value } : it)))
                  }
                  placeholder="Solana payout wallet address"
                  style={{ ...SAAS_INPUT_STYLE, fontFamily: "monospace", fontSize: 12 }}
                />
                {roster.length > 1 ? (
                  <SaasButton
                    variant="danger"
                    size="sm"
                    onClick={() => setRoster((prev) => prev.filter((_, i) => i !== idx))}
                    aria-label="Remove creator"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </SaasButton>
                ) : null}
              </div>
            ))}
          </div>

          <div style={{ display: "flex", gap: 10 }}>
            <SaasButton type="submit" variant="primary" size="lg" accentBg={accent} accentColor="#091a1c" disabled={creating}>
              {creating ? "Creating Room…" : "Create FTDP Clean Room & Split Pool"}
            </SaasButton>
          </div>
        </form>
      ) : null}

      {/* Browser-Side Salted SHA-256 Email Hasher (Active Room) */}
      {activeCampaign ? (
        <SaasCard style={{ display: "grid", gap: 16 }}>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: 16.5, color: "#ffffff" }}>
                100% Client-Side Salted Hasher · {activeCampaign.brandName} — {activeCampaign.title}
              </h3>
              <p style={{ margin: "2px 0 0", fontSize: 12, color: "#b8a8e8" }}>
                Clean Room ID: <code>{activeCampaign.ftdpCleanRoomId}</code> · Salt: <code>{shortHex(activeCampaign.hashingSalt)}</code> ·{" "}
                {activeCampaign.cohortSummary.length} cohort(s) uploaded
              </p>
            </div>
            {campaigns.length > 1 ? (
              <select
                value={activeCampaign.id}
                onChange={(e) => {
                  setSelectedId(e.target.value);
                  setViewSource("campaign");
                }}
                style={{ ...SAAS_INPUT_STYLE, width: "auto", minWidth: 220 }}
              >
                {campaigns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.brandName} — {c.title}
                  </option>
                ))}
              </select>
            ) : null}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10 }}>
            <label style={SAAS_LABEL_STYLE}>
              Cohort Type
              <select
                value={cohortRole}
                onChange={(e) => setCohortRole(e.target.value as "creator" | "brand")}
                style={SAAS_INPUT_STYLE}
              >
                <option value="creator">Creator Subscribers / Listeners (Exposed)</option>
                <option value="brand">Brand Orders / Buyers (Converted)</option>
              </select>
            </label>
            {cohortRole === "creator" ? (
              <label style={SAAS_LABEL_STYLE}>
                Creator Roster Slot
                <select
                  value={cohortCreatorId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setCohortCreatorId(nextId);
                    const matchedCreator = activeCampaign.creators.find((c) => c.creatorId === nextId);
                    if (matchedCreator) {
                      setCohortChannel(matchedCreator.channel);
                    }
                  }}
                  style={SAAS_INPUT_STYLE}
                >
                  {activeCampaign.creators.map((c) => (
                    <option key={c.creatorId} value={c.creatorId}>
                      {c.handle} ({CHANNEL_LABELS[c.channel]})
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <label style={SAAS_LABEL_STYLE}>
                Avg. Order Revenue (USDC)
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={cohortRevenue}
                  onChange={(e) => setCohortRevenue(e.target.value)}
                  style={SAAS_INPUT_STYLE}
                />
              </label>
            )}
            <label style={SAAS_LABEL_STYLE}>
              Channel Tag
              <select
                value={cohortChannel}
                onChange={(e) => setCohortChannel(e.target.value as CreatorAttributionChannel)}
                style={SAAS_INPUT_STYLE}
              >
                <option value="newsletter">Newsletter / Substack</option>
                <option value="podcast">Podcast</option>
                <option value="youtube">YouTube</option>
                <option value="ugc">UGC Video</option>
              </select>
            </label>
            <label style={SAAS_LABEL_STYLE}>
              Coarse Topic Tag
              <input
                type="text"
                value={cohortTopic}
                onChange={(e) => setCohortTopic(e.target.value)}
                placeholder="web3"
                style={SAAS_INPUT_STYLE}
              />
            </label>
          </div>

          <div
            data-ftdp-ignore="true"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleCsvFile(e.dataTransfer.files?.[0]);
            }}
            style={{
              ...SAAS_SUBCARD_STYLE,
              border: "1px dashed rgba(52, 211, 153, 0.45)",
              padding: 16,
              gap: 10,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
              <span style={{ fontSize: 12.5, color: "#a7f3d0", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 6 }}>
                <Lock className="w-3.5 h-3.5" /> Drop Substack / Patreon / ConvertKit / Shopify CSV (hashed strictly in browser)
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.txt,text/csv,text/plain"
                data-ftdp-ignore="true"
                style={{ display: "none" }}
                onChange={(e) => {
                  handleCsvFile(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
              <SaasButton variant="secondary" size="sm" onClick={() => fileInputRef.current?.click()}>
                <Upload className="w-3.5 h-3.5" /> Choose CSV File
              </SaasButton>
            </div>
            <textarea
              rows={3}
              value={rawEmailText}
              onChange={(e) => setRawEmailText(e.target.value)}
              data-ftdp-ignore="true"
              placeholder="Paste emails or CSV lines here — they are converted to salted SHA-256 hashes inside your browser and cleared immediately."
              style={{ ...SAAS_INPUT_STYLE, fontFamily: "monospace", fontSize: 12 }}
            />
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
              <SaasButton
                variant="secondary"
                size="md"
                disabled={hashing || !rawEmailText.trim()}
                onClick={() => void handleHashLocally()}
              >
                <Lock className="w-4 h-4" /> {hashing ? "Hashing Locally…" : "Hash in Browser (SHA-256)"}
              </SaasButton>
              {hashedPreview ? (
                <SaasButton
                  variant="primary"
                  size="md"
                  accentBg="#34d399"
                  accentColor="#092119"
                  disabled={uploading}
                  onClick={() => void handleUploadHashedCohort()}
                >
                  <Upload className="w-4 h-4" />
                  {uploading
                    ? "Uploading Hashes…"
                    : `Upload ${hashedPreview.uniqueHashedCount} Salted Hashes (0 Raw Emails)`}
                </SaasButton>
              ) : null}
            </div>

            {hashedPreview ? (
              <div style={{ fontSize: 12, color: "#6ee7b7", display: "grid", gap: 4 }}>
                <strong>
                  0 raw emails transmitted — {hashedPreview.uniqueHashedCount} salted SHA-256 hashes ready
                </strong>
                <span style={{ color: "#b8a8e8", fontFamily: "monospace", fontSize: 11 }}>
                  Preview: {hashedPreview.previewHashes.join(" · ")}
                </span>
                {hashedPreview.truncatedCount > 0 ? (
                  <div
                    role="alert"
                    style={{
                      marginTop: 4,
                      padding: "8px 10px",
                      borderRadius: 8,
                      border: "1px solid rgba(251, 191, 36, 0.45)",
                      background: "rgba(251, 191, 36, 0.12)",
                      color: "#fde68a",
                      fontSize: 12,
                    }}
                  >
                    Warning: {hashedPreview.truncatedCount.toLocaleString()} additional unique email(s) exceeded the
                    2,000-row per-upload cap and were omitted. Upload remaining rows in a second cohort batch.
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>

          {/* Privacy Odometer + Run ZK Lift Proof */}
          <div style={{ display: "grid", gap: 10 }}>
            <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8, fontSize: 12 }}>
              <span style={{ color: "#e8dff7", fontWeight: 700 }}>
                Privacy Odometer: {activeCampaign.odometer.epsilonSpent.toFixed(2)} / {activeCampaign.odometer.epsilonBudget.toFixed(2)} ε spent
              </span>
              <span style={{ color: "#6ee7b7" }}>
                k ≥ {activeCampaign.minK} Floor · {activeCampaign.odometer.queriesRun} attribution query/queries run
              </span>
            </div>
            <div style={{ height: 10, borderRadius: 999, background: "rgba(255,255,255,0.08)", overflow: "hidden" }}>
              <div
                style={{
                  width: `${Math.min(100, (activeCampaign.odometer.epsilonSpent / Math.max(activeCampaign.odometer.epsilonBudget, 0.01)) * 100)}%`,
                  height: "100%",
                  background: activeCampaign.odometer.ok ? "linear-gradient(90deg, #34d399, #60a5fa)" : "#f87171",
                }}
              />
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", justifyContent: "space-between" }}>
              <SaasButton
                variant="primary"
                size="md"
                accentBg="#a78bfa"
                accentColor="#12062b"
                disabled={proving || !activeCampaign.odometer.ok}
                onClick={() => void handleProveAndAllocate()}
              >
                <CheckCircle2 className="w-4 h-4" />
                {proving ? "Running Clean Room & ZK Proof…" : "Run ZK Lift Proof & Stage Split Epoch"}
              </SaasButton>

              <div style={{ display: "flex", flexWrap: "wrap", gap: 12, fontSize: 11.5 }}>
                {activeCampaign.latestProof ? (
                  <span style={{ color: "#c4b5fd" }}>
                    Proof: <code>{shortHex(activeCampaign.latestProof.splitsMerkleRoot)}</code> ({activeCampaign.latestProof.status})
                  </span>
                ) : null}
                {arweaveHref ? (
                  <a href={arweaveHref} target="_blank" rel="noopener noreferrer" style={{ color: "#93c5fd", display: "inline-flex", alignItems: "center", gap: 3 }}>
                    Arweave Receipt <ExternalLink className="w-3 h-3" />
                  </a>
                ) : null}
                {solscanHref ? (
                  <a href={solscanHref} target="_blank" rel="noopener noreferrer" style={{ color: "#6ee7b7", display: "inline-flex", alignItems: "center", gap: 3 }}>
                    Solscan Anchor <ExternalLink className="w-3 h-3" />
                  </a>
                ) : null}
                {specHref ? (
                  <a href={specHref} target="_blank" rel="noopener noreferrer" style={{ color: "#fcd34d", display: "inline-flex", alignItems: "center", gap: 3 }}>
                    Anti-Reconstruction Spec <ExternalLink className="w-3 h-3" />
                  </a>
                ) : null}
              </div>
            </div>
          </div>
        </SaasCard>
      ) : null}

      {/* Simulator Controls + Last-Click vs Fair-Trade Multi-Touch Comparison */}
      <SaasCard style={{ display: "grid", gap: 16 }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 17, color: "#ffffff" }}>
              Legacy Last-Click Pixel vs. Fair-Trade Multi-Touch Share
            </h3>
            <p style={{ margin: "2px 0 0", fontSize: 12.5, color: "#b8a8e8" }}>
              {!showingSimulator && activeCampaign?.legacyLastClickComparison
                ? `Live clean-room result for ${activeCampaign.brandName} — ${activeCampaign.title}`
                : showingSimulator && simResult
                  ? `Interactive 3-creator collective simulator (${MODEL_META[simResult.model]?.label || simResult.model} · $${simResult.budgetUsdc.toLocaleString()} USDC)`
                  : "Interactive 3-creator collective sandbox (Substack + Podcast + YouTube) — click Simulate to preview."}
            </p>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
            {showingSimulator && hasCampaignComparison ? (
              <SaasFilterPill
                active={false}
                accent="#60a5fa"
                activeBg="rgba(96, 165, 250, 0.2)"
                activeColor="#bfdbfe"
                onClick={() => setViewSource("campaign")}
              >
                View Live Room
              </SaasFilterPill>
            ) : null}
            {(Object.keys(MODEL_META) as CreatorAttributionModel[]).map((m) => (
              <SaasFilterPill
                key={m}
                active={showingSimulator && simModel === m}
                accent="#34d399"
                activeBg="rgba(52, 211, 153, 0.2)"
                activeColor="#a7f3d0"
                onClick={() => {
                  setSimModel(m);
                  setViewSource("simulator");
                  void runSimulator(m, simBudget);
                }}
              >
                {m === "position_based" ? "40/20/40" : m === "time_decay" ? "Time-Decay" : "Equal"}
              </SaasFilterPill>
            ))}
            <input
              type="number"
              min={100}
              max={1000000}
              step={500}
              value={simBudget}
              onChange={(e) => {
                const nextBudget = Math.max(100, Number(e.target.value) || 10000);
                setSimBudget(nextBudget);
                setViewSource("simulator");
                if (simBudgetTimerRef.current) clearTimeout(simBudgetTimerRef.current);
                simBudgetTimerRef.current = setTimeout(() => {
                  void runSimulator(simModel, nextBudget);
                }, 250);
              }}
              style={{ ...SAAS_INPUT_STYLE, width: 100 }}
              aria-label="Simulator ROAS budget in USDC"
            />
          </div>
        </div>

        {activeComparison.length === 0 ? (
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12, ...SAAS_SUBCARD_STYLE, padding: 16 }}>
            <span style={{ fontSize: 13.5, color: "#d8ccec" }}>
              No active brand clean room yet? Preview how a Substack writer, podcaster, and YouTuber split a ${simBudget.toLocaleString()} ROAS pool fairly without sharing subscriber lists.
            </span>
            <SaasButton
              variant="primary"
              size="md"
              accentBg="#34d399"
              accentColor="#092119"
              disabled={simLoading}
              onClick={() => void runSimulator()}
            >
              {simLoading ? "Running…" : "Try Attribution Simulator"}
            </SaasButton>
          </div>
        ) : (
          <div style={SAAS_TWO_COL_GRID_STYLE}>
            <div style={{ overflowX: "auto" }}>
              <table style={SAAS_TABLE_STYLE}>
                <caption className="sr-only">
                  Legacy last-click pixel versus Fair-Trade multi-touch creator revenue share comparison
                </caption>
                <thead>
                  <tr style={SAAS_THEAD_ROW_STYLE}>
                    <th scope="col" style={SAAS_TH_STYLE}>Creator &amp; Channel</th>
                    <th scope="col" style={SAAS_TH_STYLE}>Last-Click Pixel</th>
                    <th scope="col" style={SAAS_TH_STYLE}>Fair-Trade Multi-Touch</th>
                    <th scope="col" style={SAAS_TH_STYLE}>Gain / Shift</th>
                  </tr>
                </thead>
                <tbody>
                  {activeComparison.map((row) => (
                    <tr key={`${row.creatorId}-${row.wallet}`} style={SAAS_TR_STYLE}>
                      <td style={SAAS_TD_STYLE}>
                        <div style={{ fontWeight: 700, color: "#ffffff" }}>{row.handle}</div>
                        <div style={{ fontSize: 11, color: "#b8a8e8" }}>
                          {CHANNEL_LABELS[row.channel] || row.channel} · {row.role}
                        </div>
                      </td>
                      <td style={{ ...SAAS_TD_STYLE, color: "#fca5a5" }}>
                        ${row.legacyLastClickUsdc.toLocaleString(undefined, { maximumFractionDigits: 2 })} ({(row.legacyLastClickBps / 100).toFixed(1)}%)
                      </td>
                      <td style={{ ...SAAS_TD_STYLE, color: "#6ee7b7", fontWeight: 700 }}>
                        ${row.fairTradeUsdc.toLocaleString(undefined, { maximumFractionDigits: 2 })} ({(row.fairTradeWeightBps / 100).toFixed(1)}%)
                      </td>
                      <td style={{ ...SAAS_TD_STYLE, color: row.deltaUsdc >= 0 ? "#6ee7b7" : "#fcd34d", fontWeight: 700 }}>
                        {row.deltaUsdc >= 0 ? "+" : ""}${row.deltaUsdc.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div style={{ marginTop: 12, display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                <span style={{ fontSize: 11.5, color: "#b8a8e8" }}>
                  Exact BigInt integer math · 10000 bps · 0 lamport dust
                </span>
                <Link
                  href="/marketplace/splits"
                  style={{
                    color: "#6ee7b7",
                    fontSize: 12.5,
                    fontWeight: 700,
                    textDecoration: "none",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 5,
                  }}
                >
                  <Split className="w-3.5 h-3.5" /> Claim Solana USDC Splits →
                </Link>
              </div>
            </div>

            <div style={{ display: "grid", alignContent: "center", justifyItems: "center" }}>
              <DonutBreakdownChart
                slices={activeDonutSlices}
                centerValue={`$${activeBudgetDisplay.toLocaleString()}`}
                centerLabel="USDC Split"
              />
            </div>
          </div>
        )}
      </SaasCard>
    </div>
  );
}
