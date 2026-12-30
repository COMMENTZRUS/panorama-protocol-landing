"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Calendar,
  Check,
  Copy,
  Download,
  Edit3,
  Filter,
  Layers,
  Pause,
  Play,
  Plus,
  Printer,
  RefreshCw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  TrendingUp,
} from "lucide-react";
import type { WorkspaceUserContext } from "@/components/saas/WorkspaceShell";
import {
  AdsManagerInlineEditDrawer,
  SavedViewsAndSchedulesBar,
  type EditTarget,
  type SavedReportView,
  type StagedDraft,
} from "@/components/saas/AdsManagerProDrawer";
import { AdsManager3DStage } from "@/components/saas/AdsManager3DStage";
import { KpiGlowCard } from "@/components/saas/DashboardCharts";
import { resolveCdnAssetUrl } from "@/lib/cdnAssets";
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
  SaasBanner,
  SaasButton,
  SaasCard,
  SaasFilterPill,
  SaasStatusBadge,
} from "@/components/saas/saasUi";
import { downloadCsv, escapeCell as escapeCsvCell, rowsToCsv } from "@/lib/csvExport";
import { OpenPlacementItem, getErrorMessage, saasFetchJson } from "@/lib/saasApi";
import { sanitizeExternalUrl, sanitizeMediaUrl } from "@/lib/security";

interface EventMetrics {
  impressions: number;
  clicks: number;
  ctrPct: number;
  proofsVerified: number;
  proofCoveragePct: number;
  botBlocked: number;
}

interface HierarchyAd {
  id: string;
  adSetId: string;
  campaignId: string;
  creativeId: string;
  placementId: string;
  placementName: string;
  title: string;
  adType: string;
  assetUrl: string;
  clickUrl: string;
  width: number;
  height: number;
  bidUsdc: number;
  status: string;
  metrics: EventMetrics;
}

interface HierarchyAdSet {
  id: string;
  campaignId: string;
  name: string;
  status: string;
  audienceId: string | null;
  audienceName: string;
  placementIds: string[];
  bidStrategy: string;
  bidAmountUsdc: number;
  budgetType: string;
  dailyBudgetUsdc: number;
  lifetimeBudgetUsdc: number;
  pacing: string;
  minAttentionTier: string;
  frequencyCapPerWeek: number;
  startAt: string | null;
  endAt: string | null;
  dayparting: { enabled: boolean; days: number[]; startHourUtc: number; endHourUtc: number } | null;
  targeting?: { countries?: string[]; languages?: string[]; devices?: string[] } | null;
  synthetic?: boolean;
  ads: HierarchyAd[];
}

interface HierarchyCampaign {
  id: string;
  accountId: string | null;
  name: string;
  objective: string;
  cboEnabled: boolean;
  status: string;
  budgetUsdc: number;
  spendUsdc: number;
  remainingUsdc: number;
  humanTrafficRequired: boolean;
  minHumanScoreBps: number;
  botRefundUsdc: number;
  conversions: number;
  estimatedRoas: number;
  metrics: EventMetrics;
  adSets: HierarchyAdSet[];
}

interface BreakdownRow {
  key: string;
  label: string;
  impressions: number;
  clicks: number;
  verifiedImpressions: number;
  botBlocked: number;
  spendUsdc: number;
  ctrPct: number;
  proofRatePct: number;
}

interface HierarchyResponse {
  window: { fromIso: string; toIso: string; days: number };
  summary: EventMetrics & {
    totalSpendUsdc: number;
    totalBotSavedUsdc: number;
    campaignCount: number;
    adSetCount: number;
    adCount: number;
  };
  previousSummary: EventMetrics;
  breakdown: { dimension: string; rows: BreakdownRow[] };
  campaigns: HierarchyCampaign[];
}

interface SavedAudienceBrief {
  id: string;
  name: string;
  reachEstimate?: { minWeeklyReach: number; maxWeeklyReach: number };
}

interface AssetBrief {
  id: string;
  name: string;
  assetUrl: string;
  aspectTag: string;
  mediaType: string;
}

export interface AdsManagerGridPanelProps {
  ctx: WorkspaceUserContext;
  apiUrl: string;
  ownerHeaders?: Record<string, string>;
  activeAccountId?: string;
  openSpaces: OpenPlacementItem[];
  onDataMutated?: () => void;
  onOpenCharts?: () => void;
}

type TierLevel = "campaign" | "adset" | "ad";
type ColumnPreset = "performance" | "delivery" | "conversions" | "human";
type PreviewSurface = "desktop" | "mobile" | "film_reel" | "video" | "ai_chat";

const OBJECTIVES = [
  { id: "awareness", label: "Awareness (Verified Views)" },
  { id: "traffic", label: "Traffic & Clicks" },
  { id: "conversions", label: "Conversions (CPA / ROAS)" },
  { id: "retargeting", label: "Zero-Cookie Retargeting" },
  { id: "ugc_video", label: "UGC Video Views" },
  { id: "ai_sponsor", label: "AI Chat Sponsor Card" },
];

const WEEKDAYS = [
  { d: 0, label: "Sun" },
  { d: 1, label: "Mon" },
  { d: 2, label: "Tue" },
  { d: 3, label: "Wed" },
  { d: 4, label: "Thu" },
  { d: 5, label: "Fri" },
  { d: 6, label: "Sat" },
];

function formatDeltaPct(cur: number, prev: number): string {
  if (prev <= 0 && cur <= 0) return "0% vs prior";
  if (prev <= 0) return "+100% vs prior";
  const pct = ((cur - prev) / prev) * 100;
  return `${pct >= 0 ? "+" : ""}${pct.toFixed(1)}% vs prior`;
}

