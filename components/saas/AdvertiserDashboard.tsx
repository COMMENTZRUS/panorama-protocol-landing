"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  Calculator,
  CheckCircle2,
  Clapperboard,
  ExternalLink,
  Gavel,
  MousePointerClick,
  Plus,
  RefreshCw,
  Send,
  ShoppingBag,
  Store,
  TrendingUp,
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

function AdvertiserWorkspaceBody({ ctx }: { ctx: WorkspaceUserContext }) {
  const apiUrl = useMemo(() => resolveSaasApiUrl(), []);
  const [tab, setTab] = useState<"ctr" | "spaces" | "rfv">("ctr");
  const [placementsAnalytics, setPlacementsAnalytics] = useState<PlacementAnalyticsRow[]>([]);
  const [daily, setDaily] = useState<DailyMetricPoint[]>([]);
  const [openSpaces, setOpenSpaces] = useState<OpenPlacementItem[]>([]);
  const [totals, setTotals] = useState({ impressions: 0, clicks: 0, proofsPending: 0, proofsVerified: 0 });
  const [myRfvs, setMyRfvs] = useState<RfvRequestItem[]>([]);
  const [incomingSubs, setIncomingSubs] = useState<RfvSubmissionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Interactive Reach & CTR Simulator
  const [simBudget, setSimBudget] = useState(250);
  const [simCpm, setSimCpm] = useState(5.0);
  const [simCtr, setSimCtr] = useState(1.8);

  // Space Size Filter + Bid Drawer State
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
  const [bidNotice, setBidNotice] = useState<string | null>(null);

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
      const [anRes, plRes, rfvRes, subRes] = await Promise.all([
        fetch(`${apiUrl}/v1/display/analytics`, { cache: "no-store" }),
        fetch(`${apiUrl}/v1/self-serve/placements`, { cache: "no-store" }),
        fetch(`${apiUrl}/v1/rfv/requests`, { cache: "no-store" }),
        fetch(`${apiUrl}/v1/rfv/submissions`, { cache: "no-store" }),
      ]);

      if (anRes.ok) {
        const anJson = await anRes.json();
        setTotals(anJson?.data?.totals || { impressions: 0, clicks: 0, proofsPending: 0, proofsVerified: 0 });
        setPlacementsAnalytics(Array.isArray(anJson?.data?.placements) ? anJson.data.placements : []);
        const rawSeries = Array.isArray(anJson?.data?.timeseries)
          ? anJson.data.timeseries
          : Array.isArray(anJson?.data?.daily)
            ? anJson.data.daily
            : [];
        setDaily(rawSeries.slice(-14));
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
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load advertiser data");
    } finally {
      setLoading(false);
    }
  }, [apiUrl]);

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

  const trendPoints = useMemo(
    () =>
      daily.map((d) => {
        const ctrPct = d.impressions > 0 ? ((d.clicks / d.impressions) * 100).toFixed(2) : "0.00";
        return {
          label: String(d.ts || "").slice(5, 10),
          primary: Number(d.impressions || 0),
          secondary: Number(d.clicks || 0),
          subLabel: `${ctrPct}% CTR`,
        };
      }),
    [daily]
  );

  const avgCtr = totals.impressions > 0 ? ((totals.clicks / totals.impressions) * 100).toFixed(2) : "0.00";
  const projectedImpressions = simCpm > 0 ? Math.round((simBudget / simCpm) * 1000) : 0;
  const projectedClicks = Math.round(projectedImpressions * (simCtr / 100));
  const projectedCpc = projectedClicks > 0 ? (simBudget / projectedClicks).toFixed(2) : "—";

  const openBidDrawer = (space: { id: string; name: string; floor: number; width: number; height: number }) => {
    setBidTarget(space);
    setBidCpm(Math.max(space.floor + 0.5, 2.5).toFixed(2));
    setBidWidth(space.width);
    setBidHeight(space.height);
    setBidNotice(null);
  };

  const handleQueueBid = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bidTarget) return;
    const estImps = Number(bidCpm) > 0 ? Math.round((Number(bidBudget) / Number(bidCpm)) * 1000) : 0;
    setBidNotice(
      `Bid locked: $${bidCpm} CPM · $${bidBudget} budget (~${estImps.toLocaleString()} est. impressions) at ${bidWidth}×${bidHeight} px on "${bidTarget.name}". Upload your banner in Self-Serve to launch live.`
    );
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

  return (
    <div style={{ display: "grid", gap: 20 }}>
      {/* KPI Glow Strip */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
        <KpiGlowCard
          icon={<MousePointerClick className="w-4 h-4" />}
          label="Click-Through Rate"
          value={`${avgCtr}%`}
          subtext={`${totals.clicks.toLocaleString()} live clicks across verified placements`}
          accent="#60a5fa"
          pill="Live CTR"
        />
        <KpiGlowCard
          icon={<TrendingUp className="w-4 h-4" />}
          label="Impressions Delivered"
          value={totals.impressions.toLocaleString()}
          subtext={`${totals.proofsVerified} PoI verified · ${totals.proofsPending} queued`}
          accent="#34d399"
          pill="PoI Tracked"
        />
        <KpiGlowCard
          icon={<Gavel className="w-4 h-4" />}
          label="Available Ad Spaces"
          value={`${allBiddableSpaces.length}`}
          subtext="Standard & custom pixel slots open for bidding"
          accent="#fbbf24"
          pill="Open Auction"
        />
        <KpiGlowCard
          icon={<Clapperboard className="w-4 h-4" />}
          label="UGC Creator RFVs"
          value={`${myRfvs.length}`}
          subtext={`${incomingSubs.length} creator video submissions ready to review`}
          accent="#f472b6"
          pill="Creator Briefs"
        />
      </div>

      {/* Navigation Tabs */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {[
            { id: "ctr", label: "Click-Through Data & Reach" },
            { id: "spaces", label: `Bid on Available Ad Space (${allBiddableSpaces.length})` },
            { id: "rfv", label: `Request UGC Videos / RFV (${incomingSubs.length})` },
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

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Link
            href="/marketplace/self-serve"
            style={{
              borderRadius: 9,
              border: "none",
              padding: "9px 14px",
              background: "#f4ecd8",
              color: "#1b0d42",
              textDecoration: "none",
              fontSize: 13,
              fontWeight: 800,
            }}
          >
            Upload Banner &amp; Launch Live →
          </Link>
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

      {error ? (
        <div style={{ borderRadius: 10, border: "1px solid #f87171", background: "rgba(239,68,68,0.14)", padding: "11px 14px", color: "#fecaca", fontSize: 13.5 }}>
          {error}
        </div>
      ) : null}

      {tab === "ctr" ? (
        <div style={{ display: "grid", gap: 18 }}>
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
                <h2 style={{ margin: 0, fontSize: 16.5, color: "#ffffff" }}>Daily Delivery &amp; Click-Through Curve</h2>
                <p style={{ margin: "2px 0 0", fontSize: 12, color: "#b8a8e8" }}>
                  Live network impressions with clicks &amp; daily CTR hover tooltips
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

          {/* Placement-by-Placement CTR Table */}
          <div
            style={{
              border: "1px solid rgba(139, 114, 214, 0.35)",
              borderRadius: 16,
              background: "rgba(25, 12, 66, 0.92)",
              padding: 18,
              overflowX: "auto",
            }}
          >
            <h2 style={{ margin: "0 0 12px 0", fontSize: 17, color: "#ffffff" }}>Click-Through Performance by Ad Space</h2>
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
                        <td style={{ padding: "10px", fontWeight: 700, color: "#ffffff" }}>
                          {row.impressions.toLocaleString()}
                        </td>
                        <td style={{ padding: "10px", fontWeight: 700, color: "#93c5fd" }}>
                          {row.clicks.toLocaleString()}
                        </td>
                        <td style={{ padding: "10px", minWidth: 150 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <div style={{ flex: 1, height: 8, borderRadius: 999, background: "rgba(255,255,255,0.1)", overflow: "hidden" }}>
                              <div style={{ width: `${Math.min(100, Math.max(ctrNum * 10, row.clicks > 0 ? 8 : 0))}%`, height: "100%", background: "#60a5fa" }} />
                            </div>
                            <span style={{ fontSize: 12.5, fontWeight: 700, color: "#93c5fd", width: 48 }}>
                              {ctrNum.toFixed(2)}%
                            </span>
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
                            Bid Here →
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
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

          {/* Interactive Bid + Custom Dimension Preview Drawer */}
          {bidTarget ? (
            <div
              style={{
                border: "2px solid #60a5fa",
                borderRadius: 16,
                background: "rgba(24, 15, 76, 0.96)",
                padding: 20,
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))",
                gap: 18,
                alignItems: "start",
              }}
            >
              <form onSubmit={handleQueueBid} style={{ display: "grid", gap: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                  <div>
                    <span style={{ fontSize: 11.5, fontWeight: 700, textTransform: "uppercase", color: "#93c5fd" }}>
                      Bid on Ad Space · Floor ${bidTarget.floor.toFixed(2)} CPM
                    </span>
                    <h3 style={{ margin: "2px 0 0", fontSize: 18, color: "#ffffff" }}>{bidTarget.name}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setBidTarget(null);
                      setBidNotice(null);
                    }}
                    style={{ borderRadius: 8, border: "1px solid #6d58a8", padding: "5px 10px", background: "transparent", color: "#d8ccec", cursor: "pointer", fontSize: 12 }}
                  >
                    Close
                  </button>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <label style={{ display: "grid", gap: 4, fontSize: 12.5, color: "#e8dff7" }}>
                    Your Bid (CPM $)
                    <input required type="number" step="0.25" min="0.5" value={bidCpm} onChange={(e) => setBidCpm(e.target.value)} style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }} />
                  </label>
                  <label style={{ display: "grid", gap: 4, fontSize: 12.5, color: "#e8dff7" }}>
                    Campaign Budget ($)
                    <input required type="number" min="10" value={bidBudget} onChange={(e) => setBidBudget(e.target.value)} style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }} />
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
                  Ad Headline
                  <input required type="text" value={bidHeadline} onChange={(e) => setBidHeadline(e.target.value)} placeholder="e.g. Summer Launch — 20% Off" style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }} />
                </label>

                <label style={{ display: "grid", gap: 4, fontSize: 12.5, color: "#e8dff7" }}>
                  Destination Link (https://)
                  <input required type="url" value={bidUrl} onChange={(e) => setBidUrl(e.target.value)} placeholder="https://yourstore.com" style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }} />
                </label>

                {bidNotice ? (
                  <div style={{ borderRadius: 10, border: "1px solid #34d399", background: "rgba(16,185,129,0.16)", padding: 12, color: "#a7f3d0", fontSize: 13, display: "grid", gap: 8 }}>
                    <span>{bidNotice}</span>
                    <Link
                      href="/marketplace/self-serve"
                      style={{
                        borderRadius: 8,
                        padding: "8px 12px",
                        background: "#34d399",
                        color: "#092119",
                        fontWeight: 800,
                        textDecoration: "none",
                        fontSize: 13,
                        textAlign: "center",
                      }}
                    >
                      Continue to Banner Uploader &amp; Go Live →
                    </Link>
                  </div>
                ) : null}

                <button
                  type="submit"
                  style={{
                    borderRadius: 9,
                    border: "none",
                    padding: "10px 16px",
                    background: "#60a5fa",
                    color: "#0b1936",
                    fontWeight: 800,
                    cursor: "pointer",
                  }}
                >
                  Lock Bid &amp; Preview Reach
                </button>
              </form>

              <AdDimensionBlueprint
                width={bidWidth}
                height={bidHeight}
                siteLabel={bidHeadline || bidTarget.name}
                accent="#60a5fa"
              />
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
                    padding: "9px 14px",
                    background: "#f4ecd8",
                    color: "#1b0d42",
                    fontWeight: 800,
                    fontSize: 13,
                    cursor: "pointer",
                  }}
                >
                  Bid on This {space.width}×{space.height} Space →
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* Request UGC Videos (RFV) Tab */
        <div style={{ display: "grid", gap: 18 }}>
          <form
            onSubmit={handlePostRfv}
            style={{
              border: "1px solid #594496",
              borderRadius: 16,
              background: "rgba(25, 12, 66, 0.94)",
              padding: 20,
              display: "grid",
              gap: 12,
            }}
          >
            <div>
              <h2 style={{ margin: "0 0 4px 0", fontSize: 18, color: "#ffffff", display: "flex", alignItems: "center", gap: 8 }}>
                <Plus className="w-5 h-5 text-pink-400" /> Post a Request for Video (RFV) to UGC Creators
              </h2>
              <p style={{ margin: 0, fontSize: 13.5, color: "#d8ccec" }}>
                Briefs published here appear live on every UGC Creator&apos;s RFV Board right away.
              </p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 10 }}>
              <label style={{ display: "grid", gap: 5, fontSize: 12.5, color: "#e8dff7" }}>
                Brand Name *
                <input required type="text" value={brandName} onChange={(e) => setBrandName(e.target.value)} placeholder="e.g. Peak Athletics" style={{ padding: "9px 11px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }} />
              </label>
              <label style={{ display: "grid", gap: 5, fontSize: 12.5, color: "#e8dff7" }}>
                Video Request Title *
                <input required type="text" value={rfvTitle} onChange={(e) => setRfvTitle(e.target.value)} placeholder="e.g. 30-Second Unboxing & Review" style={{ padding: "9px 11px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }} />
              </label>
              <label style={{ display: "grid", gap: 5, fontSize: 12.5, color: "#e8dff7" }}>
                Payout per Approved Video ($) *
                <input required type="number" min="10" max="100000" value={rfvBounty} onChange={(e) => setRfvBounty(e.target.value)} style={{ padding: "9px 11px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }} />
              </label>
              <label style={{ display: "grid", gap: 5, fontSize: 12.5, color: "#e8dff7" }}>
                Creator Revenue Share (%)
                <input type="number" min="0" max="50" step="0.5" value={rfvRevShare} onChange={(e) => setRfvRevShare(e.target.value)} style={{ padding: "9px 11px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }} />
              </label>
              <label style={{ display: "grid", gap: 5, fontSize: 12.5, color: "#e8dff7" }}>
                Category
                <select value={rfvCategory} onChange={(e) => setRfvCategory(e.target.value)} style={{ padding: "9px 11px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }}>
                  <option>Ecommerce &amp; Brand</option>
                  <option>Beauty &amp; Ecommerce</option>
                  <option>Fintech &amp; Crypto</option>
                  <option>Food &amp; Beverage</option>
                  <option>Media &amp; News</option>
                </select>
              </label>
              <label style={{ display: "grid", gap: 5, fontSize: 12.5, color: "#e8dff7" }}>
                Video Format
                <select value={rfvFormat} onChange={(e) => setRfvFormat(e.target.value)} style={{ padding: "9px 11px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }}>
                  <option>9:16 Vertical (Reels / TikTok / Shorts)</option>
                  <option>16:9 Landscape (YouTube / Streamy)</option>
                  <option>1:1 Square Feed Ad</option>
                </select>
              </label>
            </div>

            <label style={{ display: "grid", gap: 5, fontSize: 12.5, color: "#e8dff7" }}>
              Creative Brief &amp; Talking Points *
              <textarea required rows={3} value={rfvBrief} onChange={(e) => setRfvBrief(e.target.value)} placeholder="Describe what creators should film, key product benefits, and hook…" style={{ padding: "9px 11px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff", resize: "vertical" }} />
            </label>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
              <label style={{ display: "grid", gap: 5, fontSize: 12.5, color: "#e8dff7" }}>
                Deliverables (one per line)
                <textarea rows={2} value={rfvDeliverables} onChange={(e) => setRfvDeliverables(e.target.value)} style={{ padding: "9px 11px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }} />
              </label>
              <label style={{ display: "grid", gap: 5, fontSize: 12.5, color: "#e8dff7" }}>
                Brand Reference URL (optional https://)
                <input type="url" value={rfvRefUrl} onChange={(e) => setRfvRefUrl(e.target.value)} placeholder="https://yourbrand.com" style={{ padding: "9px 11px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }} />
              </label>
            </div>

            {rfvMessage ? <div style={{ color: "#6ee7b7", fontSize: 13.5 }}>{rfvMessage}</div> : null}
            {rfvError ? <div style={{ color: "#fca5a5", fontSize: 13.5 }}>{rfvError}</div> : null}

            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button
                type="submit"
                disabled={postingRfv}
                style={{
                  borderRadius: 9,
                  border: "none",
                  padding: "10px 18px",
                  background: "#f472b6",
                  color: "#160830",
                  fontWeight: 800,
                  cursor: postingRfv ? "not-allowed" : "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <Send className="w-4 h-4" />
                {postingRfv ? "Publishing RFV…" : "Publish Video Request to Creators"}
              </button>
            </div>
          </form>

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
            <h3 style={{ margin: 0, fontSize: 17, color: "#ffffff" }}>
              Incoming UGC Creator Submissions ({incomingSubs.length})
            </h3>
            {incomingSubs.length === 0 ? (
              <p style={{ margin: 0, fontSize: 13.5, color: "#d8ccec" }}>
                No creator video submissions yet. Once creators pitch on your RFVs, watch and approve them here.
              </p>
            ) : (
              <div style={{ display: "grid", gap: 10 }}>
                {incomingSubs.map((sub) => {
                  const safeLink = sanitizeExternalUrl(sub.videoUrl);
                  return (
                    <div
                      key={sub.id}
                      style={{
                        border: "1px solid rgba(255,255,255,0.1)",
                        borderRadius: 10,
                        padding: 14,
                        background: "rgba(15, 6, 40, 0.65)",
                        display: "flex",
                        flexWrap: "wrap",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 10,
                      }}
                    >
                      <div style={{ display: "grid", gap: 4 }}>
                        <div style={{ fontSize: 12, color: "#f9a8d4", fontWeight: 700 }}>
                          {sub.brandName} · {sub.creatorHandle} · ${sub.bountyUsd}
                        </div>
                        <div style={{ fontSize: 14.5, fontWeight: 700, color: "#ffffff" }}>{sub.rfvTitle}</div>
                        {sub.pitchNote ? <div style={{ fontSize: 12.5, color: "#d8ccec" }}>{sub.pitchNote}</div> : null}
                        {safeLink ? (
                          <a href={safeLink} target="_blank" rel="noopener noreferrer" style={{ color: "#93c5fd", fontSize: 12.5, display: "inline-flex", alignItems: "center", gap: 4 }}>
                            Watch submitted video <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : null}
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                        {sub.status === "approved" ? (
                          <span style={{ padding: "5px 12px", borderRadius: 999, background: "rgba(16,185,129,0.2)", color: "#6ee7b7", fontSize: 12, fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 4 }}>
                            <CheckCircle2 className="w-3.5 h-3.5" /> Approved
                          </span>
                        ) : (
                          <>
                            <button type="button" onClick={() => void handleReviewSubmission(sub.id, "approved")} style={{ borderRadius: 8, border: "none", padding: "7px 12px", background: "#34d399", color: "#092119", fontWeight: 800, fontSize: 12.5, cursor: "pointer" }}>
                              Approve Video
                            </button>
                            <button type="button" onClick={() => void handleReviewSubmission(sub.id, "revision_requested")} style={{ borderRadius: 8, border: "1px solid #f59e0b", padding: "7px 11px", background: "transparent", color: "#fcd34d", fontWeight: 700, fontSize: 12.5, cursor: "pointer" }}>
                              Request Revision
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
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
          <Link href="/marketplace/self-serve" style={{ color: "#93c5fd", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 4 }}>
            <Store className="w-3.5 h-3.5" /> Banner Uploader &amp; Live Ad Manager
          </Link>
          <Link href="/marketplace" style={{ color: "#e9e2fb", textDecoration: "none" }}>
            Open Auction Marketplace
          </Link>
          <Link href="/marketplace/purchases" style={{ color: "#e9e2fb", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 4 }}>
            <ShoppingBag className="w-3.5 h-3.5" /> Access Purchases
          </Link>
          <Link href="/demo" style={{ color: "#6ee7b7", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 4 }}>
            <Activity className="w-3.5 h-3.5" /> Live Ad Demo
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
      title="Advertiser Performance & Bidding Dashboard"
      subtitle="Inspect live click-through curves, forecast reach, bid on publisher ad spaces by exact pixel size, and request brand UGC videos."
    >
      {(ctx) => <AdvertiserWorkspaceBody ctx={ctx} />}
    </WorkspaceShell>
  );
}
