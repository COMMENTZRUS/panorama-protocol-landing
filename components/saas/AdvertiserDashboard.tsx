"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clapperboard,
  ExternalLink,
  Gavel,
  MousePointerClick,
  Plus,
  Send,
  TrendingUp,
} from "lucide-react";
import { WorkspaceShell, WorkspaceUserContext } from "@/components/saas/WorkspaceShell";
import { RfvRequestItem, RfvSubmissionItem } from "@/components/saas/CreatorDashboard";
import { resolveSaasApiUrl } from "@/lib/saasRoles";
import { sanitizeExternalUrl } from "@/lib/security";

interface PlacementAnalyticsRow {
  placementId: string;
  name: string;
  publisherId: string | null;
  lifecycleStatus: string;
  partnerSiteUrl: string | null;
  impressions: number;
  clicks: number;
  ctr: number;
  proofsPending: number;
  proofsVerified: number;
  lastImpressionAt: string | null;
}

interface OpenPlacementItem {
  id: string;
  name: string;
  publisherId: string;
  publisherName: string;
  domain: string;
  category: string;
  format: string;
  floorOverride: number;
}

function AdvertiserWorkspaceBody({ ctx }: { ctx: WorkspaceUserContext }) {
  const apiUrl = useMemo(() => resolveSaasApiUrl(), []);
  const [tab, setTab] = useState<"ctr" | "spaces" | "rfv">("ctr");
  const [placementsAnalytics, setPlacementsAnalytics] = useState<PlacementAnalyticsRow[]>([]);
  const [openSpaces, setOpenSpaces] = useState<OpenPlacementItem[]>([]);
  const [totals, setTotals] = useState({ impressions: 0, clicks: 0, proofsPending: 0, proofsVerified: 0 });
  const [myRfvs, setMyRfvs] = useState<RfvRequestItem[]>([]);
  const [incomingSubs, setIncomingSubs] = useState<RfvSubmissionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Quick Bid Drawer State
  const [bidTarget, setBidTarget] = useState<{ id: string; name: string; floor: number } | null>(null);
  const [bidCpm, setBidCpm] = useState("4.50");
  const [bidBudget, setBidBudget] = useState("100");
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

  // Combine self-serve open placements + active catalog publisher spaces so advertisers see all biddable inventory
  const allBiddableSpaces = useMemo(() => {
    const byId = new Map<
      string,
      { id: string; name: string; site: string; format: string; impressions: number; floorCpm: number; instant: boolean }
    >();
    for (const s of openSpaces) {
      byId.set(s.id, {
        id: s.id,
        name: s.name,
        site: s.domain || s.publisherName || "Open Network",
        format: s.format || "display",
        impressions: 0,
        floorCpm: Number(s.floorOverride || 1.5),
        instant: true,
      });
    }
    for (const a of placementsAnalytics) {
      const existing = byId.get(a.placementId);
      if (existing) {
        existing.impressions = a.impressions;
      } else if (a.lifecycleStatus === "active") {
        byId.set(a.placementId, {
          id: a.placementId,
          name: a.name,
          site: a.partnerSiteUrl ? a.partnerSiteUrl.replace(/^https?:\/\//, "") : a.publisherId || "Partner Network",
          format: a.placementId.includes("300x250")
            ? "300×250 Display"
            : a.placementId.includes("leaderboard")
              ? "728×90 Leaderboard"
              : "Display",
          impressions: a.impressions,
          floorCpm: 2.5,
          instant: false,
        });
      }
    }
    return Array.from(byId.values());
  }, [openSpaces, placementsAnalytics]);

  const avgCtr = totals.impressions > 0 ? ((totals.clicks / totals.impressions) * 100).toFixed(2) : "0.00";

  const handleQueueBid = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bidTarget) return;
    setBidNotice(
      `Bid drafted: $${bidCpm} CPM (Budget $${bidBudget}) on "${bidTarget.name}". Continue to the Banner & Wallet Launcher to upload your creative and go live.`
    );
  };

  const handlePostRfv = async (e: React.FormEvent) => {
    e.preventDefault();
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
      setRfvMessage(`Published "${json?.data?.title}"! UGC creators can now see and submit videos to your brief on the Creator RFV Board.`);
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
      if (res.ok) {
        await loadData();
      }
    } catch {
      // ignore transient error
    }
  };

  return (
    <div style={{ display: "grid", gap: 20 }}>
      {/* KPI Summary Strip */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
          gap: 12,
        }}
      >
        <div style={{ border: "1px solid #4f3b84", borderRadius: 14, background: "rgba(31,14,78,0.9)", padding: 16 }}>
          <div style={{ fontSize: 12, color: "#b8a8e8", display: "flex", alignItems: "center", gap: 6 }}>
            <MousePointerClick className="w-4 h-4 text-sky-400" /> Click-Through Rate (CTR)
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: "#93c5fd", marginTop: 4 }}>{avgCtr}%</div>
          <div style={{ fontSize: 12, color: "#c9bce9" }}>
            {totals.clicks.toLocaleString()} total clicks across network
          </div>
        </div>

        <div style={{ border: "1px solid #4f3b84", borderRadius: 14, background: "rgba(31,14,78,0.9)", padding: 16 }}>
          <div style={{ fontSize: 12, color: "#b8a8e8", display: "flex", alignItems: "center", gap: 6 }}>
            <TrendingUp className="w-4 h-4 text-emerald-400" /> Ad Impressions Delivered
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: "#ffffff", marginTop: 4 }}>
            {totals.impressions.toLocaleString()}
          </div>
          <div style={{ fontSize: 12, color: "#c9bce9" }}>
            {totals.proofsVerified} PoI verified · {totals.proofsPending} queued
          </div>
        </div>

        <div style={{ border: "1px solid #4f3b84", borderRadius: 14, background: "rgba(31,14,78,0.9)", padding: 16 }}>
          <div style={{ fontSize: 12, color: "#b8a8e8", display: "flex", alignItems: "center", gap: 6 }}>
            <Gavel className="w-4 h-4 text-amber-300" /> Available Spaces to Bid On
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: "#ffffff", marginTop: 4 }}>
            {allBiddableSpaces.length}
          </div>
          <div style={{ fontSize: 12, color: "#c9bce9" }}>Active publisher &amp; open-network slots</div>
        </div>

        <div style={{ border: "1px solid #4f3b84", borderRadius: 14, background: "rgba(31,14,78,0.9)", padding: 16 }}>
          <div style={{ fontSize: 12, color: "#b8a8e8", display: "flex", alignItems: "center", gap: 6 }}>
            <Clapperboard className="w-4 h-4 text-pink-400" /> Active Brand RFVs
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: "#f9a8d4", marginTop: 4 }}>{myRfvs.length}</div>
          <div style={{ fontSize: 12, color: "#c9bce9" }}>{incomingSubs.length} creator video submissions</div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {[
            { id: "ctr", label: "Click-Through Data (CTR)" },
            { id: "spaces", label: `Available Ad Space to Bid On (${allBiddableSpaces.length})` },
            { id: "rfv", label: `Request UGC Videos / RFV (${incomingSubs.length} pitches)` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as "ctr" | "spaces" | "rfv")}
              style={{
                borderRadius: 10,
                border: tab === t.id ? "1px solid #60a5fa" : "1px solid #4f3b84",
                padding: "9px 15px",
                background: tab === t.id ? "rgba(59, 130, 246, 0.22)" : "rgba(31,14,78,0.7)",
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
          Upload Banner &amp; Launch Ad →
        </Link>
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

      {tab === "ctr" ? (
        <div
          style={{
            border: "1px solid #4f3b84",
            borderRadius: 14,
            background: "rgba(31, 14, 78, 0.9)",
            padding: 18,
            overflowX: "auto",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, flexWrap: "wrap", gap: 8 }}>
            <h2 style={{ margin: 0, fontSize: 18, color: "#ffffff" }}>Live Click-Through &amp; Impression Performance</h2>
            <button
              type="button"
              onClick={() => void loadData()}
              style={{
                borderRadius: 8,
                border: "1px solid #5e499c",
                padding: "6px 11px",
                background: "transparent",
                color: "#d8ccec",
                cursor: "pointer",
                fontSize: 12,
              }}
            >
              Refresh Stats
            </button>
          </div>

          {loading ? (
            <div style={{ color: "#d8ccec", padding: 12 }}>Loading live click-through analytics…</div>
          ) : (
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, minWidth: 680 }}>
              <thead>
                <tr style={{ borderBottom: "1px solid #4f3b84", color: "#b8a8e8", textAlign: "left" }}>
                  <th style={{ padding: "8px 10px" }}>Placement / Channel</th>
                  <th style={{ padding: "8px 10px" }}>Impressions</th>
                  <th style={{ padding: "8px 10px" }}>Clicks</th>
                  <th style={{ padding: "8px 10px" }}>Click-Through Rate (CTR)</th>
                  <th style={{ padding: "8px 10px" }}>Last Activity</th>
                  <th style={{ padding: "8px 10px" }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {placementsAnalytics.map((row) => {
                  const ctrNum = row.impressions > 0 ? (row.clicks / row.impressions) * 100 : 0;
                  return (
                    <tr key={row.placementId} style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
                      <td style={{ padding: "10px" }}>
                        <div style={{ fontWeight: 700, color: "#ffffff" }}>{row.name}</div>
                        <div style={{ fontSize: 11.5, color: "#b8a8e8" }}>
                          {row.partnerSiteUrl ? row.partnerSiteUrl.replace(/^https?:\/\//, "") : row.placementId}
                        </div>
                      </td>
                      <td style={{ padding: "10px", fontWeight: 700, color: "#ffffff" }}>
                        {row.impressions.toLocaleString()}
                      </td>
                      <td style={{ padding: "10px", fontWeight: 700, color: "#93c5fd" }}>
                        {row.clicks.toLocaleString()}
                      </td>
                      <td style={{ padding: "10px", minWidth: 150 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <div
                            style={{
                              flex: 1,
                              height: 8,
                              borderRadius: 999,
                              background: "rgba(255,255,255,0.1)",
                              overflow: "hidden",
                            }}
                          >
                            <div
                              style={{
                                width: `${Math.min(100, Math.max(ctrNum * 10, row.clicks > 0 ? 8 : 0))}%`,
                                height: "100%",
                                background: "#60a5fa",
                              }}
                            />
                          </div>
                          <span style={{ fontSize: 12.5, fontWeight: 700, color: "#93c5fd", width: 48 }}>
                            {ctrNum.toFixed(2)}%
                          </span>
                        </div>
                      </td>
                      <td style={{ padding: "10px", fontSize: 12, color: "#c9bce9" }}>
                        {row.lastImpressionAt ? row.lastImpressionAt.slice(0, 10) : "Ready for traffic"}
                      </td>
                      <td style={{ padding: "10px" }}>
                        <button
                          type="button"
                          onClick={() => {
                            setBidTarget({ id: row.placementId, name: row.name, floor: 2.5 });
                            setBidNotice(null);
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
      ) : tab === "spaces" ? (
        <div style={{ display: "grid", gap: 16 }}>
          {/* Quick Bid Drawer */}
          {bidTarget ? (
            <form
              onSubmit={handleQueueBid}
              style={{
                border: "2px solid #60a5fa",
                borderRadius: 14,
                background: "rgba(28, 17, 84, 0.96)",
                padding: 18,
                display: "grid",
                gap: 12,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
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
                  style={{
                    borderRadius: 8,
                    border: "1px solid #6d58a8",
                    padding: "5px 10px",
                    background: "transparent",
                    color: "#d8ccec",
                    cursor: "pointer",
                    fontSize: 12,
                  }}
                >
                  Close
                </button>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10 }}>
                <label style={{ display: "grid", gap: 5, fontSize: 12.5, color: "#e8dff7" }}>
                  Your Bid (CPM $)
                  <input
                    required
                    type="number"
                    step="0.25"
                    min="0.5"
                    value={bidCpm}
                    onChange={(e) => setBidCpm(e.target.value)}
                    style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #5e499c", background: "#150936", color: "#fff" }}
                  />
                </label>
                <label style={{ display: "grid", gap: 5, fontSize: 12.5, color: "#e8dff7" }}>
                  Campaign Budget ($)
                  <input
                    required
                    type="number"
                    min="10"
                    value={bidBudget}
                    onChange={(e) => setBidBudget(e.target.value)}
                    style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #5e499c", background: "#150936", color: "#fff" }}
                  />
                </label>
                <label style={{ display: "grid", gap: 5, fontSize: 12.5, color: "#e8dff7" }}>
                  Ad Headline
                  <input
                    required
                    type="text"
                    value={bidHeadline}
                    onChange={(e) => setBidHeadline(e.target.value)}
                    placeholder="e.g. Summer Launch — 20% Off"
                    style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #5e499c", background: "#150936", color: "#fff" }}
                  />
                </label>
                <label style={{ display: "grid", gap: 5, fontSize: 12.5, color: "#e8dff7" }}>
                  Destination Link (https://)
                  <input
                    required
                    type="url"
                    value={bidUrl}
                    onChange={(e) => setBidUrl(e.target.value)}
                    placeholder="https://yourstore.com"
                    style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #5e499c", background: "#150936", color: "#fff" }}
                  />
                </label>
              </div>

              {bidNotice ? (
                <div
                  style={{
                    borderRadius: 9,
                    border: "1px solid #34d399",
                    background: "rgba(16, 185, 129, 0.15)",
                    padding: "10px 12px",
                    color: "#a7f3d0",
                    fontSize: 13,
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 8,
                  }}
                >
                  <span>{bidNotice}</span>
                  <Link
                    href="/marketplace/self-serve"
                    style={{
                      borderRadius: 7,
                      padding: "6px 12px",
                      background: "#34d399",
                      color: "#092119",
                      fontWeight: 800,
                      textDecoration: "none",
                      fontSize: 12.5,
                    }}
                  >
                    Upload Creative &amp; Go Live →
                  </Link>
                </div>
              ) : null}

              <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
                <button
                  type="submit"
                  style={{
                    borderRadius: 9,
                    border: "none",
                    padding: "9px 16px",
                    background: "#60a5fa",
                    color: "#0b1936",
                    fontWeight: 800,
                    cursor: "pointer",
                  }}
                >
                  Lock Bid &amp; Preview Launch
                </button>
              </div>
            </form>
          ) : null}

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))",
              gap: 14,
            }}
          >
            {allBiddableSpaces.map((space) => (
              <div
                key={space.id}
                style={{
                  border: "1px solid #4f3b84",
                  borderRadius: 14,
                  background: "rgba(31, 14, 78, 0.9)",
                  padding: 16,
                  display: "grid",
                  gap: 10,
                  alignContent: "space-between",
                }}
              >
                <div style={{ display: "grid", gap: 6 }}>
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
                    <span style={{ fontSize: 13, fontWeight: 800, color: "#f4ecd8" }}>
                      Floor ${space.floorCpm.toFixed(2)} CPM
                    </span>
                  </div>
                  <h3 style={{ margin: 0, fontSize: 16, color: "#ffffff" }}>{space.name}</h3>
                  <div style={{ fontSize: 12.5, color: "#c9bce9" }}>
                    Site: <strong>{space.site}</strong> · Format: {space.format}
                  </div>
                  <div style={{ fontSize: 12, color: "#b8a8e8" }}>
                    Recent Traffic: <strong>{space.impressions.toLocaleString()}</strong> live impressions
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setBidTarget({ id: space.id, name: space.name, floor: space.floorCpm });
                    setBidCpm(Math.max(space.floorCpm + 1, 2.5).toFixed(2));
                    setBidNotice(null);
                  }}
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
                  Bid on This Space →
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
              borderRadius: 14,
              background: "rgba(31, 14, 78, 0.92)",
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
                Briefs posted here appear immediately on every UGC Creator&apos;s RFV Board so creators can pitch and
                submit videos for your brand.
              </p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 10 }}>
              <label style={{ display: "grid", gap: 5, fontSize: 12.5, color: "#e8dff7" }}>
                Brand Name *
                <input
                  required
                  type="text"
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder="e.g. Peak Athletics"
                  style={{ padding: "9px 11px", borderRadius: 8, border: "1px solid #5e499c", background: "#150936", color: "#fff" }}
                />
              </label>

              <label style={{ display: "grid", gap: 5, fontSize: 12.5, color: "#e8dff7" }}>
                Video Request Title *
                <input
                  required
                  type="text"
                  value={rfvTitle}
                  onChange={(e) => setRfvTitle(e.target.value)}
                  placeholder="e.g. 30-Second Unboxing & Product Review"
                  style={{ padding: "9px 11px", borderRadius: 8, border: "1px solid #5e499c", background: "#150936", color: "#fff" }}
                />
              </label>

              <label style={{ display: "grid", gap: 5, fontSize: 12.5, color: "#e8dff7" }}>
                Payout per Approved Video ($) *
                <input
                  required
                  type="number"
                  min="10"
                  max="100000"
                  value={rfvBounty}
                  onChange={(e) => setRfvBounty(e.target.value)}
                  style={{ padding: "9px 11px", borderRadius: 8, border: "1px solid #5e499c", background: "#150936", color: "#fff" }}
                />
              </label>

              <label style={{ display: "grid", gap: 5, fontSize: 12.5, color: "#e8dff7" }}>
                Creator Revenue Share (%)
                <input
                  type="number"
                  min="0"
                  max="50"
                  step="0.5"
                  value={rfvRevShare}
                  onChange={(e) => setRfvRevShare(e.target.value)}
                  style={{ padding: "9px 11px", borderRadius: 8, border: "1px solid #5e499c", background: "#150936", color: "#fff" }}
                />
              </label>

              <label style={{ display: "grid", gap: 5, fontSize: 12.5, color: "#e8dff7" }}>
                Category
                <select
                  value={rfvCategory}
                  onChange={(e) => setRfvCategory(e.target.value)}
                  style={{ padding: "9px 11px", borderRadius: 8, border: "1px solid #5e499c", background: "#150936", color: "#fff" }}
                >
                  <option>Ecommerce & Brand</option>
                  <option>Beauty & Ecommerce</option>
                  <option>Fintech & Crypto</option>
                  <option>Food & Beverage</option>
                  <option>Media & News</option>
                </select>
              </label>

              <label style={{ display: "grid", gap: 5, fontSize: 12.5, color: "#e8dff7" }}>
                Video Format
                <select
                  value={rfvFormat}
                  onChange={(e) => setRfvFormat(e.target.value)}
                  style={{ padding: "9px 11px", borderRadius: 8, border: "1px solid #5e499c", background: "#150936", color: "#fff" }}
                >
                  <option>9:16 Vertical (Reels / TikTok / Shorts)</option>
                  <option>16:9 Landscape (YouTube / Streamy)</option>
                  <option>1:1 Square Feed Ad</option>
                </select>
              </label>
            </div>

            <label style={{ display: "grid", gap: 5, fontSize: 12.5, color: "#e8dff7" }}>
              Creative Brief &amp; Talking Points *
              <textarea
                required
                rows={3}
                value={rfvBrief}
                onChange={(e) => setRfvBrief(e.target.value)}
                placeholder="Describe what you want creators to film, key benefits to mention, and tone…"
                style={{ padding: "9px 11px", borderRadius: 8, border: "1px solid #5e499c", background: "#150936", color: "#fff", resize: "vertical" }}
              />
            </label>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
              <label style={{ display: "grid", gap: 5, fontSize: 12.5, color: "#e8dff7" }}>
                Deliverables (one per line)
                <textarea
                  rows={2}
                  value={rfvDeliverables}
                  onChange={(e) => setRfvDeliverables(e.target.value)}
                  style={{ padding: "9px 11px", borderRadius: 8, border: "1px solid #5e499c", background: "#150936", color: "#fff" }}
                />
              </label>
              <label style={{ display: "grid", gap: 5, fontSize: 12.5, color: "#e8dff7" }}>
                Product / Brand Reference Link (optional https://)
                <input
                  type="url"
                  value={rfvRefUrl}
                  onChange={(e) => setRfvRefUrl(e.target.value)}
                  placeholder="https://yourbrand.com/product"
                  style={{ padding: "9px 11px", borderRadius: 8, border: "1px solid #5e499c", background: "#150936", color: "#fff" }}
                />
              </label>
            </div>

            {rfvMessage ? (
              <div style={{ color: "#6ee7b7", fontSize: 13.5 }}>{rfvMessage}</div>
            ) : null}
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

          {/* Incoming Creator Video Submissions */}
          <div
            style={{
              border: "1px solid #4f3b84",
              borderRadius: 14,
              background: "rgba(31, 14, 78, 0.9)",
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
                No creator video submissions yet. Once creators pitch on your RFVs, you can watch and approve them right
                here.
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
                        {sub.pitchNote ? (
                          <div style={{ fontSize: 12.5, color: "#d8ccec" }}>{sub.pitchNote}</div>
                        ) : null}
                        {safeLink ? (
                          <a
                            href={safeLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ color: "#93c5fd", fontSize: 12.5, display: "inline-flex", alignItems: "center", gap: 4 }}
                          >
                            Watch submitted video <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : null}
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                        {sub.status === "approved" ? (
                          <span
                            style={{
                              padding: "5px 12px",
                              borderRadius: 999,
                              background: "rgba(16,185,129,0.2)",
                              color: "#6ee7b7",
                              fontSize: 12,
                              fontWeight: 700,
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4,
                            }}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Approved
                          </span>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => void handleReviewSubmission(sub.id, "approved")}
                              style={{
                                borderRadius: 8,
                                border: "none",
                                padding: "7px 12px",
                                background: "#34d399",
                                color: "#092119",
                                fontWeight: 800,
                                fontSize: 12.5,
                                cursor: "pointer",
                              }}
                            >
                              Approve Video
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleReviewSubmission(sub.id, "revision_requested")}
                              style={{
                                borderRadius: 8,
                                border: "1px solid #f59e0b",
                                padding: "7px 11px",
                                background: "transparent",
                                color: "#fcd34d",
                                fontWeight: 700,
                                fontSize: 12.5,
                                cursor: "pointer",
                              }}
                            >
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
    </div>
  );
}

export function AdvertiserDashboard() {
  return (
    <WorkspaceShell
      role="advertiser"
      title="Advertiser Performance & Bidding Dashboard"
      subtitle="Monitor live click-through data (CTR), bid on available publisher ad spaces, and post brand video requests (RFVs) for UGC creators."
    >
      {(ctx) => <AdvertiserWorkspaceBody ctx={ctx} />}
    </WorkspaceShell>
  );
}
