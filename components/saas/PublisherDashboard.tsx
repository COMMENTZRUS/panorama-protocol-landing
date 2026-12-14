"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  BarChart3,
  Check,
  Code2,
  Copy,
  DollarSign,
  Eye,
  Layers,
  Maximize2,
  Pause,
  Play,
  Plus,
  RefreshCw,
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
import {
  AdDimensionBlueprint,
  AreaTrendChart,
  DonutBreakdownChart,
  KpiGlowCard,
  MiniDimensionThumb,
} from "@/components/saas/DashboardCharts";
import { resolveSaasApiUrl } from "@/lib/saasRoles";

interface PlacementAnalyticsRow {
  placementId: string;
  name: string;
  publisherId: string | null;
  lifecycleStatus: string;
  partnerSiteUrl: string | null;
  domain?: string;
  category?: string;
  payoutWallet?: string;
  width?: number;
  height?: number;
  floorOverride?: number;
  ownerWallet?: string | null;
  impressions: number;
  clicks: number;
  ctr: number;
  proofCoverage: number;
  proofsPending: number;
  proofsVerified: number;
  lastImpressionAt: string | null;
  embedSnippet?: string;
}

interface DailyMetricPoint {
  ts: string;
  impressions: number;
  clicks: number;
}

interface PublisherSpacesPayload {
  updatedAt?: string;
  totals?: {
    impressions: number;
    clicks: number;
    proofsPending: number;
    proofsVerified: number;
    activeSpaces?: number;
    utilizedSpaces?: number;
  };
  placements?: PlacementAnalyticsRow[];
  daily?: DailyMetricPoint[];
  timeseries?: DailyMetricPoint[];
}

const DEFAULT_CPM_USD = 8.0;
const DEFAULT_SOL_PRICE_USD = 150;
const DONUT_COLORS = ["#34d399", "#60a5fa", "#a78bfa", "#f472b6", "#fbbf24", "#2dd4bf"];

const DIMENSION_PRESETS = [
  { label: "300 × 250", tag: "Sidebar Card", w: 300, h: 250 },
  { label: "728 × 90", tag: "Top Leaderboard", w: 728, h: 90 },
  { label: "970 × 250", tag: "Hero Billboard", w: 970, h: 250 },
  { label: "300 × 600", tag: "Half-Page Skyscraper", w: 300, h: 600 },
  { label: "320 × 100", tag: "Mobile Banner", w: 320, h: 100 },
  { label: "468 × 60", tag: "Inline Bar", w: 468, h: 60 },
];

function buildEmbedSnippet(
  publisherId: string,
  placementId: string,
  apiUrl: string,
  width = 300,
  height = 250
): string {
  const safePub = (publisherId || "pub_panorama").replace(/[^a-zA-Z0-9_-]/g, "");
  const safePl = (placementId || "slot-1").replace(/[^a-zA-Z0-9_-]/g, "");
  const mountId = `panorama-slot-${safePl}`;
  return [
    `<!-- Panorama Verified Ad Space (${width}x${height}) -->`,
    `<div id="${mountId}"></div>`,
    `<script>`,
    `  window.__PANORAMA_AD__ = {`,
    `    apiUrl: "${apiUrl}",`,
    `    assetOrigin: "https://panoramaprotocol.com",`,
    `    publisherId: "${safePub}",`,
    `    placementId: "${safePl}",`,
    `    mountId: "${mountId}",`,
    `    width: ${width},`,
    `    height: ${height}`,
    `  };`,
    `</script>`,
    `<script async src="https://panoramaprotocol.com/embed/panorama-display-loader.js"></script>`,
  ].join("\n");
}

