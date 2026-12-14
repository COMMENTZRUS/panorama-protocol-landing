"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  BarChart3,
  Calculator,
  CheckCircle2,
  Clapperboard,
  ExternalLink,
  Gavel,
  Image as ImageIcon,
  MousePointerClick,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Send,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Store,
  Trash2,
  TrendingUp,
  Upload,
} from "lucide-react";
import { WorkspaceShell, WorkspaceUserContext } from "@/components/saas/WorkspaceShell";
import {
  AdDimensionBlueprint,
  AreaTrendChart,
  KpiGlowCard,
  MiniDimensionThumb,
} from "@/components/saas/DashboardCharts";
import { RfvRequestItem, RfvSubmissionItem } from "@/components/saas/CreatorDashboard";
import { resolveSaasApiUrl } from "@/lib/saasRoles";
import { sanitizeExternalUrl } from "@/lib/security";

interface PlacementAnalyticsRow {
  placementId: string;
  name: string;
  publisherId: string | null;
  lifecycleStatus: string;
  partnerSiteUrl: string | null;
  width?: number;
  height?: number;
  floorOverride?: number;
  impressions: number;
  clicks: number;
  ctr: number;
  proofsPending: number;
  proofsVerified: number;
  lastImpressionAt: string | null;
}

interface DailyMetricPoint {
  ts: string;
  impressions: number;
  clicks: number;
}

interface OpenPlacementItem {
  id: string;
  name: string;
  publisherId: string;
  publisherName: string;
  domain: string;
  category: string;
  format: string;
  width?: number;
  height?: number;
  floorOverride: number;
}

interface AdvertiserCampaignItem {
  lineItemId: string;
  campaignId: string;
  creativeId: string;
  title: string;
  campaignName: string;
  status: string;
  bid: number;
  budget: number;
  spend: number;
  placementId: string;
  requestedPlacementId: string;
  placementName: string;
  width: number;
  height: number;
  assetUrl: string;
  clickUrl: string;
  impressions: number;
  clicks: number;
  ctr: number;
  proofsPending: number;
  proofsVerified: number;
  createdAt: string | null;
}

const PRESET_BANNERS = [
  { label: "Panorama Spotlight Card", path: "/demo/adexample.png" },
  { label: "Crypto Display Banner", path: "/demo/crypto-display-ad-demo.png" },
];