export function AdsManagerGridPanel({
  ctx,
  apiUrl,
  ownerHeaders,
  activeAccountId = "",
  openSpaces,
  onDataMutated,
  onOpenCharts,
}: AdsManagerGridPanelProps) {
  const [tier, setTier] = useState<TierLevel>("campaign");
  const [days, setDays] = useState<number>(7);
  const [breakdown, setBreakdown] = useState<string>("none");
  const [preset, setPreset] = useState<ColumnPreset>("performance");
  const [search, setSearch] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "paused">("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [data, setData] = useState<HierarchyResponse | null>(null);
  const [audiences, setAudiences] = useState<SavedAudienceBrief[]>([]);
  const [assets, setAssets] = useState<AssetBrief[]>([]);
  const [drafts, setDrafts] = useState<StagedDraft[]>([]);
  const [editTarget, setEditTarget] = useState<EditTarget | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [busy, setBusy] = useState<boolean>(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Guided 3-Step Create Campaign Wizard
  const [showWizard, setShowWizard] = useState<boolean>(false);
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);
  const [wName, setWName] = useState("");
  const [wObjective, setWObjective] = useState("awareness");
  const [wBudget, setWBudget] = useState("250");
  const [wCbo, setWCbo] = useState(true);
  const [wHumanOnly, setWHumanOnly] = useState(true);

  // Step 2: Ad Set
  const [wAdSetName, setWAdSetName] = useState("");
  const [wAudienceId, setWAudienceId] = useState("");
  const [wPlacementId, setWPlacementId] = useState("*");
  const [wBidStrategy, setWBidStrategy] = useState("cpm_cap");
  const [wBidAmount, setWBidAmount] = useState("4.50");
  const [wDailyBudget, setWDailyBudget] = useState("50");
  const [wPacing, setWPacing] = useState("even");
  const [wMinAttention, setWMinAttention] = useState("engaged");
  const [wFreqCap, setWFreqCap] = useState("3");
  const [wStartAt, setWStartAt] = useState("");
  const [wEndAt, setWEndAt] = useState("");
  const [wDaypartEnabled, setWDaypartEnabled] = useState(false);
  const [wDaypartDays, setWDaypartDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [wStartHour, setWStartHour] = useState("9");
  const [wEndHour, setWEndHour] = useState("18");
  const [wCountriesRaw, setWCountriesRaw] = useState("");
  const [wLanguagesRaw, setWLanguagesRaw] = useState("");
  const [wDevices, setWDevices] = useState<string[]>([]);

  // Step 3: Ad + UTM + Multi-Surface Preview
  const [wHeadline, setWHeadline] = useState("");
  const [wDescription, setWDescription] = useState("Verified zero-cookie display ad settled on Solana.");
  const [wCtaLabel, setWCtaLabel] = useState("Shop Now");
  const [wClickUrl, setWClickUrl] = useState("");
  const [wAssetUrl, setWAssetUrl] = useState(() => resolveCdnAssetUrl("/demo/adexample.webp"));
  const [wAdType, setWAdType] = useState("static");
  const [wUtmSource, setWUtmSource] = useState("panorama");
  const [wUtmMedium, setWUtmMedium] = useState("display");
  const [wUtmCampaign, setWUtmCampaign] = useState("");
  const [wUtmContent, setWUtmContent] = useState("");
  const [previewSurface, setPreviewSurface] = useState<PreviewSurface>("desktop");

  const loadHierarchy = useCallback(async () => {
    if (!ctx.isAuthenticated) {
      setData(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ days: String(days), breakdown });
      if (activeAccountId) qs.set("accountId", activeAccountId);
      const [hRes, aRes, libRes, drfRes] = await Promise.allSettled([
        saasFetchJson<{ data?: HierarchyResponse }>(`${apiUrl}/v1/advertiser/hierarchy?${qs.toString()}`, {
          headers: ownerHeaders,
          fallbackError: "Failed to load Ads Manager hierarchy",
        }),
        saasFetchJson<{ data?: SavedAudienceBrief[] }>(`${apiUrl}/v1/advertiser/audiences`, {
          headers: ownerHeaders,
          fallbackError: "Failed to load audiences",
        }),
        saasFetchJson<{ data?: AssetBrief[] }>(`${apiUrl}/v1/advertiser/assets`, {
          headers: ownerHeaders,
          fallbackError: "Failed to load creative assets",
        }),
        saasFetchJson<{ data?: StagedDraft[] }>(`${apiUrl}/v1/advertiser/drafts`, {
          headers: ownerHeaders,
          fallbackError: "Failed to load pending drafts",
        }),
      ]);
      if (hRes.status === "fulfilled" && hRes.value?.data) setData(hRes.value.data);
      else if (hRes.status === "rejected") setError(getErrorMessage(hRes.reason, "Failed to load Ads Manager"));
      if (aRes.status === "fulfilled" && Array.isArray(aRes.value?.data)) setAudiences(aRes.value.data);
      if (libRes.status === "fulfilled" && Array.isArray(libRes.value?.data)) setAssets(libRes.value.data);
      if (drfRes.status === "fulfilled" && Array.isArray(drfRes.value?.data)) setDrafts(drfRes.value.data);
    } finally {
      setLoading(false);
    }
  }, [ctx.isAuthenticated, apiUrl, ownerHeaders, days, breakdown, activeAccountId]);

  useEffect(() => {
    void loadHierarchy();
  }, [loadHierarchy]);

  useEffect(() => {
    setSelectedIds([]);
  }, [tier]);

  const campaigns = useMemo(() => data?.campaigns || [], [data]);
  const allAdSets = useMemo(() => campaigns.flatMap((c) => c.adSets.map((as) => ({ ...as, campaignName: c.name }))), [campaigns]);
  const allAds = useMemo(() => allAdSets.flatMap((as) => as.ads.map((ad) => ({ ...ad, adSetName: as.name, campaignName: as.campaignName }))), [allAdSets]);

  const q = search.trim().toLowerCase();
  const filteredCampaigns = useMemo(
    () =>
      campaigns.filter(
        (c) =>
          (statusFilter === "all" || c.status === statusFilter) &&
          (!q || c.name.toLowerCase().includes(q) || c.objective.toLowerCase().includes(q))
      ),
    [campaigns, statusFilter, q]
  );
  const filteredAdSets = useMemo(
    () =>
      allAdSets.filter(
        (as) =>
          (statusFilter === "all" || as.status === statusFilter) &&
          (!q || as.name.toLowerCase().includes(q) || as.audienceName.toLowerCase().includes(q))
      ),
    [allAdSets, statusFilter, q]
  );
  const filteredAds = useMemo(
    () =>
      allAds.filter(
        (ad) =>
          (statusFilter === "all" || ad.status === statusFilter) &&
          (!q || ad.title.toLowerCase().includes(q) || ad.placementName.toLowerCase().includes(q))
      ),
    [allAds, statusFilter, q]
  );

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleBulkAction = async (action: "pause" | "activate" | "duplicate" | "adjust_bid", bidDeltaPct?: number) => {
    if (selectedIds.length === 0) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await saasFetchJson<{ data?: { affectedCount?: number; createdIds?: string[] } }>(
        `${apiUrl}/v1/advertiser/bulk`,
        {
          method: "POST",
          headers: ownerHeaders,
          body: {
            action,
            targetType: tier,
            ids: selectedIds,
            ...(bidDeltaPct ? { bidDeltaPct } : {}),
          },
          fallbackError: "Bulk action failed",
        }
      );
      setNotice(
        `Bulk ${action.replace("_", " ")} applied to ${res?.data?.affectedCount ?? selectedIds.length} ${tier}(s).`
      );
      setSelectedIds([]);
      await loadHierarchy();
      onDataMutated?.();
    } catch (err) {
      setError(getErrorMessage(err, "Bulk action failed"));
    } finally {
      setBusy(false);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      "Level",
      "Name",
      "Status",
      "Objective / Strategy",
      "Budget / Bid (USDC)",
      "Spend (USDC)",
      "Impressions",
      "Clicks",
      "CTR (%)",
      "Verified Proofs",
      "Bot Blocked",
    ];
    const rows: unknown[][] = [];
    if (tier === "campaign") {
      for (const c of filteredCampaigns) {
        rows.push([
          "Campaign",
          c.name,
          c.status,
          c.objective,
          c.budgetUsdc,
          c.spendUsdc,
          c.metrics.impressions,
          c.metrics.clicks,
          c.metrics.ctrPct,
          c.metrics.proofsVerified,
          c.metrics.botBlocked,
        ]);
      }
    } else if (tier === "adset") {
      for (const as of filteredAdSets) {
        rows.push([
          "Ad Set",
          as.name,
          as.status,
          `${as.bidStrategy} (${as.minAttentionTier})`,
          as.bidAmountUsdc,
          as.dailyBudgetUsdc,
          "",
          "",
          "",
          "",
          "",
        ]);
      }
    } else {
      for (const ad of filteredAds) {
        rows.push([
          "Ad",
          ad.title,
          ad.status,
          ad.adType,
          ad.bidUsdc,
          "",
          ad.metrics.impressions,
          ad.metrics.clicks,
          ad.metrics.ctrPct,
          ad.metrics.proofsVerified,
          ad.metrics.botBlocked,
        ]);
      }
    }
    const csv = rowsToCsv([headers, ...rows.map((r) => r.map((cell) => cell ?? ""))]);
    void escapeCsvCell;
    downloadCsv(`panorama-ads-manager-${tier}s-${days}d.csv`, csv);
  };

  const handleCreateStructured = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ctx.isAuthenticated) {
      ctx.openLogin();
      return;
    }
    const safeAssetUrl = sanitizeMediaUrl(wAssetUrl.trim());
    if (!safeAssetUrl) {
      setError("Creative asset URL must be a valid relative path or public HTTPS URL.");
      return;
    }
    const safeClickUrl = sanitizeExternalUrl(wClickUrl.trim());
    if (!safeClickUrl) {
      setError("Landing URL must be a valid public HTTPS URL.");
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await saasFetchJson<{ data?: { campaignId?: string; adSetId?: string } }>(
        `${apiUrl}/v1/advertiser/campaigns/structured`,
        {
          method: "POST",
          headers: ownerHeaders,
          body: {
            ...(activeAccountId ? { accountId: activeAccountId } : {}),
            name: wName.trim(),
            objective: wObjective,
            cboEnabled: wCbo,
            budgetUsdc: Number(wBudget || 100),
            humanTrafficRequired: wHumanOnly,
            adSet: {
              name: wAdSetName.trim() || `${wName.trim()} — Ad Set 1`,
              ...(wAudienceId ? { audienceId: wAudienceId } : {}),
              placementIds: [wPlacementId || "*"],
              bidStrategy: wBidStrategy,
              bidAmountUsdc: Number(wBidAmount || 4.5),
              dailyBudgetUsdc: Number(wDailyBudget || 0),
              pacing: wPacing,
              minAttentionTier: wMinAttention,
              frequencyCapPerWeek: Number(wFreqCap || 3),
              ...(wStartAt ? { startAt: new Date(wStartAt).toISOString() } : {}),
              ...(wEndAt ? { endAt: new Date(wEndAt).toISOString() } : {}),
              dayparting: {
                enabled: wDaypartEnabled,
                days: wDaypartDays,
                startHourUtc: Number(wStartHour || 0),
                endHourUtc: Number(wEndHour || 23),
              },
              targeting: {
                countries: wCountriesRaw
                  .split(/[,\s]+/)
                  .map((s) => s.trim().toUpperCase())
                  .filter(Boolean),
                languages: wLanguagesRaw
                  .split(/[,\s]+/)
                  .map((s) => s.trim().toLowerCase())
                  .filter(Boolean),
                devices: wDevices,
              },
            },
            ads: [
              {
                headline: wHeadline.trim() || wName.trim(),
                description: wDescription.trim(),
                ctaLabel: wCtaLabel.trim() || "Learn More",
                adType: wAdType,
                assetUrl: safeAssetUrl,
                clickUrl: safeClickUrl,
                utm: {
                  utm_source: wUtmSource.trim(),
                  utm_medium: wUtmMedium.trim(),
                  utm_campaign: wUtmCampaign.trim() || wName.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_"),
                  utm_content: wUtmContent.trim(),
                },
              },
            ],
          },
          fallbackError: "Could not launch structured campaign",
        }
      );
      setNotice(`Launched structured campaign ${res?.data?.campaignId || ""} with Ad Set & live auction guardrails.`);
      setShowWizard(false);
      setWizardStep(1);
      setWName("");
      setWHeadline("");
      await loadHierarchy();
      onDataMutated?.();
    } catch (err) {
      setError(getErrorMessage(err, "Could not launch campaign"));
    } finally {
      setBusy(false);
    }
  };

  const previewImgSrc = sanitizeMediaUrl(wAssetUrl) || resolveCdnAssetUrl("/demo/adexample.webp");

  const summary = data?.summary;
  const prev = data?.previousSummary;

  return (
    <div style={{ display: "grid", gap: 16 }}>
      {/* Interactive 3D Isometric Ads Command Stage */}
      <AdsManager3DStage
        activeTier={tier}
        onSelectTier={(nextTier) => setTier(nextTier)}
        campaignCount={campaigns.length}
        adSetCount={allAdSets.length}
        adCount={allAds.length}
        draftCount={drafts.length}
        impressions={summary?.impressions ?? 0}
        ctrPct={summary?.ctrPct ?? 0}
        proofCoveragePct={summary?.proofCoveragePct ?? 0}
        totalSpendUsdc={summary?.totalSpendUsdc ?? 0}
        totalBotSavedUsdc={summary?.totalBotSavedUsdc ?? 0}
        botBlocked={summary?.botBlocked ?? 0}
        onCreateCampaign={() => {
          if (!ctx.isAuthenticated) {
            ctx.openLogin();
            return;
          }
          setShowWizard(true);
          setWizardStep(1);
        }}
        onOpenCharts={onOpenCharts}
      />

      {/* Top KPI Summary Strip with Period-over-Period Deltas */}
      <div style={SAAS_KPI_GRID_STYLE}>
        <KpiGlowCard
          icon={<TrendingUp className="w-4 h-4" />}
          label={`Verified Impressions (${days}d)`}
          value={summary ? summary.impressions.toLocaleString() : "0"}
          subtext={summary && prev ? formatDeltaPct(summary.impressions, prev.impressions) : "Sign in to view live spend"}
          accent="#60a5fa"
          pill={summary ? `${summary.proofCoveragePct}% RISC0` : "Live"}
        />
        <KpiGlowCard
          icon={<Sparkles className="w-4 h-4" />}
          label={`Verified Clicks & CTR (${days}d)`}
          value={summary ? `${summary.clicks.toLocaleString()} (${summary.ctrPct}%)` : "0 (0%)"}
          subtext={summary && prev ? formatDeltaPct(summary.clicks, prev.clicks) : "Zero-cookie click proof"}
          accent="#34d399"
          pill="Human"
        />
        <KpiGlowCard
          icon={<Layers className="w-4 h-4" />}
          label="Total Spend (USDC)"
          value={`$${(summary?.totalSpendUsdc ?? 0).toFixed(2)}`}
          subtext={`${summary?.campaignCount ?? 0} campaigns · ${summary?.adSetCount ?? 0} ad sets · ${summary?.adCount ?? 0} ads`}
          accent="#a78bfa"
          pill="96.5% Media"
        />
        <KpiGlowCard
          icon={<ShieldCheck className="w-4 h-4" />}
          label="Bot Spend Saved (Auto-Refund)"
          value={`$${(summary?.totalBotSavedUsdc ?? 0).toFixed(2)}`}
          subtext={`${summary?.botBlocked ?? 0} bot impressions blocked & never billed`}
          accent="#fbbf24"
          pill="0 Biometrics"
        />
      </div>

      <SaasBanner variant="success" message={notice} />
      <SaasBanner variant="error" message={error} />

      {/* Main Meta-Style Toolbar */}
      <SaasCard style={{ display: "grid", gap: 14 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <SaasButton
              variant="primary"
              accentBg="#34d399"
              accentColor="#082119"
              onClick={() => {
                if (!ctx.isAuthenticated) {
                  ctx.openLogin();
                  return;
                }
                setShowWizard((v) => !v);
                setWizardStep(1);
              }}
            >
              <Plus className="w-4 h-4" />
              {showWizard ? "Close Campaign Wizard" : "+ Create Campaign"}
            </SaasButton>

            {/* 3-Tier Hierarchy Switcher */}
            <div className="ads-tier-switcher" role="tablist" aria-label="Ads Manager tier switcher">
              {([
                { id: "campaign", label: `Campaigns (${campaigns.length})` },
                { id: "adset", label: `Ad Sets (${allAdSets.length})` },
                { id: "ad", label: `Ads (${allAds.length})` },
              ] as const).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={tier === t.id}
                  onClick={() => setTier(t.id)}
                  className={`ads-tier-pill ${tier === t.id ? "ads-tier-pill--active" : ""}`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <label style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12, color: "#c9bce9" }}>
              <Calendar className="w-3.5 h-3.5" />
              <select value={days} onChange={(e) => setDays(Number(e.target.value))} style={{ ...SAAS_INPUT_STYLE, padding: "5px 8px", width: "auto" }}>
                <option value={7}>Last 7 days vs Prior 7d</option>
                <option value={14}>Last 14 days vs Prior 14d</option>
                <option value={30}>Last 30 days vs Prior 30d</option>
                <option value={90}>Last 90 days</option>
              </select>
            </label>
            <SaasButton variant="secondary" onClick={handleExportCsv}>
              <Download className="w-3.5 h-3.5" /> CSV
            </SaasButton>
            <SaasButton variant="ghost" onClick={() => typeof window !== "undefined" && window.print()}>
              <Printer className="w-3.5 h-3.5" /> PDF
            </SaasButton>
            <SaasButton variant="ghost" onClick={() => void loadHierarchy()} disabled={loading}>
              <RefreshCw className="w-3.5 h-3.5" />
            </SaasButton>
          </div>
        </div>

        {/* Pending Draft Queue ("Review & Publish") */}
        {drafts.length > 0 ? (
          <div
            style={{
              borderRadius: 12,
              border: "1px solid rgba(52, 211, 153, 0.55)",
              background: "rgba(16, 48, 38, 0.65)",
              padding: "12px 14px",
              display: "grid",
              gap: 8,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
              <strong style={{ color: "#ffffff", fontSize: 13.5 }}>
                📝 Review &amp; Publish Queue ({drafts.length} Staged Draft{drafts.length === 1 ? "" : "s"})
              </strong>
              <SaasButton
                variant="primary"
                size="sm"
                accentBg="#34d399"
                accentColor="#06281c"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  setError(null);
                  try {
                    const res = await saasFetchJson<{ data?: { publishedCount: number } }>(
                      `${apiUrl}/v1/advertiser/drafts/publish`,
                      { method: "POST", headers: ownerHeaders, body: {}, fallbackError: "Could not publish drafts" }
                    );
                    setNotice(`Published ${res.data?.publishedCount ?? 0} staged change(s) live!`);
                    await loadHierarchy();
                    onDataMutated?.();
                  } catch (e) {
                    setError(getErrorMessage(e, "Could not publish drafts"));
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                <Check className="w-3.5 h-3.5" /> Publish All ({drafts.length})
              </SaasButton>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {drafts.map((dr) => (
                <div
                  key={dr.id}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    fontSize: 11.5,
                    color: "#e8dff7",
                    background: "rgba(8, 18, 22, 0.78)",
                    border: "1px solid rgba(52, 211, 153, 0.3)",
                    borderRadius: 999,
                    padding: "4px 10px",
                  }}
                >
                  <strong style={{ color: "#6ee7b7" }}>{dr.entityType.toUpperCase()}</strong>
                  <span>{dr.entityName}</span>
                  <button
                    type="button"
                    aria-label="Discard draft"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      setError(null);
                      try {
                        await saasFetchJson(`${apiUrl}/v1/advertiser/drafts/${encodeURIComponent(dr.id)}`, {
                          method: "DELETE",
                          headers: ownerHeaders,
                          fallbackError: "Could not discard staged draft",
                        });
                        setNotice(`Discarded draft for "${dr.entityName}".`);
                        await loadHierarchy();
                      } catch (err) {
                        setError(getErrorMessage(err, "Could not discard staged draft"));
                      } finally {
                        setBusy(false);
                      }
                    }}
                    style={{ background: "transparent", border: "none", color: "#fca5a5", cursor: "pointer", padding: 0 }}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {/* Saved Custom Report Views & Scheduled Client Reports */}
        {ctx.isAuthenticated ? (
          <SavedViewsAndSchedulesBar
            apiUrl={apiUrl}
            ownerHeaders={ownerHeaders}
            currentConfig={{ days, breakdown, preset, tier, statusFilter, accountId: activeAccountId }}
            onApplyView={(v: SavedReportView) => {
              setDays(v.days);
              setBreakdown(v.breakdown);
              setPreset((["performance", "delivery", "conversions", "human"].includes(v.preset) ? v.preset : "performance") as ColumnPreset);
              setTier(v.tier);
              setStatusFilter(v.statusFilter);
              setNotice(`Applied saved view "${v.name}".`);
            }}
            onNotice={(m) => setNotice(m)}
            onError={(m) => setError(m)}
          />
        ) : null}

        {/* Filter, Breakdown & Column Presets Row */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <div style={{ position: "relative" }}>
              <Search className="w-3.5 h-3.5" style={{ position: "absolute", left: 10, top: 10, color: "#9c90bf" }} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={`Filter ${tier}s…`}
                style={{ ...SAAS_INPUT_STYLE, paddingLeft: 30, width: 190 }}
              />
            </div>
            {(["all", "active", "paused"] as const).map((st) => (
              <SaasFilterPill key={st} accent="#60a5fa" active={statusFilter === st} onClick={() => setStatusFilter(st)}>
                {st === "all" ? "All Status" : st.charAt(0).toUpperCase() + st.slice(1)}
              </SaasFilterPill>
            ))}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <label style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12, color: "#c9bce9" }}>
              <SlidersHorizontal className="w-3.5 h-3.5" /> Columns:
              <select value={preset} onChange={(e) => setPreset(e.target.value as ColumnPreset)} style={{ ...SAAS_INPUT_STYLE, padding: "5px 8px", width: "auto" }}>
                <option value="performance">Performance</option>
                <option value="delivery">Delivery &amp; RISC Zero Proof</option>
                <option value="conversions">Conversions &amp; ROAS</option>
                <option value="human">Human Traffic &amp; Bot Savings</option>
              </select>
            </label>
            <label style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12, color: "#c9bce9" }}>
              <Filter className="w-3.5 h-3.5" /> Breakdown:
              <select value={breakdown} onChange={(e) => setBreakdown(e.target.value)} style={{ ...SAAS_INPUT_STYLE, padding: "5px 8px", width: "auto" }}>
                <option value="none">None</option>
                <option value="publisher">Publisher / Site</option>
                <option value="size">Placement Size</option>
                <option value="format">Ad Format</option>
                <option value="attentionTier">Attention Tier</option>
                <option value="variant">Creative Variant</option>
                <option value="hourOfDay">Hour of Day (UTC)</option>
              </select>
            </label>
          </div>
        </div>

        {/* Bulk Actions Bar (appears smoothly when 1+ rows checked) */}
        {selectedIds.length > 0 ? (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 8,
              padding: "9px 14px",
              borderRadius: 10,
              background: "rgba(96, 165, 250, 0.14)",
              border: "1px solid rgba(96, 165, 250, 0.38)",
            }}
          >
            <strong style={{ fontSize: 12.5, color: "#ffffff" }}>
              {selectedIds.length} {tier}(s) selected
            </strong>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              <SaasButton variant="secondary" disabled={busy} onClick={() => void handleBulkAction("activate")}>
                <Play className="w-3.5 h-3.5" /> Activate
              </SaasButton>
              <SaasButton variant="warning" disabled={busy} onClick={() => void handleBulkAction("pause")}>
                <Pause className="w-3.5 h-3.5" /> Pause
              </SaasButton>
              <SaasButton variant="secondary" disabled={busy} onClick={() => void handleBulkAction("duplicate")}>
                <Copy className="w-3.5 h-3.5" /> Duplicate
              </SaasButton>
              <SaasButton variant="ghost" disabled={busy} onClick={() => void handleBulkAction("adjust_bid", 10)}>
                Bid +10%
              </SaasButton>
              <SaasButton variant="ghost" disabled={busy} onClick={() => void handleBulkAction("adjust_bid", -10)}>
                Bid -10%
              </SaasButton>
            </div>
          </div>
        ) : null}

        {/* Guided 3-Step Campaign Wizard */}
        {showWizard ? (
          <form onSubmit={handleCreateStructured} style={{ ...SAAS_FORM_CARD_STYLE, display: "grid", gap: 14, borderColor: "rgba(52,211,153,0.42)" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                {([1, 2, 3] as const).map((step) => (
                  <button
                    key={step}
                    type="button"
                    onClick={() => setWizardStep(step)}
                    style={{
                      borderRadius: 999,
                      padding: "5px 12px",
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: "pointer",
                      border: wizardStep === step ? "1px solid #34d399" : "1px solid rgba(255,255,255,0.16)",
                      background: wizardStep === step ? "rgba(52,211,153,0.2)" : "transparent",
                      color: wizardStep === step ? "#6ee7b7" : "#b8aed0",
                    }}
                  >
                    {step}. {step === 1 ? "Campaign" : step === 2 ? "Ad Set & Schedule" : "Ad & Live Preview"}
                  </button>
                ))}
              </div>
              <span style={{ fontSize: 11.5, color: "#6ee7b7" }}>Zero Cookies · 96.5% Working Media</span>
            </div>

            {wizardStep === 1 ? (
              <div style={{ display: "grid", gap: 10 }}>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 10 }}>
                  <label style={SAAS_LABEL_STYLE}>
                    Campaign Name
                    <input required value={wName} onChange={(e) => setWName(e.target.value)} placeholder="Q1 Product Launch" style={SAAS_INPUT_STYLE} />
                  </label>
                  <label style={SAAS_LABEL_STYLE}>
                    Objective
                    <select value={wObjective} onChange={(e) => setWObjective(e.target.value)} style={SAAS_INPUT_STYLE}>
                      {OBJECTIVES.map((o) => (
                        <option key={o.id} value={o.id}>{o.label}</option>
                      ))}
                    </select>
                  </label>
                  <label style={SAAS_LABEL_STYLE}>
                    Total Budget (USDC)
                    <input required type="number" min="1" max="1000000" value={wBudget} onChange={(e) => setWBudget(e.target.value)} style={SAAS_INPUT_STYLE} />
                  </label>
                </div>
                <div style={{ display: "flex", gap: 16, flexWrap: "wrap", fontSize: 12.5, color: "#e5defa" }}>
                  <label style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
                    <input type="checkbox" checked={wCbo} onChange={(e) => setWCbo(e.target.checked)} />
                    Campaign Budget Optimization (CBO — auto-shift to winning Ad Sets)
                  </label>
                  <label style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
                    <input type="checkbox" checked={wHumanOnly} onChange={(e) => setWHumanOnly(e.target.checked)} />
                    Verified Real Human Traffic Only (HUMAN_TRAFFIC_V1 · Auto-Refund Bots)
                  </label>
                </div>
                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <SaasButton type="button" variant="primary" onClick={() => setWizardStep(2)}>
                    Next: Ad Set &amp; Schedule →
                  </SaasButton>
                </div>
              </div>
            ) : null}

            {wizardStep === 2 ? (
              <div style={{ display: "grid", gap: 10 }}>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10 }}>
                  <label style={SAAS_LABEL_STYLE}>
                    Ad Set Name
                    <input value={wAdSetName} onChange={(e) => setWAdSetName(e.target.value)} placeholder="Engaged Crypto Readers" style={SAAS_INPUT_STYLE} />
                  </label>
                  <label style={SAAS_LABEL_STYLE}>
                    Saved Zero-PII Audience
                    <select value={wAudienceId} onChange={(e) => setWAudienceId(e.target.value)} style={SAAS_INPUT_STYLE}>
                      <option value="">Broad Zero-PII Network</option>
                      {audiences.map((a) => (
                        <option key={a.id} value={a.id}>{a.name}</option>
                      ))}
                    </select>
                  </label>
                  <label style={SAAS_LABEL_STYLE}>
                    Placement Target
                    <select value={wPlacementId} onChange={(e) => setWPlacementId(e.target.value)} style={SAAS_INPUT_STYLE}>
                      <option value="*">All Open Publisher Spaces (Network-Wide)</option>
                      {openSpaces.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name || s.id}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label style={SAAS_LABEL_STYLE}>
                    Bid Strategy
                    <select value={wBidStrategy} onChange={(e) => setWBidStrategy(e.target.value)} style={SAAS_INPUT_STYLE}>
                      <option value="lowest_cost">Lowest Cost (Auto-Bid)</option>
                      <option value="cpm_cap">CPM Cap</option>
                      <option value="cpc_target">CPC Target</option>
                      <option value="target_cpa">Target CPA</option>
                      <option value="target_roas">Target ROAS</option>
                    </select>
                  </label>
                  <label style={SAAS_LABEL_STYLE}>
                    Bid Amount (USDC)
                    <input type="number" step="0.1" min="0.1" value={wBidAmount} onChange={(e) => setWBidAmount(e.target.value)} style={SAAS_INPUT_STYLE} />
                  </label>
                  <label style={SAAS_LABEL_STYLE}>
                    Daily Budget Cap (USDC, 0 = lifetime)
                    <input type="number" min="0" value={wDailyBudget} onChange={(e) => setWDailyBudget(e.target.value)} style={SAAS_INPUT_STYLE} />
                  </label>
                  <label style={SAAS_LABEL_STYLE}>
                    Budget Pacing
                    <select value={wPacing} onChange={(e) => setWPacing(e.target.value)} style={SAAS_INPUT_STYLE}>
                      <option value="even">Even Pacing (Recommended)</option>
                      <option value="accelerated">Accelerated Delivery</option>
                    </select>
                  </label>
                  <label style={SAAS_LABEL_STYLE}>
                    Min Human Attention Tier
                    <select value={wMinAttention} onChange={(e) => setWMinAttention(e.target.value)} style={SAAS_INPUT_STYLE}>
                      <option value="any">Any Tier</option>
                      <option value="casual">Casual (1.0×+)</option>
                      <option value="engaged">Engaged (1.35×+)</option>
                      <option value="deep">Deep Readers Only (1.85×)</option>
                    </select>
                  </label>
                  <label style={SAAS_LABEL_STYLE}>
                    Frequency Cap / Week (FTDP Nullifier)
                    <input type="number" min="1" max="50" value={wFreqCap} onChange={(e) => setWFreqCap(e.target.value)} style={SAAS_INPUT_STYLE} />
                  </label>
                  <label style={SAAS_LABEL_STYLE}>
                    Start Date (optional)
                    <input type="datetime-local" value={wStartAt} onChange={(e) => setWStartAt(e.target.value)} style={SAAS_INPUT_STYLE} />
                  </label>
                  <label style={SAAS_LABEL_STYLE}>
                    End Date (optional)
                    <input type="datetime-local" value={wEndAt} onChange={(e) => setWEndAt(e.target.value)} style={SAAS_INPUT_STYLE} />
                  </label>
                </div>

                {/* Zero-PII Geo, Language & Device Targeting */}
                <div style={{ ...SAAS_SUBCARD_STYLE, display: "grid", gap: 8 }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: "#6ee7b7" }}>
                    Zero-PII Geo, Language &amp; Device Targeting (Optional · Edge Headers Only)
                  </span>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 8 }}>
                    <label style={SAAS_LABEL_STYLE}>
                      Countries (ISO-2, e.g. US, CA)
                      <input type="text" value={wCountriesRaw} onChange={(e) => setWCountriesRaw(e.target.value)} placeholder="Global if blank" style={SAAS_INPUT_STYLE} />
                    </label>
                    <label style={SAAS_LABEL_STYLE}>
                      Languages (e.g. en, es)
                      <input type="text" value={wLanguagesRaw} onChange={(e) => setWLanguagesRaw(e.target.value)} placeholder="All if blank" style={SAAS_INPUT_STYLE} />
                    </label>
                    <div style={SAAS_LABEL_STYLE}>
                      Devices (All if none selected)
                      <div style={{ display: "flex", gap: 6, marginTop: 3 }}>
                        {(["mobile", "desktop", "tablet"] as const).map((dev) => {
                          const on = wDevices.includes(dev);
                          return (
                            <button
                              key={dev}
                              type="button"
                              onClick={() => setWDevices((prev) => (on ? prev.filter((x) => x !== dev) : [...prev, dev]))}
                              style={{
                                borderRadius: 7,
                                padding: "4px 8px",
                                fontSize: 11,
                                fontWeight: 700,
                                cursor: "pointer",
                                border: on ? "1px solid #a78bfa" : "1px solid rgba(255,255,255,0.16)",
                                background: on ? "rgba(167,139,250,0.22)" : "transparent",
                                color: on ? "#ffffff" : "#a89dc7",
                              }}
                            >
                              {dev}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Dayparting Controls */}
                <div style={{ ...SAAS_SUBCARD_STYLE, display: "grid", gap: 8 }}>
                  <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12.5, color: "#ffffff", cursor: "pointer" }}>
                    <input type="checkbox" checked={wDaypartEnabled} onChange={(e) => setWDaypartEnabled(e.target.checked)} />
                    Enable Dayparting (Schedule by Day of Week &amp; UTC Hours)
                  </label>
                  {wDaypartEnabled ? (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
                      {WEEKDAYS.map((wd) => {
                        const on = wDaypartDays.includes(wd.d);
                        return (
                          <button
                            key={wd.d}
                            type="button"
                            onClick={() =>
                              setWDaypartDays((prev) => (on ? prev.filter((x) => x !== wd.d) : [...prev, wd.d].sort()))
                            }
                            style={{
                              borderRadius: 7,
                              padding: "4px 9px",
                              fontSize: 11.5,
                              fontWeight: 700,
                              cursor: "pointer",
                              border: on ? "1px solid #34d399" : "1px solid rgba(255,255,255,0.16)",
                              background: on ? "rgba(52,211,153,0.22)" : "transparent",
                              color: on ? "#6ee7b7" : "#a89dc7",
                            }}
                          >
                            {wd.label}
                          </button>
                        );
                      })}
                      <span style={{ fontSize: 12, color: "#c9bce9" }}>Hours (UTC):</span>
                      <input type="number" min="0" max="23" value={wStartHour} onChange={(e) => setWStartHour(e.target.value)} style={{ ...SAAS_INPUT_STYLE, width: 64 }} />
                      <span style={{ fontSize: 12, color: "#c9bce9" }}>to</span>
                      <input type="number" min="0" max="23" value={wEndHour} onChange={(e) => setWEndHour(e.target.value)} style={{ ...SAAS_INPUT_STYLE, width: 64 }} />
                    </div>
                  ) : null}
                </div>

                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <SaasButton type="button" variant="ghost" onClick={() => setWizardStep(1)}>← Back</SaasButton>
                  <SaasButton type="button" variant="primary" onClick={() => setWizardStep(3)}>Next: Ad &amp; Preview →</SaasButton>
                </div>
              </div>
            ) : null}

            {wizardStep === 3 ? (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 1fr))", gap: 16 }}>
                <div style={{ display: "grid", gap: 10 }}>
                  <label style={SAAS_LABEL_STYLE}>
                    Ad Headline
                    <input required value={wHeadline} onChange={(e) => setWHeadline(e.target.value)} placeholder="Reach Real Verified Readers" style={SAAS_INPUT_STYLE} />
                  </label>
                  <label style={SAAS_LABEL_STYLE}>
                    Primary Copy / Description
                    <input value={wDescription} onChange={(e) => setWDescription(e.target.value)} style={SAAS_INPUT_STYLE} />
                  </label>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 150px), 1fr))", gap: 8 }}>
                    <label style={SAAS_LABEL_STYLE}>
                      Landing URL (HTTPS)
                      <input required type="url" value={wClickUrl} onChange={(e) => setWClickUrl(e.target.value)} placeholder="https://brand.com/launch" style={SAAS_INPUT_STYLE} />
                    </label>
                    <label style={SAAS_LABEL_STYLE}>
                      CTA Button Label
                      <input value={wCtaLabel} onChange={(e) => setWCtaLabel(e.target.value)} placeholder="Shop Now" style={SAAS_INPUT_STYLE} />
                    </label>
                    <label style={SAAS_LABEL_STYLE}>
                      Ad Format
                      <select value={wAdType} onChange={(e) => setWAdType(e.target.value)} style={SAAS_INPUT_STYLE}>
                        <option value="static">Display Banner</option>
                        <option value="video">Video Preroll</option>
                        <option value="ai_sponsor">AI Chat Sponsor Card</option>
                      </select>
                    </label>
                  </div>
                  <label style={SAAS_LABEL_STYLE}>
                    Creative Asset (from Library or Preset)
                    <select value={wAssetUrl} onChange={(e) => setWAssetUrl(e.target.value)} style={SAAS_INPUT_STYLE}>
                      <option value={resolveCdnAssetUrl("/demo/adexample.webp")}>Panorama Spotlight Card (300×250)</option>
                      <option value={resolveCdnAssetUrl("/demo/crypto-display-ad-demo.webp")}>Crypto Display Banner (300×250)</option>
                      {assets.map((a) => (
                        <option key={a.id} value={a.assetUrl}>
                          {a.name} ({a.aspectTag})
                        </option>
                      ))}
                    </select>
                  </label>

                  {/* UTM Builder */}
                  <div style={{ ...SAAS_SUBCARD_STYLE, display: "grid", gap: 6 }}>
                    <strong style={{ fontSize: 12, color: "#93c5fd" }}>UTM Parameter Builder (Auto-Appended)</strong>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                      <input value={wUtmSource} onChange={(e) => setWUtmSource(e.target.value)} placeholder="utm_source" style={SAAS_INPUT_STYLE} />
                      <input value={wUtmMedium} onChange={(e) => setWUtmMedium(e.target.value)} placeholder="utm_medium" style={SAAS_INPUT_STYLE} />
                      <input value={wUtmCampaign} onChange={(e) => setWUtmCampaign(e.target.value)} placeholder="utm_campaign" style={SAAS_INPUT_STYLE} />
                      <input value={wUtmContent} onChange={(e) => setWUtmContent(e.target.value)} placeholder="utm_content" style={SAAS_INPUT_STYLE} />
                    </div>
                  </div>

                  <div style={{ display: "flex", justifyContent: "space-between", paddingTop: 4 }}>
                    <SaasButton type="button" variant="ghost" onClick={() => setWizardStep(2)}>← Back</SaasButton>
                    <SaasButton type="submit" variant="primary" accentBg="#34d399" accentColor="#082119" disabled={busy}>
                      <Check className="w-4 h-4" /> {busy ? "Launching…" : "Publish Campaign Live"}
                    </SaasButton>
                  </div>
                </div>

                {/* Live Multi-Surface Ad Preview */}
                <div style={{ ...SAAS_SUBCARD_STYLE, display: "grid", gap: 10, alignContent: "start" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
                    <strong style={{ fontSize: 12.5, color: "#ffffff" }}>Live Multi-Surface Ad Preview</strong>
                    <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                      {([
                        { id: "desktop", label: "Desktop" },
                        { id: "mobile", label: "Mobile" },
                        { id: "film_reel", label: "Film Reel" },
                        { id: "ai_chat", label: "AI Chat" },
                      ] as const).map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setPreviewSurface(s.id)}
                          style={{
                            borderRadius: 6,
                            padding: "3px 8px",
                            fontSize: 11,
                            fontWeight: 700,
                            cursor: "pointer",
                            border: previewSurface === s.id ? "1px solid #60a5fa" : "1px solid rgba(255,255,255,0.14)",
                            background: previewSurface === s.id ? "rgba(96,165,250,0.2)" : "transparent",
                            color: previewSurface === s.id ? "#ffffff" : "#b8aed0",
                          }}
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {previewSurface === "ai_chat" ? (
                    <div style={{ borderRadius: 12, padding: 14, background: "rgba(18, 9, 46, 0.95)", border: "1px solid rgba(167,139,250,0.4)", display: "grid", gap: 6 }}>
                      <span style={{ fontSize: 10.5, fontWeight: 700, color: "#c4b5fd" }}>SPONSORED AI CITATION · AGENT_CITATION_V1 · 0 PII</span>
                      <strong style={{ color: "#ffffff", fontSize: 14 }}>{wHeadline || wName || "Your Sponsored Answer"}</strong>
                      <p style={{ margin: 0, fontSize: 12.5, color: "#cfc6e6" }}>{wDescription}</p>
                      <span style={{ fontSize: 12, fontWeight: 700, color: "#6ee7b7" }}>{wCtaLabel} ↗</span>
                    </div>
                  ) : (
                    <div
                      style={{
                        borderRadius: previewSurface === "film_reel" ? 14 : 10,
                        border: previewSurface === "film_reel" ? "3px dashed rgba(251,191,36,0.65)" : "1px solid rgba(255,255,255,0.16)",
                        background: "rgba(9,4,28,0.86)",
                        padding: 12,
                        display: "grid",
                        gap: 8,
                        maxWidth: previewSurface === "mobile" ? 260 : 340,
                        margin: "0 auto",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: "#9c90bf" }}>
                        <span>Sponsored · Panorama Zero-Cookie</span>
                        <span>{previewSurface === "mobile" ? "Mobile 320×100" : previewSurface === "film_reel" ? "Film Reel" : "300×250"}</span>
                      </div>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={previewImgSrc}
                        alt={wHeadline || "Ad preview"}
                        style={{
                          width: "100%",
                          height: previewSurface === "mobile" ? 86 : 150,
                          objectFit: "cover",
                          borderRadius: 8,
                        }}
                      />
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                        <strong style={{ fontSize: 13, color: "#ffffff" }}>{wHeadline || wName || "Your Headline Here"}</strong>
                        <span style={{ fontSize: 11, fontWeight: 800, padding: "4px 9px", borderRadius: 7, background: "#34d399", color: "#062119" }}>
                          {wCtaLabel}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : null}
          </form>
        ) : null}

        {/* Main 3-Tier Spreadsheet Grid */}
        {!ctx.isAuthenticated ? (
          <div style={{ ...SAAS_SUBCARD_STYLE, textAlign: "center", padding: 24, display: "grid", gap: 10, justifyItems: "center" }}>
            <strong style={{ color: "#ffffff" }}>Sign in to manage your 3-tier Campaigns, Ad Sets &amp; Ads</strong>
            <SaasButton variant="primary" onClick={ctx.openLogin}>Sign In With Email or Wallet</SaasButton>
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={SAAS_TABLE_STYLE}>
              <caption className="sr-only">Ads Manager campaigns, ad sets, and creatives table</caption>
              <thead>
                <tr style={SAAS_THEAD_ROW_STYLE}>
                  <th scope="col" style={{ ...SAAS_TH_STYLE, width: 32 }}>Sel</th>
                  <th scope="col" style={SAAS_TH_STYLE}>{tier === "campaign" ? "Campaign" : tier === "adset" ? "Ad Set" : "Ad Creative"}</th>
                  <th scope="col" style={SAAS_TH_STYLE}>Status</th>
                  {tier === "campaign" ? (
                    <>
                      <th scope="col" style={SAAS_TH_STYLE}>Objective / CBO</th>
                      <th scope="col" style={SAAS_TH_STYLE}>Budget / Spend</th>
                      {preset === "delivery" ? (
                        <>
                          <th scope="col" style={SAAS_TH_STYLE}>Impressions</th>
                          <th scope="col" style={SAAS_TH_STYLE}>RISC0 Proof %</th>
                        </>
                      ) : preset === "conversions" ? (
                        <>
                          <th scope="col" style={SAAS_TH_STYLE}>Conversions</th>
                          <th scope="col" style={SAAS_TH_STYLE}>Est. ROAS</th>
                        </>
                      ) : preset === "human" ? (
                        <>
                          <th scope="col" style={SAAS_TH_STYLE}>Bot Blocked</th>
                          <th scope="col" style={SAAS_TH_STYLE}>Auto-Refunded</th>
                        </>
                      ) : (
                        <>
                          <th scope="col" style={SAAS_TH_STYLE}>Impr / Clicks</th>
                          <th scope="col" style={SAAS_TH_STYLE}>CTR</th>
                        </>
                      )}
                    </>
                  ) : tier === "adset" ? (
                    <>
                      <th scope="col" style={SAAS_TH_STYLE}>Saved Audience</th>
                      <th scope="col" style={SAAS_TH_STYLE}>Bid Strategy &amp; Pacing</th>
                      <th scope="col" style={SAAS_TH_STYLE}>Min Attention / Cap</th>
                      <th scope="col" style={SAAS_TH_STYLE}>Schedule / Daypart</th>
                    </>
                  ) : (
                    <>
                      <th scope="col" style={SAAS_TH_STYLE}>Placement / Format</th>
                      <th scope="col" style={SAAS_TH_STYLE}>Bid (CPM)</th>
                      <th scope="col" style={SAAS_TH_STYLE}>Impr / Clicks</th>
                      <th scope="col" style={SAAS_TH_STYLE}>Destination</th>
                    </>
                  )}
                  <th scope="col" style={SAAS_TH_STYLE}>Edit</th>
                </tr>
              </thead>
              <tbody>
                {tier === "campaign" && filteredCampaigns.length === 0 ? (
                  <tr style={SAAS_TR_STYLE}>
                    <td colSpan={8} style={{ ...SAAS_TD_STYLE, color: "#a89dc7", textAlign: "center", padding: 20 }}>
                      No campaigns yet. Click <strong>+ Create Campaign</strong> above to launch a 3-tier campaign.
                    </td>
                  </tr>
                ) : null}

                {tier === "campaign" &&
                  filteredCampaigns.map((c) => (
                    <tr key={c.id} className="ads-table-row" style={SAAS_TR_STYLE}>
                      <td style={SAAS_TD_STYLE}>
                        <input type="checkbox" checked={selectedIds.includes(c.id)} onChange={() => toggleSelect(c.id)} />
                      </td>
                      <td style={SAAS_TD_STYLE}>
                        <strong style={{ color: "#ffffff" }}>{c.name}</strong>
                        <div style={{ fontSize: 11, color: "#9c90bf" }}>{c.adSets.length} ad set(s) · {c.id}</div>
                      </td>
                      <td style={SAAS_TD_STYLE}>
                        <SaasStatusBadge tone={c.status === "active" ? "active" : "paused"}>{c.status}</SaasStatusBadge>
                      </td>
                      <td style={SAAS_TD_STYLE}>
                        <span>{c.objective}</span>
                        {c.cboEnabled ? <span style={{ marginLeft: 6, fontSize: 10.5, color: "#6ee7b7" }}>CBO</span> : null}
                      </td>
                      <td style={SAAS_TD_STYLE}>
                        ${c.spendUsdc.toFixed(2)} / <strong>${c.budgetUsdc.toFixed(2)}</strong>
                      </td>
                      {preset === "delivery" ? (
                        <>
                          <td style={SAAS_TD_STYLE}>{c.metrics.impressions.toLocaleString()}</td>
                          <td style={{ ...SAAS_TD_STYLE, color: "#6ee7b7" }}>{c.metrics.proofCoveragePct}%</td>
                        </>
                      ) : preset === "conversions" ? (
                        <>
                          <td style={SAAS_TD_STYLE}>{c.conversions}</td>
                          <td style={{ ...SAAS_TD_STYLE, color: "#fde68a" }}>{c.estimatedRoas}×</td>
                        </>
                      ) : preset === "human" ? (
                        <>
                          <td style={SAAS_TD_STYLE}>{c.metrics.botBlocked}</td>
                          <td style={{ ...SAAS_TD_STYLE, color: "#6ee7b7" }}>${c.botRefundUsdc.toFixed(2)}</td>
                        </>
                      ) : (
                        <>
                          <td style={SAAS_TD_STYLE}>{c.metrics.impressions.toLocaleString()} / {c.metrics.clicks.toLocaleString()}</td>
                          <td style={{ ...SAAS_TD_STYLE, color: "#93c5fd" }}>{c.metrics.ctrPct}%</td>
                        </>
                      )}
                      <td style={SAAS_TD_STYLE}>
                        <SaasButton
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            setEditTarget({
                              type: "campaign",
                              id: c.id,
                              name: c.name,
                              initial: {
                                name: c.name,
                                status: c.status,
                                objective: c.objective,
                                budgetUsdc: c.budgetUsdc,
                                cboEnabled: c.cboEnabled,
                                humanTrafficRequired: c.humanTrafficRequired,
                              },
                            })
                          }
                        >
                          <Edit3 className="w-3 h-3" /> Edit
                        </SaasButton>
                      </td>
                    </tr>
                  ))}

                {tier === "adset" &&
                  filteredAdSets.map((as) => (
                    <tr key={as.id} className="ads-table-row" style={SAAS_TR_STYLE}>
                      <td style={SAAS_TD_STYLE}>
                        <input
                          type="checkbox"
                          disabled={Boolean(as.synthetic)}
                          checked={selectedIds.includes(as.id)}
                          onChange={() => toggleSelect(as.id)}
                        />
                      </td>
                      <td style={SAAS_TD_STYLE}>
                        <strong style={{ color: "#ffffff" }}>{as.name}</strong>
                        <div style={{ fontSize: 11, color: "#9c90bf" }}>
                          {as.campaignName}
                          {as.targeting?.countries?.length ? ` · 🌍 ${as.targeting.countries.join(",")}` : ""}
                          {as.targeting?.devices?.length ? ` · 📱 ${as.targeting.devices.join(",")}` : ""}
                        </div>
                      </td>
                      <td style={SAAS_TD_STYLE}>
                        <SaasStatusBadge tone={as.status === "active" ? "active" : "paused"}>{as.status}</SaasStatusBadge>
                      </td>
                      <td style={SAAS_TD_STYLE}>{as.audienceName}</td>
                      <td style={SAAS_TD_STYLE}>
                        <code>{as.bidStrategy}</code> · ${as.bidAmountUsdc.toFixed(2)} ({as.pacing})
                      </td>
                      <td style={SAAS_TD_STYLE}>
                        <span style={{ color: "#6ee7b7" }}>{as.minAttentionTier}</span> · cap {as.frequencyCapPerWeek}/wk
                      </td>
                      <td style={{ ...SAAS_TD_STYLE, fontSize: 11.5, color: "#cfc6e6" }}>
                        {as.dayparting?.enabled
                          ? `${as.dayparting.days.length}d/wk · ${as.dayparting.startHourUtc}:00–${as.dayparting.endHourUtc}:00 UTC`
                          : "Always On"}
                      </td>
                      <td style={SAAS_TD_STYLE}>
                        <SaasButton
                          variant="ghost"
                          size="sm"
                          disabled={Boolean(as.synthetic)}
                          title={as.synthetic ? "Auto-generated default Ad Set cannot be edited directly" : "Edit Ad Set"}
                          onClick={() => {
                            if (as.synthetic) return;
                            setEditTarget({
                              type: "adset",
                              id: as.id,
                              name: as.name,
                              initial: { ...as },
                            });
                          }}
                        >
                          <Edit3 className="w-3 h-3" /> Edit
                        </SaasButton>
                      </td>
                    </tr>
                  ))}

                {tier === "ad" &&
                  filteredAds.map((ad) => {
                    const safeHref = sanitizeExternalUrl(ad.clickUrl);
                    return (
                      <tr key={ad.id} className="ads-table-row" style={SAAS_TR_STYLE}>
                        <td style={SAAS_TD_STYLE}>
                          <input type="checkbox" checked={selectedIds.includes(ad.id)} onChange={() => toggleSelect(ad.id)} />
                        </td>
                        <td style={SAAS_TD_STYLE}>
                          <strong style={{ color: "#ffffff" }}>{ad.title}</strong>
                          <div style={{ fontSize: 11, color: "#9c90bf" }}>{ad.adSetName}</div>
                        </td>
                        <td style={SAAS_TD_STYLE}>
                          <SaasStatusBadge tone={ad.status === "active" ? "active" : "paused"}>{ad.status}</SaasStatusBadge>
                        </td>
                        <td style={SAAS_TD_STYLE}>
                          {ad.placementName} · <code>{ad.adType}</code>
                        </td>
                        <td style={SAAS_TD_STYLE}>${ad.bidUsdc.toFixed(2)}</td>
                        <td style={SAAS_TD_STYLE}>
                          {ad.metrics.impressions.toLocaleString()} / {ad.metrics.clicks.toLocaleString()} ({ad.metrics.ctrPct}%)
                        </td>
                        <td style={SAAS_TD_STYLE}>
                          {safeHref ? (
                            <a href={safeHref} target="_blank" rel="noopener noreferrer" style={{ color: "#93c5fd", fontSize: 12 }}>
                              Open URL ↗
                            </a>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td style={SAAS_TD_STYLE}>
                          <SaasButton
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              setEditTarget({
                                type: "ad",
                                id: ad.id,
                                name: ad.title,
                                initial: { ...ad },
                              })
                            }
                          >
                            <Edit3 className="w-3 h-3" /> Edit
                          </SaasButton>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        )}

        {/* Dimension Breakdown Table (when active) */}
        {breakdown !== "none" && data?.breakdown?.rows ? (
          <div style={{ borderTop: "1px solid rgba(255,255,255,0.08)", paddingTop: 12, display: "grid", gap: 8 }}>
            <strong style={{ fontSize: 13.5, color: "#ffffff" }}>
              Breakdown by {breakdown} ({data.breakdown.rows.length} slice{data.breakdown.rows.length === 1 ? "" : "s"})
            </strong>
            {data.breakdown.rows.length === 0 ? (
              <div style={{ fontSize: 12.5, color: "#a89dc7" }}>No verified events in this window for this breakdown yet.</div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table style={SAAS_TABLE_STYLE}>
                  <caption className="sr-only">Performance breakdown by segment</caption>
                  <thead>
                    <tr style={SAAS_THEAD_ROW_STYLE}>
                      <th scope="col" style={SAAS_TH_STYLE}>Segment</th>
                      <th scope="col" style={SAAS_TH_STYLE}>Impressions</th>
                      <th scope="col" style={SAAS_TH_STYLE}>Clicks</th>
                      <th scope="col" style={SAAS_TH_STYLE}>CTR</th>
                      <th scope="col" style={SAAS_TH_STYLE}>Proof Rate</th>
                      <th scope="col" style={SAAS_TH_STYLE}>Bot Blocked</th>
                      <th scope="col" style={SAAS_TH_STYLE}>Est. Spend</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.breakdown.rows.map((r) => (
                      <tr key={r.key} style={SAAS_TR_STYLE}>
                        <td style={{ ...SAAS_TD_STYLE, color: "#ffffff", fontWeight: 700 }}>{r.label}</td>
                        <td style={SAAS_TD_STYLE}>{r.impressions.toLocaleString()}</td>
                        <td style={SAAS_TD_STYLE}>{r.clicks.toLocaleString()}</td>
                        <td style={SAAS_TD_STYLE}>{r.ctrPct}%</td>
                        <td style={{ ...SAAS_TD_STYLE, color: "#6ee7b7" }}>{r.proofRatePct}%</td>
                        <td style={SAAS_TD_STYLE}>{r.botBlocked}</td>
                        <td style={SAAS_TD_STYLE}>${r.spendUsdc.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : null}
      </SaasCard>

      <AdsManagerInlineEditDrawer
        target={editTarget}
        audiences={audiences}
        apiUrl={apiUrl}
        ownerHeaders={ownerHeaders}
        onClose={() => setEditTarget(null)}
        onSaved={(msg) => {
          setNotice(msg);
          void loadHierarchy();
          onDataMutated?.();
        }}
      />
    </div>
  );
}