function PublisherWorkspaceBody({ ctx }: { ctx: WorkspaceUserContext }) {
  const apiUrl = useMemo(() => resolveSaasApiUrl(), []);
  const [tab, setTab] = useState<"overview" | "designer" | "settings">("overview");
  const [dataPayload, setDataPayload] = useState<PublisherSpacesPayload | null>(null);
  const [networkBenchmarks, setNetworkBenchmarks] = useState<PublisherSpacesPayload | null>(null);
  const [showBenchmarks, setShowBenchmarks] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Saved Publisher Profile & Payout Settings
  const [pubName, setPubName] = useState("");
  const [pubWebsite, setPubWebsite] = useState("");
  const [payoutWallet, setPayoutWallet] = useState(ctx.solanaWallet || "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileNotice, setProfileNotice] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Custom Ad Space Designer state
  const [siteName, setSiteName] = useState("");
  const [siteDomain, setSiteDomain] = useState("");
  const [category, setCategory] = useState("Media & News");
  const [customWidth, setCustomWidth] = useState<number>(300);
  const [customHeight, setCustomHeight] = useState<number>(250);
  const [floorCpm, setFloorCpm] = useState<string>("3.50");
  const [creatingSpace, setCreatingSpace] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createdSnippet, setCreatedSnippet] = useState<{
    placementId: string;
    name: string;
    width: number;
    height: number;
    snippet: string;
  } | null>(null);

  // Inline dimension editor for owned placements
  const [editingSlot, setEditingSlot] = useState<{
    placementId: string;
    name: string;
    width: number;
    height: number;
    floorOverride: number;
  } | null>(null);
  const [savingResize, setSavingResize] = useState(false);
  const [busySlotId, setBusySlotId] = useState<string | null>(null);

  useEffect(() => {
    if (ctx.solanaWallet && !payoutWallet) {
      setPayoutWallet(ctx.solanaWallet);
    }
  }, [ctx.solanaWallet, payoutWallet]);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (ctx.isAuthenticated && ctx.ownerKey && ctx.ownerKey !== "anon") {
        // Signed-in publisher: fetch ONLY their own ad spaces, stats, and profile (zero demo bleed!)
        const [spacesRes, profRes] = await Promise.all([
          fetch(
            `${apiUrl}/v1/publishers/spaces?ownerKey=${encodeURIComponent(ctx.ownerKey)}${
              ctx.solanaWallet ? `&wallet=${encodeURIComponent(ctx.solanaWallet)}` : ""
            }`,
            { cache: "no-store" }
          ),
          fetch(`${apiUrl}/v1/account/profile?ownerKey=${encodeURIComponent(ctx.ownerKey)}`, {
            cache: "no-store",
          }),
        ]);
        if (!spacesRes.ok) throw new Error(`Failed to load your publisher spaces (${spacesRes.status})`);
        const spacesJson = await spacesRes.json();
        setDataPayload(spacesJson?.data || { placements: [], totals: { impressions: 0, clicks: 0, proofsPending: 0, proofsVerified: 0 }, timeseries: [] });

        if (profRes.ok) {
          const profJson = await profRes.json();
          const p = profJson?.data;
          if (p) {
            if (p.displayName) setPubName(p.displayName);
            if (p.website) {
              setPubWebsite(p.website);
              setSiteDomain((prev) => prev || p.website.replace(/^https?:\/\//, ""));
            }
            if (p.payoutWallet) setPayoutWallet(p.payoutWallet);
          }
        }
      } else {
        // Guest preview: show live network analytics clearly badged as preview
        const res = await fetch(`${apiUrl}/v1/display/analytics`, { cache: "no-store" });
        if (!res.ok) throw new Error(`Failed to load network preview (${res.status})`);
        const json = await res.json();
        setDataPayload(json?.data || null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load publisher statistics");
    } finally {
      setLoading(false);
    }
  }, [apiUrl, ctx.isAuthenticated, ctx.ownerKey, ctx.solanaWallet]);

  const loadBenchmarks = useCallback(async () => {
    try {
      const res = await fetch(`${apiUrl}/v1/display/analytics`, { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setNetworkBenchmarks(json?.data || null);
      }
    } catch {
      // ignore benchmark errors
    }
  }, [apiUrl]);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  useEffect(() => {
    if (showBenchmarks && !networkBenchmarks) {
      void loadBenchmarks();
    }
  }, [showBenchmarks, networkBenchmarks, loadBenchmarks]);

  const placements = useMemo(() => dataPayload?.placements || [], [dataPayload]);
  const daily = useMemo(
    () => (dataPayload?.timeseries || dataPayload?.daily || []).slice(-14),
    [dataPayload]
  );
  const totals = dataPayload?.totals || {
    impressions: 0,
    clicks: 0,
    proofsPending: 0,
    proofsVerified: 0,
  };

  const activeSlotsCount = useMemo(
    () => placements.filter((p) => p.lifecycleStatus === "active").length,
    [placements]
  );
  const utilizedSlotsCount = useMemo(
    () => placements.filter((p) => p.impressions > 0).length,
    [placements]
  );
  const spaceUtilizationPct = activeSlotsCount > 0 ? Math.round((utilizedSlotsCount / activeSlotsCount) * 100) : 0;
  const estRevenueUsd = (totals.impressions / 1000) * DEFAULT_CPM_USD;
  const estRevenueSol = estRevenueUsd / DEFAULT_SOL_PRICE_USD;
  const avgCtrPct = totals.impressions > 0 ? ((totals.clicks / totals.impressions) * 100).toFixed(2) : "0.00";

  const trendPoints = useMemo(
    () =>
      daily.map((d) => ({
        label: String(d.ts || "").slice(5, 10),
        primary: Number(d.impressions || 0),
        secondary: Number(d.clicks || 0),
        subLabel: `$${(((d.impressions || 0) / 1000) * DEFAULT_CPM_USD).toFixed(2)} est`,
      })),
    [daily]
  );

  const donutSlices = useMemo(() => {
    const sorted = [...placements].sort((a, b) => b.impressions - a.impressions).slice(0, 6);
    const hasTraffic = sorted.some((p) => p.impressions > 0);
    return sorted.map((p, idx) => ({
      id: p.placementId,
      label: p.name,
      value: hasTraffic ? p.impressions : 1,
      color: DONUT_COLORS[idx % DONUT_COLORS.length],
      detail: `${p.impressions.toLocaleString()} views`,
    }));
  }, [placements]);

  const handleCopySnippet = async (id: string, snippet: string) => {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleCreateCustomSpace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ctx.isAuthenticated) {
      ctx.openLogin();
      return;
    }
    setCreatingSpace(true);
    setCreateError(null);
    setActionNotice(null);
    try {
      const res = await fetch(`${apiUrl}/v1/publishers/spaces`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: siteName.trim(),
          domain: siteDomain.trim(),
          category,
          width: customWidth,
          height: customHeight,
          floorOverride: Number(floorCpm || 0),
          ownerKey: ctx.ownerKey,
          payoutWallet: payoutWallet.trim() || ctx.solanaWallet,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || `Failed to create ad space (${res.status})`);
      const created = json?.data?.placement;
      setCreatedSnippet({
        placementId: created.id,
        name: created.name,
        width: created.width,
        height: created.height,
        snippet:
          json?.data?.embedSnippet ||
          buildEmbedSnippet(created.publisherId, created.id, apiUrl, created.width, created.height),
      });
      setSiteName("");
      setActionNotice(`Created live ad space "${created.name}"! Copy your embed code below or manage it in My Ad Spaces.`);
      await loadWorkspace();
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : "Could not create custom ad space");
    } finally {
      setCreatingSpace(false);
    }
  };

  const handleSaveResize = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSlot) return;
    setSavingResize(true);
    setActionNotice(null);
    try {
      const res = await fetch(
        `${apiUrl}/v1/publishers/spaces/${encodeURIComponent(editingSlot.placementId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: editingSlot.name.trim(),
            width: editingSlot.width,
            height: editingSlot.height,
            floorOverride: editingSlot.floorOverride,
            ownerKey: ctx.ownerKey,
          }),
        }
      );
      if (res.ok) {
        setEditingSlot(null);
        setActionNotice("Updated ad space dimensions & floor CPM.");
        await loadWorkspace();
      }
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
    try {
      const res = await fetch(`${apiUrl}/v1/publishers/spaces/${encodeURIComponent(row.placementId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lifecycleStatus: nextStatus, ownerKey: ctx.ownerKey }),
      });
      if (res.ok) {
        setActionNotice(`Ad space "${row.name}" is now ${nextStatus}.`);
        await loadWorkspace();
      }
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
    try {
      const res = await fetch(
        `${apiUrl}/v1/publishers/spaces/${encodeURIComponent(row.placementId)}?ownerKey=${encodeURIComponent(ctx.ownerKey)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        setActionNotice(`Deleted ad space "${row.name}".`);
        await loadWorkspace();
      }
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
    setSavingProfile(true);
    setProfileNotice(null);
    setProfileError(null);
    try {
      const res = await fetch(`${apiUrl}/v1/account/profile`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ownerKey: ctx.ownerKey,
          role: "publisher",
          displayName: pubName.trim(),
          website: pubWebsite.trim() || undefined,
          payoutWallet: payoutWallet.trim() || undefined,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || `Failed to save settings (${res.status})`);
      setProfileNotice("Saved publisher profile and Solana payout wallet.");
      if (pubWebsite.trim()) {
        setSiteDomain((prev) => prev || pubWebsite.trim().replace(/^https?:\/\//, ""));
      }
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : "Could not save publisher settings");
    } finally {
      setSavingProfile(false);
    }
  };

  const isEmptyNewPublisher = ctx.isAuthenticated && !loading && placements.length === 0;

  return (
    <div style={{ display: "grid", gap: 20 }}>
      {/* KPI Glow Strip — strictly scoped to user's own spaces when logged in */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
        <KpiGlowCard
          icon={<DollarSign className="w-4 h-4" />}
          label={ctx.isAuthenticated ? "My Estimated Revenue" : "Network Est. Revenue"}
          value={`$${estRevenueUsd.toFixed(2)}`}
          subtext={`≈ ${estRevenueSol.toFixed(4)} SOL · Based on $${DEFAULT_CPM_USD.toFixed(2)} eCPM`}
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

      {/* Navigation Tabs + Quick Actions */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          <button
            type="button"
            onClick={() => setTab("overview")}
            style={{
              borderRadius: 10,
              border: tab === "overview" ? "1px solid #34d399" : "1px solid #4f3b84",
              padding: "9px 15px",
              background: tab === "overview" ? "rgba(16, 185, 129, 0.22)" : "rgba(31,14,78,0.7)",
              color: "#ffffff",
              fontWeight: 700,
              cursor: "pointer",
              fontSize: 13.5,
            }}
          >
            {ctx.isAuthenticated ? `My Ad Spaces & Stats (${placements.length})` : `Live Network Spaces (${placements.length})`}
          </button>
          <button
            type="button"
            onClick={() => setTab("designer")}
            style={{
              borderRadius: 10,
              border: tab === "designer" ? "1px solid #34d399" : "1px solid #4f3b84",
              padding: "9px 15px",
              background: tab === "designer" ? "rgba(16, 185, 129, 0.22)" : "rgba(31,14,78,0.7)",
              color: "#ffffff",
              fontWeight: 700,
              cursor: "pointer",
              fontSize: 13.5,
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <Maximize2 className="w-4 h-4" />
            Custom Dimension Builder
          </button>
          {ctx.isAuthenticated ? (
            <button
              type="button"
              onClick={() => setTab("settings")}
              style={{
                borderRadius: 10,
                border: tab === "settings" ? "1px solid #34d399" : "1px solid #4f3b84",
                padding: "9px 15px",
                background: tab === "settings" ? "rgba(16, 185, 129, 0.22)" : "rgba(31,14,78,0.7)",
                color: "#ffffff",
                fontWeight: 700,
                cursor: "pointer",
                fontSize: 13.5,
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <Settings className="w-4 h-4" />
              Payout &amp; Site Settings
            </button>
          ) : null}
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
              {showBenchmarks ? "Hide Network Benchmarks" : "Compare Network Benchmarks"}
            </button>
          ) : null}
          <Link
            href="/marketplace/splits"
            style={{
              borderRadius: 9,
              border: "1px solid #34d399",
              padding: "8px 13px",
              background: "rgba(16, 185, 129, 0.14)",
              color: "#6ee7b7",
              textDecoration: "none",
              fontSize: 13,
              fontWeight: 700,
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <Split className="w-4 h-4" />
            Claim Solana Splits →
          </Link>
          <button
            type="button"
            onClick={() => void loadWorkspace()}
            style={{
              borderRadius: 9,
              border: "1px solid #5e499c",
              padding: "8px 12px",
              background: "transparent",
              color: "#d8ccec",
              cursor: "pointer",
              fontSize: 12.5,
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
            }}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        </div>
      </div>

      {actionNotice ? (
        <div style={{ borderRadius: 10, border: "1px solid #34d399", background: "rgba(16,185,129,0.16)", padding: "11px 14px", color: "#a7f3d0", fontSize: 13.5 }}>
          {actionNotice}
        </div>
      ) : null}
      {error ? (
        <div style={{ borderRadius: 10, border: "1px solid #f87171", background: "rgba(239, 68, 68, 0.14)", padding: "11px 14px", color: "#fecaca", fontSize: 13.5 }}>
          {error}
        </div>
      ) : null}

      {tab === "overview" ? (
        <div style={{ display: "grid", gap: 18 }}>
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
                <button
                  type="button"
                  onClick={() => setTab("designer")}
                  style={{
                    borderRadius: 10,
                    border: "none",
                    padding: "11px 18px",
                    background: "#34d399",
                    color: "#092119",
                    fontWeight: 800,
                    fontSize: 14,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <Sparkles className="w-4 h-4" /> Create My First Ad Space →
                </button>
                <button
                  type="button"
                  onClick={() => setTab("settings")}
                  style={{
                    borderRadius: 10,
                    border: "1px solid #5e499c",
                    padding: "11px 16px",
                    background: "rgba(255,255,255,0.05)",
                    color: "#f4ecd8",
                    fontWeight: 700,
                    fontSize: 13.5,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <Settings className="w-4 h-4" /> Set Site &amp; Payout Wallet
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Visual Analytics Row: Area Trend + Donut Breakdown */}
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
                </div>

                <div
                  style={{
                    border: "1px solid rgba(139, 114, 214, 0.35)",
                    borderRadius: 16,
                    background: "rgba(25, 12, 66, 0.92)",
                    padding: 18,
                    display: "grid",
                    gap: 12,
                    alignContent: "start",
                  }}
                >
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
                </div>
              </div>

              {/* Inline Custom Dimension Resize Drawer */}
              {editingSlot ? (
                <form
                  onSubmit={handleSaveResize}
                  style={{
                    border: "2px solid #34d399",
                    borderRadius: 14,
                    background: "rgba(18, 10, 52, 0.96)",
                    padding: 18,
                    display: "grid",
                    gap: 12,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <strong style={{ color: "#6ee7b7", fontSize: 14 }}>
                      Edit Ad Space: <code>{editingSlot.placementId}</code>
                    </strong>
                    <button
                      type="button"
                      onClick={() => setEditingSlot(null)}
                      style={{ border: "1px solid #5e499c", borderRadius: 7, padding: "4px 10px", background: "transparent", color: "#d8ccec", cursor: "pointer", fontSize: 12 }}
                    >
                      Cancel
                    </button>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10 }}>
                    <label style={{ display: "grid", gap: 4, fontSize: 12, color: "#e5dcf5" }}>
                      Ad Space Name
                      <input
                        required
                        type="text"
                        value={editingSlot.name}
                        onChange={(e) => setEditingSlot({ ...editingSlot, name: e.target.value })}
                        style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }}
                      />
                    </label>
                    <label style={{ display: "grid", gap: 4, fontSize: 12, color: "#e5dcf5" }}>
                      Width (100–1200 px)
                      <input
                        type="number"
                        min={100}
                        max={1200}
                        value={editingSlot.width}
                        onChange={(e) => setEditingSlot({ ...editingSlot, width: Number(e.target.value) })}
                        style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }}
                      />
                    </label>
                    <label style={{ display: "grid", gap: 4, fontSize: 12, color: "#e5dcf5" }}>
                      Height (50–1200 px)
                      <input
                        type="number"
                        min={50}
                        max={1200}
                        value={editingSlot.height}
                        onChange={(e) => setEditingSlot({ ...editingSlot, height: Number(e.target.value) })}
                        style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }}
                      />
                    </label>
                    <label style={{ display: "grid", gap: 4, fontSize: 12, color: "#e5dcf5" }}>
                      Minimum Floor CPM ($)
                      <input
                        type="number"
                        min={0}
                        max={5000}
                        step="0.25"
                        value={editingSlot.floorOverride}
                        onChange={(e) => setEditingSlot({ ...editingSlot, floorOverride: Number(e.target.value) })}
                        style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }}
                      />
                    </label>
                  </div>
                  <div style={{ display: "flex", justifyContent: "flex-end" }}>
                    <button
                      type="submit"
                      disabled={savingResize}
                      style={{
                        borderRadius: 8,
                        border: "none",
                        padding: "8px 16px",
                        background: "#34d399",
                        color: "#092119",
                        fontWeight: 800,
                        cursor: "pointer",
                      }}
                    >
                      {savingResize ? "Saving…" : "Save Changes"}
                    </button>
                  </div>
                </form>
              ) : null}

              {/* Live Ad Space Table with Mini Dimension Previews + Full CRUD */}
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
                    <h2 style={{ margin: 0, fontSize: 17, color: "#ffffff" }}>
                      {ctx.isAuthenticated ? "My Ad Spaces, Dimensions & Live Controls" : "Live Network Ad Spaces (Guest Preview)"}
                    </h2>
                    <span style={{ fontSize: 12, color: "#b8a8e8" }}>
                      {ctx.isAuthenticated
                        ? "Copy any slot's embed HTML, resize dimensions, adjust floor CPM, pause, or delete"
                        : "Sign in to create and manage your own ad spaces"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab("designer")}
                    style={{
                      borderRadius: 8,
                      border: "none",
                      padding: "7px 13px",
                      background: "#34d399",
                      color: "#092119",
                      fontWeight: 800,
                      fontSize: 12.5,
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 5,
                    }}
                  >
                    <Plus className="w-3.5 h-3.5" /> New Ad Space
                  </button>
                </div>

                {loading ? (
                  <div style={{ color: "#d8ccec", padding: 12 }}>Loading your publisher statistics…</div>
                ) : (
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, minWidth: 820 }}>
                    <thead>
                      <tr style={{ borderBottom: "1px solid #4f3b84", color: "#b8a8e8", textAlign: "left" }}>
                        <th style={{ padding: "8px 10px" }}>Ad Space</th>
                        <th style={{ padding: "8px 10px" }}>Dimensions</th>
                        <th style={{ padding: "8px 10px" }}>Status / Floor</th>
                        <th style={{ padding: "8px 10px" }}>Impressions</th>
                        <th style={{ padding: "8px 10px" }}>Clicks / CTR</th>
                        <th style={{ padding: "8px 10px" }}>Est. Rev</th>
                        <th style={{ padding: "8px 10px" }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {placements.map((p) => {
                        const w = Number(p.width || (p.placementId.includes("leaderboard") ? 728 : 300));
                        const h = Number(p.height || (p.placementId.includes("leaderboard") ? 90 : 250));
                        const slotRev = (p.impressions / 1000) * DEFAULT_CPM_USD;
                        const ctrDisplay = p.impressions > 0 ? `${((p.clicks / p.impressions) * 100).toFixed(2)}%` : "0.00%";
                        const snippet = p.embedSnippet || buildEmbedSnippet(p.publisherId || "pub_panorama", p.placementId, apiUrl, w, h);
                        const isOwned = ctx.isAuthenticated && Boolean(p.ownerWallet && (p.ownerWallet === ctx.ownerKey || p.ownerWallet === ctx.solanaWallet));
                        const isActive = p.lifecycleStatus === "active";
                        return (
                          <tr key={p.placementId} style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
                            <td style={{ padding: "10px" }}>
                              <div style={{ fontWeight: 700, color: "#ffffff" }}>{p.name}</div>
                              <div style={{ fontSize: 11.5, color: "#b8a8e8" }}>
                                <code>{p.placementId}</code>
                                {p.partnerSiteUrl ? ` · ${p.partnerSiteUrl.replace(/^https?:\/\//, "")}` : ""}
                              </div>
                            </td>
                            <td style={{ padding: "10px" }}>
                              <MiniDimensionThumb width={w} height={h} accent="#34d399" />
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
                              <div style={{ fontSize: 11.5, color: "#b8a8e8", marginTop: 3 }}>
                                Floor ${Number(p.floorOverride || 0).toFixed(2)} CPM
                              </div>
                            </td>
                            <td style={{ padding: "10px", fontWeight: 700, color: "#ffffff" }}>
                              {p.impressions.toLocaleString()}
                              <div style={{ fontSize: 11, color: "#b8a8e8", fontWeight: 400 }}>
                                {p.proofsVerified} PoI verified
                              </div>
                            </td>
                            <td style={{ padding: "10px", color: "#e5dcf5" }}>
                              {p.clicks.toLocaleString()} <span style={{ color: "#93c5fd" }}>({ctrDisplay})</span>
                            </td>
                            <td style={{ padding: "10px", fontWeight: 700, color: "#6ee7b7" }}>${slotRev.toFixed(2)}</td>
                            <td style={{ padding: "10px" }}>
                              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                                <button
                                  type="button"
                                  onClick={() => void handleCopySnippet(p.placementId, snippet)}
                                  style={{
                                    borderRadius: 7,
                                    border: "1px solid #5e499c",
                                    padding: "5px 9px",
                                    background: "rgba(255,255,255,0.06)",
                                    color: "#f4ecd8",
                                    fontSize: 12,
                                    cursor: "pointer",
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: 5,
                                  }}
                                >
                                  {copiedId === p.placementId ? (
                                    <>
                                      <Check className="w-3.5 h-3.5 text-emerald-400" /> Copied
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-3.5 h-3.5" /> Embed
                                    </>
                                  )}
                                </button>
                                {isOwned ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setEditingSlot({
                                          placementId: p.placementId,
                                          name: p.name,
                                          width: w,
                                          height: h,
                                          floorOverride: Number(p.floorOverride || 0),
                                        })
                                      }
                                      style={{
                                        borderRadius: 7,
                                        border: "1px solid #34d399",
                                        padding: "5px 9px",
                                        background: "rgba(16,185,129,0.12)",
                                        color: "#6ee7b7",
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
                                      disabled={busySlotId === p.placementId}
                                      onClick={() => void handleToggleStatus(p)}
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
                                      disabled={busySlotId === p.placementId}
                                      onClick={() => void handleDeleteSpace(p)}
                                      title="Delete ad space"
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
              </div>
            </>
          )}

          {/* Optional Network Benchmarks Panel (OFF by default for signed-in publishers) */}
          {ctx.isAuthenticated && showBenchmarks && networkBenchmarks ? (
            <div
              style={{
                border: "1px dashed rgba(96, 165, 250, 0.55)",
                borderRadius: 16,
                background: "rgba(14, 18, 56, 0.85)",
                padding: 18,
                display: "grid",
                gap: 10,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                <div>
                  <span style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: "#93c5fd" }}>
                    Optional Live Network Reference (Not Your Account)
                  </span>
                  <h3 style={{ margin: "2px 0 0", fontSize: 16, color: "#ffffff" }}>
                    Panorama Network Benchmarks · {(networkBenchmarks.totals?.impressions || 0).toLocaleString()} total impressions · {(networkBenchmarks.totals?.clicks || 0).toLocaleString()} clicks
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowBenchmarks(false)}
                  style={{ borderRadius: 8, border: "1px solid #5e499c", padding: "5px 10px", background: "transparent", color: "#d8ccec", fontSize: 12, cursor: "pointer" }}
                >
                  Close Benchmarks
                </button>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
                {(networkBenchmarks.placements || []).slice(0, 6).map((b) => (
                  <div key={b.placementId} style={{ borderRadius: 10, background: "rgba(10,5,30,0.7)", border: "1px solid rgba(255,255,255,0.08)", padding: 12 }}>
                    <div style={{ fontWeight: 700, color: "#ffffff", fontSize: 13 }}>{b.name}</div>
                    <div style={{ fontSize: 12, color: "#93c5fd", marginTop: 4 }}>
                      {b.impressions.toLocaleString()} views · {b.clicks.toLocaleString()} clicks · {b.width || 300}×{b.height || 250} px
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ) : tab === "designer" ? (
        /* Custom Ad-Space Dimension Builder Tab */
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 16, alignItems: "start" }}>
          <form
            onSubmit={handleCreateCustomSpace}
            style={{
              border: "1px solid rgba(139, 114, 214, 0.4)",
              borderRadius: 16,
              background: "rgba(25, 12, 66, 0.94)",
              padding: 20,
              display: "grid",
              gap: 14,
            }}
          >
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
                  const isActive = customWidth === preset.w && customHeight === preset.h;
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
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <label style={{ display: "grid", gap: 6, fontSize: 12.5, color: "#e8dff7" }}>
                <span>
                  Width: <strong style={{ color: "#6ee7b7" }}>{customWidth} px</strong>
                </span>
                <input
                  type="range"
                  min={100}
                  max={1200}
                  step={10}
                  value={customWidth}
                  onChange={(e) => setCustomWidth(Number(e.target.value))}
                />
                <input
                  required
                  type="number"
                  min={100}
                  max={1200}
                  value={customWidth}
                  onChange={(e) => setCustomWidth(Math.min(1200, Math.max(100, Number(e.target.value) || 100)))}
                  style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }}
                />
              </label>

              <label style={{ display: "grid", gap: 6, fontSize: 12.5, color: "#e8dff7" }}>
                <span>
                  Height: <strong style={{ color: "#6ee7b7" }}>{customHeight} px</strong>
                </span>
                <input
                  type="range"
                  min={50}
                  max={1200}
                  step={10}
                  value={customHeight}
                  onChange={(e) => setCustomHeight(Number(e.target.value))}
                />
                <input
                  required
                  type="number"
                  min={50}
                  max={1200}
                  value={customHeight}
                  onChange={(e) => setCustomHeight(Math.min(1200, Math.max(50, Number(e.target.value) || 50)))}
                  style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }}
                />
              </label>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 10 }}>
              <label style={{ display: "grid", gap: 4, fontSize: 12.5, color: "#e8dff7" }}>
                Ad Space Name *
                <input
                  required
                  type="text"
                  value={siteName}
                  onChange={(e) => setSiteName(e.target.value)}
                  placeholder="e.g. Article Sidebar Slot"
                  style={{ padding: "9px 10px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }}
                />
              </label>
              <label style={{ display: "grid", gap: 4, fontSize: 12.5, color: "#e8dff7" }}>
                Website Domain
                <input
                  type="text"
                  value={siteDomain}
                  onChange={(e) => setSiteDomain(e.target.value)}
                  placeholder="yourstore.com"
                  style={{ padding: "9px 10px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }}
                />
              </label>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <label style={{ display: "grid", gap: 4, fontSize: 12.5, color: "#e8dff7" }}>
                Site Category
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  style={{ padding: "9px 10px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }}
                >
                  <option value="Media & News">Media &amp; News</option>
                  <option value="Ecommerce & Retail">Ecommerce &amp; Retail</option>
                  <option value="Crypto & Web3">Crypto &amp; Web3</option>
                  <option value="Creator & Community">Creator &amp; Community</option>
                  <option value="SaaS & Tech">SaaS &amp; Tech</option>
                </select>
              </label>
              <label style={{ display: "grid", gap: 4, fontSize: 12.5, color: "#e8dff7" }}>
                Minimum Floor Price (CPM $)
                <input
                  type="number"
                  min={0}
                  max={5000}
                  step="0.25"
                  value={floorCpm}
                  onChange={(e) => setFloorCpm(e.target.value)}
                  style={{ padding: "9px 10px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }}
                />
              </label>
            </div>

            {createError ? <div style={{ color: "#fca5a5", fontSize: 13 }}>{createError}</div> : null}

            <button
              type="submit"
              disabled={creatingSpace}
              style={{
                borderRadius: 10,
                border: "none",
                padding: "11px 16px",
                background: "#34d399",
                color: "#092119",
                fontWeight: 800,
                fontSize: 14,
                cursor: creatingSpace ? "not-allowed" : "pointer",
              }}
            >
              {creatingSpace
                ? "Creating Ad Space…"
                : ctx.isAuthenticated
                  ? `Create ${customWidth}×${customHeight} Ad Space & Generate Embed →`
                  : "Sign in with Privy to Save Ad Space →"}
            </button>
          </form>

          {/* Live Scaled Visual Blueprint + Generated Embed Box */}
          <div style={{ display: "grid", gap: 14 }}>
            <AdDimensionBlueprint
              width={customWidth}
              height={customHeight}
              siteLabel={siteDomain || siteName || "yoursite.com"}
              accent="#34d399"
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
                    <button
                      type="button"
                      onClick={() => void handleCopySnippet("new-slot", createdSnippet.snippet)}
                      style={{
                        borderRadius: 8,
                        border: "none",
                        padding: "6px 11px",
                        background: "#34d399",
                        color: "#092119",
                        fontWeight: 800,
                        fontSize: 12,
                        cursor: "pointer",
                      }}
                    >
                      {copiedId === "new-slot" ? "Copied!" : "Copy HTML"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab("overview")}
                      style={{
                        borderRadius: 8,
                        border: "1px solid #34d399",
                        padding: "6px 11px",
                        background: "transparent",
                        color: "#a7f3d0",
                        fontWeight: 700,
                        fontSize: 12,
                        cursor: "pointer",
                      }}
                    >
                      View in My Spaces →
                    </button>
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
      ) : (
        /* Publisher Profile & Payout Wallet Settings Tab */
        <form
          onSubmit={handleSaveProfile}
          style={{
            border: "1px solid rgba(139, 114, 214, 0.4)",
            borderRadius: 16,
            background: "rgba(25, 12, 66, 0.94)",
            padding: 22,
            display: "grid",
            gap: 14,
            maxWidth: 680,
          }}
        >
          <div>
            <h2 style={{ margin: "0 0 4px 0", fontSize: 18, color: "#ffffff" }}>Publisher Profile &amp; Solana Payout Wallet</h2>
            <p style={{ margin: 0, fontSize: 13, color: "#d8ccec" }}>
              Save your site details and payout address. New ad spaces you create will automatically use these defaults.
            </p>
          </div>

          <label style={{ display: "grid", gap: 4, fontSize: 12.5, color: "#e8dff7" }}>
            Publication / Store Name
            <input
              type="text"
              value={pubName}
              onChange={(e) => setPubName(e.target.value)}
              placeholder="e.g. Daily Solana Digest"
              style={{ padding: "9px 11px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }}
            />
          </label>

          <label style={{ display: "grid", gap: 4, fontSize: 12.5, color: "#e8dff7" }}>
            Primary Website URL (https://)
            <input
              type="url"
              value={pubWebsite}
              onChange={(e) => setPubWebsite(e.target.value)}
              placeholder="https://yoursite.com"
              style={{ padding: "9px 11px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }}
            />
          </label>

          <label style={{ display: "grid", gap: 4, fontSize: 12.5, color: "#e8dff7" }}>
            Solana Payout Wallet Address
            <input
              type="text"
              value={payoutWallet}
              onChange={(e) => setPayoutWallet(e.target.value)}
              placeholder={ctx.solanaWallet || "Your Solana wallet address"}
              style={{ padding: "9px 11px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff", fontFamily: "monospace" }}
            />
            <span style={{ fontSize: 11.5, color: "#b8a8e8" }}>
              Defaults to your Privy embedded Solana wallet ({ctx.solanaWallet || "created automatically"}).
            </span>
          </label>

          {profileNotice ? <div style={{ color: "#6ee7b7", fontSize: 13 }}>{profileNotice}</div> : null}
          {profileError ? <div style={{ color: "#fca5a5", fontSize: 13 }}>{profileError}</div> : null}

          <div>
            <button
              type="submit"
              disabled={savingProfile}
              style={{
                borderRadius: 10,
                border: "none",
                padding: "10px 18px",
                background: "#34d399",
                color: "#092119",
                fontWeight: 800,
                fontSize: 13.5,
                cursor: savingProfile ? "not-allowed" : "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <Save className="w-4 h-4" />
              {savingProfile ? "Saving…" : "Save Publisher Settings"}
            </button>
          </div>
        </form>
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
        <span style={{ color: "#b8a8e8", fontWeight: 600 }}>Full On-Chain &amp; Original Publisher Tools:</span>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          <Link href="/marketplace/self-serve" style={{ color: "#f4ecd8", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 4 }}>
            <Store className="w-3.5 h-3.5" /> Wallet Self-Serve Portal
          </Link>
          <Link href="/marketplace/splits" style={{ color: "#6ee7b7", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 4 }}>
            <Split className="w-3.5 h-3.5" /> Solana Revenue Splits
          </Link>
          <Link href="/marketplace/protocol-status" style={{ color: "#93c5fd", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 4 }}>
            <Activity className="w-3.5 h-3.5" /> Protocol Status &amp; PoI
          </Link>
          <Link href="/demo" style={{ color: "#c4b5fd", textDecoration: "none" }}>
            Live Embed Demo →
          </Link>
        </div>
      </div>
    </div>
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
