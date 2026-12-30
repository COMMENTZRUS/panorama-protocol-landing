"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Activity,
  Check,
  Code2,
  Copy,
  DollarSign,
  Eye,
  Layers,
  Maximize2,
  MousePointerClick,
  Pause,
  Play,
  Plus,
  Save,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Split,
  Store,
  Trash2,
} from "lucide-react";
import { WorkspaceShell, WorkspaceUserContext } from "@/components/saas/WorkspaceShell";
import { AgentManagerPanel } from "@/components/saas/AgentManagerPanel";
import { ClickBountiesPanel } from "@/components/saas/ClickBountiesPanel";
import { AuditReceiptsPanel } from "@/components/saas/AuditReceiptsPanel";
import {
  AdDimensionBlueprint,
  AreaTrendChart,
  DonutBreakdownChart,
  KpiGlowCard,
  MiniDimensionThumb,
} from "@/components/saas/DashboardCharts";
import {
  SAAS_FORM_CARD_STYLE,
  SAAS_INPUT_LG_STYLE,
  SAAS_INPUT_STYLE,
  SAAS_KPI_GRID_STYLE,
  SAAS_LABEL_STYLE,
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
  SaasRefreshButton,
  SaasSidebarLayout,
  SaasSidebarNavGroup,
  SaasStatusBadge,
  saasDrawerStyle,
} from "@/components/saas/saasUi";
import {
  AccountProfile,
  EMPTY_PUBLISHER_TOTALS,
  PlacementAnalyticsRow,
  PublisherSpacesPayload,
  SAAS_DONUT_COLORS,
  buildOwnerBody,
  buildOwnerQuery,
  clampDimension,
  extractDailySeries,
  formatCtrPct,
  getErrorMessage,
  resolvePlacementDimensions,
  saasFetchJson,
  useClipboardCopy,
} from "@/lib/saasApi";
import {
  buildEmbedSnippet,
  FILM_REEL_OPTIONS,
  normalizeFilmReelStyle,
  type FilmReelStyle,
} from "@/lib/embedSnippet";
import { resolveSaasApiUrl } from "@/lib/saasRoles";
import { isNonZeroSolanaAddress, sanitizeExternalUrl } from "@/lib/security";

const DEFAULT_CPM_USD = 8.0;
const DEFAULT_SOL_PRICE_USD = 150;

const DIMENSION_PRESETS = [
  { label: "300 × 250", tag: "Sidebar Card", w: 300, h: 250 },
  { label: "728 × 90", tag: "Top Leaderboard", w: 728, h: 90 },
  { label: "970 × 250", tag: "Hero Billboard", w: 970, h: 250 },
  { label: "300 × 600", tag: "Half-Page Skyscraper", w: 300, h: 600 },
  { label: "320 × 100", tag: "Mobile Banner", w: 320, h: 100 },
  { label: "468 × 60", tag: "Inline Bar", w: 468, h: 60 },
];

const PUBLISHER_TOOL_LINKS = [
  { href: "/marketplace/self-serve", label: "Wallet Self-Serve Portal", color: "#f4ecd8", icon: <Store className="w-3.5 h-3.5" /> },
  { href: "/marketplace/splits", label: "Solana Revenue Splits", color: "#6ee7b7", icon: <Split className="w-3.5 h-3.5" /> },
  { href: "/marketplace/protocol-status", label: "Protocol Status & PoI", color: "#93c5fd", icon: <Activity className="w-3.5 h-3.5" /> },
  { href: "/demo", label: "Live Embed Demo →", color: "#c4b5fd" },
];

const FTDP_DATA_UNIONS = [
  {
    id: "ftdp-panorama-behavioral-ad-union",
    label: "Panorama Behavioral Ad Data Union — Solana USDC MultiSplitter ($0.25 USDC / query · 96.5% split)",
  },
  {
    id: "du_ai_training_verified",
    label: "Verified AI Training & RAG Union — Living History App v3.6.0 + B2B Websites ($0.50 USDC / query · 96.5% split)",
  },
  {
    id: "du_topnews_crypto_pulse",
    label: "TopNews Verified Crypto & Web3 Pulse ($0.15 USDC / AI query · 96.5% split)",
  },
  {
    id: "du_ugc_creator_trends",
    label: "UGC Creator Video & RFV Demand Index ($0.20 USDC / AI query · 96.5% split)",
  },
] as const;