function AdvertiserWorkspaceBody({ ctx }: { ctx: WorkspaceUserContext }) {
  const apiUrl = useMemo(() => resolveSaasApiUrl(), []);
  const [tab, setTab] = useState<"ctr" | "spaces" | "rfv">("ctr");

  // User-scoped campaigns (when signed in) + network placements directory
  const [myCampaigns, setMyCampaigns] = useState<AdvertiserCampaignItem[]>([]);
  const [myTotals, setMyTotals] = useState({
    impressions: 0,
    clicks: 0,
    spend: 0,
    budget: 0,
    activeCampaigns: 0,
    totalCampaigns: 0,
    proofsPending: 0,
    proofsVerified: 0,
  });
  const [myDaily, setMyDaily] = useState<DailyMetricPoint[]>([]);

  // Network analytics (for guest preview + optional benchmark toggle + space view counts)
  const [placementsAnalytics, setPlacementsAnalytics] = useState<PlacementAnalyticsRow[]>([]);
  const [networkDaily, setNetworkDaily] = useState<DailyMetricPoint[]>([]);
  const [networkTotals, setNetworkTotals] = useState({ impressions: 0, clicks: 0, proofsPending: 0, proofsVerified: 0 });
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

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const hasOwner = ctx.isAuthenticated && ctx.ownerKey && ctx.ownerKey !== "anon";
      const ownerQuery = hasOwner
        ? `?ownerKey=${encodeURIComponent(ctx.ownerKey)}${
            ctx.solanaWallet ? `&wallet=${encodeURIComponent(ctx.solanaWallet)}` : ""
          }`
        : "";

      const [anRes, plRes, rfvRes, subRes, campRes] = await Promise.all([
        fetch(`${apiUrl}/v1/display/analytics`, { cache: "no-store" }),
        fetch(`${apiUrl}/v1/self-serve/placements`, { cache: "no-store" }),
        fetch(`${apiUrl}/v1/rfv/requests${hasOwner ? `?ownerKey=${encodeURIComponent(ctx.ownerKey)}` : ""}`, {
          cache: "no-store",
        }),
        fetch(`${apiUrl}/v1/rfv/submissions${hasOwner ? `?ownerKey=${encodeURIComponent(ctx.ownerKey)}` : ""}`, {
          cache: "no-store",
        }),
        hasOwner
          ? fetch(`${apiUrl}/v1/advertiser/campaigns${ownerQuery}`, { cache: "no-store" })
          : Promise.resolve(null),
      ]);

      if (anRes.ok) {
        const anJson = await anRes.json();
        setNetworkTotals(anJson?.data?.totals || { impressions: 0, clicks: 0, proofsPending: 0, proofsVerified: 0 });
        setPlacementsAnalytics(Array.isArray(anJson?.data?.placements) ? anJson.data.placements : []);
        const rawSeries = Array.isArray(anJson?.data?.timeseries)
          ? anJson.data.timeseries
          : Array.isArray(anJson?.data?.daily)
            ? anJson.data.daily
            : [];
        setNetworkDaily(rawSeries.slice(-14));
      }
      if (plRes.ok) {
        const plJson = await plRes.json();
        setOpenSpaces(Array.isArray(plJson?.data) ? plJson.data : []);
      }
      if (rfvRes.ok) {
        const rfvJson = await rfvRes.json();
        setMyRfvs(Array.isArray(rfvJson?.data) ? rfvJson.data : []);
      }
      if (subRes.ok) {
        const subJson = await subRes.json();
        setIncomingSubs(Array.isArray(subJson?.data) ? subJson.data : []);
      }
      if (campRes && campRes.ok) {
        const campJson = await campRes.json();
        setMyCampaigns(Array.isArray(campJson?.data?.campaigns) ? campJson.data.campaigns : []);
        setMyTotals(
          campJson?.data?.totals || {
            impressions: 0,
            clicks: 0,
            spend: 0,
            budget: 0,
            activeCampaigns: 0,
            totalCampaigns: 0,
            proofsPending: 0,
            proofsVerified: 0,
          }
        );
        setMyDaily(Array.isArray(campJson?.data?.timeseries) ? campJson.data.timeseries.slice(-14) : []);
      } else if (!hasOwner) {
        setMyCampaigns([]);
        setMyDaily([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load advertiser data");
    } finally {
      setLoading(false);
    }
  }, [apiUrl, ctx.isAuthenticated, ctx.ownerKey, ctx.solanaWallet]);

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
      const w = Number(a.width || (a.placementId.includes("leaderboard") ? 728 : 300));
      const h = Number(a.height || (a.placementId.includes("leaderboard") ? 90 : 250));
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
      activeDaily.map((d) => {
        const ctrPct = d.impressions > 0 ? ((d.clicks / d.impressions) * 100).toFixed(2) : "0.00";
        return {
          label: String(d.ts || "").slice(5, 10),
          primary: Number(d.impressions || 0),
          secondary: Number(d.clicks || 0),
          subLabel: `${ctrPct}% CTR`,
        };
      }),
    [activeDaily]
  );

  const avgCtr = activeTotals.impressions > 0 ? ((activeTotals.clicks / activeTotals.impressions) * 100).toFixed(2) : "0.00";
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
    setLaunchingBid(true);
    setBidError(null);
    setActionNotice(null);
    try {
      const res = await fetch(`${apiUrl}/v1/advertiser/campaigns`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ownerKey: ctx.ownerKey,
          title: bidHeadline.trim(),
          clickUrl: bidUrl.trim(),
          bid: Number(bidCpm),
          budget: Number(bidBudget),
          width: bidWidth,
          height: bidHeight,
          placementId: bidTarget.id,
          ...(uploadedBanner
            ? { mimeType: uploadedBanner.mimeType, dataBase64: uploadedBanner.dataBase64 }
            : { presetAssetPath }),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || `Failed to launch campaign (${res.status})`);
      setActionNotice(
        `Campaign "${json?.data?.title}" is now LIVE at $${Number(bidCpm).toFixed(2)} CPM (${bidWidth}×${bidHeight} px) on ${bidTarget.name}!`
      );
      setBidHeadline("");
      setBidUrl("");
      setUploadedBanner(null);
      setBidTarget(null);
      await loadData();
      setTab("ctr");
    } catch (err) {
      setBidError(err instanceof Error ? err.message : "Could not launch campaign");
    } finally {
      setLaunchingBid(false);
    }
  };

  const handleToggleCampaign = async (c: AdvertiserCampaignItem) => {
    const nextStatus = c.status === "active" ? "paused" : "active";
    setBusyId(c.lineItemId);
    setActionNotice(null);
    try {
      const res = await fetch(`${apiUrl}/v1/advertiser/campaigns/${encodeURIComponent(c.lineItemId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ownerKey: ctx.ownerKey, status: nextStatus }),
      });
      if (res.ok) {
        setActionNotice(`Campaign "${c.title}" is now ${nextStatus}.`);
        await loadData();
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveCampaignEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCampaign) return;
    setSavingEdit(true);
    try {
      const res = await fetch(
        `${apiUrl}/v1/advertiser/campaigns/${encodeURIComponent(editingCampaign.lineItemId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ownerKey: ctx.ownerKey,
            title: editingCampaign.title.trim(),
            bid: editingCampaign.bid,
            budget: editingCampaign.budget,
          }),
        }
      );
      if (res.ok) {
        setEditingCampaign(null);
        setActionNotice("Updated campaign bid & budget.");
        await loadData();
      }
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteCampaign = async (c: AdvertiserCampaignItem) => {
    if (typeof window !== "undefined" && !window.confirm(`Delete campaign "${c.title}"?`)) return;
    setBusyId(c.lineItemId);
    try {
      const res = await fetch(
        `${apiUrl}/v1/advertiser/campaigns/${encodeURIComponent(c.lineItemId)}?ownerKey=${encodeURIComponent(ctx.ownerKey)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        setActionNotice(`Deleted campaign "${c.title}".`);
        await loadData();
      }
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
    setPostingRfv(true);
    setRfvError(null);
    setRfvMessage(null);
    try {
      const res = await fetch(`${apiUrl}/v1/rfv/requests`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brandName: brandName.trim(),
          title: rfvTitle.trim(),
          category: rfvCategory,
          format: rfvFormat,
          bountyUsd: Number(rfvBounty),
          revShareBps: Math.round(Number(rfvRevShare || 0) * 100),
          brief: rfvBrief.trim(),
          deliverables: rfvDeliverables,
          referenceUrl: rfvRefUrl.trim() || undefined,
          ownerKey: ctx.ownerKey,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || `Failed to publish RFV (${res.status})`);
      setRfvMessage(`Published "${json?.data?.title}"! UGC creators can now pitch and submit videos on the Creator RFV Board.`);
      setRfvTitle("");
      setRfvBrief("");
      setRfvRefUrl("");
      await loadData();
    } catch (err) {
      setRfvError(err instanceof Error ? err.message : "Could not publish RFV");
    } finally {
      setPostingRfv(false);
    }
  };

  const handleToggleRfvStatus = async (rfv: RfvRequestItem) => {
    const nextStatus = rfv.status === "open" ? "paused" : "open";
    setBusyId(rfv.id);
    try {
      const res = await fetch(`${apiUrl}/v1/rfv/requests/${encodeURIComponent(rfv.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ownerKey: ctx.ownerKey, status: nextStatus }),
      });
      if (res.ok) await loadData();
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteRfv = async (rfv: RfvRequestItem) => {
    if (typeof window !== "undefined" && !window.confirm(`Delete RFV "${rfv.title}"?`)) return;
    setBusyId(rfv.id);
    try {
      const res = await fetch(
        `${apiUrl}/v1/rfv/requests/${encodeURIComponent(rfv.id)}?ownerKey=${encodeURIComponent(ctx.ownerKey)}`,
        { method: "DELETE" }
      );
      if (res.ok) await loadData();
    } finally {
      setBusyId(null);
    }
  };

  const handleReviewSubmission = async (subId: string, nextStatus: "approved" | "revision_requested") => {
    try {
      const res = await fetch(`${apiUrl}/v1/rfv/submissions/${encodeURIComponent(subId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus, ownerKey: ctx.ownerKey }),
      });
      if (res.ok) await loadData();
    } catch {
      // ignore transient error
    }
  };

  const isEmptyNewAdvertiser = ctx.isAuthenticated && !loading && myCampaigns.length === 0;

  return (
    <div style={{ display: "grid", gap: 20 }}>
      {/* KPI Glow Strip — strictly scoped to user's campaigns when logged in */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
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

      {/* Navigation Tabs */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {[
            {
              id: "ctr",
              label: ctx.isAuthenticated
                ? `My Campaigns & CTR (${myCampaigns.length})`
                : "Click-Through Data & Reach",
            },
            { id: "spaces", label: `Bid on Available Space (${allBiddableSpaces.length})` },
            { id: "rfv", label: `Request UGC Videos / RFV (${myRfvs.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as "ctr" | "spaces" | "rfv")}
              style={{
                borderRadius: 10,
                border: tab === t.id ? "1px solid #60a5fa" : "1px solid #4f3b84",
                padding: "9px 15px",
                background: tab === t.id ? "rgba(59, 130, 246, 0.24)" : "rgba(31,14,78,0.7)",
                color: "#ffffff",
                fontWeight: 700,
                cursor: "pointer",
                fontSize: 13.5,
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          {ctx.isAuthenticated ? (
            <button
              type="button"
              onClick={() => setShowBenchmarks((v) => !v)}
              style={{
                borderRadius: 9,
                border: showBenchmarks ? "1px solid #60a5fa" : "1px solid #5e499c",
                padding: "8px 12px",
                background: showBenchmarks ? "rgba(59,130,246,0.18)" : "transparent",
                color: showBenchmarks ? "#bfdbfe" : "#d8ccec",
                cursor: "pointer",
                fontSize: 12.5,
                fontWeight: 600,
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
              }}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              {showBenchmarks ? "Hide Network Benchmarks" : "Network Benchmarks"}
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => {
              openBidDrawer({
                id: "*",
                name: "All Open Self-Serve Publisher Slots (Network-Wide)",
                floor: 1.5,
                width: 300,
                height: 250,
              });
              setTab("spaces");
            }}
            style={{
              borderRadius: 9,
              border: "none",
              padding: "9px 14px",
              background: "#f4ecd8",
              color: "#1b0d42",
              fontSize: 13,
              fontWeight: 800,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
            }}
          >
            <Plus className="w-4 h-4" /> Launch New Ad Campaign
          </button>
          <button
            type="button"
            onClick={() => void loadData()}
            style={{
              borderRadius: 9,
              border: "1px solid #5e499c",
              padding: "8px 11px",
              background: "transparent",
              color: "#d8ccec",
              cursor: "pointer",
              fontSize: 12.5,
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
            }}
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>
      </div>

      {actionNotice ? (
        <div style={{ borderRadius: 10, border: "1px solid #34d399", background: "rgba(16,185,129,0.16)", padding: "11px 14px", color: "#a7f3d0", fontSize: 13.5 }}>
          {actionNotice}
        </div>
      ) : null}
      {error ? (
        <div style={{ borderRadius: 10, border: "1px solid #f87171", background: "rgba(239,68,68,0.14)", padding: "11px 14px", color: "#fecaca", fontSize: 13.5 }}>
          {error}
        </div>
      ) : null}

      {tab === "ctr" ? (
        <div style={{ display: "grid", gap: 18 }}>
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
                <button
                  type="button"
                  onClick={() => {
                    openBidDrawer({
                      id: "*",
                      name: "All Open Self-Serve Publisher Slots (Network-Wide)",
                      floor: 1.5,
                      width: 300,
                      height: 250,
                    });
                    setTab("spaces");
                  }}
                  style={{
                    borderRadius: 10,
                    border: "none",
                    padding: "11px 18px",
                    background: "#60a5fa",
                    color: "#0b1936",
                    fontWeight: 800,
                    fontSize: 14,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <Sparkles className="w-4 h-4" /> Launch My First Ad Campaign →
                </button>
                <button
                  type="button"
                  onClick={() => setTab("rfv")}
                  style={{
                    borderRadius: 10,
                    border: "1px solid #f472b6",
                    padding: "11px 16px",
                    background: "rgba(236,72,153,0.14)",
                    color: "#fbcfe8",
                    fontWeight: 700,
                    fontSize: 13.5,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <Clapperboard className="w-4 h-4" /> Post a Brand Video Request (RFV)
                </button>
              </div>
            </div>
          ) : null}

          {/* Visual Analytics Row: Impressions/Clicks Chart + Interactive Reach Forecaster */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 14 }}>
            <div
              style={{
                border: "1px solid rgba(139, 114, 214, 0.35)",
                borderRadius: 16,
                background: "rgba(25, 12, 66, 0.92)",
                padding: 18,
                display: "grid",
                gap: 10,
              }}
            >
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
            </div>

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
                <label style={{ display: "grid", gap: 4 }}>
                  <span style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>Campaign Budget</span>
                    <strong style={{ color: "#93c5fd" }}>${simBudget.toLocaleString()}</strong>
                  </span>
                  <input type="range" min={25} max={5000} step={25} value={simBudget} onChange={(e) => setSimBudget(Number(e.target.value))} />
                </label>

                <label style={{ display: "grid", gap: 4 }}>
                  <span style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>Max Bid (CPM)</span>
                    <strong style={{ color: "#93c5fd" }}>${simCpm.toFixed(2)}</strong>
                  </span>
                  <input type="range" min={1} max={25} step={0.5} value={simCpm} onChange={(e) => setSimCpm(Number(e.target.value))} />
                </label>

                <label style={{ display: "grid", gap: 4 }}>
                  <span style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>Target CTR</span>
                    <strong style={{ color: "#6ee7b7" }}>{simCtr.toFixed(1)}%</strong>
                  </span>
                  <input type="range" min={0.2} max={6} step={0.2} value={simCtr} onChange={(e) => setSimCtr(Number(e.target.value))} />
                </label>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(3, 1fr)",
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
            <form
              onSubmit={handleSaveCampaignEdit}
              style={{
                border: "2px solid #60a5fa",
                borderRadius: 14,
                background: "rgba(18, 10, 52, 0.96)",
                padding: 18,
                display: "grid",
                gap: 12,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong style={{ color: "#93c5fd", fontSize: 14 }}>Edit Campaign: {editingCampaign.title}</strong>
                <button
                  type="button"
                  onClick={() => setEditingCampaign(null)}
                  style={{ border: "1px solid #5e499c", borderRadius: 7, padding: "4px 10px", background: "transparent", color: "#d8ccec", cursor: "pointer", fontSize: 12 }}
                >
                  Cancel
                </button>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10 }}>
                <label style={{ display: "grid", gap: 4, fontSize: 12, color: "#e5dcf5" }}>
                  Ad Headline
                  <input
                    required
                    type="text"
                    value={editingCampaign.title}
                    onChange={(e) => setEditingCampaign({ ...editingCampaign, title: e.target.value })}
                    style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }}
                  />
                </label>
                <label style={{ display: "grid", gap: 4, fontSize: 12, color: "#e5dcf5" }}>
                  CPM Bid ($)
                  <input
                    required
                    type="number"
                    min={0.1}
                    max={10000}
                    step="0.25"
                    value={editingCampaign.bid}
                    onChange={(e) => setEditingCampaign({ ...editingCampaign, bid: Number(e.target.value) })}
                    style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }}
                  />
                </label>
                <label style={{ display: "grid", gap: 4, fontSize: 12, color: "#e5dcf5" }}>
                  Total Budget ($)
                  <input
                    required
                    type="number"
                    min={1}
                    max={1000000}
                    value={editingCampaign.budget}
                    onChange={(e) => setEditingCampaign({ ...editingCampaign, budget: Number(e.target.value) })}
                    style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }}
                  />
                </label>
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <button
                  type="submit"
                  disabled={savingEdit}
                  style={{ borderRadius: 8, border: "none", padding: "8px 16px", background: "#60a5fa", color: "#0b1936", fontWeight: 800, cursor: "pointer" }}
                >
                  {savingEdit ? "Saving…" : "Save Campaign"}
                </button>
              </div>
            </form>
          ) : null}

          {/* Signed-in Advertiser's Own Live Campaigns Table OR Guest Network Preview Table */}
          {ctx.isAuthenticated ? (
            myCampaigns.length > 0 ? (
              <div
                style={{
                  border: "1px solid rgba(139, 114, 214, 0.35)",
                  borderRadius: 16,
                  background: "rgba(25, 12, 66, 0.92)",
                  padding: 18,
                  overflowX: "auto",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, flexWrap: "wrap", gap: 8 }}>
                  <div>
                    <h2 style={{ margin: 0, fontSize: 17, color: "#ffffff" }}>My Active Campaigns &amp; Click-Through Performance</h2>
                    <span style={{ fontSize: 12, color: "#b8a8e8" }}>
                      Manage bids, pause/resume delivery, or delete campaigns in real time
                    </span>
                  </div>
                </div>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, minWidth: 820 }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid #4f3b84", color: "#b8a8e8", textAlign: "left" }}>
                      <th style={{ padding: "8px 10px" }}>Campaign / Target</th>
                      <th style={{ padding: "8px 10px" }}>Size</th>
                      <th style={{ padding: "8px 10px" }}>Status / Bid</th>
                      <th style={{ padding: "8px 10px" }}>Impressions</th>
                      <th style={{ padding: "8px 10px" }}>Clicks / CTR</th>
                      <th style={{ padding: "8px 10px" }}>Budget</th>
                      <th style={{ padding: "8px 10px" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {myCampaigns.map((c) => {
                      const ctrPct = c.impressions > 0 ? ((c.clicks / c.impressions) * 100).toFixed(2) : "0.00";
                      const isActive = c.status === "active";
                      const safeClick = sanitizeExternalUrl(c.clickUrl);
                      return (
                        <tr key={c.lineItemId} style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
                          <td style={{ padding: "10px" }}>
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
                          <td style={{ padding: "10px" }}>
                            <MiniDimensionThumb width={c.width} height={c.height} accent="#60a5fa" />
                          </td>
                          <td style={{ padding: "10px" }}>
                            <span
                              style={{
                                display: "inline-block",
                                fontSize: 11,
                                fontWeight: 700,
                                padding: "2px 8px",
                                borderRadius: 999,
                                background: isActive ? "rgba(16,185,129,0.18)" : "rgba(245,158,11,0.18)",
                                color: isActive ? "#6ee7b7" : "#fcd34d",
                              }}
                            >
                              {isActive ? "Active" : "Paused"}
                            </span>
                            <div style={{ fontSize: 11.5, color: "#93c5fd", marginTop: 3 }}>
                              ${c.bid.toFixed(2)} CPM
                            </div>
                          </td>
                          <td style={{ padding: "10px", fontWeight: 700, color: "#ffffff" }}>{c.impressions.toLocaleString()}</td>
                          <td style={{ padding: "10px", color: "#93c5fd", fontWeight: 700 }}>
                            {c.clicks.toLocaleString()} ({ctrPct}%)
                          </td>
                          <td style={{ padding: "10px", color: "#e5dcf5" }}>
                            ${c.spend.toFixed(2)} / ${c.budget.toLocaleString()}
                          </td>
                          <td style={{ padding: "10px" }}>
                            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                              <button
                                type="button"
                                onClick={() =>
                                  setEditingCampaign({
                                    lineItemId: c.lineItemId,
                                    title: c.title,
                                    bid: c.bid,
                                    budget: c.budget,
                                  })
                                }
                                style={{
                                  borderRadius: 7,
                                  border: "1px solid #60a5fa",
                                  padding: "5px 9px",
                                  background: "rgba(59,130,246,0.14)",
                                  color: "#bfdbfe",
                                  fontSize: 12,
                                  cursor: "pointer",
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: 4,
                                }}
                              >
                                <SlidersHorizontal className="w-3 h-3" /> Edit
                              </button>
                              <button
                                type="button"
                                disabled={busyId === c.lineItemId}
                                onClick={() => void handleToggleCampaign(c)}
                                style={{
                                  borderRadius: 7,
                                  border: "1px solid #fbbf24",
                                  padding: "5px 9px",
                                  background: "rgba(245,158,11,0.12)",
                                  color: "#fcd34d",
                                  fontSize: 12,
                                  cursor: "pointer",
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: 4,
                                }}
                              >
                                {isActive ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                                {isActive ? "Pause" : "Resume"}
                              </button>
                              <button
                                type="button"
                                disabled={busyId === c.lineItemId}
                                onClick={() => void handleDeleteCampaign(c)}
                                title="Delete campaign"
                                style={{
                                  borderRadius: 7,
                                  border: "1px solid rgba(248,113,113,0.5)",
                                  padding: "5px 8px",
                                  background: "rgba(239,68,68,0.12)",
                                  color: "#fca5a5",
                                  fontSize: 12,
                                  cursor: "pointer",
                                  display: "inline-flex",
                                  alignItems: "center",
                                }}
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : null
          ) : null}

          {/* Network Benchmarks Table (Always shown for guests; opt-in toggle for signed-in advertisers) */}
          {!ctx.isAuthenticated || showBenchmarks ? (
            <div
              style={{
                border: ctx.isAuthenticated ? "1px dashed rgba(96, 165, 250, 0.55)" : "1px solid rgba(139, 114, 214, 0.35)",
                borderRadius: 16,
                background: "rgba(25, 12, 66, 0.92)",
                padding: 18,
                overflowX: "auto",
              }}
            >
              <h2 style={{ margin: "0 0 12px 0", fontSize: 17, color: "#ffffff" }}>
                {ctx.isAuthenticated
                  ? "Panorama Network Placement Benchmarks (Not Your Account)"
                  : "Live Network Click-Through Performance (Guest Preview)"}
              </h2>
              {loading ? (
                <div style={{ color: "#d8ccec", padding: 12 }}>Loading live click-through analytics…</div>
              ) : (
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, minWidth: 740 }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid #4f3b84", color: "#b8a8e8", textAlign: "left" }}>
                      <th style={{ padding: "8px 10px" }}>Placement / Site</th>
                      <th style={{ padding: "8px 10px" }}>Ad Size</th>
                      <th style={{ padding: "8px 10px" }}>Impressions</th>
                      <th style={{ padding: "8px 10px" }}>Clicks</th>
                      <th style={{ padding: "8px 10px" }}>Click-Through Rate</th>
                      <th style={{ padding: "8px 10px" }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {placementsAnalytics.map((row) => {
                      const w = Number(row.width || (row.placementId.includes("leaderboard") ? 728 : 300));
                      const h = Number(row.height || (row.placementId.includes("leaderboard") ? 90 : 250));
                      const ctrNum = row.impressions > 0 ? (row.clicks / row.impressions) * 100 : 0;
                      return (
                        <tr key={row.placementId} style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
                          <td style={{ padding: "10px" }}>
                            <div style={{ fontWeight: 700, color: "#ffffff" }}>{row.name}</div>
                            <div style={{ fontSize: 11.5, color: "#b8a8e8" }}>
                              {row.partnerSiteUrl ? row.partnerSiteUrl.replace(/^https?:\/\//, "") : row.placementId}
                            </div>
                          </td>
                          <td style={{ padding: "10px" }}>
                            <MiniDimensionThumb width={w} height={h} accent="#60a5fa" />
                          </td>
                          <td style={{ padding: "10px", fontWeight: 700, color: "#ffffff" }}>{row.impressions.toLocaleString()}</td>
                          <td style={{ padding: "10px", fontWeight: 700, color: "#93c5fd" }}>{row.clicks.toLocaleString()}</td>
                          <td style={{ padding: "10px", minWidth: 150 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                              <div style={{ flex: 1, height: 8, borderRadius: 999, background: "rgba(255,255,255,0.1)", overflow: "hidden" }}>
                                <div style={{ width: `${Math.min(100, Math.max(ctrNum * 10, row.clicks > 0 ? 8 : 0))}%`, height: "100%", background: "#60a5fa" }} />
                              </div>
                              <span style={{ fontSize: 12.5, fontWeight: 700, color: "#93c5fd", width: 48 }}>{ctrNum.toFixed(2)}%</span>
                            </div>
                          </td>
                          <td style={{ padding: "10px" }}>
                            <button
                              type="button"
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
                                borderRadius: 7,
                                border: "1px solid #60a5fa",
                                padding: "5px 10px",
                                background: "rgba(59, 130, 246, 0.16)",
                                color: "#bfdbfe",
                                fontSize: 12,
                                fontWeight: 700,
                                cursor: "pointer",
                              }}
                            >
                              Bid &amp; Launch →
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          ) : null}
        </div>
      ) : tab === "spaces" ? (
        <div style={{ display: "grid", gap: 16 }}>
          {/* Size Filter Pills */}
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 12, color: "#b8a8e8", fontWeight: 600 }}>Filter by Ad Size:</span>
            {[
              { id: "all", label: `All Spaces (${allBiddableSpaces.length})` },
              { id: "300x250", label: "300×250 Cards" },
              { id: "wide", label: "Wide Banners (600px+)" },
              { id: "custom", label: "Custom Publisher Sizes" },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setSizeFilter(f.id as "all" | "300x250" | "wide" | "custom")}
                style={{
                  borderRadius: 999,
                  border: sizeFilter === f.id ? "1px solid #60a5fa" : "1px solid #4f3b84",
                  padding: "6px 12px",
                  background: sizeFilter === f.id ? "rgba(59,130,246,0.22)" : "rgba(24,11,60,0.8)",
                  color: sizeFilter === f.id ? "#bfdbfe" : "#d8ccec",
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                {f.label}
              </button>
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
                gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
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
                  <button
                    type="button"
                    onClick={() => {
                      setBidTarget(null);
                      setBidError(null);
                    }}
                    style={{ borderRadius: 8, border: "1px solid #6d58a8", padding: "5px 10px", background: "transparent", color: "#d8ccec", cursor: "pointer", fontSize: 12 }}
                  >
                    Close
                  </button>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <label style={{ display: "grid", gap: 4, fontSize: 12.5, color: "#e8dff7" }}>
                    Your Bid (CPM $)
                    <input required type="number" step="0.25" min="0.1" value={bidCpm} onChange={(e) => setBidCpm(e.target.value)} style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }} />
                  </label>
                  <label style={{ display: "grid", gap: 4, fontSize: 12.5, color: "#e8dff7" }}>
                    Campaign Budget ($)
                    <input required type="number" min="1" value={bidBudget} onChange={(e) => setBidBudget(e.target.value)} style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }} />
                  </label>
                  <label style={{ display: "grid", gap: 4, fontSize: 12.5, color: "#e8dff7" }}>
                    Creative Width (px)
                    <input type="number" min={100} max={1200} value={bidWidth} onChange={(e) => setBidWidth(Math.min(1200, Math.max(100, Number(e.target.value) || 100)))} style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }} />
                  </label>
                  <label style={{ display: "grid", gap: 4, fontSize: 12.5, color: "#e8dff7" }}>
                    Creative Height (px)
                    <input type="number" min={50} max={1200} value={bidHeight} onChange={(e) => setBidHeight(Math.min(1200, Math.max(50, Number(e.target.value) || 50)))} style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }} />
                  </label>
                </div>

                <label style={{ display: "grid", gap: 4, fontSize: 12.5, color: "#e8dff7" }}>
                  Ad Headline *
                  <input required type="text" value={bidHeadline} onChange={(e) => setBidHeadline(e.target.value)} placeholder="e.g. Summer Launch — 20% Off" style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }} />
                </label>

                <label style={{ display: "grid", gap: 4, fontSize: 12.5, color: "#e8dff7" }}>
                  Destination Link (https://) *
                  <input required type="url" value={bidUrl} onChange={(e) => setBidUrl(e.target.value)} placeholder="https://yourstore.com" style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }} />
                </label>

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

                <button
                  type="submit"
                  disabled={launchingBid}
                  style={{
                    borderRadius: 9,
                    border: "none",
                    padding: "11px 16px",
                    background: "#60a5fa",
                    color: "#0b1936",
                    fontWeight: 800,
                    fontSize: 14,
                    cursor: launchingBid ? "not-allowed" : "pointer",
                  }}
                >
                  {launchingBid
                    ? "Launching Live Campaign…"
                    : ctx.isAuthenticated
                      ? `Launch Live Ad ($${bidCpm} CPM · $${bidBudget} Budget) →`
                      : "Sign in with Privy to Launch Campaign →"}
                </button>
              </form>

              <div style={{ display: "grid", gap: 12 }}>
                <AdDimensionBlueprint
                  width={bidWidth}
                  height={bidHeight}
                  siteLabel={bidHeadline || bidTarget.name}
                  accent="#60a5fa"
                />
                {uploadedBanner?.previewUrl ? (
                  <div style={{ borderRadius: 12, border: "1px solid rgba(96,165,250,0.4)", background: "rgba(10,5,30,0.8)", padding: 10, textAlign: "center" }}>
                    <div style={{ fontSize: 11.5, color: "#93c5fd", marginBottom: 6 }}>Uploaded Creative Preview</div>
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
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))", gap: 14 }}>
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
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        padding: "2px 8px",
                        borderRadius: 999,
                        background: space.instant ? "rgba(16,185,129,0.18)" : "rgba(59,130,246,0.18)",
                        color: space.instant ? "#6ee7b7" : "#93c5fd",
                      }}
                    >
                      {space.instant ? "Instant Self-Serve" : "Partner Publisher"}
                    </span>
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

                <button
                  type="button"
                  onClick={() =>
                    openBidDrawer({
                      id: space.id,
                      name: space.name,
                      floor: space.floorCpm,
                      width: space.width,
                      height: space.height,
                    })
                  }
                  style={{
                    borderRadius: 9,
                    border: "none",
                    padding: "9px 13px",
                    background: "#60a5fa",
                    color: "#0b1936",
                    fontWeight: 800,
                    fontSize: 13,
                    cursor: "pointer",
                  }}
                >
                  Bid &amp; Launch on Space →
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* Request UGC Videos (RFV) Tab — strictly scoped to logged-in advertiser's own RFVs */
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 16, alignItems: "start" }}>
          <form
            onSubmit={handlePostRfv}
            style={{
              border: "1px solid rgba(139, 114, 214, 0.35)",
              borderRadius: 16,
              background: "rgba(25, 12, 66, 0.94)",
              padding: 18,
              display: "grid",
              gap: 11,
            }}
          >
            <div>
              <h2 style={{ margin: "0 0 4px 0", fontSize: 18, color: "#ffffff" }}>Post a Request for Video (RFV)</h2>
              <p style={{ margin: 0, fontSize: 13, color: "#d8ccec" }}>
                Publish a paid brief directly to the UGC Creator RFV Board and approve creator submissions here.
              </p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <label style={{ display: "grid", gap: 4, fontSize: 12.5, color: "#e8dff7" }}>
                Brand Name *
                <input required type="text" value={brandName} onChange={(e) => setBrandName(e.target.value)} placeholder="e.g. Luma Botanics" style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }} />
              </label>
              <label style={{ display: "grid", gap: 4, fontSize: 12.5, color: "#e8dff7" }}>
                Category
                <select value={rfvCategory} onChange={(e) => setRfvCategory(e.target.value)} style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }}>
                  <option value="Ecommerce & Brand">Ecommerce &amp; Brand</option>
                  <option value="Beauty & Ecommerce">Beauty &amp; Ecommerce</option>
                  <option value="Fintech & Crypto">Fintech &amp; Crypto</option>
                  <option value="Food & Beverage">Food &amp; Beverage</option>
                  <option value="Media & News">Media &amp; News</option>
                </select>
              </label>
            </div>

            <label style={{ display: "grid", gap: 4, fontSize: 12.5, color: "#e8dff7" }}>
              Video Request Title *
              <input required type="text" value={rfvTitle} onChange={(e) => setRfvTitle(e.target.value)} placeholder="e.g. 45-Second Unboxing + Honest First Impression" style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }} />
            </label>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
              <label style={{ display: "grid", gap: 4, fontSize: 12.5, color: "#e8dff7" }}>
                Upfront Bounty ($) *
                <input required type="number" min="10" max="100000" value={rfvBounty} onChange={(e) => setRfvBounty(e.target.value)} style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }} />
              </label>
              <label style={{ display: "grid", gap: 4, fontSize: 12.5, color: "#e8dff7" }}>
                Creator Rev-Share (%)
                <input type="number" min="0" max="50" step="0.5" value={rfvRevShare} onChange={(e) => setRfvRevShare(e.target.value)} style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }} />
              </label>
              <label style={{ display: "grid", gap: 4, fontSize: 12.5, color: "#e8dff7" }}>
                Format
                <select value={rfvFormat} onChange={(e) => setRfvFormat(e.target.value)} style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }}>
                  <option value="9:16 Vertical (Reels / TikTok / Shorts)">9:16 Vertical</option>
                  <option value="16:9 Landscape (YouTube / Pre-Roll)">16:9 Landscape</option>
                  <option value="1:1 Square (Feed Card)">1:1 Square</option>
                </select>
              </label>
            </div>

            <label style={{ display: "grid", gap: 4, fontSize: 12.5, color: "#e8dff7" }}>
              Creative Brief *
              <textarea required rows={3} value={rfvBrief} onChange={(e) => setRfvBrief(e.target.value)} placeholder="Describe the hook, key product benefit, and call-to-action…" style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }} />
            </label>

            <label style={{ display: "grid", gap: 4, fontSize: 12.5, color: "#e8dff7" }}>
              Deliverables (one per line)
              <textarea rows={2} value={rfvDeliverables} onChange={(e) => setRfvDeliverables(e.target.value)} style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }} />
            </label>

            <label style={{ display: "grid", gap: 4, fontSize: 12.5, color: "#e8dff7" }}>
              Product / Brief Link (optional https://)
              <input type="url" value={rfvRefUrl} onChange={(e) => setRfvRefUrl(e.target.value)} placeholder="https://yourstore.com/product" style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }} />
            </label>

            {rfvMessage ? <div style={{ color: "#6ee7b7", fontSize: 13 }}>{rfvMessage}</div> : null}
            {rfvError ? <div style={{ color: "#fca5a5", fontSize: 13 }}>{rfvError}</div> : null}

            <button
              type="submit"
              disabled={postingRfv}
              style={{
                borderRadius: 9,
                border: "none",
                padding: "10px 16px",
                background: "#f472b6",
                color: "#160830",
                fontWeight: 800,
                fontSize: 14,
                cursor: postingRfv ? "not-allowed" : "pointer",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
              }}
            >
              <Send className="w-4 h-4" />
              {postingRfv ? "Publishing…" : ctx.isAuthenticated ? "Publish RFV to Creator Board" : "Sign in to Publish RFV"}
            </button>
          </form>

          {/* Right column: My Published RFVs + Incoming Creator Submissions */}
          <div style={{ display: "grid", gap: 14 }}>
            <div
              style={{
                border: "1px solid rgba(139, 114, 214, 0.35)",
                borderRadius: 16,
                background: "rgba(25, 12, 66, 0.94)",
                padding: 18,
                display: "grid",
                gap: 10,
              }}
            >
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
                    const isOwned = ctx.isAuthenticated && rfv.ownerKey === ctx.ownerKey;
                    return (
                      <div
                        key={rfv.id}
                        style={{
                          border: "1px solid rgba(255,255,255,0.1)",
                          borderRadius: 12,
                          padding: 12,
                          background: "rgba(12, 5, 34, 0.72)",
                          display: "grid",
                          gap: 6,
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                          <strong style={{ color: "#ffffff", fontSize: 14 }}>{rfv.title}</strong>
                          <span style={{ fontSize: 12, fontWeight: 700, color: "#6ee7b7" }}>${rfv.bountyUsd}</span>
                        </div>
                        <div style={{ fontSize: 12, color: "#b8a8e8", display: "flex", flexWrap: "wrap", gap: 10 }}>
                          <span>{rfv.brandName}</span>
                          <span>Status: <strong style={{ color: rfv.status === "open" ? "#6ee7b7" : "#fcd34d" }}>{rfv.status}</strong></span>
                          <span>{rfv.submissionCount} creator pitches</span>
                        </div>
                        {isOwned ? (
                          <div style={{ display: "flex", gap: 6, marginTop: 2 }}>
                            <button
                              type="button"
                              disabled={busyId === rfv.id}
                              onClick={() => void handleToggleRfvStatus(rfv)}
                              style={{ borderRadius: 7, border: "1px solid #fbbf24", padding: "4px 9px", background: "rgba(245,158,11,0.14)", color: "#fcd34d", fontSize: 11.5, fontWeight: 700, cursor: "pointer" }}
                            >
                              {rfv.status === "open" ? "Pause Brief" : "Reopen Brief"}
                            </button>
                            <button
                              type="button"
                              disabled={busyId === rfv.id}
                              onClick={() => void handleDeleteRfv(rfv)}
                              style={{ borderRadius: 7, border: "1px solid rgba(248,113,113,0.5)", padding: "4px 9px", background: "rgba(239,68,68,0.12)", color: "#fca5a5", fontSize: 11.5, fontWeight: 700, cursor: "pointer" }}
                            >
                              Delete
                            </button>
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div
              style={{
                border: "1px solid rgba(139, 114, 214, 0.35)",
                borderRadius: 16,
                background: "rgba(25, 12, 66, 0.94)",
                padding: 18,
                display: "grid",
                gap: 12,
              }}
            >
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
                      <div
                        key={sub.id}
                        style={{
                          border: "1px solid rgba(255,255,255,0.1)",
                          borderRadius: 12,
                          padding: 12,
                          background: "rgba(12, 5, 34, 0.72)",
                          display: "grid",
                          gap: 6,
                        }}
                      >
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
                              <button
                                type="button"
                                onClick={() => void handleReviewSubmission(sub.id, "approved")}
                                style={{ borderRadius: 7, border: "none", padding: "5px 10px", background: "#34d399", color: "#0c221b", fontWeight: 700, fontSize: 12, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4 }}
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleReviewSubmission(sub.id, "revision_requested")}
                                style={{ borderRadius: 7, border: "1px solid #f59e0b", padding: "5px 10px", background: "transparent", color: "#fcd34d", fontWeight: 600, fontSize: 12, cursor: "pointer" }}
                              >
                                Request Edit
                              </button>
                            </div>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Original Platform Tools Strip — Zero Functionality Lost */}
      <div
        style={{
          border: "1px solid rgba(139, 114, 214, 0.28)",
          borderRadius: 14,
          background: "rgba(17, 8, 46, 0.82)",
          padding: "14px 16px",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          fontSize: 12.5,
        }}
      >
        <span style={{ color: "#b8a8e8", fontWeight: 600 }}>Full On-Chain &amp; Original Advertiser Tools:</span>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          <Link href="/marketplace/self-serve" style={{ color: "#f4ecd8", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 4 }}>
            <Store className="w-3.5 h-3.5" /> Direct Solana Self-Serve
          </Link>
          <Link href="/marketplace/offers" style={{ color: "#93c5fd", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 4 }}>
            <ShoppingBag className="w-3.5 h-3.5" /> On-Chain Offers
          </Link>
          <Link href="/marketplace/purchases" style={{ color: "#6ee7b7", textDecoration: "none" }}>
            Access Grants &amp; Purchases
          </Link>
          <Link href="/marketplace/protocol-status" style={{ color: "#c4b5fd", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 4 }}>
            <Activity className="w-3.5 h-3.5" /> Protocol Status
          </Link>
        </div>
      </div>
    </div>
  );
}

export function AdvertiserDashboard() {
  return (
    <WorkspaceShell
      role="advertiser"
      title="Advertiser Campaign & Bidding Studio"
      subtitle="Track your live click-through performance, upload banners and bid on custom-dimension ad spaces, and request UGC brand videos."
    >
      {(ctx) => <AdvertiserWorkspaceBody ctx={ctx} />}
    </WorkspaceShell>
  );
}
