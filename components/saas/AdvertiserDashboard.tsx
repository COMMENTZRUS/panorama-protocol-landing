"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  Activity,
  Building2,
  Calculator,
  CheckCircle2,
  Clapperboard,
  ExternalLink,
  FlaskConical,
  Gavel,
  Handshake,
  Image as ImageIcon,
  Layers,
  MousePointerClick,
  Pause,
  Play,
  Plus,
  Scale,
  Send,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Store,
  Target,
  Trash2,
  TrendingUp,
  Upload,
  Wallet,
} from "lucide-react";
import { WorkspaceShell, WorkspaceUserContext } from "@/components/saas/WorkspaceShell";
import { AdsManager3DStage } from "@/components/saas/AdsManager3DStage";
import { FtdpZeroPiiBadge } from "@/components/saas/FtdpZeroPiiBadge";
import { FtdpLegalConsentBox } from "@/components/saas/FtdpLegalConsentBox";
import type { AdAccountRecord } from "@/components/saas/TeamsBillingPanel";
import {
  AdDimensionBlueprint,
  AreaTrendChart,
  KpiGlowCard,
  MiniDimensionThumb,
} from "@/components/saas/DashboardCharts";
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
  SaasBenchmarksToggle,
  SaasButton,
  SaasCard,
  SaasFilterPill,
  SaasRangeControl,
  SaasRefreshButton,
  SaasSidebarLayout,
  SaasSidebarNavGroup,
  SaasStatusBadge,
  saasDrawerStyle,
} from "@/components/saas/saasUi";
import {
  AdvertiserCampaignItem,
  AdvertiserCampaignsPayload,
  DailyMetricPoint,
  EMPTY_ADVERTISER_TOTALS,
  EMPTY_PUBLISHER_TOTALS,
  OpenPlacementItem,
  PlacementAnalyticsRow,
  PublisherSpacesPayload,
  RfvRequestItem,
  RfvSubmissionItem,
  buildOwnerBody,
  buildOwnerQuery,
  clampDimension,
  extractDailySeries,
  formatCtrPct,
  getErrorMessage,
  getRfvBountyUsd,
  resolvePlacementDimensions,
  saasFetchJson,
} from "@/lib/saasApi";
import { resolveSaasApiUrl } from "@/lib/saasRoles";
import { sanitizeExternalUrl } from "@/lib/security";

class DynamicTabErrorBoundary extends React.Component<
  { resetKey?: string; children: React.ReactNode },
  { hasError: boolean; isChunkError: boolean; message: string }
> {
  constructor(props: { resetKey?: string; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, isChunkError: false, message: "" };
  }

  static getDerivedStateFromError(error: unknown) {
    const rawMsg = error instanceof Error ? error.message : String(error || "Module failed to load");
    const name = error instanceof Error ? error.name : "";
    const isChunkError =
      name === "ChunkLoadError" ||
      /Loading chunk|ChunkLoadError|Failed to fetch dynamically imported module/i.test(rawMsg);
    return {
      hasError: true,
      isChunkError,
      message: isChunkError
        ? "A newer version of this workspace was deployed. Reload the page to load the updated module."
        : rawMsg,
    };
  }

  componentDidUpdate(prevProps: { resetKey?: string }) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, isChunkError: false, message: "" });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          style={{
            borderRadius: 16,
            border: "1px solid rgba(248, 113, 113, 0.45)",
            background: "rgba(38, 12, 42, 0.85)",
            padding: "24px 20px",
            color: "#fecaca",
            display: "grid",
            gap: 12,
            justifyItems: "start",
          }}
        >
          <strong style={{ fontSize: 15, color: "#ffffff" }}>
            {this.state.isChunkError ? "Workspace update available" : "Workspace module failed to load"}
          </strong>
          <p style={{ margin: 0, fontSize: 13, color: "#f5d0fe", lineHeight: 1.5 }}>
            {this.state.message}
          </p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <SaasButton
              type="button"
              variant="primary"
              size="sm"
              accentBg="#60a5fa"
              accentColor="#0b1936"
              onClick={() => {
                if (typeof window !== "undefined") window.location.reload();
              }}
            >
              Reload Page
            </SaasButton>
            <SaasButton
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => this.setState({ hasError: false, isChunkError: false, message: "" })}
            >
              Try Again
            </SaasButton>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function TabLoadingFallback() {
  return (
    <div
      style={{
        borderRadius: 16,
        border: "1px solid rgba(139, 114, 214, 0.28)",
        background: "rgba(18, 10, 52, 0.72)",
        padding: "28px 20px",
        color: "#c9bce9",
        fontSize: 13.5,
        textAlign: "center",
      }}
    >
      Loading workspace module…
    </div>
  );
}

const AdsManagerGridPanel = dynamic(
  () => import("@/components/saas/AdsManagerGridPanel").then((m) => m.AdsManagerGridPanel),
  { ssr: false, loading: () => <TabLoadingFallback /> }
);
const AutomatedRulesPanel = dynamic(
  () => import("@/components/saas/AutomatedRulesPanel").then((m) => m.AutomatedRulesPanel),
  { ssr: false, loading: () => <TabLoadingFallback /> }
);
const ClickBountiesPanel = dynamic(
  () => import("@/components/saas/ClickBountiesPanel").then((m) => m.ClickBountiesPanel),
  { ssr: false, loading: () => <TabLoadingFallback /> }
);
const CreativeLibraryBanditPanel = dynamic(
  () => import("@/components/saas/CreativeLibraryBanditPanel").then((m) => m.CreativeLibraryBanditPanel),
  { ssr: false, loading: () => <TabLoadingFallback /> }
);
const AuditReceiptsPanel = dynamic(
  () => import("@/components/saas/AuditReceiptsPanel").then((m) => m.AuditReceiptsPanel),
  { ssr: false, loading: () => <TabLoadingFallback /> }
);
const CreatorAttributionPanel = dynamic(
  () => import("@/components/saas/CreatorAttributionPanel").then((m) => m.CreatorAttributionPanel),
  { ssr: false, loading: () => <TabLoadingFallback /> }
);
const EventsCpaDealRoomPanel = dynamic(
  () => import("@/components/saas/EventsCpaDealRoomPanel").then((m) => m.EventsCpaDealRoomPanel),
  { ssr: false, loading: () => <TabLoadingFallback /> }
);
const SavedAudiencesPanel = dynamic(
  () => import("@/components/saas/SavedAudiencesPanel").then((m) => m.SavedAudiencesPanel),
  { ssr: false, loading: () => <TabLoadingFallback /> }
);
const TeamsBillingPanel = dynamic(
  () => import("@/components/saas/TeamsBillingPanel").then((m) => m.TeamsBillingPanel),
  { ssr: false, loading: () => <TabLoadingFallback /> }
);
const HumanTrafficAuditCard = dynamic(
  () => import("@/components/saas/HumanTrafficAuditCard").then((m) => m.HumanTrafficAuditCard),
  { ssr: false, loading: () => <TabLoadingFallback /> }
);

const PRESET_BANNERS = [
  { label: "Panorama Spotlight Card", path: "/demo/adexample.webp" },
  { label: "Crypto Display Banner", path: "/demo/crypto-display-ad-demo.webp" },
];

const ADVERTISER_TOOL_LINKS = [
  { href: "/marketplace/self-serve", label: "Direct Solana Self-Serve", color: "#f4ecd8", icon: <Store className="w-3.5 h-3.5" /> },
  { href: "/marketplace/offers", label: "On-Chain Offers", color: "#93c5fd", icon: <ShoppingBag className="w-3.5 h-3.5" /> },
  { href: "/marketplace/purchases", label: "Access Grants & Purchases", color: "#6ee7b7" },
  { href: "/marketplace/protocol-status", label: "Protocol Status", color: "#c4b5fd", icon: <Activity className="w-3.5 h-3.5" /> },
];

const NETWORK_WIDE_TARGET = {
  id: "*",
  name: "All Open Self-Serve Publisher Slots (Network-Wide)",
  floor: 1.5,
  width: 300,
  height: 250,
};

type AdvertiserTabId =
  | "ctr"
  | "spaces"
  | "bounties"
  | "deals"
  | "retargeting"
  | "creatives"
  | "rfv"
  | "events"
  | "attribution"
  | "audit"
  | "agents"
  | "billing";