function PublisherWorkspaceBody({ ctx }: { ctx: WorkspaceUserContext }) {
  const apiUrl = useMemo(() => resolveSaasApiUrl(), []);
  const ownerHeaders = useMemo(
    () => (ctx.isAuthenticated && ctx.ownerKey && ctx.ownerKey !== "anon" ? { "x-panorama-owner-key": ctx.ownerKey } : undefined),
    [ctx.isAuthenticated, ctx.ownerKey]
  );
  const { isCopied, copy } = useClipboardCopy();
  const [tab, setTab] = useState<"overview" | "designer" | "bounties" | "audit" | "settings" | "agents">("overview");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const requested = new URLSearchParams(window.location.search).get("tab");
    if (
      requested === "bounties" ||
      requested === "audit" ||
      requested === "overview" ||
      requested === "designer" ||
      requested === "settings" ||
      requested === "agents"
    ) {
      setTab(requested);
    }
  }, []);
  const [dataPayload, setDataPayload] = useState<PublisherSpacesPayload | null>(null);
  const [networkBenchmarks, setNetworkBenchmarks] = useState<PublisherSpacesPayload | null>(null);
  const [loadingBenchmarks, setLoadingBenchmarks] = useState(false);
  const [benchmarksError, setBenchmarksError] = useState<string | null>(null);
  const [showBenchmarks, setShowBenchmarks] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  // Saved Publisher Profile & Payout Settings
  const [pubName, setPubName] = useState("");
  const [pubWebsite, setPubWebsite] = useState("");
  const [payoutWallet, setPayoutWallet] = useState(ctx.solanaWallet || "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileNotice, setProfileNotice] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const syncedOwnerRef = useRef<string>("");

  // Custom Ad Space Designer state
  const [siteName, setSiteName] = useState("");
  const [siteDomain, setSiteDomain] = useState("");
  const [category, setCategory] = useState("Media & News");
  const [customWidth, setCustomWidth] = useState<number>(300);
  const [customHeight, setCustomHeight] = useState<number>(250);
  const [filmReel, setFilmReel] = useState<FilmReelStyle>("none");
  const [floorCpm, setFloorCpm] = useState<string>("3.50");
  const [ftdpEnabled, setFtdpEnabled] = useState<boolean>(false);
  const [ftdpUnionId, setFtdpUnionId] = useState<string>("du_topnews_crypto_pulse");
  const [creatingSpace, setCreatingSpace] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createdSnippet, setCreatedSnippet] = useState<{
    placementId: string;
    name: string;
    width: number;
    height: number;
    filmReel: FilmReelStyle;
    snippet: string;
  } | null>(null);

  // Inline dimension & frame editor for owned placements
  const [editingSlot, setEditingSlot] = useState<{
    placementId: string;
    name: string;
    width: number;
    height: number;
    filmReel: FilmReelStyle;
    floorOverride: number;
    ftdpEnabled: boolean;
    ftdpUnionId: string;
  } | null>(null);
  const [savingResize, setSavingResize] = useState(false);
  const [busySlotId, setBusySlotId] = useState<string | null>(null);

  // Reset auth-only state on logout; initialize payout wallet cleanly on account switch
  useEffect(() => {
    if (!ctx.isAuthenticated) {
      syncedOwnerRef.current = "";
      setTab((prev) => (prev === "settings" ? "overview" : prev));
      setEditingSlot(null);
      setCreatedSnippet(null);
      setShowBenchmarks(false);
      setNetworkBenchmarks(null);
      setPubName("");
      setPubWebsite("");
      setSiteName("");
      setSiteDomain("");
      setFtdpEnabled(false);
      setFtdpUnionId("du_topnews_crypto_pulse");
      setPayoutWallet("");
      return;
    }
    if (ctx.ownerKey && syncedOwnerRef.current !== ctx.ownerKey) {
      syncedOwnerRef.current = ctx.ownerKey;
      setPubName("");
      setPubWebsite("");
      setSiteDomain("");
      setFtdpEnabled(false);
      setFtdpUnionId("du_topnews_crypto_pulse");
      setPayoutWallet(ctx.solanaWallet || "");
    }
  }, [ctx.isAuthenticated, ctx.ownerKey, ctx.solanaWallet]);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (ctx.isAuthenticated && ctx.ownerKey && ctx.ownerKey !== "anon") {
        // Signed-in publisher: fetch ONLY their own ad spaces, stats, and profile (zero demo bleed!)
        const [spacesJson, profRes] = await Promise.all([
          saasFetchJson<{ data?: PublisherSpacesPayload }>(
            `${apiUrl}/v1/publishers/spaces${buildOwnerQuery(ctx.ownerKey, ctx.solanaWallet, ctx.email)}`,
            { fallbackError: "Failed to load your publisher spaces" }
          ),
          saasFetchJson<{ data?: AccountProfile | null }>(
            `${apiUrl}/v1/account/profile${buildOwnerQuery(ctx.ownerKey, ctx.solanaWallet, ctx.email)}`
          ).catch(() => null),
        ]);
        setDataPayload(
          spacesJson?.data || { placements: [], totals: EMPTY_PUBLISHER_TOTALS, timeseries: [] }
        );

        const p = profRes?.data;
        if (p) {
          if (p.displayName) setPubName(p.displayName);
          if (p.website) {
            setPubWebsite(p.website);
            setSiteDomain((prev) => prev || p.website!.replace(/^https?:\/\//, ""));
          }
          if (p.payoutWallet) setPayoutWallet(p.payoutWallet);
        }
      } else {
        // Guest preview: show live network analytics clearly badged as preview
        const json = await saasFetchJson<{ data?: PublisherSpacesPayload }>(
          `${apiUrl}/v1/display/analytics`,
          { fallbackError: "Failed to load network preview" }
        );
        setDataPayload(json?.data || null);
      }
    } catch (err) {
      setError(getErrorMessage(err, "Could not load publisher statistics"));
    } finally {
      setLoading(false);
    }
  }, [apiUrl, ctx.isAuthenticated, ctx.ownerKey, ctx.solanaWallet, ctx.email]);

  const loadBenchmarks = useCallback(async () => {
    setLoadingBenchmarks(true);
    setBenchmarksError(null);
    try {
      const json = await saasFetchJson<{ data?: PublisherSpacesPayload }>(
        `${apiUrl}/v1/display/analytics`,
        { fallbackError: "Could not load network benchmarks" }
      );
      setNetworkBenchmarks(json?.data || null);
    } catch (err) {
      setBenchmarksError(getErrorMessage(err, "Could not load network benchmarks"));
    } finally {
      setLoadingBenchmarks(false);
    }
  }, [apiUrl]);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  useEffect(() => {
    if (showBenchmarks && !networkBenchmarks && !loadingBenchmarks) {
      void loadBenchmarks();
    }
  }, [showBenchmarks, networkBenchmarks, loadingBenchmarks, loadBenchmarks]);

  const placements = useMemo(() => dataPayload?.placements || [], [dataPayload]);
  const daily = useMemo(() => extractDailySeries(dataPayload), [dataPayload]);
  const totals = dataPayload?.totals || EMPTY_PUBLISHER_TOTALS;

  const activeSlotsCount = useMemo(
    () => placements.filter((p) => p.lifecycleStatus === "active").length,
    [placements]
  );
  const utilizedSlotsCount = useMemo(
    () => placements.filter((p) => p.impressions > 0).length,
    [placements]
  );
  const spaceUtilizationPct = activeSlotsCount > 0 ? Math.round((utilizedSlotsCount / activeSlotsCount) * 100) : 0;
  const resolveSlotCpm = useCallback((p: PlacementAnalyticsRow): number => {
    if (typeof p.effectiveCpm === "number" && p.effectiveCpm > 0) return p.effectiveCpm;
    if (typeof p.floorOverride === "number" && p.floorOverride > 0) return p.floorOverride;
    return DEFAULT_CPM_USD;
  }, []);

  const estRevenueUsd = useMemo(() => {
    if (typeof totals.estimatedRevenueUsd === "number" && placements.some((p) => (p.effectiveCpm || p.floorOverride || 0) > 0)) {
      return totals.estimatedRevenueUsd;
    }
    if (placements.length > 0) {
      return placements.reduce((sum, p) => sum + (p.impressions / 1000) * resolveSlotCpm(p), 0);
    }
    return (totals.impressions / 1000) * DEFAULT_CPM_USD;
  }, [placements, resolveSlotCpm, totals.estimatedRevenueUsd, totals.impressions]);

  const effectiveAvgCpm = useMemo(() => {
    if (typeof totals.avgCpm === "number" && totals.avgCpm > 0) return totals.avgCpm;
    if (totals.impressions > 0) return (estRevenueUsd / totals.impressions) * 1000;
    if (placements.length > 0) {
      return placements.reduce((sum, p) => sum + resolveSlotCpm(p), 0) / placements.length;
    }
    return DEFAULT_CPM_USD;
  }, [estRevenueUsd, placements, resolveSlotCpm, totals.avgCpm, totals.impressions]);

  const estRevenueSol = estRevenueUsd / DEFAULT_SOL_PRICE_USD;
  const avgCtrPct = formatCtrPct(totals.clicks, totals.impressions);

  const trendPoints = useMemo(
    () =>
      daily.map((d) => ({
        label: String(d.ts || "").slice(5, 10),
        primary: Number(d.impressions || 0),
        secondary: Number(d.clicks || 0),
        subLabel: `$${(((d.impressions || 0) / 1000) * effectiveAvgCpm).toFixed(2)} est`,
      })),
    [daily, effectiveAvgCpm]
  );

  const donutSlices = useMemo(() => {
    const sorted = [...placements].sort((a, b) => b.impressions - a.impressions).slice(0, 6);
    const hasTraffic = sorted.some((p) => p.impressions > 0);
    return sorted.map((p, idx) => ({
      id: p.placementId,
      label: p.name,
      value: hasTraffic ? p.impressions : 1,
      color: SAAS_DONUT_COLORS[idx % SAAS_DONUT_COLORS.length],
      detail: `${p.impressions.toLocaleString()} views`,
    }));
  }, [placements]);

  const handleCreateCustomSpace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ctx.isAuthenticated) {
      ctx.openLogin();
      return;
    }
    const trimmedName = siteName.trim();
    if (trimmedName.length < 2) {
      setCreateError("Ad space name must be at least 2 characters.");
      return;
    }
    const safeW = clampDimension(customWidth, 100, 1200);
    const safeH = clampDimension(customHeight, 50, 1200);
    const parsedFloor = Number(floorCpm || 0);
    if (!Number.isFinite(parsedFloor) || parsedFloor < 0 || parsedFloor > 5000) {
      setCreateError("Minimum floor CPM must be between $0 and $5,000.");
      return;
    }
    const resolvedPayoutWallet = payoutWallet.trim() || ctx.solanaWallet;
    if (resolvedPayoutWallet && !isNonZeroSolanaAddress(resolvedPayoutWallet)) {
      setCreateError("Payout wallet must be a valid non-zero Base58 Solana address.");
      return;
    }
    setCustomWidth(safeW);
    setCustomHeight(safeH);
    setCreatingSpace(true);
    setCreateError(null);
    setActionNotice(null);
    try {
      const json = await saasFetchJson<{
        data?: {
          placement: {
            id: string;
            name: string;
            publisherId: string;
            width: number;
            height: number;
            filmReel?: FilmReelStyle;
            ftdpEnabled?: boolean;
            ftdpUnionId?: string | null;
            category?: string | null;
          };
          embedSnippet?: string;
        };
      }>(`${apiUrl}/v1/publishers/spaces`, {
        method: "POST",
        body: {
          ...buildOwnerBody(ctx.ownerKey, ctx.solanaWallet, ctx.email),
          name: trimmedName,
          domain: siteDomain.trim(),
          category,
          width: safeW,
          height: safeH,
          filmReel,
          floorOverride: parsedFloor,
          ftdpEnabled,
          ftdpUnionId: ftdpEnabled ? ftdpUnionId : null,
          payoutWallet: resolvedPayoutWallet,
        },
        fallbackError: "Failed to create ad space",
      });
      const created = json?.data?.placement;
      if (!created) throw new Error("Server returned an empty placement response.");
      const createdReel = normalizeFilmReelStyle(created.filmReel, "none");
      const createdFtdpEnabled = created.ftdpEnabled === true;
      const createdFtdpUnionId = created.ftdpUnionId || "du_topnews_crypto_pulse";
      const createdCategory = created.category || "web3";
      setCreatedSnippet({
        placementId: created.id,
        name: created.name,
        width: created.width,
        height: created.height,
        filmReel: createdReel,
        snippet: buildEmbedSnippet({
          publisherId: created.publisherId,
          placementId: created.id,
          apiUrl,
          width: created.width,
          height: created.height,
          filmReel: createdReel,
          ftdpEnabled: createdFtdpEnabled,
          ftdpUnionId: createdFtdpUnionId,
          ftdpCategory: createdCategory,
        }),
      });
      setSiteName("");
      setActionNotice(`Created live ad space "${created.name}"! Copy your embed code below or manage it in My Ad Spaces.`);
      await loadWorkspace();
    } catch (err) {
      setCreateError(getErrorMessage(err, "Could not create custom ad space"));
    } finally {
      setCreatingSpace(false);
    }
  };

  const handleSaveResize = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSlot) return;
    if (!ctx.isAuthenticated) {
      ctx.openLogin();
      return;
    }
    const trimmedName = editingSlot.name.trim();
    if (trimmedName.length < 2) {
      setError("Ad space name must be at least 2 characters.");
      return;
    }
    const safeW = clampDimension(editingSlot.width, 100, 1200);
    const safeH = clampDimension(editingSlot.height, 50, 1200);
    setSavingResize(true);
    setActionNotice(null);
    setError(null);
    try {
      await saasFetchJson(
        `${apiUrl}/v1/publishers/spaces/${encodeURIComponent(editingSlot.placementId)}`,
        {
          method: "PATCH",
          body: {
            ...buildOwnerBody(ctx.ownerKey, ctx.solanaWallet, ctx.email),
            name: trimmedName,
            width: safeW,
            height: safeH,
            filmReel: editingSlot.filmReel,
            floorOverride: editingSlot.floorOverride,
            ftdpEnabled: editingSlot.ftdpEnabled,
            ftdpUnionId: editingSlot.ftdpEnabled ? editingSlot.ftdpUnionId : null,
          },
          fallbackError: "Failed to update ad space",
        }
      );
      setEditingSlot(null);
      setActionNotice("Updated ad space dimensions, frame style & floor CPM.");
      await loadWorkspace();
    } catch (err) {
      setError(getErrorMessage(err, "Could not update ad space"));
    } finally {
      setSavingResize(false);
    }
  };

  const handleToggleStatus = async (row: PlacementAnalyticsRow) => {
    if (!ctx.isAuthenticated) {
      ctx.openLogin();
      return;
    }
    const nextStatus = row.lifecycleStatus === "active" ? "paused" : "active";
    setBusySlotId(row.placementId);
    setActionNotice(null);
    setError(null);
    try {
      await saasFetchJson(
        `${apiUrl}/v1/publishers/spaces/${encodeURIComponent(row.placementId)}`,
        {
          method: "PATCH",
          body: { ...buildOwnerBody(ctx.ownerKey, ctx.solanaWallet, ctx.email), lifecycleStatus: nextStatus },
          fallbackError: "Failed to update ad space status",
        }
      );
      setActionNotice(`Ad space "${row.name}" is now ${nextStatus}.`);
      await loadWorkspace();
    } catch (err) {
      setError(getErrorMessage(err, "Could not update ad space status"));
    } finally {
      setBusySlotId(null);
    }
  };

  const handleDeleteSpace = async (row: PlacementAnalyticsRow) => {
    if (!ctx.isAuthenticated) {
      ctx.openLogin();
      return;
    }
    if (typeof window !== "undefined" && !window.confirm(`Delete ad space "${row.name}"? This stops ad delivery on this slot.`)) {
      return;
    }
    setBusySlotId(row.placementId);
    setActionNotice(null);
    setError(null);
    try {
      await saasFetchJson(
        `${apiUrl}/v1/publishers/spaces/${encodeURIComponent(row.placementId)}${buildOwnerQuery(ctx.ownerKey, ctx.solanaWallet, ctx.email)}`,
        { method: "DELETE", fallbackError: "Failed to delete ad space" }
      );
      if (editingSlot?.placementId === row.placementId) {
        setEditingSlot(null);
      }
      setActionNotice(`Deleted ad space "${row.name}".`);
      await loadWorkspace();
    } catch (err) {
      setError(getErrorMessage(err, "Could not delete ad space"));
    } finally {
      setBusySlotId(null);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ctx.isAuthenticated) {
      ctx.openLogin();
      return;
    }
    const rawWebsite = pubWebsite.trim();
    const safeWebsite = rawWebsite ? sanitizeExternalUrl(rawWebsite) : undefined;
    if (rawWebsite && !safeWebsite) {
      setProfileError("Website URL must be a valid https:// URL.");
      return;
    }
    const rawWallet = payoutWallet.trim();
    if (rawWallet && !isNonZeroSolanaAddress(rawWallet)) {
      setProfileError("Solana payout wallet must be a valid non-zero Base58 Solana address.");
      return;
    }
    setSavingProfile(true);
    setProfileNotice(null);
    setProfileError(null);
    try {
      await saasFetchJson(`${apiUrl}/v1/account/profile`, {
        method: "PUT",
        body: {
          ...buildOwnerBody(ctx.ownerKey, ctx.solanaWallet, ctx.email),
          role: "publisher",
          displayName: pubName.trim(),
          website: safeWebsite || undefined,
          payoutWallet: rawWallet || undefined,
        },
        fallbackError: "Failed to save settings",
      });
      setProfileNotice("Saved publisher profile and Solana payout wallet.");
      if (safeWebsite) {
        setSiteDomain((prev) => prev || safeWebsite.replace(/^https?:\/\//, ""));
      }
    } catch (err) {
      setProfileError(getErrorMessage(err, "Could not save publisher settings"));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleRefreshAll = () => {
    void loadWorkspace();
    if (showBenchmarks) void loadBenchmarks();
  };

  const isEmptyNewPublisher = ctx.isAuthenticated && !loading && placements.length === 0;
  const previewW = clampDimension(customWidth || 300, 100, 1200);
  const previewH = clampDimension(customHeight || 250, 50, 1200);

  const sidebarGroups: SaasSidebarNavGroup<"overview" | "designer" | "bounties" | "audit" | "settings" | "agents">[] = [
    {
      heading: "Publisher Workspace",
      items: [
        {
          id: "overview",
          label: ctx.isAuthenticated ? "My Ad Spaces & Stats" : "Live Network Spaces",
          hint: "Revenue, impressions & embed codes",
          badge: placements.length,
          icon: <Layers className="w-4 h-4" />,
        },
        {
          id: "designer",
          label: "Create Custom Ad Space",
          hint: "Set W×H size, reel frame & floor CPM",
          icon: <Maximize2 className="w-4 h-4" />,
        },
        {
          id: "bounties",
          label: "Click Bounties",
          hint: "Promote brand links & earn USDC",
          badge: "NEW",
          accent: "#34d399",
          icon: <MousePointerClick className="w-4 h-4" />,
        },
        {
          id: "audit",
          label: "Audit Receipts",
          hint: "Arweave & Solscan daily proofs",
          accent: "#6ee7b7",
          icon: <ShieldCheck className="w-4 h-4" />,
        },
      ],
    },
    {
      heading: "Automation & Account",
      items: [
        {
          id: "agents",
          label: "AI Agents",
          hint: "Yield-floor optimizers & MCP keys",
          badge: "AI",
          accent: "#a78bfa",
          icon: <Sparkles className="w-4 h-4" />,
        },
        ...(ctx.isAuthenticated
          ? [
              {
                id: "settings" as const,
                label: "Site & Payout Settings",
                hint: "Domain & Solana payout wallet",
                icon: <Settings className="w-4 h-4" />,
              },
            ]
          : []),
      ],
    },
  ];

  const sectionMeta =
    tab === "bounties"
      ? {
          title: "Click Bounties — Monetize High-Intent Editorial Links",
          instruction:
            "Claim a verified tracking link for any open brand Click Bounty and drop it into articles, newsletters, or widgets to earn per-click USDC alongside display CPM.",
        }
      : tab === "audit"
        ? {
            title: "Daily Audit Receipts — Arweave & Solana Proofs",
            instruction:
              "Verify your daily earnings against immutable RFC-6962 Merkle roots pinned on Arweave and anchored via Solana SPL Memo v2 — without exposing other publishers' revenue.",
          }
      : tab === "designer"
      ? {
          title: "Custom Ad Space & Dimension Builder",
          instruction:
            "Pick any pixel width × height, choose Clean or Film Reel framing, and set your floor CPM to publish an embeddable slot.",
        }
      : tab === "settings"
        ? {
            title: "Publisher Site & Payout Settings",
            instruction:
              "Save your website name, primary domain, and Solana wallet address where verified impression payouts settle.",
          }
        : tab === "agents"
          ? {
              title: "Publisher AI Yield Agents",
              instruction:
                "Connect built-in Panorama Quant or your own LLM to optimize floor CPMs and framing inside strict guardrails.",
            }
          : {
              title: ctx.isAuthenticated ? "Overview & Active Ad Spaces" : "Live Network Ad Spaces",
              instruction:
                "Track verified impressions, estimated revenue, and grab your 1-line embed script for any active placement below.",
            };

  return (
    <SaasSidebarLayout
      accent="#34d399"
      groups={sidebarGroups}
      activeId={tab}
      onSelect={(next) => setTab(next)}
      quickGuideTitle="Publisher Quick Start"
      quickSteps={[
        {
          title: "Sign in to your account",
          detail: "Use email or your Solana wallet to save your own ad spaces.",
          done: ctx.isAuthenticated,
          actionLabel: ctx.isAuthenticated ? undefined : "Sign in now",
          onAction: ctx.isAuthenticated ? undefined : ctx.openLogin,
        },
        {
          title: "Create a custom ad space",
          detail: "Choose your exact pixel dimensions and Clean or Film Reel frame.",
          done: ctx.isAuthenticated && placements.length > 0,
          actionLabel: "Open Dimension Builder",
          onAction: () => setTab("designer"),
        },
        {
          title: "Paste 1-line embed & earn",
          detail: "Drop the script tag on your site — impressions verify via RISC Zero and pay out on Solana.",
          done: totals.impressions > 0,
        },
      ]}
      toolLinks={PUBLISHER_TOOL_LINKS}
      toolsHeading="On-Chain Publisher Tools"
      sectionTitle={sectionMeta.title}
      sectionInstruction={sectionMeta.instruction}
      sectionActions={
        <>
          {tab === "overview" && ctx.isAuthenticated ? (
            <SaasBenchmarksToggle
              active={showBenchmarks}
              onClick={() => setShowBenchmarks((v) => !v)}
              inactiveLabel="Compare Benchmarks"
            />
          ) : null}
          {tab !== "designer" ? (
            <SaasButton variant="primary" size="md" onClick={() => setTab("designer")}>
              <Plus className="w-3.5 h-3.5" /> New Ad Space
            </SaasButton>
          ) : null}
          <SaasRefreshButton onClick={handleRefreshAll} loading={loading} />
        </>
      }
    >
      <SaasBanner variant="success" message={actionNotice} />
      <SaasBanner variant="error" message={error} />

      {tab === "overview" ? (
        <div style={{ display: "grid", gap: 22 }}>
          {/* KPI Glow Strip — strictly scoped to user's own spaces when logged in */}
          <div style={SAAS_KPI_GRID_STYLE}>
            <KpiGlowCard
              icon={<DollarSign className="w-4 h-4" />}
              label={ctx.isAuthenticated ? "My Estimated Revenue" : "Network Est. Revenue"}
              value={`$${estRevenueUsd.toFixed(2)}`}
              subtext={`≈ ${estRevenueSol.toFixed(4)} SOL · Based on $${effectiveAvgCpm.toFixed(2)} avg CPM`}
              accent="#34d399"
              pill={ctx.isAuthenticated ? "Your Account" : "Network Preview"}
            />
            <KpiGlowCard
              icon={<Eye className="w-4 h-4" />}
              label={ctx.isAuthenticated ? "My Live Impressions" : "Network Impressions"}
              value={totals.impressions.toLocaleString()}
              subtext={`${totals.clicks.toLocaleString()} verified clicks · ${avgCtrPct}% avg CTR`}
              accent="#60a5fa"
              pill="Live Feed"
            />
            <KpiGlowCard
              icon={<Layers className="w-4 h-4" />}
              label={ctx.isAuthenticated ? "My Ad Spaces" : "Network Ad Spaces"}
              value={`${activeSlotsCount} active`}
              subtext={
                activeSlotsCount > 0
                  ? `${utilizedSlotsCount} receiving traffic (${spaceUtilizationPct}% active fill)`
                  : "Create your first custom-size ad space"
              }
              accent="#fbbf24"
              pill={`${placements.length} total`}
            />
            <KpiGlowCard
              icon={<ShieldCheck className="w-4 h-4" />}
              label="Proof of Impression"
              value={`${totals.proofsVerified}`}
              subtext={`${totals.proofsPending.toLocaleString()} impressions queued for PoI`}
              accent="#a78bfa"
              pill="RISC Zero PoI"
            />
          </div>
          {/* Brand-new signed-in Publisher First-Run Onboarding (Zero Demo Data!) */}
          {isEmptyNewPublisher ? (
            <div
              style={{
                border: "2px solid #34d399",
                borderRadius: 18,
                background: "linear-gradient(145deg, rgba(16, 65, 58, 0.45), rgba(24, 12, 64, 0.96))",
                padding: "26px 24px",
                display: "grid",
                gap: 16,
              }}
            >
              <div style={{ display: "grid", gap: 6 }}>
                <span style={{ fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#6ee7b7" }}>
                  Welcome to your live Publisher Workspace
                </span>
                <h2 style={{ margin: 0, fontSize: 22, color: "#ffffff" }}>
                  You haven&apos;t created any ad spaces yet — launch your first one in 30 seconds
                </h2>
                <p style={{ margin: 0, fontSize: 14, color: "#d8ccec", maxWidth: 720, lineHeight: 1.55 }}>
                  Your dashboard starts clean at <strong>$0.00</strong> and <strong>0 impressions</strong> — no fake demo
                  numbers. Create your first custom-dimension ad space below, paste the 1-line embed script onto your site,
                  and watch live verified impressions and Solana revenue appear here in real time.
                </p>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 10 }}>
                {[
                  { step: "1. Pick Custom Dimensions", desc: "Choose 300×250, 728×90, 970×250, or any exact pixel size (100–1200 px)." },
                  { step: "2. Paste 1-Line Embed", desc: "Drop the generated HTML snippet into Shopify, WordPress, Next.js, or plain HTML." },
                  { step: "3. Earn Verified SOL / USDC", desc: "Advertisers bid directly on your slot and payouts settle to your Solana wallet." },
                ].map((item) => (
                  <div key={item.step} style={{ borderRadius: 12, background: "rgba(12, 5, 34, 0.72)", border: "1px solid rgba(52,211,153,0.28)", padding: 13 }}>
                    <div style={{ fontWeight: 700, color: "#6ee7b7", fontSize: 13.5, marginBottom: 4 }}>{item.step}</div>
                    <div style={{ fontSize: 12.5, color: "#d8ccec", lineHeight: 1.45 }}>{item.desc}</div>
                  </div>
                ))}
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                <SaasButton variant="primary" size="lg" accentBg="#34d399" accentColor="#092119" onClick={() => setTab("designer")}>
                  <Sparkles className="w-4 h-4" /> Create My First Ad Space →
                </SaasButton>
                <SaasButton variant="secondary" size="lg" onClick={() => setTab("settings")} style={{ fontWeight: 700 }}>
                  <Settings className="w-4 h-4" /> Set Site &amp; Payout Wallet
                </SaasButton>
              </div>
            </div>
          ) : (
            <>
              {/* Visual Analytics Row: Area Trend + Donut Breakdown */}
              <div style={SAAS_TWO_COL_GRID_STYLE}>
                <SaasCard style={{ display: "grid", gap: 10 }}>
                  <div>
                    <h2 style={{ margin: 0, fontSize: 16.5, color: "#ffffff" }}>
                      {ctx.isAuthenticated ? "My Daily Impressions & Revenue" : "Network Daily Impressions & Revenue"}
                    </h2>
                    <p style={{ margin: "2px 0 0", fontSize: 12, color: "#b8a8e8" }}>
                      Hover any day to inspect verified impressions, clicks, and estimated revenue
                    </p>
                  </div>
                  <AreaTrendChart
                    points={trendPoints}
                    primaryLabel="Impressions"
                    secondaryLabel="Clicks"
                    accent="#34d399"
                    secondaryColor="#60a5fa"
                  />
                </SaasCard>

                <SaasCard style={{ display: "grid", gap: 12, alignContent: "start" }}>
                  <div>
                    <h2 style={{ margin: 0, fontSize: 16.5, color: "#ffffff" }}>Traffic Share by Ad Space</h2>
                    <p style={{ margin: "2px 0 0", fontSize: 12, color: "#b8a8e8" }}>
                      Distribution of live verified impressions across your active slots
                    </p>
                  </div>
                  <DonutBreakdownChart
                    slices={donutSlices}
                    centerValue={totals.impressions.toLocaleString()}
                    centerLabel="Total Views"
                  />
                </SaasCard>
              </div>

              {/* Inline Custom Dimension Resize Drawer */}
              {editingSlot ? (
                <form onSubmit={handleSaveResize} style={saasDrawerStyle("#34d399")}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <strong style={{ color: "#6ee7b7", fontSize: 14 }}>
                      Edit Ad Space: <code>{editingSlot.placementId}</code>
                    </strong>
                    <SaasButton variant="ghost" onClick={() => setEditingSlot(null)}>
                      Cancel
                    </SaasButton>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10 }}>
                    <label style={{ ...SAAS_LABEL_STYLE, fontSize: 12 }}>
                      Ad Space Name
                      <input
                        required
                        type="text"
                        value={editingSlot.name}
                        onChange={(e) => setEditingSlot({ ...editingSlot, name: e.target.value })}
                        style={SAAS_INPUT_STYLE}
                      />
                    </label>
                    <label style={{ ...SAAS_LABEL_STYLE, fontSize: 12 }}>
                      Width (100–1200 px)
                      <input
                        required
                        type="number"
                        min={100}
                        max={1200}
                        value={editingSlot.width || ""}
                        onChange={(e) => setEditingSlot({ ...editingSlot, width: e.target.value === "" ? 0 : Number(e.target.value) })}
                        onBlur={() => setEditingSlot((prev) => prev ? { ...prev, width: clampDimension(prev.width || 300, 100, 1200) } : null)}
                        style={SAAS_INPUT_STYLE}
                      />
                    </label>
                    <label style={{ ...SAAS_LABEL_STYLE, fontSize: 12 }}>
                      Height (50–1200 px)
                      <input
                        required
                        type="number"
                        min={50}
                        max={1200}
                        value={editingSlot.height || ""}
                        onChange={(e) => setEditingSlot({ ...editingSlot, height: e.target.value === "" ? 0 : Number(e.target.value) })}
                        onBlur={() => setEditingSlot((prev) => prev ? { ...prev, height: clampDimension(prev.height || 250, 50, 1200) } : null)}
                        style={SAAS_INPUT_STYLE}
                      />
                    </label>
                    <label style={{ ...SAAS_LABEL_STYLE, fontSize: 12 }}>
                      Display Frame Style
                      <select
                        value={editingSlot.filmReel}
                        onChange={(e) =>
                          setEditingSlot({ ...editingSlot, filmReel: normalizeFilmReelStyle(e.target.value) })
                        }
                        style={SAAS_INPUT_STYLE}
                      >
                        {FILM_REEL_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label style={{ ...SAAS_LABEL_STYLE, fontSize: 12 }}>
                      Minimum Floor CPM ($)
                      <input
                        required
                        type="number"
                        min={0}
                        max={5000}
                        step="0.01"
                        value={editingSlot.floorOverride}
                        onChange={(e) => setEditingSlot({ ...editingSlot, floorOverride: Number(e.target.value) })}
                        style={SAAS_INPUT_STYLE}
                      />
                    </label>
                  </div>
                  <div
                    style={{
                      borderRadius: 10,
                      border: editingSlot.ftdpEnabled
                        ? "1px solid rgba(52, 211, 153, 0.45)"
                        : "1px solid rgba(139, 114, 214, 0.28)",
                      background: editingSlot.ftdpEnabled ? "rgba(16, 185, 129, 0.08)" : "rgba(14, 7, 40, 0.65)",
                      padding: 12,
                      display: "grid",
                      gap: 8,
                    }}
                  >
                    <label style={{ display: "flex", alignItems: "flex-start", gap: 8, cursor: "pointer" }}>
                      <input
                        type="checkbox"
                        checked={editingSlot.ftdpEnabled}
                        onChange={(e) =>
                          setEditingSlot({ ...editingSlot, ftdpEnabled: e.target.checked })
                        }
                        style={{ marginTop: 2, width: 15, height: 15, accentColor: "#34d399" }}
                      />
                      <span style={{ fontSize: 12.2, color: "#e5dcf5", fontWeight: 700 }}>
                        Opt in to zero-PII FTDP Data Union signals for this slot
                      </span>
                    </label>
                    {editingSlot.ftdpEnabled ? (
                      <label style={{ ...SAAS_LABEL_STYLE, fontSize: 12 }}>
                        Target FTDP Data Union
                        <select
                          value={editingSlot.ftdpUnionId}
                          onChange={(e) =>
                            setEditingSlot({ ...editingSlot, ftdpUnionId: e.target.value })
                          }
                          style={SAAS_INPUT_STYLE}
                        >
                          {FTDP_DATA_UNIONS.map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    ) : null}
                  </div>
                  <div style={{ display: "flex", justifyContent: "flex-end" }}>
                    <SaasButton type="submit" variant="primary" size="md" disabled={savingResize}>
                      {savingResize ? "Saving…" : "Save Changes"}
                    </SaasButton>
                  </div>
                </form>
              ) : null}

              {/* Live Ad Space Table with Mini Dimension Previews + Full CRUD */}
              <SaasCard overflowX>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, flexWrap: "wrap", gap: 8 }}>
                  <div>
                    <h2 style={{ margin: 0, fontSize: 17, color: "#ffffff" }}>
                      {ctx.isAuthenticated ? "My Ad Spaces, Dimensions & Live Controls" : "Live Network Ad Spaces (Guest Preview)"}
                    </h2>
                    <span style={{ fontSize: 12, color: "#b8a8e8" }}>
                      {ctx.isAuthenticated
                        ? "Copy any slot's embed HTML, resize dimensions, adjust floor CPM, pause, or delete"
                        : "Sign in to create and manage your own ad spaces"}
                    </span>
                  </div>
                  <SaasButton variant="primary" size="md" onClick={() => setTab("designer")}>
                    <Plus className="w-3.5 h-3.5" /> New Ad Space
                  </SaasButton>
                </div>

                {loading ? (
                  <div style={{ color: "#d8ccec", padding: 12 }}>Loading your publisher statistics…</div>
                ) : placements.length === 0 ? (
                  <div style={{ color: "#d8ccec", padding: 16, textAlign: "center", fontSize: 13.5 }}>
                    No live network ad spaces reported yet. Try refreshing or create your own ad space.
                  </div>
                ) : (
                  <table style={{ ...SAAS_TABLE_STYLE, minWidth: 820 }}>
                    <caption className="sr-only">Publisher ad spaces, dimensions, floor CPM, impressions, and estimated revenue</caption>
                    <thead>
                      <tr style={SAAS_THEAD_ROW_STYLE}>
                        <th scope="col" style={SAAS_TH_STYLE}>Ad Space</th>
                        <th scope="col" style={SAAS_TH_STYLE}>Dimensions</th>
                        <th scope="col" style={SAAS_TH_STYLE}>Status / Floor</th>
                        <th scope="col" style={SAAS_TH_STYLE}>Impressions</th>
                        <th scope="col" style={SAAS_TH_STYLE}>Clicks / CTR</th>
                        <th scope="col" style={SAAS_TH_STYLE}>Est. Rev</th>
                        <th scope="col" style={SAAS_TH_STYLE}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {placements.map((p) => {
                        const { width: w, height: h } = resolvePlacementDimensions(p);
                        const slotFilmReel = normalizeFilmReelStyle(p.filmReel, "none");
                        const slotReelLabel =
                          slotFilmReel === "horizontal"
                            ? "Horizontal Reel"
                            : slotFilmReel === "vertical"
                              ? "Vertical Reel"
                              : "Clean Frame";
                        const slotCpm = resolveSlotCpm(p);
                        const slotRev =
                          typeof p.estimatedRevenueUsd === "number" && (p.effectiveCpm || p.floorOverride || 0) > 0
                            ? p.estimatedRevenueUsd
                            : (p.impressions / 1000) * slotCpm;
                        const ctrDisplay = `${formatCtrPct(p.clicks, p.impressions)}%`;
                        const snippet = buildEmbedSnippet({
                          publisherId: p.publisherId || "pub_panorama",
                          placementId: p.placementId,
                          apiUrl,
                          width: w,
                          height: h,
                          filmReel: slotFilmReel,
                          ftdpEnabled: p.ftdpEnabled === true,
                          ftdpUnionId: p.ftdpUnionId || "du_topnews_crypto_pulse",
                          ftdpCategory: p.category || "web3",
                        });
                        const emailOwnerKey = ctx.email ? `email:${ctx.email.trim().toLowerCase()}` : "";
                        const isOwned =
                          ctx.isAuthenticated &&
                          Boolean(
                            p.ownerWallet &&
                              (p.ownerWallet === ctx.ownerKey ||
                                p.ownerWallet === ctx.solanaWallet ||
                                (emailOwnerKey && p.ownerWallet === emailOwnerKey))
                          );
                        const isActive = p.lifecycleStatus === "active";
                        return (
                          <tr key={p.placementId} style={SAAS_TR_STYLE}>
                            <td style={SAAS_TD_STYLE}>
                              <div style={{ fontWeight: 700, color: "#ffffff" }}>{p.name}</div>
                              <div style={{ fontSize: 11.5, color: "#b8a8e8" }}>
                                <code>{p.placementId}</code>
                                {p.partnerSiteUrl ? ` · ${p.partnerSiteUrl.replace(/^https?:\/\//, "")}` : ""}
                              </div>
                            </td>
                            <td style={SAAS_TD_STYLE}>
                              <MiniDimensionThumb width={w} height={h} accent="#34d399" />
                              <div style={{ fontSize: 11, color: "#c9bce9", marginTop: 4 }}>{slotReelLabel}</div>
                            </td>
                            <td style={SAAS_TD_STYLE}>
                              <SaasStatusBadge tone={isActive ? "active" : "paused"}>
                                {isActive ? "Active" : "Paused"}
                              </SaasStatusBadge>
                              <div style={{ fontSize: 11.5, color: "#b8a8e8", marginTop: 3 }}>
                                Floor ${Number(p.floorOverride || 0).toFixed(2)} CPM
                              </div>
                            </td>
                            <td style={{ ...SAAS_TD_STYLE, fontWeight: 700, color: "#ffffff" }}>
                              {p.impressions.toLocaleString()}
                              <div style={{ fontSize: 11, color: "#b8a8e8", fontWeight: 400 }}>
                                {p.proofsVerified} PoI verified
                              </div>
                            </td>
                            <td style={{ ...SAAS_TD_STYLE, color: "#e5dcf5" }}>
                              {p.clicks.toLocaleString()} <span style={{ color: "#93c5fd" }}>({ctrDisplay})</span>
                            </td>
                            <td style={{ ...SAAS_TD_STYLE, fontWeight: 700, color: "#6ee7b7" }}>${slotRev.toFixed(2)}</td>
                            <td style={SAAS_TD_STYLE}>
                              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                                <SaasButton onClick={() => void copy(snippet, p.placementId)}>
                                  {isCopied(p.placementId) ? (
                                    <>
                                      <Check className="w-3.5 h-3.5 text-emerald-400" /> Copied
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-3.5 h-3.5" /> Embed
                                    </>
                                  )}
                                </SaasButton>
                                {isOwned ? (
                                  <>
                                    <SaasButton
                                      onClick={() =>
                                        setEditingSlot({
                                          placementId: p.placementId,
                                          name: p.name,
                                          width: w,
                                          height: h,
                                          filmReel: slotFilmReel,
                                          floorOverride: Number(p.floorOverride || 0),
                                          ftdpEnabled: p.ftdpEnabled === true,
                                          ftdpUnionId: p.ftdpUnionId || "du_topnews_crypto_pulse",
                                        })
                                      }
                                      style={{
                                        border: "1px solid #34d399",
                                        background: "rgba(16,185,129,0.12)",
                                        color: "#6ee7b7",
                                      }}
                                    >
                                      <SlidersHorizontal className="w-3 h-3" /> Edit
                                    </SaasButton>
                                    <SaasButton
                                      variant="warning"
                                      disabled={busySlotId === p.placementId}
                                      onClick={() => void handleToggleStatus(p)}
                                    >
                                      {isActive ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                                      {isActive ? "Pause" : "Resume"}
                                    </SaasButton>
                                    <SaasButton
                                      variant="danger"
                                      disabled={busySlotId === p.placementId}
                                      onClick={() => void handleDeleteSpace(p)}
                                      title="Delete ad space"
                                      aria-label={`Delete ${p.name}`}
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </SaasButton>
                                  </>
                                ) : null}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </SaasCard>
            </>
          )}

          {/* Optional Network Benchmarks Panel (OFF by default for signed-in publishers) */}
          {ctx.isAuthenticated && showBenchmarks ? (
            <SaasCard
              dashedAccent="rgba(96, 165, 250, 0.55)"
              style={{ background: "rgba(14, 18, 56, 0.85)", display: "grid", gap: 10 }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                <div>
                  <span style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: "#93c5fd" }}>
                    Optional Live Network Reference (Not Your Account)
                  </span>
                  <h3 style={{ margin: "2px 0 0", fontSize: 16, color: "#ffffff" }}>
                    Panorama Network Benchmarks
                    {networkBenchmarks
                      ? ` · ${(networkBenchmarks.totals?.impressions || 0).toLocaleString()} total impressions · ${(networkBenchmarks.totals?.clicks || 0).toLocaleString()} clicks`
                      : ""}
                  </h3>
                </div>
                <SaasButton variant="ghost" onClick={() => setShowBenchmarks(false)}>
                  Close Benchmarks
                </SaasButton>
              </div>
              {loadingBenchmarks ? (
                <div style={{ fontSize: 13, color: "#d8ccec" }}>Loading live network benchmarks…</div>
              ) : benchmarksError ? (
                <div style={{ fontSize: 13, color: "#fca5a5" }}>{benchmarksError}</div>
              ) : (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
                  {(networkBenchmarks?.placements || []).slice(0, 6).map((b) => (
                    <div key={b.placementId} style={{ borderRadius: 10, background: "rgba(10,5,30,0.7)", border: "1px solid rgba(255,255,255,0.08)", padding: 12 }}>
                      <div style={{ fontWeight: 700, color: "#ffffff", fontSize: 13 }}>{b.name}</div>
                      <div style={{ fontSize: 12, color: "#93c5fd", marginTop: 4 }}>
                        {b.impressions.toLocaleString()} views · {b.clicks.toLocaleString()} clicks · {b.width || 300}×{b.height || 250} px
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </SaasCard>
          ) : null}
        </div>
      ) : tab === "designer" ? (
        /* Custom Ad-Space Dimension Builder Tab */
        <div style={{ ...SAAS_TWO_COL_GRID_STYLE, gap: 16, alignItems: "start" }}>
          <form onSubmit={handleCreateCustomSpace} style={SAAS_FORM_CARD_STYLE}>
            <div>
              <h2 style={{ margin: "0 0 4px 0", fontSize: 18, color: "#ffffff" }}>Create Custom-Dimension Ad Space</h2>
              <p style={{ margin: 0, fontSize: 13, color: "#d8ccec" }}>
                Pick a standard size or enter any custom width (100–1200 px) and height (50–1200 px). Your new ad space
                saves directly to your account and immediately opens for advertiser bids.
              </p>
            </div>

            {/* Preset Chips */}
            <div>
              <span style={{ fontSize: 11.5, fontWeight: 700, color: "#b8a8e8", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                Quick Presets
              </span>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 6 }}>
                {DIMENSION_PRESETS.map((preset) => {
                  const isActive = previewW === preset.w && previewH === preset.h;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setCustomWidth(preset.w);
                        setCustomHeight(preset.h);
                      }}
                      style={{
                        borderRadius: 8,
                        border: isActive ? "1px solid #34d399" : "1px solid #4f3b84",
                        padding: "6px 10px",
                        background: isActive ? "rgba(16,185,129,0.22)" : "rgba(15,6,40,0.75)",
                        color: isActive ? "#a7f3d0" : "#d8ccec",
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      {preset.label} <span style={{ fontWeight: 400, opacity: 0.8 }}>· {preset.tag}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Sliders + Exact Pixel Inputs */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 190px), 1fr))", gap: 12 }}>
              <label style={{ ...SAAS_LABEL_STYLE, gap: 6 }}>
                <span>
                  Width: <strong style={{ color: "#6ee7b7" }}>{previewW} px</strong>
                </span>
                <input
                  type="range"
                  min={100}
                  max={1200}
                  step={10}
                  value={previewW}
                  onChange={(e) => setCustomWidth(Number(e.target.value))}
                />
                <input
                  required
                  type="number"
                  min={100}
                  max={1200}
                  value={customWidth || ""}
                  onChange={(e) => setCustomWidth(e.target.value === "" ? 0 : Number(e.target.value))}
                  onBlur={() => setCustomWidth((w) => clampDimension(w || 300, 100, 1200))}
                  style={SAAS_INPUT_STYLE}
                />
              </label>

              <label style={{ ...SAAS_LABEL_STYLE, gap: 6 }}>
                <span>
                  Height: <strong style={{ color: "#6ee7b7" }}>{previewH} px</strong>
                </span>
                <input
                  type="range"
                  min={50}
                  max={1200}
                  step={10}
                  value={previewH}
                  onChange={(e) => setCustomHeight(Number(e.target.value))}
                />
                <input
                  required
                  type="number"
                  min={50}
                  max={1200}
                  value={customHeight || ""}
                  onChange={(e) => setCustomHeight(e.target.value === "" ? 0 : Number(e.target.value))}
                  onBlur={() => setCustomHeight((h) => clampDimension(h || 250, 50, 1200))}
                  style={SAAS_INPUT_STYLE}
                />
              </label>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 10 }}>
              <label style={SAAS_LABEL_STYLE}>
                Ad Space Name *
                <input
                  required
                  type="text"
                  value={siteName}
                  onChange={(e) => setSiteName(e.target.value)}
                  placeholder="e.g. Article Sidebar Slot"
                  style={SAAS_INPUT_LG_STYLE}
                />
              </label>
              <label style={SAAS_LABEL_STYLE}>
                Website Domain
                <input
                  type="text"
                  value={siteDomain}
                  onChange={(e) => setSiteDomain(e.target.value)}
                  placeholder="yourstore.com"
                  style={SAAS_INPUT_LG_STYLE}
                />
              </label>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 190px), 1fr))", gap: 10 }}>
              <label style={SAAS_LABEL_STYLE}>
                Site Category
                <select value={category} onChange={(e) => setCategory(e.target.value)} style={SAAS_INPUT_LG_STYLE}>
                  <option value="Media & News">Media &amp; News</option>
                  <option value="Ecommerce & Retail">Ecommerce &amp; Retail</option>
                  <option value="Crypto & Web3">Crypto &amp; Web3</option>
                  <option value="Creator & Community">Creator &amp; Community</option>
                  <option value="SaaS & Tech">SaaS &amp; Tech</option>
                </select>
              </label>
              <label style={SAAS_LABEL_STYLE}>
                Minimum Floor Price (CPM $)
                <input
                  type="number"
                  min={0}
                  max={5000}
                  step="0.01"
                  value={floorCpm}
                  onChange={(e) => setFloorCpm(e.target.value)}
                  style={SAAS_INPUT_LG_STYLE}
                />
              </label>
            </div>

            {/* Automatic FTDP Data Union Integration (1-Snippet Complete) */}
            <div
              style={{
                borderRadius: 12,
                border: ftdpEnabled ? "1px solid rgba(52, 211, 153, 0.45)" : "1px solid rgba(139, 114, 214, 0.28)",
                background: ftdpEnabled ? "rgba(16, 185, 129, 0.08)" : "rgba(14, 7, 40, 0.65)",
                padding: 14,
                display: "grid",
                gap: 10,
              }}
            >
              <label style={{ display: "flex", alignItems: "flex-start", gap: 10, cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={ftdpEnabled}
                  onChange={(e) => setFtdpEnabled(e.target.checked)}
                  style={{ marginTop: 3, width: 16, height: 16, accentColor: "#34d399" }}
                />
                <div style={{ display: "grid", gap: 2 }}>
                  <span style={{ fontSize: 13.2, fontWeight: 800, color: "#ffffff" }}>
                    Contribute zero-PII trends to an FTDP Data Union (earn 96.5% of AI &amp; brand queries)
                  </span>
                  <span style={{ fontSize: 12, color: "#cfc3ec", lineHeight: 1.45 }}>
                    Automatic inside this single ad-space snippet — strictly gated on FTDP user consent, sending zero
                    cookies, zero IPs, and zero personal data.
                  </span>
                </div>
              </label>

              {ftdpEnabled ? (
                <label style={SAAS_LABEL_STYLE}>
                  Target FTDP Data Union
                  <select
                    value={ftdpUnionId}
                    onChange={(e) => setFtdpUnionId(e.target.value)}
                    style={SAAS_INPUT_LG_STYLE}
                  >
                    {FTDP_DATA_UNIONS.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.label}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
            </div>

            {/* Display Frame Style Selector: No Film Reel / Horizontal / Vertical */}
            <div>
              <span style={{ fontSize: 11.5, fontWeight: 700, color: "#b8a8e8", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                Display Frame Style
              </span>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 8, marginTop: 6 }}>
                {FILM_REEL_OPTIONS.map((opt) => {
                  const isActive = filmReel === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setFilmReel(opt.value)}
                      style={{
                        textAlign: "left",
                        borderRadius: 10,
                        border: isActive ? "1px solid #34d399" : "1px solid #4f3b84",
                        padding: "9px 11px",
                        background: isActive ? "rgba(16,185,129,0.22)" : "rgba(15,6,40,0.75)",
                        color: isActive ? "#a7f3d0" : "#d8ccec",
                        cursor: "pointer",
                        display: "grid",
                        gap: 2,
                      }}
                    >
                      <span style={{ fontSize: 12.5, fontWeight: 700, color: isActive ? "#ffffff" : "#e9e2fb" }}>
                        {opt.label}
                      </span>
                      <span style={{ fontSize: 11, opacity: 0.85, lineHeight: 1.35 }}>{opt.description}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {createError ? <div style={{ color: "#fca5a5", fontSize: 13 }}>{createError}</div> : null}

            <SaasButton type="submit" variant="primary" size="lg" disabled={creatingSpace}>
              {creatingSpace
                ? "Creating Ad Space…"
                : ctx.isAuthenticated
                  ? `Create ${previewW}×${previewH} Ad Space & Generate Embed →`
                  : "Sign in to Save Ad Space →"}
            </SaasButton>
          </form>

          {/* Live Scaled Visual Blueprint + Generated Embed Box */}
          <div style={{ display: "grid", gap: 14 }}>
            <AdDimensionBlueprint
              width={previewW}
              height={previewH}
              siteLabel={siteDomain || siteName || "yoursite.com"}
              accent="#34d399"
              filmReel={filmReel}
            />

            {createdSnippet ? (
              <div
                style={{
                  border: "1px solid #34d399",
                  borderRadius: 14,
                  background: "rgba(16, 185, 129, 0.12)",
                  padding: 16,
                  display: "grid",
                  gap: 10,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                  <strong style={{ color: "#6ee7b7", fontSize: 13.5, display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <Code2 className="w-4 h-4" /> Live Embed Ready ({createdSnippet.width}×{createdSnippet.height})
                  </strong>
                  <div style={{ display: "flex", gap: 6 }}>
                    <SaasButton variant="primary" onClick={() => void copy(createdSnippet.snippet, "new-slot")}>
                      {isCopied("new-slot") ? "Copied!" : "Copy HTML"}
                    </SaasButton>
                    <SaasButton
                      variant="ghost"
                      onClick={() => setTab("overview")}
                      style={{ border: "1px solid #34d399", color: "#a7f3d0", fontWeight: 700 }}
                    >
                      View in My Spaces →
                    </SaasButton>
                  </div>
                </div>
                <pre
                  style={{
                    margin: 0,
                    padding: 12,
                    borderRadius: 10,
                    background: "#0d0626",
                    color: "#e2d9f7",
                    fontSize: 11.5,
                    overflowX: "auto",
                  }}
                >
                  {createdSnippet.snippet}
                </pre>
              </div>
            ) : null}
          </div>
        </div>
      ) : tab === "settings" ? (
        /* Publisher Profile & Payout Wallet Settings Tab */
        <form onSubmit={handleSaveProfile} style={{ ...SAAS_FORM_CARD_STYLE, padding: 22, maxWidth: 680 }}>
          <div>
            <h2 style={{ margin: "0 0 4px 0", fontSize: 18, color: "#ffffff" }}>Publisher Profile &amp; Solana Payout Wallet</h2>
            <p style={{ margin: 0, fontSize: 13, color: "#d8ccec" }}>
              Save your site details and payout address. New ad spaces you create will automatically use these defaults.
            </p>
          </div>

          <label style={SAAS_LABEL_STYLE}>
            Publication / Store Name
            <input
              type="text"
              value={pubName}
              onChange={(e) => setPubName(e.target.value)}
              placeholder="e.g. Daily Solana Digest"
              style={SAAS_INPUT_LG_STYLE}
            />
          </label>

          <label style={SAAS_LABEL_STYLE}>
            Primary Website URL (https://)
            <input
              type="url"
              value={pubWebsite}
              onChange={(e) => setPubWebsite(e.target.value)}
              placeholder="https://yoursite.com"
              style={SAAS_INPUT_LG_STYLE}
            />
          </label>

          <label style={SAAS_LABEL_STYLE}>
            Solana Payout Wallet Address
            <input
              type="text"
              value={payoutWallet}
              onChange={(e) => setPayoutWallet(e.target.value)}
              placeholder={ctx.solanaWallet || "Your Solana wallet address"}
              style={{ ...SAAS_INPUT_LG_STYLE, fontFamily: "monospace" }}
            />
            <span style={{ fontSize: 11.5, color: "#b8a8e8" }}>
              Defaults to your Privy embedded Solana wallet ({ctx.solanaWallet || "created automatically"}).
            </span>
          </label>

          {profileNotice ? <div style={{ color: "#6ee7b7", fontSize: 13 }}>{profileNotice}</div> : null}
          {profileError ? <div style={{ color: "#fca5a5", fontSize: 13 }}>{profileError}</div> : null}

          <div>
            <SaasButton type="submit" variant="primary" size="lg" disabled={savingProfile} style={{ fontSize: 13.5 }}>
              <Save className="w-4 h-4" />
              {savingProfile ? "Saving…" : "Save Publisher Settings"}
            </SaasButton>
          </div>
        </form>
      ) : null}

      {tab === "bounties" ? (
        <ClickBountiesPanel
          role="publisher"
          ctx={ctx}
          apiUrl={apiUrl}
          ownerHeaders={ownerHeaders}
          accent="#34d399"
        />
      ) : null}

      {tab === "audit" ? (
        <AuditReceiptsPanel
          role="publisher"
          ctx={ctx}
          apiUrl={apiUrl}
          ownerHeaders={ownerHeaders}
          accent="#34d399"
        />
      ) : null}

      {tab === "agents" ? (
        <AgentManagerPanel
          role="publisher"
          ctx={ctx}
          apiUrl={apiUrl}
          accent="#34d399"
          onDataMutated={loadWorkspace}
        />
      ) : null}
    </SaasSidebarLayout>
  );
}

export function PublisherDashboard() {
  return (
    <WorkspaceShell
      role="publisher"
      title="Publisher Revenue & Ad Space Studio"
      subtitle="Track your live earnings, configure custom pixel dimensions, manage active ad spaces, and copy 1-line embed codes."
    >
      {(ctx) => <PublisherWorkspaceBody ctx={ctx} />}
    </WorkspaceShell>
  );
}
