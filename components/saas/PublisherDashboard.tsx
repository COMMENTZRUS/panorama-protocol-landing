"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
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
  Plus,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  Split,
  Store,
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
}

interface DailyMetricPoint {
  ts: string;
  impressions: number;
  clicks: number;
}

interface DisplayAnalyticsPayload {
  updatedAt?: string;
  totals?: {
    impressions: number;
    clicks: number;
    proofsPending: number;
    proofsVerified: number;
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
  const [tab, setTab] = useState<"overview" | "designer">("overview");
  const [analytics, setAnalytics] = useState<DisplayAnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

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
    width: number;
    height: number;
    floorOverride: number;
  } | null>(null);
  const [savingResize, setSavingResize] = useState(false);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${apiUrl}/v1/display/analytics`, { cache: "no-store" });
      if (!res.ok) throw new Error(`Failed to load publisher analytics (${res.status})`);
      const json = await res.json();
      setAnalytics(json?.data || null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load publisher statistics");
    } finally {
      setLoading(false);
    }
  }, [apiUrl]);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  const placements = useMemo(() => analytics?.placements || [], [analytics]);
  const daily = useMemo(
    () => (analytics?.timeseries || analytics?.daily || []).slice(-14),
    [analytics]
  );
  const totals = analytics?.totals || { impressions: 0, clicks: 0, proofsPending: 0, proofsVerified: 0 };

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
          payoutWallet: ctx.solanaWallet,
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
        snippet: json?.data?.embedSnippet || buildEmbedSnippet(created.publisherId, created.id, apiUrl, created.width, created.height),
      });
      setSiteName("");
      await loadAnalytics();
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
    try {
      const res = await fetch(
        `${apiUrl}/v1/publishers/spaces/${encodeURIComponent(editingSlot.placementId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            width: editingSlot.width,
            height: editingSlot.height,
            floorOverride: editingSlot.floorOverride,
            ownerKey: ctx.ownerKey,
          }),
        }
      );
      if (res.ok) {
        setEditingSlot(null);
        await loadAnalytics();
      }
    } finally {
      setSavingResize(false);
    }
  };

  return (
    <div style={{ display: "grid", gap: 20 }}>
      {/* KPI Glow Strip */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
        <KpiGlowCard
          icon={<DollarSign className="w-4 h-4" />}
          label="Estimated Revenue"
          value={`$${estRevenueUsd.toFixed(2)}`}
          subtext={`≈ ${estRevenueSol.toFixed(4)} SOL · Based on $${DEFAULT_CPM_USD.toFixed(2)} eCPM`}
          accent="#34d399"
          pill="Solana Mainnet"
        />
        <KpiGlowCard
          icon={<Eye className="w-4 h-4" />}
          label="Live Impressions"
          value={totals.impressions.toLocaleString()}
          subtext={`${totals.clicks.toLocaleString()} verified clicks · ${avgCtrPct}% avg CTR`}
          accent="#60a5fa"
          pill="Live Feed"
        />
        <KpiGlowCard
          icon={<Layers className="w-4 h-4" />}
          label="Ad Space Usage"
          value={`${utilizedSlotsCount} / ${activeSlotsCount}`}
          subtext={`${spaceUtilizationPct}% of active ad spaces receiving live traffic`}
          accent="#fbbf24"
          pill={`${spaceUtilizationPct}% active`}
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
              padding: "9px 16px",
              background: tab === "overview" ? "rgba(16, 185, 129, 0.22)" : "rgba(31,14,78,0.7)",
              color: "#ffffff",
              fontWeight: 700,
              cursor: "pointer",
              fontSize: 13.5,
            }}
          >
            Revenue, Charts &amp; Ad Spaces ({placements.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("designer")}
            style={{
              borderRadius: 10,
              border: tab === "designer" ? "1px solid #34d399" : "1px solid #4f3b84",
              padding: "9px 16px",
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
            Custom Ad-Space Dimension Builder
          </button>
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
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
            onClick={() => void loadAnalytics()}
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

      {error ? (
        <div
          style={{
            borderRadius: 10,
            border: "1px solid #f87171",
            background: "rgba(239, 68, 68, 0.14)",
            padding: "11px 14px",
            color: "#fecaca",
            fontSize: 13.5,
          }}
        >
          {error}
        </div>
      ) : null}

      {tab === "overview" ? (
        <div style={{ display: "grid", gap: 18 }}>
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
                <h2 style={{ margin: 0, fontSize: 16.5, color: "#ffffff" }}>Daily Impressions &amp; Revenue Trend</h2>
                <p style={{ margin: "2px 0 0", fontSize: 12, color: "#b8a8e8" }}>
                  Hover any day to inspect live impressions, clicks, and estimated publisher revenue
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
                  Distribution of live impressions across active publisher inventory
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
                  Resize Ad Space: <code>{editingSlot.placementId}</code>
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
                  {savingResize ? "Saving…" : "Save New Dimensions"}
                </button>
              </div>
            </form>
          ) : null}

          {/* Live Ad Space Table with Mini Dimension Previews */}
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
                <h2 style={{ margin: 0, fontSize: 17, color: "#ffffff" }}>Ad Spaces, Dimensions &amp; Performance</h2>
                <span style={{ fontSize: 12, color: "#b8a8e8" }}>
                  Copy any slot&apos;s exact embed snippet or open the Custom Dimension Builder to add a new size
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
                <Plus className="w-3.5 h-3.5" /> New Custom Size
              </button>
            </div>

            {loading ? (
              <div style={{ color: "#d8ccec", padding: 12 }}>Loading live ad space statistics…</div>
            ) : (
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, minWidth: 780 }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid #4f3b84", color: "#b8a8e8", textAlign: "left" }}>
                    <th style={{ padding: "8px 10px" }}>Ad Space</th>
                    <th style={{ padding: "8px 10px" }}>Dimensions</th>
                    <th style={{ padding: "8px 10px" }}>Impressions</th>
                    <th style={{ padding: "8px 10px" }}>Clicks / CTR</th>
                    <th style={{ padding: "8px 10px" }}>Usage Share</th>
                    <th style={{ padding: "8px 10px" }}>Est. Rev</th>
                    <th style={{ padding: "8px 10px" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {placements.map((p) => {
                    const w = Number(p.width || (p.placementId.includes("leaderboard") ? 728 : 300));
                    const h = Number(p.height || (p.placementId.includes("leaderboard") ? 90 : 250));
                    const sharePct = totals.impressions > 0 ? Math.round((p.impressions / totals.impressions) * 100) : 0;
                    const slotRev = (p.impressions / 1000) * DEFAULT_CPM_USD;
                    const ctrDisplay = p.impressions > 0 ? `${((p.clicks / p.impressions) * 100).toFixed(2)}%` : "0.00%";
                    const snippet = buildEmbedSnippet(p.publisherId || "pub_panorama", p.placementId, apiUrl, w, h);
                    const canResize = Boolean(p.ownerWallet && (p.ownerWallet === ctx.ownerKey || p.ownerWallet === ctx.solanaWallet));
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
                        <td style={{ padding: "10px", fontWeight: 700, color: "#ffffff" }}>
                          {p.impressions.toLocaleString()}
                          <div style={{ fontSize: 11, color: "#b8a8e8", fontWeight: 400 }}>
                            {p.proofsVerified} PoI verified
                          </div>
                        </td>
                        <td style={{ padding: "10px", color: "#e5dcf5" }}>
                          {p.clicks.toLocaleString()} <span style={{ color: "#93c5fd" }}>({ctrDisplay})</span>
                        </td>
                        <td style={{ padding: "10px", minWidth: 120 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                            <div style={{ flex: 1, height: 8, borderRadius: 999, background: "rgba(255,255,255,0.1)", overflow: "hidden" }}>
                              <div style={{ width: `${Math.max(sharePct, p.impressions > 0 ? 6 : 0)}%`, height: "100%", background: "#34d399" }} />
                            </div>
                            <span style={{ fontSize: 11.5, color: "#a7f3d0", width: 32 }}>{sharePct}%</span>
                          </div>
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
                            {canResize ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setEditingSlot({
                                    placementId: p.placementId,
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
                                <SlidersHorizontal className="w-3 h-3" /> Resize
                              </button>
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
        </div>
      ) : (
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
              <h2 style={{ margin: "0 0 4px 0", fontSize: 18, color: "#ffffff" }}>Set Your Own Ad-Space Dimensions</h2>
              <p style={{ margin: 0, fontSize: 13, color: "#d8ccec" }}>
                Pick a standard size or enter any custom width (100–1200 px) and height (50–1200 px). Your new ad space
                saves live to Panorama and immediately appears for advertisers to bid on.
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

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10 }}>
              <label style={{ display: "grid", gap: 5, fontSize: 12.5, color: "#e8dff7" }}>
                Ad Space / Site Name *
                <input
                  required
                  type="text"
                  value={siteName}
                  onChange={(e) => setSiteName(e.target.value)}
                  placeholder="e.g. TechBrief Sidebar"
                  style={{ padding: "9px 11px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }}
                />
              </label>

              <label style={{ display: "grid", gap: 5, fontSize: 12.5, color: "#e8dff7" }}>
                Website Domain *
                <input
                  required
                  type="text"
                  value={siteDomain}
                  onChange={(e) => setSiteDomain(e.target.value)}
                  placeholder="yoursite.com"
                  style={{ padding: "9px 11px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }}
                />
              </label>

              <label style={{ display: "grid", gap: 5, fontSize: 12.5, color: "#e8dff7" }}>
                Floor CPM Price ($)
                <input
                  type="number"
                  min={0}
                  max={5000}
                  step="0.25"
                  value={floorCpm}
                  onChange={(e) => setFloorCpm(e.target.value)}
                  style={{ padding: "9px 11px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }}
                />
              </label>

              <label style={{ display: "grid", gap: 5, fontSize: 12.5, color: "#e8dff7" }}>
                Category
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  style={{ padding: "9px 11px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }}
                >
                  <option>Media &amp; News</option>
                  <option>Ecommerce &amp; Retail</option>
                  <option>Finance &amp; Crypto</option>
                  <option>Tech &amp; SaaS</option>
                  <option>Lifestyle &amp; Creator</option>
                </select>
              </label>
            </div>

            {createError ? <div style={{ color: "#fca5a5", fontSize: 13 }}>{createError}</div> : null}

            <button
              type="submit"
              disabled={creatingSpace}
              style={{
                borderRadius: 10,
                border: "none",
                padding: "11px 18px",
                background: "#34d399",
                color: "#092119",
                fontWeight: 800,
                fontSize: 14,
                cursor: creatingSpace ? "not-allowed" : "pointer",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
              }}
            >
              <Plus className="w-4 h-4" />
              {creatingSpace ? "Creating Ad Space…" : `Create ${customWidth}×${customHeight} Ad Space & Get Code`}
            </button>
          </form>

          <div style={{ display: "grid", gap: 14 }}>
            <AdDimensionBlueprint
              width={customWidth}
              height={customHeight}
              siteLabel={siteName || siteDomain || "Your Ad Space"}
              accent="#34d399"
            />

            {createdSnippet ? (
              <div
                style={{
                  border: "1px solid #34d399",
                  borderRadius: 14,
                  background: "rgba(10, 4, 28, 0.92)",
                  padding: 16,
                  display: "grid",
                  gap: 8,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: 12.5, fontWeight: 700, color: "#6ee7b7", display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <Code2 className="w-4 h-4" /> Live Embed Tag ({createdSnippet.width}×{createdSnippet.height})
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopySnippet(createdSnippet.placementId, createdSnippet.snippet)}
                    style={{
                      borderRadius: 7,
                      border: "1px solid #34d399",
                      padding: "5px 10px",
                      background: "rgba(16,185,129,0.18)",
                      color: "#a7f3d0",
                      fontSize: 12,
                      cursor: "pointer",
                    }}
                  >
                    {copiedId === createdSnippet.placementId ? "Copied!" : "Copy HTML"}
                  </button>
                </div>
                <pre
                  style={{
                    margin: 0,
                    padding: 10,
                    borderRadius: 8,
                    background: "#09041c",
                    color: "#e9e2fb",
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
        <span style={{ color: "#b8a8e8", fontWeight: 600 }}>Full On-Chain &amp; Original Tools:</span>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          <Link href="/marketplace/self-serve" style={{ color: "#6ee7b7", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 4 }}>
            <Store className="w-3.5 h-3.5" /> SIWS Self-Serve Console
          </Link>
          <Link href="/marketplace/splits" style={{ color: "#93c5fd", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 4 }}>
            <Split className="w-3.5 h-3.5" /> Solana Revenue Splits
          </Link>
          <Link href="/marketplace/offers" style={{ color: "#e9e2fb", textDecoration: "none" }}>
            On-Chain Offers
          </Link>
          <Link href="/marketplace/protocol-status" style={{ color: "#e9e2fb", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 4 }}>
            <Activity className="w-3.5 h-3.5" /> Protocol Status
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
      title="Publisher Revenue & Ad Space Dashboard"
      subtitle="Monitor real-time ad earnings, traffic trends, and ad space usage — or design custom pixel dimensions for your website."
    >
      {(ctx) => <PublisherWorkspaceBody ctx={ctx} />}
    </WorkspaceShell>
  );
}