function AdvertiserWorkspaceBody({ ctx }: { ctx: WorkspaceUserContext }) {
  const apiUrl = useMemo(() => resolveSaasApiUrl(), []);
  const ownerHeaders = useMemo(
    () => (ctx.isAuthenticated && ctx.ownerKey && ctx.ownerKey !== "anon" ? { "x-panorama-owner-key": ctx.ownerKey } : undefined),
    [ctx.isAuthenticated, ctx.ownerKey]
  );
  const [tab, setTab] = useState<AdvertiserTabId>("ctr");
  const [ctrView, setCtrView] = useState<"manager" | "charts">("manager");
  const [adAccounts, setAdAccounts] = useState<AdAccountRecord[]>([]);
  const [activeAccountId, setActiveAccountId] = useState<string>("");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const requested = new URLSearchParams(window.location.search).get("tab");
    const validTabs: AdvertiserTabId[] = [
      "ctr",
      "spaces",
      "bounties",
      "deals",
      "retargeting",
      "creatives",
      "rfv",
      "events",
      "attribution",
      "audit",
      "agents",
      "billing",
    ];
    if (requested && validTabs.includes(requested as AdvertiserTabId)) {
      setTab(requested as AdvertiserTabId);
    }
  }, []);

  // User-scoped campaigns (when signed in) + network placements directory
  const [myCampaigns, setMyCampaigns] = useState<AdvertiserCampaignItem[]>([]);
  const [myTotals, setMyTotals] = useState(EMPTY_ADVERTISER_TOTALS);
  const [myDaily, setMyDaily] = useState<DailyMetricPoint[]>([]);

  // Network analytics (for guest preview + optional benchmark toggle + space view counts)
  const [placementsAnalytics, setPlacementsAnalytics] = useState<PlacementAnalyticsRow[]>([]);
  const [networkDaily, setNetworkDaily] = useState<DailyMetricPoint[]>([]);
  const [networkTotals, setNetworkTotals] = useState(EMPTY_PUBLISHER_TOTALS);
  const [showBenchmarks, setShowBenchmarks] = useState(false);

  const [openSpaces, setOpenSpaces] = useState<OpenPlacementItem[]>([]);
  const [myRfvs, setMyRfvs] = useState<RfvRequestItem[]>([]);
  const [incomingSubs, setIncomingSubs] = useState<RfvSubmissionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  // Interactive Reach & CTR Simulator
  const [simBudget, setSimBudget] = useState(250);
  const [simCpm, setSimCpm] = useState(5.0);
  const [simCtr, setSimCtr] = useState(1.8);

  // Space Size Filter + REAL Campaign Launcher / Bid Drawer State
  const [sizeFilter, setSizeFilter] = useState<"all" | "300x250" | "wide" | "custom">("all");
  const [bidTarget, setBidTarget] = useState<{
    id: string;
    name: string;
    floor: number;
    width: number;
    height: number;
  } | null>(null);
  const [bidCpm, setBidCpm] = useState("4.50");
  const [bidBudget, setBidBudget] = useState("100");
  const [bidWidth, setBidWidth] = useState(300);
  const [bidHeight, setBidHeight] = useState(250);
  const [bidHeadline, setBidHeadline] = useState("");
  const [bidUrl, setBidUrl] = useState("");
  const [humanTrafficRequired, setHumanTrafficRequired] = useState(true);
  const [minHumanScoreBps, setMinHumanScoreBps] = useState(8500);
  const [presetAssetPath, setPresetAssetPath] = useState(PRESET_BANNERS[0].path);
  const [uploadedBanner, setUploadedBanner] = useState<{
    filename: string;
    mimeType: string;
    dataBase64: string;
    previewUrl: string;
  } | null>(null);
  const [launchingBid, setLaunchingBid] = useState(false);
  const [bidError, setBidError] = useState<string | null>(null);

  // Inline Edit Campaign State
  const [editingCampaign, setEditingCampaign] = useState<{
    lineItemId: string;
    title: string;
    bid: number;
    budget: number;
    humanTrafficRequired: boolean;
    minHumanScoreBps: number;
  } | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Post RFV Form State
  const [brandName, setBrandName] = useState("");
  const [rfvTitle, setRfvTitle] = useState("");
  const [rfvCategory, setRfvCategory] = useState("Ecommerce & Brand");
  const [rfvFormat, setRfvFormat] = useState("9:16 Vertical (Reels / TikTok / Shorts)");
  const [rfvBounty, setRfvBounty] = useState("300");
  const [rfvRevShare, setRfvRevShare] = useState("5");
  const [rfvBrief, setRfvBrief] = useState("");
  const [rfvDeliverables, setRfvDeliverables] = useState("1x 30-45s vertical video\nHook in first 3 seconds");
  const [rfvRefUrl, setRfvRefUrl] = useState("");
  const [postingRfv, setPostingRfv] = useState(false);
  const [rfvMessage, setRfvMessage] = useState<string | null>(null);
  const [rfvError, setRfvError] = useState<string | null>(null);
  const rfvFormRef = useRef<HTMLFormElement | null>(null);

  const openRfvComposer = useCallback(() => {
    setTab("rfv");
    setTimeout(() => {
      rfvFormRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 40);
  }, []);

  // Reset signed-in state cleanly on logout
  useEffect(() => {
    if (!ctx.isAuthenticated) {
      setMyCampaigns([]);
      setMyTotals(EMPTY_ADVERTISER_TOTALS);
      setMyDaily([]);
      setIncomingSubs([]);
      setBidTarget(null);
      setUploadedBanner(null);
      setEditingCampaign(null);
      setShowBenchmarks(false);
      setAdAccounts([]);
      setActiveAccountId("");
    }
  }, [ctx.isAuthenticated]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    const hasOwner = ctx.isAuthenticated && Boolean(ctx.ownerKey && ctx.ownerKey !== "anon");
    const ownerQuery = hasOwner ? buildOwnerQuery(ctx.ownerKey, ctx.solanaWallet, ctx.email) : "";
    const rfvQuery = ownerQuery;

    const [anRes, plRes, rfvRes, subRes, campRes, acctRes] = await Promise.allSettled([
      saasFetchJson<{ data?: PublisherSpacesPayload }>(`${apiUrl}/v1/display/analytics`, {
        fallbackError: "Failed to load network analytics",
      }),
      saasFetchJson<{ data?: OpenPlacementItem[] }>(`${apiUrl}/v1/self-serve/placements`, {
        fallbackError: "Failed to load open ad spaces",
      }),
      saasFetchJson<{ data?: RfvRequestItem[] }>(`${apiUrl}/v1/rfv/requests${rfvQuery}`, {
        fallbackError: "Failed to load brand RFVs",
      }),
      hasOwner
        ? saasFetchJson<{ data?: RfvSubmissionItem[] }>(`${apiUrl}/v1/rfv/submissions${rfvQuery}`, {
            fallbackError: "Failed to load creator submissions",
          })
        : Promise.resolve(null),
      hasOwner
        ? saasFetchJson<{ data?: AdvertiserCampaignsPayload }>(`${apiUrl}/v1/advertiser/campaigns${ownerQuery}`, {
            fallbackError: "Failed to load your campaigns",
          })
        : Promise.resolve(null),
      hasOwner
        ? saasFetchJson<{ data?: AdAccountRecord[] }>(`${apiUrl}/v1/advertiser/accounts`, {
            headers: ownerHeaders,
            fallbackError: "Failed to load ad accounts",
          })
        : Promise.resolve(null),
    ]);

    const errors: string[] = [];

    if (anRes.status === "fulfilled") {
      const data = anRes.value?.data;
      setNetworkTotals(data?.totals || EMPTY_PUBLISHER_TOTALS);
      setPlacementsAnalytics(Array.isArray(data?.placements) ? data.placements : []);
      setNetworkDaily(extractDailySeries(data));
    } else if (!hasOwner) {
      errors.push(getErrorMessage(anRes.reason, "Could not load network analytics"));
    }

    if (plRes.status === "fulfilled") {
      setOpenSpaces(Array.isArray(plRes.value?.data) ? plRes.value.data : []);
    } else {
      errors.push(getErrorMessage(plRes.reason, "Could not load open ad spaces"));
    }

    if (rfvRes.status === "fulfilled") {
      const list = Array.isArray(rfvRes.value?.data) ? rfvRes.value.data : [];
      setMyRfvs(list.filter((r) => !String(r.ownerKey || "").startsWith("seed:")));
    } else {
      errors.push(getErrorMessage(rfvRes.reason, "Could not load RFV requests"));
    }

    if (!hasOwner) {
      setIncomingSubs([]);
    } else if (subRes.status === "fulfilled") {
      setIncomingSubs(Array.isArray(subRes.value?.data) ? subRes.value.data : []);
    }

    if (!hasOwner) {
      setMyCampaigns([]);
      setMyTotals(EMPTY_ADVERTISER_TOTALS);
      setMyDaily([]);
      setAdAccounts([]);
    } else {
      if (campRes.status === "fulfilled") {
        const data = campRes.value?.data;
        setMyCampaigns(Array.isArray(data?.campaigns) ? data.campaigns : []);
        setMyTotals(data?.totals || EMPTY_ADVERTISER_TOTALS);
        setMyDaily(extractDailySeries(data));
      } else {
        errors.push(getErrorMessage(campRes.reason, "Could not load your campaigns"));
      }
      if (acctRes.status === "fulfilled" && acctRes.value) {
        setAdAccounts(Array.isArray(acctRes.value.data) ? acctRes.value.data : []);
      }
    }

    if (errors.length > 0) {
      setError(errors[0]);
    }
    setLoading(false);
  }, [apiUrl, ctx.isAuthenticated, ctx.ownerKey, ctx.solanaWallet, ctx.email, ownerHeaders]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const allBiddableSpaces = useMemo(() => {
    const byId = new Map<
      string,
      {
        id: string;
        name: string;
        site: string;
        format: string;
        width: number;
        height: number;
        impressions: number;
        floorCpm: number;
        instant: boolean;
      }
    >();
    for (const s of openSpaces) {
      byId.set(s.id, {
        id: s.id,
        name: s.name,
        site: s.domain || s.publisherName || "Open Network",
        format: s.format || "display",
        width: Number(s.width || 300),
        height: Number(s.height || 250),
        impressions: 0,
        floorCpm: Number(s.floorOverride || 1.5),
        instant: true,
      });
    }
    for (const a of placementsAnalytics) {
      if (String(a.placementId || "").startsWith("demo-")) continue;
      const { width: w, height: h } = resolvePlacementDimensions(a);
      const existing = byId.get(a.placementId);
      if (existing) {
        existing.impressions = a.impressions;
        existing.width = w;
        existing.height = h;
      } else if (a.lifecycleStatus === "active") {
        byId.set(a.placementId, {
          id: a.placementId,
          name: a.name,
          site: a.partnerSiteUrl ? a.partnerSiteUrl.replace(/^https?:\/\//, "") : a.publisherId || "Partner Network",
          format: `${w}×${h} Display`,
          width: w,
          height: h,
          impressions: a.impressions,
          floorCpm: Number(a.floorOverride || 2.5),
          instant: false,
        });
      }
    }
    return Array.from(byId.values());
  }, [openSpaces, placementsAnalytics]);

  const filteredSpaces = useMemo(() => {
    return allBiddableSpaces.filter((s) => {
      if (sizeFilter === "300x250") return s.width === 300 && s.height === 250;
      if (sizeFilter === "wide") return s.width >= 600;
      if (sizeFilter === "custom") return !(s.width === 300 && s.height === 250) && !(s.width === 728 && s.height === 90);
      return true;
    });
  }, [allBiddableSpaces, sizeFilter]);

  const activeTotals = ctx.isAuthenticated ? myTotals : networkTotals;
  const activeDaily = ctx.isAuthenticated ? myDaily : networkDaily;

  const trendPoints = useMemo(
    () =>
      activeDaily.map((d) => ({
        label: String(d.ts || "").slice(5, 10),
        primary: Number(d.impressions || 0),
        secondary: Number(d.clicks || 0),
        subLabel: `${formatCtrPct(d.clicks, d.impressions)}% CTR`,
      })),
    [activeDaily]
  );

  const avgCtr = formatCtrPct(activeTotals.clicks, activeTotals.impressions);
  const projectedImpressions = simCpm > 0 ? Math.round((simBudget / simCpm) * 1000) : 0;
  const projectedClicks = Math.round(projectedImpressions * (simCtr / 100));
  const projectedCpc = projectedClicks > 0 ? (simBudget / projectedClicks).toFixed(2) : "—";

  const openBidDrawer = (space: { id: string; name: string; floor: number; width: number; height: number }) => {
    setBidTarget(space);
    setBidCpm(Math.max(space.floor + 0.5, 2.5).toFixed(2));
    setBidWidth(space.width);
    setBidHeight(space.height);
    setBidError(null);
  };

  const handleBannerFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      setUploadedBanner(null);
      return;
    }
    if (!["image/png", "image/jpeg", "image/webp", "image/gif"].includes(file.type)) {
      setBidError("Unsupported image format. Please upload PNG, JPEG, WebP, or GIF.");
      return;
    }
    if (file.size > 512 * 1024) {
      setBidError("Banner image must be 512 KB or smaller.");
      return;
    }
    setBidError(null);
    const reader = new FileReader();
    reader.onerror = () => {
      setBidError("Could not read the selected image file. Please try another file.");
    };
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      const commaIdx = dataUrl.indexOf(",");
      if (commaIdx === -1) return;
      setUploadedBanner({
        filename: file.name,
        mimeType: file.type,
        dataBase64: dataUrl.slice(commaIdx + 1),
        previewUrl: dataUrl,
      });
    };
    reader.readAsDataURL(file);
  };

  const handleLaunchCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ctx.isAuthenticated) {
      ctx.openLogin();
      return;
    }
    if (!bidTarget) return;
    const trimmedHeadline = bidHeadline.trim();
    const trimmedUrl = bidUrl.trim();
    const parsedBid = Number(bidCpm);
    const parsedBudget = Number(bidBudget);
    const safeW = clampDimension(bidWidth, 100, 1200);
    const safeH = clampDimension(bidHeight, 50, 1200);

    if (trimmedHeadline.length < 2) {
      setBidError("Ad headline must be at least 2 characters.");
      return;
    }
    const safeClickUrl = sanitizeExternalUrl(trimmedUrl);
    if (!safeClickUrl) {
      setBidError("Destination link must be a valid https:// URL.");
      return;
    }
    if (!Number.isFinite(parsedBid) || parsedBid < 0.1 || parsedBid > 10000) {
      setBidError("CPM bid must be between $0.10 and $10,000.");
      return;
    }
    if (!Number.isFinite(parsedBudget) || parsedBudget < 1 || parsedBudget > 1000000) {
      setBidError("Campaign budget must be between $1 and $1,000,000.");
      return;
    }

    setBidWidth(safeW);
    setBidHeight(safeH);
    setLaunchingBid(true);
    setBidError(null);
    setActionNotice(null);
    try {
      const json = await saasFetchJson<{ data?: { title?: string } }>(`${apiUrl}/v1/advertiser/campaigns`, {
        method: "POST",
        body: {
          ...buildOwnerBody(ctx.ownerKey, ctx.solanaWallet, ctx.email),
          title: trimmedHeadline,
          clickUrl: safeClickUrl,
          bid: parsedBid,
          budget: parsedBudget,
          width: safeW,
          height: safeH,
          placementId: bidTarget.id,
          humanTrafficRequired,
          minHumanScoreBps,
          ...(uploadedBanner
            ? { mimeType: uploadedBanner.mimeType, dataBase64: uploadedBanner.dataBase64 }
            : { presetAssetPath }),
        },
        fallbackError: "Failed to launch campaign",
      });
      setActionNotice(
        `Campaign "${json?.data?.title || trimmedHeadline}" is now LIVE at $${parsedBid.toFixed(2)} CPM (${safeW}×${safeH} px) on ${bidTarget.name}!`
      );
      setBidHeadline("");
      setBidUrl("");
      setUploadedBanner(null);
      setBidTarget(null);
      await loadData();
      setTab("ctr");
    } catch (err) {
      setBidError(getErrorMessage(err, "Could not launch campaign"));
    } finally {
      setLaunchingBid(false);
    }
  };

  const handleToggleCampaign = async (c: AdvertiserCampaignItem) => {
    if (!ctx.isAuthenticated) {
      ctx.openLogin();
      return;
    }
    const nextStatus = c.status === "active" ? "paused" : "active";
    setBusyId(c.lineItemId);
    setActionNotice(null);
    setError(null);
    try {
      await saasFetchJson(`${apiUrl}/v1/advertiser/campaigns/${encodeURIComponent(c.lineItemId)}`, {
        method: "PATCH",
        body: { ...buildOwnerBody(ctx.ownerKey, ctx.solanaWallet, ctx.email), status: nextStatus },
        fallbackError: "Failed to update campaign status",
      });
      setActionNotice(`Campaign "${c.title}" is now ${nextStatus}.`);
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err, "Could not update campaign status"));
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveCampaignEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCampaign) return;
    if (!ctx.isAuthenticated) {
      ctx.openLogin();
      return;
    }
    const trimmedTitle = editingCampaign.title.trim();
    if (trimmedTitle.length < 2) {
      setError("Ad headline must be at least 2 characters.");
      return;
    }
    setSavingEdit(true);
    setActionNotice(null);
    setError(null);
    try {
      await saasFetchJson(
        `${apiUrl}/v1/advertiser/campaigns/${encodeURIComponent(editingCampaign.lineItemId)}`,
        {
          method: "PATCH",
          body: {
            ...buildOwnerBody(ctx.ownerKey, ctx.solanaWallet, ctx.email),
            title: trimmedTitle,
            bid: editingCampaign.bid,
            budget: editingCampaign.budget,
            humanTrafficRequired: editingCampaign.humanTrafficRequired,
            minHumanScoreBps: editingCampaign.minHumanScoreBps,
          },
          fallbackError: "Failed to update campaign",
        }
      );
      setEditingCampaign(null);
      setActionNotice("Updated campaign bid & budget.");
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err, "Could not update campaign"));
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteCampaign = async (c: AdvertiserCampaignItem) => {
    if (!ctx.isAuthenticated) {
      ctx.openLogin();
      return;
    }
    if (typeof window !== "undefined" && !window.confirm(`Delete campaign "${c.title}"?`)) return;
    setBusyId(c.lineItemId);
    setActionNotice(null);
    setError(null);
    try {
      await saasFetchJson(
        `${apiUrl}/v1/advertiser/campaigns/${encodeURIComponent(c.lineItemId)}${buildOwnerQuery(ctx.ownerKey, ctx.solanaWallet, ctx.email)}`,
        { method: "DELETE", fallbackError: "Failed to delete campaign" }
      );
      if (editingCampaign?.lineItemId === c.lineItemId) {
        setEditingCampaign(null);
      }
      setActionNotice(`Deleted campaign "${c.title}".`);
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err, "Could not delete campaign"));
    } finally {
      setBusyId(null);
    }
  };

  const handlePostRfv = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ctx.isAuthenticated) {
      ctx.openLogin();
      return;
    }
    const trimmedBrand = brandName.trim();
    const trimmedTitle = rfvTitle.trim();
    const trimmedBrief = rfvBrief.trim();
    if (trimmedBrand.length < 2) {
      setRfvError("Brand name must be at least 2 characters.");
      return;
    }
    if (trimmedTitle.length < 4) {
      setRfvError("Video request title must be at least 4 characters.");
      return;
    }
    if (trimmedBrief.length < 10) {
      setRfvError("Creative brief must be at least 10 characters.");
      return;
    }
    const rawRefUrl = rfvRefUrl.trim();
    const safeRefUrl = rawRefUrl ? sanitizeExternalUrl(rawRefUrl) : undefined;
    if (rawRefUrl && !safeRefUrl) {
      setRfvError("Product or brief link must be a valid https:// URL.");
      return;
    }

    setPostingRfv(true);
    setRfvError(null);
    setRfvMessage(null);
    try {
      const json = await saasFetchJson<{ data?: { title?: string } }>(`${apiUrl}/v1/rfv/requests`, {
        method: "POST",
        body: {
          ...buildOwnerBody(ctx.ownerKey, ctx.solanaWallet, ctx.email),
          brandName: trimmedBrand,
          title: trimmedTitle,
          category: rfvCategory,
          format: rfvFormat,
          bountyUsd: Number(rfvBounty),
          revShareBps: Math.round(Number(rfvRevShare || 0) * 100),
          brief: trimmedBrief,
          deliverables: rfvDeliverables,
          referenceUrl: safeRefUrl || undefined,
        },
        fallbackError: "Failed to publish RFV",
      });
      setRfvMessage(`Published "${json?.data?.title || trimmedTitle}"! UGC creators can now pitch and submit videos on the Creator RFV Board.`);
      setRfvTitle("");
      setRfvBrief("");
      setRfvRefUrl("");
      await loadData();
    } catch (err) {
      setRfvError(getErrorMessage(err, "Could not publish RFV"));
    } finally {
      setPostingRfv(false);
    }
  };

  const handleToggleRfvStatus = async (rfv: RfvRequestItem) => {
    if (!ctx.isAuthenticated) {
      ctx.openLogin();
      return;
    }
    const nextStatus = rfv.status === "open" ? "paused" : "open";
    setBusyId(rfv.id);
    setActionNotice(null);
    setError(null);
    try {
      await saasFetchJson(`${apiUrl}/v1/rfv/requests/${encodeURIComponent(rfv.id)}`, {
        method: "PATCH",
        body: { ...buildOwnerBody(ctx.ownerKey, ctx.solanaWallet, ctx.email), status: nextStatus },
        fallbackError: "Failed to update RFV status",
      });
      setActionNotice(`RFV "${rfv.title}" is now ${nextStatus}.`);
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err, "Could not update RFV status"));
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteRfv = async (rfv: RfvRequestItem) => {
    if (!ctx.isAuthenticated) {
      ctx.openLogin();
      return;
    }
    if (typeof window !== "undefined" && !window.confirm(`Delete RFV "${rfv.title}"?`)) return;
    setBusyId(rfv.id);
    setActionNotice(null);
    setError(null);
    try {
      await saasFetchJson(
        `${apiUrl}/v1/rfv/requests/${encodeURIComponent(rfv.id)}${buildOwnerQuery(ctx.ownerKey, ctx.solanaWallet, ctx.email)}`,
        { method: "DELETE", fallbackError: "Failed to delete RFV" }
      );
      setActionNotice(`Deleted RFV "${rfv.title}".`);
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err, "Could not delete RFV"));
    } finally {
      setBusyId(null);
    }
  };

  const handleReviewSubmission = async (subId: string, nextStatus: "approved" | "revision_requested") => {
    if (!ctx.isAuthenticated) {
      ctx.openLogin();
      return;
    }
    setBusyId(subId);
    setActionNotice(null);
    setError(null);
    try {
      await saasFetchJson(`${apiUrl}/v1/rfv/submissions/${encodeURIComponent(subId)}`, {
        method: "PATCH",
        body: { ...buildOwnerBody(ctx.ownerKey, ctx.solanaWallet, ctx.email), status: nextStatus },
        fallbackError: "Failed to update submission review",
      });
      setActionNotice(
        nextStatus === "approved"
          ? "Approved creator video submission for payout."
          : "Requested revisions on creator video submission."
      );
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err, "Could not update submission review"));
    } finally {
      setBusyId(null);
    }
  };

  const isEmptyNewAdvertiser = ctx.isAuthenticated && !loading && myCampaigns.length === 0;
  const previewBidW = clampDimension(bidWidth || 300, 100, 1200);
  const previewBidH = clampDimension(bidHeight || 250, 50, 1200);

  const campaignOptions = useMemo(
    () =>
      myCampaigns.map((c) => ({
        campaignId: c.campaignId,
        title: c.title || c.campaignName || c.campaignId,
      })),
    [myCampaigns]
  );

  const sidebarGroups: SaasSidebarNavGroup<AdvertiserTabId>[] = [
    {
      heading: "Campaigns",
      items: [
        {
          id: "ctr",
          label: ctx.isAuthenticated ? "Ads Manager" : "Ads Manager Preview",
          hint: "Campaigns → Ad Sets → Ads & reports",
          badge: myCampaigns.length,
          icon: <Layers className="w-4 h-4" />,
        },
        {
          id: "spaces",
          label: "Open Ad Spaces",
          hint: "Browse publisher slots & bid live",
          badge: allBiddableSpaces.length,
          icon: <Gavel className="w-4 h-4" />,
        },
        {
          id: "bounties",
          label: "Click Bounties",
          hint: "X verified clicks for Y USDC",
          accent: "#34d399",
          icon: <MousePointerClick className="w-4 h-4" />,
        },
        {
          id: "deals",
          label: "Deal Room & AI Ads",
          hint: "Guaranteed RFPs & AI chat sponsors",
          badge: "A2A",
          accent: "#a78bfa",
          icon: <Handshake className="w-4 h-4" />,
        },
      ],
    },
    {
      heading: "Audiences & Creative",
      items: [
        {
          id: "retargeting",
          label: "Audiences & Retargeting",
          hint: "Saved audiences, blind filter & slots",
          badge: "0 COOKIE",
          accent: "#34d399",
          icon: <ShieldCheck className="w-4 h-4" />,
        },
        {
          id: "creatives",
          label: "Creative & A/B Tests",
          hint: "Asset library & Thompson bandit",
          badge: "A/B",
          accent: "#60a5fa",
          icon: <FlaskConical className="w-4 h-4" />,
        },
        {
          id: "rfv",
          label: "Creator Video Briefs",
          hint: "Post paid UGC briefs (RFV)",
          badge: myRfvs.length,
          accent: "#22c55e",
          icon: <Clapperboard className="w-4 h-4" />,
        },
      ],
    },
    {
      heading: "Measurement & Proof",
      items: [
        {
          id: "events",
          label: "Events & CPA",
          hint: "Conversion goals, CAPI & payouts",
          badge: "CPA",
          accent: "#34d399",
          icon: <Target className="w-4 h-4" />,
        },
        {
          id: "attribution",
          label: "Creator Attribution",
          hint: "Clean-room ROAS & multi-touch splits",
          badge: "0 PII",
          accent: "#60a5fa",
          icon: <Scale className="w-4 h-4" />,
        },
        {
          id: "audit",
          label: "Audit Receipts",
          hint: "Arweave & Solscan daily proofs",
          accent: "#93c5fd",
          icon: <ShieldCheck className="w-4 h-4" />,
        },
      ],
    },
    {
      heading: "Automation & Billing",
      items: [
        {
          id: "agents",
          label: "Rules & AI Agents",
          hint: "No-code IF/THEN rules & MCP agents",
          badge: "AUTO",
          accent: "#f59e0b",
          icon: <Sparkles className="w-4 h-4" />,
        },
        {
          id: "billing",
          label: "Teams & Billing",
          hint: "Agency RBAC, USDC & tax invoices",
          accent: "#34d399",
          icon: <Wallet className="w-4 h-4" />,
        },
      ],
    },
  ];

  const sectionMeta =
    tab === "bounties"
      ? {
          title: "Click Bounties — Pay Only for Verified Clicks",
          instruction:
            "Set a fixed USDC bounty for an exact number of verified human clicks. Creators, publishers, and AI agents team up to drive traffic — bots & duplicates are blocked automatically.",
        }
      : tab === "deals"
        ? {
            title: "Direct Media Deal Room & AI Chat Sponsor Campaigns",
            instruction:
              "Post guaranteed-impression RFPs to publishers & creators (clearing into Solana Split Vaults) and preview live native AI assistant sponsor cards.",
          }
      : tab === "retargeting"
        ? {
            title: "Saved Zero-PII Audiences & Zero-Cookie Retargeting",
            instruction:
              "Build reusable k ≥ 20 audiences from FTDP Data Unions, attention tiers, and blind 'Already Bought' exclusions — or publish Ed25519-signed retargeting offers.",
          }
      : tab === "creatives"
        ? {
            title: "Creative Asset Library & A/B Split Testing Bandit",
            instruction:
              "Organize banners & approved Creator RFV videos by aspect ratio, run Thompson Sampling multi-variant tests, and auto-heal fatigued ads.",
          }
      : tab === "events"
        ? {
            title: "Events & Pay-Per-Outcome (CPA) Conversion Manager",
            instruction:
              "Configure zero-pixel HMAC server-to-server CAPI or Solana TX conversion goals, fire live test events, and settle 4-way USDC outcome splits automatically.",
          }
      : tab === "attribution"
        ? {
            title: "Creator Attribution Clean Rooms — Zero Raw Emails",
            instruction:
              "Hash customer order emails in your browser, match against creator/podcast/newsletter cohorts inside FTDP Data Clean Rooms, and split ROAS fairly via Solana MultiSplitter.",
          }
      : tab === "audit"
        ? {
            title: "Daily Audit Receipts — Arweave & Solana Proofs",
            instruction:
              "Batch verified impressions into permanent RFC-6962 Merkle receipts pinned on Arweave and anchored via Solana SPL Memo v2 — with salted private spend by default.",
          }
      : tab === "spaces"
      ? {
          title: "Open Publisher Ad Spaces",
          instruction:
            "Pick any live publisher slot (or target all sites), upload your ad banner, set your CPM bid & budget, and go live immediately.",
        }
      : tab === "rfv"
        ? {
            title: "Request for Video (RFV) — Creator Database",
            instruction:
              "Publish a paid UGC video brief with your format and bounty — creators pitch directly and you approve winners for payout.",
          }
        : tab === "agents"
          ? {
              title: "Automated Rules & AI Campaign Agents",
              instruction:
                "Combine no-code IF/THEN spend & ROAS guardrails with Panorama Quant or your own BYO LLM agent inside hard USDC limits.",
            }
        : tab === "billing"
          ? {
              title: "Agency Ad Accounts (RBAC), USDC Treasury & Tax Invoices",
              instruction:
                "Manage multiple client brand accounts with role-based access, top up USDC with auto-reload, and export monthly Arweave/Solscan-backed tax invoices.",
            }
          : {
              title: ctx.isAuthenticated ? "Ads Manager — Campaigns, Ad Sets & Ads" : "Ads Manager & Network Preview",
              instruction:
                "Manage your 3-tier campaign hierarchy with bulk actions, dayparting, period-over-period breakdowns, and zero-PII RISC Zero human traffic proofs.",
            };

  return (
    <SaasSidebarLayout
      accent="#60a5fa"
      groups={sidebarGroups}
      activeId={tab}
      onSelect={(next) => setTab(next)}
      quickGuideTitle="Advertiser Quick Start"
      quickSteps={[
        {
          title: "Sign in to your account",
          detail: "Log in with email or Solana wallet to launch and manage campaigns.",
          done: ctx.isAuthenticated,
          actionLabel: ctx.isAuthenticated ? undefined : "Sign in now",
          onAction: ctx.isAuthenticated ? undefined : ctx.openLogin,
        },
        {
          title: "Launch a structured campaign",
          detail: "Use the 3-step Ads Manager wizard or bid on an open publisher space.",
          done: ctx.isAuthenticated && myCampaigns.length > 0,
          actionLabel: "Open Ads Manager",
          onAction: () => {
            setCtrView("manager");
            setTab("ctr");
          },
        },
        {
          title: "Need custom UGC video ads?",
          detail: "Send a 60-second Request for Video brief straight to Panorama creators.",
          done: ctx.isAuthenticated && myRfvs.length > 0,
          actionLabel: "Request video ads",
          onAction: openRfvComposer,
        },
        {
          title: "Measure creator & podcast ROAS",
          detail: "Hash customer emails locally inside FTDP Clean Rooms with zero raw PII.",
          done: false,
          actionLabel: "Launch Creator Attribution Clean Room",
          onAction: () => setTab("attribution"),
        },
      ]}
      toolLinks={ADVERTISER_TOOL_LINKS}
      toolsHeading="On-Chain Advertiser Tools"
      sectionTitle={sectionMeta.title}
      sectionInstruction={sectionMeta.instruction}
      sectionActions={
        <>
          {tab === "ctr" && ctx.isAuthenticated && ctrView === "charts" ? (
            <SaasBenchmarksToggle active={showBenchmarks} onClick={() => setShowBenchmarks((v) => !v)} />
          ) : null}
          {tab !== "billing" && ctx.isAuthenticated ? (
            <SaasButton variant="secondary" size="md" onClick={() => setTab("billing")}>
              <Wallet className="w-4 h-4" /> Billing &amp; Teams
            </SaasButton>
          ) : null}
          {tab !== "rfv" ? (
            <SaasButton
              variant="primary"
              size="md"
              accentBg="#22c55e"
              accentColor="#052e16"
              onClick={openRfvComposer}
            >
              <Clapperboard className="w-4 h-4" /> Request Video Ads
            </SaasButton>
          ) : null}
          <SaasButton
            variant="cream"
            size="md"
            onClick={() => {
              openBidDrawer(NETWORK_WIDE_TARGET);
              setTab("spaces");
            }}
          >
            <Plus className="w-4 h-4" /> Quick Bid Space
          </SaasButton>
          <SaasRefreshButton onClick={() => void loadData()} loading={loading} />
        </>
      }
    >
      {/* Compact Multi-Account Agency Switcher Bar (shown cleanly whenever agency accounts exist) */}
      {ctx.isAuthenticated && adAccounts.length > 0 ? (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 8,
            padding: "9px 14px",
            borderRadius: 12,
            background: "rgba(18, 10, 52, 0.88)",
            border: "1px solid rgba(96, 165, 250, 0.3)",
            marginBottom: 14,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#93c5fd", display: "inline-flex", alignItems: "center", gap: 5 }}>
              <Building2 className="w-3.5 h-3.5" /> Ad Account:
            </span>
            <SaasFilterPill active={!activeAccountId} accent="#60a5fa" onClick={() => setActiveAccountId("")}>
              All Accounts
            </SaasFilterPill>
            {adAccounts.map((acc) => (
              <SaasFilterPill
                key={acc.id}
                active={activeAccountId === acc.id}
                accent="#34d399"
                onClick={() => setActiveAccountId(acc.id)}
              >
                {acc.name}
              </SaasFilterPill>
            ))}
          </div>
          <SaasButton variant="ghost" size="sm" onClick={() => setTab("billing")}>
            Manage Teams
          </SaasButton>
        </div>
      ) : null}

      <SaasBanner variant="success" message={actionNotice} />
      <SaasBanner variant="error" message={error} />

      {tab === "ctr" ? (
        <div style={{ display: "grid", gap: 18 }}>
          {/* Clean 2-View Toggle: 3-Tier Ads Manager Grid vs Charts & Forecaster */}
          {ctx.isAuthenticated ? (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <SaasFilterPill
                  active={ctrView === "manager"}
                  accent="#60a5fa"
                  onClick={() => setCtrView("manager")}
                >
                  <Layers className="w-3.5 h-3.5" style={{ marginRight: 5 }} />
                  3-Tier Ads Manager &amp; Reports
                </SaasFilterPill>
                <SaasFilterPill
                  active={ctrView === "charts"}
                  accent="#34d399"
                  onClick={() => setCtrView("charts")}
                >
                  <TrendingUp className="w-3.5 h-3.5" style={{ marginRight: 5 }} />
                  Delivery Curve, Forecaster &amp; Human Traffic Audit
                </SaasFilterPill>
              </div>
              <span style={{ fontSize: 12, color: "#b8a8e8" }}>
                Switch views anytime · All edits sync immediately
              </span>
            </div>
          ) : null}

          {ctx.isAuthenticated && ctrView === "manager" ? (
            <DynamicTabErrorBoundary resetKey={`${tab}:${ctrView}`}>
              <AdsManagerGridPanel
                ctx={ctx}
                apiUrl={apiUrl}
                ownerHeaders={ownerHeaders}
                activeAccountId={activeAccountId}
                openSpaces={openSpaces}
                onDataMutated={loadData}
                onOpenCharts={() => setCtrView("charts")}
              />
            </DynamicTabErrorBoundary>
          ) : (
            <div style={{ display: "grid", gap: 22 }}>
              {/* Interactive 3D Isometric Ads Command Stage (visible in Preview & Charts views too) */}
              <AdsManager3DStage
                activeTier="campaign"
                onSelectTier={() => {
                  if (!ctx.isAuthenticated) {
                    ctx.openLogin();
                    return;
                  }
                  setCtrView("manager");
                }}
                campaignCount={ctx.isAuthenticated ? myCampaigns.length : Math.max(1, allBiddableSpaces.length)}
                adSetCount={ctx.isAuthenticated ? Math.max(myCampaigns.length, 1) : allBiddableSpaces.length}
                adCount={ctx.isAuthenticated ? myCampaigns.length : allBiddableSpaces.length}
                draftCount={0}
                impressions={activeTotals.impressions}
                ctrPct={Number(avgCtr) || 0}
                proofCoveragePct={
                  activeTotals.proofsVerified + activeTotals.proofsPending > 0
                    ? Math.round((activeTotals.proofsVerified / (activeTotals.proofsVerified + activeTotals.proofsPending)) * 100)
                    : 100
                }
                totalSpendUsdc={myCampaigns.reduce((sum, c) => sum + Number(c.spend || 0), 0)}
                totalBotSavedUsdc={0}
                botBlocked={0}
                onCreateCampaign={() => {
                  if (!ctx.isAuthenticated) {
                    ctx.openLogin();
                    return;
                  }
                  setCtrView("manager");
                }}
              />

              {/* KPI Glow Strip — strictly scoped to user's campaigns when logged in */}
              <div style={SAAS_KPI_GRID_STYLE}>
                <KpiGlowCard
                  icon={<MousePointerClick className="w-4 h-4" />}
                  label={ctx.isAuthenticated ? "My Click-Through Rate" : "Network CTR Preview"}
              value={`${avgCtr}%`}
              subtext={`${activeTotals.clicks.toLocaleString()} verified clicks across ${
                ctx.isAuthenticated ? `${myTotals.activeCampaigns} active campaigns` : "network placements"
              }`}
              accent="#60a5fa"
              pill={ctx.isAuthenticated ? "Your Account" : "Network Preview"}
            />
            <KpiGlowCard
              icon={<TrendingUp className="w-4 h-4" />}
              label={ctx.isAuthenticated ? "My Impressions Delivered" : "Network Impressions"}
              value={activeTotals.impressions.toLocaleString()}
              subtext={`${activeTotals.proofsVerified} PoI verified · ${activeTotals.proofsPending} queued`}
              accent="#34d399"
              pill="PoI Tracked"
            />
            <KpiGlowCard
              icon={<Gavel className="w-4 h-4" />}
              label="Open Ad Spaces to Bid"
              value={`${allBiddableSpaces.length}`}
              subtext="Standard & custom publisher slots ready now"
              accent="#fbbf24"
              pill="Live Auction"
            />
            <KpiGlowCard
              icon={<Clapperboard className="w-4 h-4" />}
              label={ctx.isAuthenticated ? "My Creator RFVs" : "Active Brand RFVs"}
              value={`${myRfvs.length}`}
              subtext={`${incomingSubs.length} creator video pitches to review`}
              accent="#f472b6"
              pill="UGC Studio"
            />
          </div>

          {/* Prominent Green CTA Banner for Request for Video (RFV) Ads -> Creator Database */}
          <div
            style={{
              border: "1px solid rgba(34, 197, 94, 0.55)",
              borderRadius: 16,
              background: "linear-gradient(135deg, rgba(16, 185, 129, 0.18), rgba(20, 12, 58, 0.94) 65%)",
              padding: "18px 22px",
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 14,
              boxShadow: "0 10px 28px rgba(16, 185, 129, 0.14)",
            }}
          >
            <div style={{ display: "grid", gap: 4, maxWidth: 620 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 800,
                    textTransform: "uppercase",
                    letterSpacing: "0.08em",
                    color: "#6ee7b7",
                    background: "rgba(16, 185, 129, 0.2)",
                    border: "1px solid rgba(52, 211, 153, 0.45)",
                    borderRadius: 999,
                    padding: "2px 9px",
                  }}
                >
                  UGC Creator Database
                </span>
                <span style={{ fontSize: 12, color: "#bbf7d0" }}>Direct brand brief → verified creators</span>
              </div>
              <h3 style={{ margin: 0, fontSize: 17, color: "#ffffff" }}>
                Need custom UGC video ads? Send a Request for Video (RFV) to our Creator Database
              </h3>
              <p style={{ margin: 0, fontSize: 13.2, color: "#d8ccec", lineHeight: 1.45 }}>
                Post a 60-second brief with your budget, format, and deliverables — creators submit ready-to-run ads for your approval.
              </p>
            </div>
            <SaasButton
              variant="primary"
              size="lg"
              accentBg="#22c55e"
              accentColor="#052e16"
              onClick={openRfvComposer}
              style={{
                boxShadow: "0 6px 20px rgba(34, 197, 94, 0.35)",
                whiteSpace: "nowrap",
              }}
            >
              <Clapperboard className="w-4 h-4" />
              Request Video Ads (RFV) →
            </SaasButton>
          </div>
          {/* Brand-new signed-in Advertiser First-Run Empty State */}
          {isEmptyNewAdvertiser ? (
            <div
              style={{
                border: "2px solid #60a5fa",
                borderRadius: 18,
                background: "linear-gradient(145deg, rgba(22, 46, 102, 0.52), rgba(24, 12, 64, 0.96))",
                padding: "26px 24px",
                display: "grid",
                gap: 16,
              }}
            >
              <div style={{ display: "grid", gap: 6 }}>
                <span style={{ fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#93c5fd" }}>
                  Welcome to your live Advertiser Workspace
                </span>
                <h2 style={{ margin: 0, fontSize: 22, color: "#ffffff" }}>
                  You haven&apos;t launched an ad campaign yet — go live in under 60 seconds
                </h2>
                <p style={{ margin: 0, fontSize: 14, color: "#d8ccec", maxWidth: 740, lineHeight: 1.55 }}>
                  Your campaign stats start clean at <strong>0 impressions</strong> and <strong>0.00% CTR</strong> — no
                  demo numbers mixed in. Pick an open publisher ad space, upload your banner (PNG/JPEG/WebP/GIF) or choose
                  a starter creative, set your CPM bid &amp; dimensions, and launch directly into the auction.
                </p>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                <SaasButton
                  variant="primary"
                  size="lg"
                  accentBg="#60a5fa"
                  accentColor="#0b1936"
                  onClick={() => {
                    openBidDrawer(NETWORK_WIDE_TARGET);
                    setTab("spaces");
                  }}
                >
                  <Sparkles className="w-4 h-4" /> Launch My First Ad Campaign →
                </SaasButton>
                <SaasButton
                  variant="primary"
                  size="lg"
                  accentBg="#22c55e"
                  accentColor="#052e16"
                  onClick={openRfvComposer}
                >
                  <Clapperboard className="w-4 h-4" /> Request Video Ads (RFV) →
                </SaasButton>
              </div>
            </div>
          ) : null}

          {/* Visual Analytics Row: Impressions/Clicks Chart + Interactive Reach Forecaster */}
          <div style={SAAS_TWO_COL_GRID_STYLE}>
            <SaasCard style={{ display: "grid", gap: 10 }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 16.5, color: "#ffffff" }}>
                  {ctx.isAuthenticated ? "My Daily Delivery & Click-Through Curve" : "Network Delivery & CTR Preview"}
                </h2>
                <p style={{ margin: "2px 0 0", fontSize: 12, color: "#b8a8e8" }}>
                  Hover any day to inspect verified impressions, clicks, and daily CTR
                </p>
              </div>
              <AreaTrendChart
                points={trendPoints}
                primaryLabel="Impressions"
                secondaryLabel="Clicks"
                accent="#60a5fa"
                secondaryColor="#34d399"
              />
            </SaasCard>

            {/* Interactive Budget & Bid Reach Forecaster */}
            <div
              style={{
                border: "1px solid rgba(96, 165, 250, 0.4)",
                borderRadius: 16,
                background: "linear-gradient(155deg, rgba(26, 20, 82, 0.94), rgba(14, 9, 44, 0.96))",
                padding: 18,
                display: "grid",
                gap: 12,
                alignContent: "space-between",
              }}
            >
              <div>
                <h2 style={{ margin: 0, fontSize: 16.5, color: "#ffffff", display: "flex", alignItems: "center", gap: 7 }}>
                  <Calculator className="w-4 h-4 text-sky-400" /> Bid &amp; Click-Through Forecaster
                </h2>
                <p style={{ margin: "2px 0 0", fontSize: 12, color: "#b8a8e8" }}>
                  Dial in your budget and CPM bid to estimate verified reach and clicks
                </p>
              </div>

              <div style={{ display: "grid", gap: 10, fontSize: 12.5, color: "#e5dcf5" }}>
                <SaasRangeControl label="Campaign Budget" valueDisplay={`$${simBudget.toLocaleString()}`} valueColor="#93c5fd" min={25} max={5000} step={25} value={simBudget} onChange={setSimBudget} />
                <SaasRangeControl label="Max Bid (CPM)" valueDisplay={`$${simCpm.toFixed(2)}`} valueColor="#93c5fd" min={1} max={25} step={0.5} value={simCpm} onChange={setSimCpm} />
                <SaasRangeControl label="Target CTR" valueDisplay={`${simCtr.toFixed(1)}%`} valueColor="#6ee7b7" min={0.2} max={6} step={0.2} value={simCtr} onChange={setSimCtr} />
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 150px), 1fr))",
                  gap: 8,
                  padding: 12,
                  borderRadius: 12,
                  background: "rgba(9, 4, 28, 0.72)",
                  border: "1px solid rgba(255,255,255,0.08)",
                  textAlign: "center",
                }}
              >
                <div>
                  <div style={{ fontSize: 11, color: "#b8a8e8" }}>Est. Views</div>
                  <div style={{ fontSize: 17, fontWeight: 800, color: "#ffffff" }}>{projectedImpressions.toLocaleString()}</div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: "#b8a8e8" }}>Est. Clicks</div>
                  <div style={{ fontSize: 17, fontWeight: 800, color: "#93c5fd" }}>{projectedClicks.toLocaleString()}</div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: "#b8a8e8" }}>Est. CPC</div>
                  <div style={{ fontSize: 17, fontWeight: 800, color: "#6ee7b7" }}>${projectedCpc}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Inline Edit Campaign Drawer */}
          {editingCampaign ? (
            <form onSubmit={handleSaveCampaignEdit} style={saasDrawerStyle("#60a5fa")}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong style={{ color: "#93c5fd", fontSize: 14 }}>Edit Campaign: {editingCampaign.title}</strong>
                <SaasButton variant="ghost" onClick={() => setEditingCampaign(null)}>
                  Cancel
                </SaasButton>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10 }}>
                <label style={{ ...SAAS_LABEL_STYLE, fontSize: 12 }}>
                  Ad Headline
                  <input
                    required
                    type="text"
                    value={editingCampaign.title}
                    onChange={(e) => setEditingCampaign({ ...editingCampaign, title: e.target.value })}
                    style={SAAS_INPUT_STYLE}
                  />
                </label>
                <label style={{ ...SAAS_LABEL_STYLE, fontSize: 12 }}>
                  CPM Bid ($)
                  <input
                    required
                    type="number"
                    min={0.1}
                    max={10000}
                    step="0.01"
                    value={editingCampaign.bid}
                    onChange={(e) => setEditingCampaign({ ...editingCampaign, bid: Number(e.target.value) })}
                    style={SAAS_INPUT_STYLE}
                  />
                </label>
                <label style={{ ...SAAS_LABEL_STYLE, fontSize: 12 }}>
                  Total Budget ($)
                  <input
                    required
                    type="number"
                    min={1}
                    max={1000000}
                    step="0.01"
                    value={editingCampaign.budget}
                    onChange={(e) => setEditingCampaign({ ...editingCampaign, budget: Number(e.target.value) })}
                    style={SAAS_INPUT_STYLE}
                  />
                </label>
                <label style={{ ...SAAS_LABEL_STYLE, fontSize: 12, display: "flex", alignItems: "center", gap: 8 }}>
                  <input
                    type="checkbox"
                    checked={editingCampaign.humanTrafficRequired}
                    onChange={(e) =>
                      setEditingCampaign({ ...editingCampaign, humanTrafficRequired: e.target.checked })
                    }
                  />
                  🛡️ Verified Real Human Traffic Only
                </label>
                {editingCampaign.humanTrafficRequired ? (
                  <label style={{ ...SAAS_LABEL_STYLE, fontSize: 12 }}>
                    Min Human Score
                    <select
                      value={editingCampaign.minHumanScoreBps}
                      onChange={(e) =>
                        setEditingCampaign({ ...editingCampaign, minHumanScoreBps: Number(e.target.value) })
                      }
                      style={SAAS_INPUT_STYLE}
                    >
                      <option value={8000}>80% Human</option>
                      <option value={8500}>85% Human (Default)</option>
                      <option value={9000}>90% Human</option>
                      <option value={9500}>95% Human</option>
                    </select>
                  </label>
                ) : null}
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <SaasButton type="submit" variant="primary" size="md" accentBg="#60a5fa" accentColor="#0b1936" disabled={savingEdit}>
                  {savingEdit ? "Saving…" : "Save Campaign"}
                </SaasButton>
              </div>
            </form>
          ) : null}

          {/* Signed-in Advertiser's Own Live Campaigns Table */}
          {ctx.isAuthenticated && myCampaigns.length > 0 ? (
            <SaasCard overflowX>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, flexWrap: "wrap", gap: 8 }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: 17, color: "#ffffff" }}>My Active Campaigns &amp; Click-Through Performance</h2>
                  <span style={{ fontSize: 12, color: "#b8a8e8" }}>
                    Manage bids, pause/resume delivery, or delete campaigns in real time
                  </span>
                </div>
              </div>
              <table style={{ ...SAAS_TABLE_STYLE, minWidth: 820 }}>
                <caption className="sr-only">Active advertiser campaigns, bids, delivery, and budget</caption>
                <thead>
                  <tr style={SAAS_THEAD_ROW_STYLE}>
                    <th scope="col" style={SAAS_TH_STYLE}>Campaign / Target</th>
                    <th scope="col" style={SAAS_TH_STYLE}>Size</th>
                    <th scope="col" style={SAAS_TH_STYLE}>Status / Bid</th>
                    <th scope="col" style={SAAS_TH_STYLE}>Impressions</th>
                    <th scope="col" style={SAAS_TH_STYLE}>Clicks / CTR</th>
                    <th scope="col" style={SAAS_TH_STYLE}>Budget</th>
                    <th scope="col" style={SAAS_TH_STYLE}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {myCampaigns.map((c) => {
                    const ctrPct = formatCtrPct(c.clicks, c.impressions);
                    const isActive = c.status === "active";
                    const safeClick = sanitizeExternalUrl(c.clickUrl);
                    return (
                      <tr key={c.lineItemId} style={SAAS_TR_STYLE}>
                        <td style={SAAS_TD_STYLE}>
                          <div style={{ fontWeight: 700, color: "#ffffff" }}>{c.title}</div>
                          <div style={{ fontSize: 11.5, color: "#b8a8e8" }}>
                            Target: {c.placementName}
                            {safeClick ? (
                              <>
                                {" · "}
                                <a href={safeClick} target="_blank" rel="noopener noreferrer" style={{ color: "#93c5fd" }}>
                                  Link
                                </a>
                              </>
                            ) : null}
                          </div>
                        </td>
                        <td style={SAAS_TD_STYLE}>
                          <MiniDimensionThumb width={c.width} height={c.height} accent="#60a5fa" />
                        </td>
                        <td style={SAAS_TD_STYLE}>
                          <SaasStatusBadge tone={isActive ? "active" : "paused"}>
                            {isActive ? "Active" : "Paused"}
                          </SaasStatusBadge>
                          <div style={{ fontSize: 11.5, color: "#93c5fd", marginTop: 3 }}>
                            ${c.bid.toFixed(2)} CPM
                          </div>
                        </td>
                        <td style={{ ...SAAS_TD_STYLE, fontWeight: 700, color: "#ffffff" }}>{c.impressions.toLocaleString()}</td>
                        <td style={{ ...SAAS_TD_STYLE, color: "#93c5fd", fontWeight: 700 }}>
                          {c.clicks.toLocaleString()} ({ctrPct}%)
                        </td>
                        <td style={{ ...SAAS_TD_STYLE, color: "#e5dcf5" }}>
                          ${c.spend.toFixed(2)} / ${c.budget.toLocaleString()}
                        </td>
                        <td style={SAAS_TD_STYLE}>
                          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                            <SaasButton
                              onClick={() =>
                                setEditingCampaign({
                                  lineItemId: c.lineItemId,
                                  title: c.title,
                                  bid: c.bid,
                                  budget: c.budget,
                                  humanTrafficRequired: c.humanTrafficRequired !== false,
                                  minHumanScoreBps: Number(c.minHumanScoreBps ?? 8500),
                                })
                              }
                              style={{
                                border: "1px solid #60a5fa",
                                background: "rgba(59,130,246,0.14)",
                                color: "#bfdbfe",
                              }}
                            >
                              <SlidersHorizontal className="w-3 h-3" /> Edit
                            </SaasButton>
                            <SaasButton
                              variant="warning"
                              disabled={busyId === c.lineItemId}
                              onClick={() => void handleToggleCampaign(c)}
                            >
                              {isActive ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                              {isActive ? "Pause" : "Resume"}
                            </SaasButton>
                            <SaasButton
                              variant="danger"
                              disabled={busyId === c.lineItemId}
                              onClick={() => void handleDeleteCampaign(c)}
                              title="Delete campaign"
                              aria-label={`Delete ${c.title}`}
                            >
                              <Trash2 className="w-3 h-3" />
                            </SaasButton>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <DynamicTabErrorBoundary resetKey={`${tab}:${ctrView}:audit`}>
                <div style={{ display: "grid", gap: 10, marginTop: 14 }}>
                  {myCampaigns.map((c) => (
                    <HumanTrafficAuditCard
                      key={`ht_${c.lineItemId}`}
                      apiUrl={apiUrl}
                      campaignId={c.campaignId}
                      campaignTitle={c.title}
                      compact
                    />
                  ))}
                </div>
              </DynamicTabErrorBoundary>
            </SaasCard>
          ) : null}

          {/* Network Benchmarks Table (Always shown for guests; opt-in toggle for signed-in advertisers) */}
          {!ctx.isAuthenticated || showBenchmarks ? (
            <SaasCard overflowX dashedAccent={ctx.isAuthenticated ? "rgba(96, 165, 250, 0.55)" : undefined}>
              <h2 style={{ margin: "0 0 12px 0", fontSize: 17, color: "#ffffff" }}>
                {ctx.isAuthenticated
                  ? "Panorama Network Placement Benchmarks (Not Your Account)"
                  : "Live Network Click-Through Performance (Guest Preview)"}
              </h2>
              {loading ? (
                <div style={{ color: "#d8ccec", padding: 12 }}>Loading live click-through analytics…</div>
              ) : placementsAnalytics.length === 0 ? (
                <div style={{ color: "#d8ccec", padding: 16, textAlign: "center", fontSize: 13.5 }}>
                  No live network placements reported yet. Refresh to check again.
                </div>
              ) : (
                <table style={{ ...SAAS_TABLE_STYLE, minWidth: 740 }}>
                  <caption className="sr-only">Live network placements click-through rate analytics</caption>
                  <thead>
                    <tr style={SAAS_THEAD_ROW_STYLE}>
                      <th scope="col" style={SAAS_TH_STYLE}>Placement / Site</th>
                      <th scope="col" style={SAAS_TH_STYLE}>Ad Size</th>
                      <th scope="col" style={SAAS_TH_STYLE}>Impressions</th>
                      <th scope="col" style={SAAS_TH_STYLE}>Clicks</th>
                      <th scope="col" style={SAAS_TH_STYLE}>Click-Through Rate</th>
                      <th scope="col" style={SAAS_TH_STYLE}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {placementsAnalytics.map((row) => {
                      const { width: w, height: h } = resolvePlacementDimensions(row);
                      const ctrNum = row.impressions > 0 ? (row.clicks / row.impressions) * 100 : 0;
                      return (
                        <tr key={row.placementId} style={SAAS_TR_STYLE}>
                          <td style={SAAS_TD_STYLE}>
                            <div style={{ fontWeight: 700, color: "#ffffff" }}>{row.name}</div>
                            <div style={{ fontSize: 11.5, color: "#b8a8e8" }}>
                              {row.partnerSiteUrl ? row.partnerSiteUrl.replace(/^https?:\/\//, "") : row.placementId}
                            </div>
                          </td>
                          <td style={SAAS_TD_STYLE}>
                            <MiniDimensionThumb width={w} height={h} accent="#60a5fa" />
                          </td>
                          <td style={{ ...SAAS_TD_STYLE, fontWeight: 700, color: "#ffffff" }}>{row.impressions.toLocaleString()}</td>
                          <td style={{ ...SAAS_TD_STYLE, fontWeight: 700, color: "#93c5fd" }}>{row.clicks.toLocaleString()}</td>
                          <td style={{ ...SAAS_TD_STYLE, minWidth: 150 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                              <div style={{ flex: 1, height: 8, borderRadius: 999, background: "rgba(255,255,255,0.1)", overflow: "hidden" }}>
                                <div style={{ width: `${Math.min(100, Math.max(ctrNum * 10, row.clicks > 0 ? 8 : 0))}%`, height: "100%", background: "#60a5fa" }} />
                              </div>
                              <span style={{ fontSize: 12.5, fontWeight: 700, color: "#93c5fd", width: 48 }}>{ctrNum.toFixed(2)}%</span>
                            </div>
                          </td>
                          <td style={SAAS_TD_STYLE}>
                            <SaasButton
                              onClick={() => {
                                openBidDrawer({
                                  id: row.placementId,
                                  name: row.name,
                                  floor: Number(row.floorOverride || 2.5),
                                  width: w,
                                  height: h,
                                });
                                setTab("spaces");
                              }}
                              style={{
                                border: "1px solid #60a5fa",
                                background: "rgba(59, 130, 246, 0.16)",
                                color: "#bfdbfe",
                                fontWeight: 700,
                              }}
                            >
                              Bid &amp; Launch →
                            </SaasButton>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </SaasCard>
          ) : null}
            </div>
          )}
        </div>
      ) : tab === "spaces" ? (
        <div style={{ display: "grid", gap: 16 }}>
          {/* Size Filter Pills */}
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 12, color: "#b8a8e8", fontWeight: 600 }}>Filter by Ad Size:</span>
            {[
              { id: "all" as const, label: `All Spaces (${allBiddableSpaces.length})` },
              { id: "300x250" as const, label: "300×250 Cards" },
              { id: "wide" as const, label: "Wide Banners (600px+)" },
              { id: "custom" as const, label: "Custom Publisher Sizes" },
            ].map((f) => (
              <SaasFilterPill
                key={f.id}
                active={sizeFilter === f.id}
                accent="#60a5fa"
                activeBg="rgba(59,130,246,0.22)"
                activeColor="#bfdbfe"
                onClick={() => setSizeFilter(f.id)}
              >
                {f.label}
              </SaasFilterPill>
            ))}
          </div>

          {/* REAL Interactive Bid + Banner Upload + Live Campaign Launch Drawer */}
          {bidTarget ? (
            <div
              style={{
                border: "2px solid #60a5fa",
                borderRadius: 16,
                background: "rgba(24, 15, 76, 0.96)",
                padding: 20,
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))",
                gap: 18,
                alignItems: "start",
              }}
            >
              <form onSubmit={handleLaunchCampaign} style={{ display: "grid", gap: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                  <div>
                    <span style={{ fontSize: 11.5, fontWeight: 700, textTransform: "uppercase", color: "#93c5fd" }}>
                      Launch Live Campaign · Floor ${bidTarget.floor.toFixed(2)} CPM
                    </span>
                    <h3 style={{ margin: "2px 0 0", fontSize: 18, color: "#ffffff" }}>{bidTarget.name}</h3>
                  </div>
                  <SaasButton
                    variant="ghost"
                    onClick={() => {
                      setBidTarget(null);
                      setBidError(null);
                    }}
                  >
                    Close
                  </SaasButton>
                </div>

                <FtdpZeroPiiBadge apiUrl={apiUrl} compact />
                <FtdpLegalConsentBox
                  apiUrl={apiUrl}
                  compact
                  showSendGateNote
                  purposes="advertising_verified,analytics"
                  title="Advertiser Campaign & Send-Gate Compliance (FTDP 2026-04-v1)"
                />

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 160px), 1fr))", gap: 10 }}>
                  <label style={SAAS_LABEL_STYLE}>
                    Your Bid (CPM $)
                    <input required type="number" step="0.01" min="0.1" max="10000" value={bidCpm} onChange={(e) => setBidCpm(e.target.value)} style={SAAS_INPUT_STYLE} />
                  </label>
                  <label style={SAAS_LABEL_STYLE}>
                    Campaign Budget ($)
                    <input required type="number" step="0.01" min="1" max="1000000" value={bidBudget} onChange={(e) => setBidBudget(e.target.value)} style={SAAS_INPUT_STYLE} />
                  </label>
                  <label style={SAAS_LABEL_STYLE}>
                    Creative Width (px)
                    <input
                      required
                      type="number"
                      min={100}
                      max={1200}
                      value={bidWidth || ""}
                      onChange={(e) => setBidWidth(e.target.value === "" ? 0 : Number(e.target.value))}
                      onBlur={() => setBidWidth((w) => clampDimension(w || 300, 100, 1200))}
                      style={SAAS_INPUT_STYLE}
                    />
                  </label>
                  <label style={SAAS_LABEL_STYLE}>
                    Creative Height (px)
                    <input
                      required
                      type="number"
                      min={50}
                      max={1200}
                      value={bidHeight || ""}
                      onChange={(e) => setBidHeight(e.target.value === "" ? 0 : Number(e.target.value))}
                      onBlur={() => setBidHeight((h) => clampDimension(h || 250, 50, 1200))}
                      style={SAAS_INPUT_STYLE}
                    />
                  </label>
                </div>

                <label style={SAAS_LABEL_STYLE}>
                  Ad Headline *
                  <input required type="text" value={bidHeadline} onChange={(e) => setBidHeadline(e.target.value)} placeholder="e.g. Summer Launch — 20% Off" style={SAAS_INPUT_STYLE} />
                </label>

                <label style={SAAS_LABEL_STYLE}>
                  Destination Link (https://) *
                  <input required type="url" value={bidUrl} onChange={(e) => setBidUrl(e.target.value)} placeholder="https://yourstore.com" style={SAAS_INPUT_STYLE} />
                </label>

                <div
                  style={{
                    borderRadius: 12,
                    border: humanTrafficRequired
                      ? "1px solid rgba(52, 211, 153, 0.5)"
                      : "1px solid rgba(139, 114, 214, 0.35)",
                    background: humanTrafficRequired
                      ? "rgba(16, 185, 129, 0.09)"
                      : "rgba(12, 5, 34, 0.65)",
                    padding: 12,
                    display: "grid",
                    gap: 8,
                  }}
                >
                  <label style={{ display: "flex", alignItems: "flex-start", gap: 8, cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={humanTrafficRequired}
                      onChange={(e) => setHumanTrafficRequired(e.target.checked)}
                      style={{ marginTop: 3 }}
                    />
                    <span style={{ display: "grid", gap: 2 }}>
                      <strong style={{ fontSize: 13, color: "#ffffff" }}>
                        🛡️ Verified Real Human Traffic Only (Zero-Biometric ZK Proof)
                      </strong>
                      <span style={{ fontSize: 11.8, color: "#c9bce9", lineHeight: 1.45 }}>
                        Blocks bots &amp; click-farms using RISC Zero math + FTDP reading signals — zero CAPTCHAs, zero eye scans, zero personal data.
                      </span>
                    </span>
                  </label>
                  {humanTrafficRequired ? (
                    <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, fontSize: 12, color: "#a7f3d0" }}>
                      <span>Minimum Verified Human Cohort Score:</span>
                      <select
                        value={minHumanScoreBps}
                        onChange={(e) => setMinHumanScoreBps(Number(e.target.value))}
                        style={{ padding: "5px 8px", borderRadius: 7, border: "1px solid rgba(52,211,153,0.4)", background: "#0d0726", color: "#fff", fontSize: 12 }}
                      >
                        <option value={8000}>80% Human</option>
                        <option value={8500}>85% Human (Recommended)</option>
                        <option value={9000}>90% Human</option>
                        <option value={9500}>95% Human</option>
                      </select>
                    </label>
                  ) : null}
                </div>

                {/* Real Banner Upload OR Starter Preset */}
                <div style={{ borderRadius: 10, border: "1px solid #4f3b84", background: "rgba(12,5,34,0.7)", padding: 12, display: "grid", gap: 8 }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                    <span style={{ fontSize: 12, fontWeight: 700, color: "#e8dff7", display: "inline-flex", alignItems: "center", gap: 5 }}>
                      <Upload className="w-3.5 h-3.5 text-sky-400" /> Upload Banner Image (PNG/JPG/WebP/GIF, max 512 KB)
                    </span>
                    {uploadedBanner ? (
                      <button
                        type="button"
                        onClick={() => setUploadedBanner(null)}
                        style={{ fontSize: 11.5, color: "#fca5a5", background: "transparent", border: "none", cursor: "pointer" }}
                      >
                        Remove
                      </button>
                    ) : null}
                  </div>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleBannerFileChange}
                    style={{ fontSize: 12, color: "#d8ccec" }}
                  />
                  {!uploadedBanner ? (
                    <label style={{ display: "grid", gap: 4, fontSize: 11.5, color: "#b8a8e8" }}>
                      Or use a starter creative while testing:
                      <select
                        value={presetAssetPath}
                        onChange={(e) => setPresetAssetPath(e.target.value)}
                        style={{ padding: "6px 8px", borderRadius: 7, border: "1px solid #4f3b84", background: "#120732", color: "#fff", fontSize: 12 }}
                      >
                        {PRESET_BANNERS.map((b) => (
                          <option key={b.path} value={b.path}>
                            {b.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  ) : (
                    <div style={{ fontSize: 12, color: "#6ee7b7", display: "flex", alignItems: "center", gap: 6 }}>
                      <ImageIcon className="w-3.5 h-3.5" /> Ready: {uploadedBanner.filename}
                    </div>
                  )}
                </div>

                {bidError ? <div style={{ color: "#fca5a5", fontSize: 13 }}>{bidError}</div> : null}

                <SaasButton
                  type="submit"
                  variant="primary"
                  size="lg"
                  accentBg="#60a5fa"
                  accentColor="#0b1936"
                  disabled={launchingBid}
                >
                  {launchingBid
                    ? "Launching Live Campaign…"
                    : ctx.isAuthenticated
                      ? `Launch Live Ad ($${bidCpm} CPM · $${bidBudget} Budget) →`
                      : "Sign in to Launch Campaign →"}
                </SaasButton>
              </form>

              <div style={{ display: "grid", gap: 12 }}>
                <AdDimensionBlueprint
                  width={previewBidW}
                  height={previewBidH}
                  siteLabel={bidHeadline || bidTarget.name}
                  accent="#60a5fa"
                />
                {uploadedBanner?.previewUrl ? (
                  <div style={{ borderRadius: 12, border: "1px solid rgba(96,165,250,0.4)", background: "rgba(10,5,30,0.8)", padding: 10, textAlign: "center" }}>
                    <div style={{ fontSize: 11.5, color: "#93c5fd", marginBottom: 6 }}>Uploaded Creative Preview</div>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={uploadedBanner.previewUrl}
                      alt="Uploaded banner preview"
                      style={{ maxWidth: "100%", maxHeight: 160, borderRadius: 8, objectFit: "contain" }}
                    />
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}

          {/* Available Ad Space Cards with Visual Dimension Thumbnails */}
          {loading ? (
            <div style={{ color: "#d8ccec", padding: 18 }}>Loading open publisher ad spaces…</div>
          ) : filteredSpaces.length === 0 ? (
            <SaasCard style={{ textAlign: "center", padding: 24, display: "grid", gap: 10, justifyItems: "center" }}>
              <div style={{ color: "#d8ccec", fontSize: 14 }}>
                No open publisher spaces match this size filter right now.
              </div>
              {sizeFilter !== "all" ? (
                <SaasButton variant="ghost" size="md" onClick={() => setSizeFilter("all")}>
                  Show All Spaces ({allBiddableSpaces.length})
                </SaasButton>
              ) : null}
            </SaasCard>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 290px), 1fr))", gap: 14 }}>
              {filteredSpaces.map((space) => (
                <div
                  key={space.id}
                  style={{
                    border: "1px solid rgba(139, 114, 214, 0.35)",
                    borderRadius: 15,
                    background: "linear-gradient(160deg, rgba(35, 16, 88, 0.92), rgba(18, 8, 48, 0.96))",
                    padding: 16,
                    display: "grid",
                    gap: 10,
                    alignContent: "space-between",
                  }}
                >
                  <div style={{ display: "grid", gap: 7 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                      <SaasStatusBadge tone={space.instant ? "active" : "info"}>
                        {space.instant ? "Instant Self-Serve" : "Partner Publisher"}
                      </SaasStatusBadge>
                      <span style={{ fontSize: 13.5, fontWeight: 800, color: "#f4ecd8" }}>
                        Floor ${space.floorCpm.toFixed(2)} CPM
                      </span>
                    </div>
                    <h3 style={{ margin: 0, fontSize: 16, color: "#ffffff" }}>{space.name}</h3>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                      <MiniDimensionThumb width={space.width} height={space.height} accent="#60a5fa" />
                      <span style={{ fontSize: 12, color: "#b8a8e8" }}>
                        <strong>{space.impressions.toLocaleString()}</strong> recent views
                      </span>
                    </div>
                    <div style={{ fontSize: 12.5, color: "#c9bce9" }}>
                      Site: <strong>{space.site}</strong>
                    </div>
                  </div>

                  <SaasButton
                    variant="primary"
                    size="md"
                    accentBg="#60a5fa"
                    accentColor="#0b1936"
                    onClick={() =>
                      openBidDrawer({
                        id: space.id,
                        name: space.name,
                        floor: space.floorCpm,
                        width: space.width,
                        height: space.height,
                      })
                    }
                  >
                    Bid &amp; Launch on Space →
                  </SaasButton>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : tab === "rfv" ? (
        /* Request UGC Videos (RFV) Tab — strictly scoped to logged-in advertiser's own RFVs */
        <div style={{ ...SAAS_TWO_COL_GRID_STYLE, gap: 16, alignItems: "start" }}>
          <form
            ref={rfvFormRef}
            onSubmit={handlePostRfv}
            style={{
              ...SAAS_FORM_CARD_STYLE,
              border: "1px solid rgba(34, 197, 94, 0.55)",
              padding: 20,
              gap: 11,
            }}
          >
            <div>
              <span
                style={{
                  display: "inline-block",
                  fontSize: 11,
                  fontWeight: 800,
                  textTransform: "uppercase",
                  letterSpacing: "0.07em",
                  color: "#6ee7b7",
                  background: "rgba(16, 185, 129, 0.18)",
                  border: "1px solid rgba(52, 211, 153, 0.4)",
                  borderRadius: 999,
                  padding: "2px 9px",
                  marginBottom: 6,
                }}
              >
                Sends Directly to Creator Database
              </span>
              <h2 style={{ margin: "0 0 4px 0", fontSize: 18, color: "#ffffff" }}>Post a Request for Video (RFV)</h2>
              <p style={{ margin: 0, fontSize: 13, color: "#d8ccec" }}>
                Publish a paid brief directly to our UGC Creator Database so verified creators can pitch and submit videos for your review here.
              </p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 180px), 1fr))", gap: 10 }}>
              <label style={SAAS_LABEL_STYLE}>
                Brand Name *
                <input required type="text" value={brandName} onChange={(e) => setBrandName(e.target.value)} placeholder="e.g. Luma Botanics" style={SAAS_INPUT_STYLE} />
              </label>
              <label style={SAAS_LABEL_STYLE}>
                Category
                <select value={rfvCategory} onChange={(e) => setRfvCategory(e.target.value)} style={SAAS_INPUT_STYLE}>
                  <option value="Ecommerce & Brand">Ecommerce &amp; Brand</option>
                  <option value="Beauty & Ecommerce">Beauty &amp; Ecommerce</option>
                  <option value="Fintech & Crypto">Fintech &amp; Crypto</option>
                  <option value="Food & Beverage">Food &amp; Beverage</option>
                  <option value="Media & News">Media &amp; News</option>
                </select>
              </label>
            </div>

            <label style={SAAS_LABEL_STYLE}>
              Video Request Title *
              <input required type="text" value={rfvTitle} onChange={(e) => setRfvTitle(e.target.value)} placeholder="e.g. 45-Second Unboxing + Honest First Impression" style={SAAS_INPUT_STYLE} />
            </label>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 130px), 1fr))", gap: 10 }}>
              <label style={SAAS_LABEL_STYLE}>
                Upfront Bounty ($) *
                <input required type="number" min="10" max="100000" value={rfvBounty} onChange={(e) => setRfvBounty(e.target.value)} style={SAAS_INPUT_STYLE} />
              </label>
              <label style={SAAS_LABEL_STYLE}>
                Creator Rev-Share (%)
                <input type="number" min="0" max="50" step="0.5" value={rfvRevShare} onChange={(e) => setRfvRevShare(e.target.value)} style={SAAS_INPUT_STYLE} />
              </label>
              <label style={SAAS_LABEL_STYLE}>
                Format
                <select value={rfvFormat} onChange={(e) => setRfvFormat(e.target.value)} style={SAAS_INPUT_STYLE}>
                  <option value="9:16 Vertical (Reels / TikTok / Shorts)">9:16 Vertical</option>
                  <option value="16:9 Landscape (YouTube / Pre-Roll)">16:9 Landscape</option>
                  <option value="1:1 Square (Feed Card)">1:1 Square</option>
                </select>
              </label>
            </div>

            <label style={SAAS_LABEL_STYLE}>
              Creative Brief *
              <textarea required rows={3} value={rfvBrief} onChange={(e) => setRfvBrief(e.target.value)} placeholder="Describe the hook, key product benefit, and call-to-action…" style={SAAS_INPUT_STYLE} />
            </label>

            <label style={SAAS_LABEL_STYLE}>
              Deliverables (one per line)
              <textarea rows={2} value={rfvDeliverables} onChange={(e) => setRfvDeliverables(e.target.value)} style={SAAS_INPUT_STYLE} />
            </label>

            <label style={SAAS_LABEL_STYLE}>
              Product / Brief Link (optional https://)
              <input type="url" value={rfvRefUrl} onChange={(e) => setRfvRefUrl(e.target.value)} placeholder="https://yourstore.com/product" style={SAAS_INPUT_STYLE} />
            </label>

            {rfvMessage ? <div style={{ color: "#6ee7b7", fontSize: 13 }}>{rfvMessage}</div> : null}
            {rfvError ? <div style={{ color: "#fca5a5", fontSize: 13 }}>{rfvError}</div> : null}

            <SaasButton
              type="submit"
              variant="primary"
              size="lg"
              accentBg="#22c55e"
              accentColor="#052e16"
              disabled={postingRfv}
              style={{ boxShadow: "0 6px 18px rgba(34, 197, 94, 0.3)" }}
            >
              <Send className="w-4 h-4" />
              {postingRfv
                ? "Sending to Creator Database…"
                : ctx.isAuthenticated
                  ? "Send Request to Creator Database →"
                  : "Sign in to Send Request to Creator Database"}
            </SaasButton>
          </form>

          {/* Right column: My Published RFVs + Incoming Creator Submissions */}
          <div style={{ display: "grid", gap: 14 }}>
            <SaasCard style={{ background: "rgba(25, 12, 66, 0.94)", display: "grid", gap: 10 }}>
              <h2 style={{ margin: 0, fontSize: 17, color: "#ffffff" }}>
                {ctx.isAuthenticated ? `My Published Brand RFVs (${myRfvs.length})` : `Live Network RFVs (${myRfvs.length})`}
              </h2>
              {myRfvs.length === 0 ? (
                <p style={{ margin: 0, color: "#d8ccec", fontSize: 13.5 }}>
                  You haven&apos;t posted any video requests yet. Fill out the form on the left to publish your first paid UGC brief!
                </p>
              ) : (
                <div style={{ display: "grid", gap: 10 }}>
                  {myRfvs.map((rfv) => {
                    const emailKey = ctx.email ? `email:${ctx.email.trim().toLowerCase()}` : "";
                    const isOwned =
                      ctx.isAuthenticated &&
                      (rfv.ownerKey === ctx.ownerKey ||
                        rfv.ownerKey === ctx.solanaWallet ||
                        (Boolean(emailKey) && rfv.ownerKey === emailKey));
                    return (
                      <div key={rfv.id} style={SAAS_SUBCARD_STYLE}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                          <strong style={{ color: "#ffffff", fontSize: 14 }}>{rfv.title}</strong>
                          <span style={{ fontSize: 12, fontWeight: 700, color: "#6ee7b7" }}>${getRfvBountyUsd(rfv)}</span>
                        </div>
                        <div style={{ fontSize: 12, color: "#b8a8e8", display: "flex", flexWrap: "wrap", gap: 10 }}>
                          <span>{rfv.brandName}</span>
                          <span>
                            Status:{" "}
                            <strong style={{ color: rfv.status === "open" ? "#6ee7b7" : "#fcd34d" }}>{rfv.status}</strong>
                          </span>
                          <span>{rfv.submissionCount ?? 0} creator pitches</span>
                        </div>
                        {isOwned ? (
                          <div style={{ display: "flex", gap: 6, marginTop: 2 }}>
                            <SaasButton
                              variant="warning"
                              disabled={busyId === rfv.id}
                              onClick={() => void handleToggleRfvStatus(rfv)}
                              style={{ fontSize: 11.5, fontWeight: 700 }}
                            >
                              {rfv.status === "open" ? "Pause Brief" : "Reopen Brief"}
                            </SaasButton>
                            <SaasButton
                              variant="danger"
                              disabled={busyId === rfv.id}
                              onClick={() => void handleDeleteRfv(rfv)}
                              style={{ fontSize: 11.5, fontWeight: 700 }}
                            >
                              Delete
                            </SaasButton>
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              )}
            </SaasCard>

            <SaasCard style={{ background: "rgba(25, 12, 66, 0.94)", display: "grid", gap: 12 }}>
              <h2 style={{ margin: 0, fontSize: 17, color: "#ffffff" }}>Incoming Creator Video Submissions ({incomingSubs.length})</h2>
              {incomingSubs.length === 0 ? (
                <p style={{ margin: 0, color: "#d8ccec", fontSize: 13.5 }}>
                  No creator video pitches on your briefs yet. Once creators pitch on the RFV Board, you can review and approve them here.
                </p>
              ) : (
                <div style={{ display: "grid", gap: 10 }}>
                  {incomingSubs.map((sub) => {
                    const safeVideo = sanitizeExternalUrl(sub.videoUrl);
                    return (
                      <div key={sub.id} style={SAAS_SUBCARD_STYLE}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                          <strong style={{ color: "#ffffff", fontSize: 14 }}>{sub.creatorHandle}</strong>
                          <span style={{ fontSize: 11.5, fontWeight: 700, color: sub.status === "approved" ? "#6ee7b7" : "#93c5fd" }}>
                            {sub.status}
                          </span>
                        </div>
                        <div style={{ fontSize: 12.5, color: "#c9bce9" }}>{sub.rfvTitle}</div>
                        {sub.pitchNote ? <div style={{ fontSize: 12.5, color: "#e5dcf5" }}>{sub.pitchNote}</div> : null}
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginTop: 4 }}>
                          {safeVideo ? (
                            <a href={safeVideo} target="_blank" rel="noopener noreferrer" style={{ color: "#93c5fd", fontSize: 12.5, display: "inline-flex", alignItems: "center", gap: 4 }}>
                              Watch Video <ExternalLink className="w-3 h-3" />
                            </a>
                          ) : <span />}
                          {ctx.isAuthenticated ? (
                            <div style={{ display: "flex", gap: 6 }}>
                              <SaasButton
                                variant="primary"
                                accentBg="#34d399"
                                accentColor="#0c221b"
                                disabled={busyId === sub.id || sub.status === "approved"}
                                onClick={() => void handleReviewSubmission(sub.id, "approved")}
                                style={{ fontWeight: 700 }}
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                {sub.status === "approved" ? "Approved" : "Approve"}
                              </SaasButton>
                              <SaasButton
                                variant="warning"
                                disabled={busyId === sub.id || sub.status === "revision_requested"}
                                onClick={() => void handleReviewSubmission(sub.id, "revision_requested")}
                                style={{ background: "transparent" }}
                              >
                                {sub.status === "revision_requested" ? "Edit Requested" : "Request Edit"}
                              </SaasButton>
                            </div>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </SaasCard>
          </div>
        </div>
      ) : null}

      <DynamicTabErrorBoundary resetKey={tab}>
        {tab === "bounties" ? (
          <ClickBountiesPanel
            role="advertiser"
            ctx={ctx}
            apiUrl={apiUrl}
            ownerHeaders={ownerHeaders}
            accent="#34d399"
          />
        ) : null}

        {tab === "deals" ? (
          <EventsCpaDealRoomPanel
            mode="deals"
            ctx={ctx}
            apiUrl={apiUrl}
            ownerHeaders={ownerHeaders}
            onDataMutated={loadData}
          />
        ) : null}

        {tab === "retargeting" ? (
          <SavedAudiencesPanel
            ctx={ctx}
            apiUrl={apiUrl}
            ownerHeaders={ownerHeaders}
            onDataMutated={loadData}
          />
        ) : null}

        {tab === "creatives" ? (
          <CreativeLibraryBanditPanel
            ctx={ctx}
            apiUrl={apiUrl}
            ownerHeaders={ownerHeaders}
            campaigns={campaignOptions}
            onDataMutated={loadData}
          />
        ) : null}

        {tab === "events" ? (
          <EventsCpaDealRoomPanel
            mode="events"
            ctx={ctx}
            apiUrl={apiUrl}
            ownerHeaders={ownerHeaders}
            campaigns={campaignOptions}
            onDataMutated={loadData}
          />
        ) : null}

        {tab === "attribution" ? (
          <CreatorAttributionPanel
            ctx={ctx}
            apiUrl={apiUrl}
            ownerHeaders={ownerHeaders}
            mode="advertiser"
            onDataMutated={loadData}
          />
        ) : null}

        {tab === "audit" ? (
          <AuditReceiptsPanel
            role="advertiser"
            ctx={ctx}
            apiUrl={apiUrl}
            ownerHeaders={ownerHeaders}
            accent="#60a5fa"
            campaigns={campaignOptions}
          />
        ) : null}

        {tab === "agents" ? (
          <AutomatedRulesPanel
            ctx={ctx}
            apiUrl={apiUrl}
            ownerHeaders={ownerHeaders}
            campaigns={campaignOptions}
            onDataMutated={loadData}
          />
        ) : null}

        {tab === "billing" ? (
          <TeamsBillingPanel
            ctx={ctx}
            apiUrl={apiUrl}
            ownerHeaders={ownerHeaders}
            activeAccountId={activeAccountId}
            onSelectAccount={setActiveAccountId}
            onAccountsLoaded={setAdAccounts}
          />
        ) : null}
      </DynamicTabErrorBoundary>
    </SaasSidebarLayout>
  );
}

export function AdvertiserDashboard() {
  return (
    <WorkspaceShell
      role="advertiser"
      title="Advertiser Ads Manager & Studio"
      subtitle="Full-featured 3-tier Ads Manager, zero-PII audiences & retargeting, A/B creative bandit, CPA conversion goals, automated rules, and agency USDC billing."
    >
      {(ctx) => <AdvertiserWorkspaceBody ctx={ctx} />}
    </WorkspaceShell>
  );
}
