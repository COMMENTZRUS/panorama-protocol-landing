"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  Check,
  Code2,
  Copy,
  DollarSign,
  Eye,
  Layers,
  Plus,
  ShieldCheck,
  Split,
} from "lucide-react";
import { WorkspaceShell, WorkspaceUserContext } from "@/components/saas/WorkspaceShell";
import { resolveSaasApiUrl } from "@/lib/saasRoles";

interface PlacementAnalyticsRow {
  placementId: string;
  name: string;
  publisherId: string | null;
  lifecycleStatus: string;
  partnerSiteUrl: string | null;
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
}

const DEFAULT_CPM_USD = 8.0; // Illustrative publisher eCPM for estimated revenue display
const DEFAULT_SOL_PRICE_USD = 150;

function buildEmbedSnippet(placementId: string, apiUrl: string): string {
  return `<div data-panorama-placement="${placementId}" data-panorama-width="300" data-panorama-height="250" data-panorama-api="${apiUrl}"></div>\n<script async src="https://panoramaprotocol.com/embed/panorama-display-loader.js"></script>`;
}

function PublisherWorkspaceBody({ ctx }: { ctx: WorkspaceUserContext }) {
  const apiUrl = useMemo(() => resolveSaasApiUrl(), []);
  const [tab, setTab] = useState<"usage" | "trends" | "add">("usage");
  const [analytics, setAnalytics] = useState<DisplayAnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Quick ad space snippet builder state
  const [siteName, setSiteName] = useState("");
  const [siteDomain, setSiteDomain] = useState("");
  const [slotSize, setSlotSize] = useState("300x250");
  const [generatedSlotId, setGeneratedSlotId] = useState<string | null>(null);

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
  const daily = useMemo(() => (analytics?.daily || []).slice(-14), [analytics]);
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
  const maxDailyImpressions = useMemo(
    () => Math.max(1, ...daily.map((d) => Number(d.impressions || 0))),
    [daily]
  );

  const handleCopySnippet = async (placementId: string) => {
    try {
      await navigator.clipboard.writeText(buildEmbedSnippet(placementId, apiUrl));
      setCopiedId(placementId);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleGenerateSlot = (e: React.FormEvent) => {
    e.preventDefault();
    const slug = (siteName || siteDomain || "my-site")
      .toLowerCase()
      .replace(/^https?:\/\//, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 32);
    setGeneratedSlotId(`pub-${slug || "site"}-display-${slotSize}`);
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
            <DollarSign className="w-4 h-4 text-emerald-400" /> Estimated Ad Revenue
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: "#6ee7b7", marginTop: 4 }}>
            ${estRevenueUsd.toFixed(2)}
          </div>
          <div style={{ fontSize: 12, color: "#c9bce9" }}>
            ≈ {estRevenueSol.toFixed(4)} SOL @ ${DEFAULT_CPM_USD.toFixed(2)} eCPM
          </div>
        </div>

        <div style={{ border: "1px solid #4f3b84", borderRadius: 14, background: "rgba(31,14,78,0.9)", padding: 16 }}>
          <div style={{ fontSize: 12, color: "#b8a8e8", display: "flex", alignItems: "center", gap: 6 }}>
            <Eye className="w-4 h-4 text-sky-400" /> Live Impressions Served
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: "#ffffff", marginTop: 4 }}>
            {totals.impressions.toLocaleString()}
          </div>
          <div style={{ fontSize: 12, color: "#c9bce9" }}>
            {totals.clicks.toLocaleString()} clicks · {avgCtrPct}% avg CTR
          </div>
        </div>

        <div style={{ border: "1px solid #4f3b84", borderRadius: 14, background: "rgba(31,14,78,0.9)", padding: 16 }}>
          <div style={{ fontSize: 12, color: "#b8a8e8", display: "flex", alignItems: "center", gap: 6 }}>
            <Layers className="w-4 h-4 text-amber-300" /> Ad Space Usage
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: "#ffffff", marginTop: 4 }}>
            {utilizedSlotsCount} / {activeSlotsCount}
          </div>
          <div style={{ fontSize: 12, color: "#c9bce9" }}>
            {spaceUtilizationPct}% of active ad spaces receiving traffic
          </div>
        </div>

        <div style={{ border: "1px solid #4f3b84", borderRadius: 14, background: "rgba(31,14,78,0.9)", padding: 16 }}>
          <div style={{ fontSize: 12, color: "#b8a8e8", display: "flex", alignItems: "center", gap: 6 }}>
            <ShieldCheck className="w-4 h-4 text-emerald-400" /> Proof of Impression
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: "#ffffff", marginTop: 4 }}>
            {totals.proofsVerified} <span style={{ fontSize: 14, color: "#b8a8e8", fontWeight: 600 }}>verified</span>
          </div>
          <div style={{ fontSize: 12, color: "#c9bce9" }}>{totals.proofsPending} queued for PoI verification</div>
        </div>
      </div>

      {/* Tabs + Payout Link */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {[
            { id: "usage", label: "Revenue & Ad Space Usage" },
            { id: "trends", label: "Daily Traffic Stats" },
            { id: "add", label: "+ Add New Ad Space" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as "usage" | "trends" | "add")}
              style={{
                borderRadius: 10,
                border: tab === t.id ? "1px solid #34d399" : "1px solid #4f3b84",
                padding: "9px 15px",
                background: tab === t.id ? "rgba(16, 185, 129, 0.2)" : "rgba(31,14,78,0.7)",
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
            Claim Solana Revenue Splits →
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
            }}
          >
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

      {tab === "usage" ? (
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
            <h2 style={{ margin: 0, fontSize: 18, color: "#ffffff" }}>Ad Space Usage &amp; Revenue Breakdown</h2>
            <span style={{ fontSize: 12, color: "#b8a8e8" }}>
              Live rollup from <code>panorama-market-api</code>
            </span>
          </div>

          {loading ? (
            <div style={{ color: "#d8ccec", padding: 12 }}>Loading live ad space statistics…</div>
          ) : (
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, minWidth: 720 }}>
              <thead>
                <tr style={{ borderBottom: "1px solid #4f3b84", color: "#b8a8e8", textAlign: "left" }}>
                  <th style={{ padding: "8px 10px" }}>Ad Space / Placement</th>
                  <th style={{ padding: "8px 10px" }}>Impressions</th>
                  <th style={{ padding: "8px 10px" }}>Clicks / CTR</th>
                  <th style={{ padding: "8px 10px" }}>Usage Share</th>
                  <th style={{ padding: "8px 10px" }}>Est. Revenue</th>
                  <th style={{ padding: "8px 10px" }}>Embed Tag</th>
                </tr>
              </thead>
              <tbody>
                {placements.map((p) => {
                  const sharePct =
                    totals.impressions > 0 ? Math.round((p.impressions / totals.impressions) * 100) : 0;
                  const slotRev = (p.impressions / 1000) * DEFAULT_CPM_USD;
                  const ctrDisplay = p.impressions > 0 ? `${((p.clicks / p.impressions) * 100).toFixed(2)}%` : "0.00%";
                  return (
                    <tr key={p.placementId} style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
                      <td style={{ padding: "10px" }}>
                        <div style={{ fontWeight: 700, color: "#ffffff" }}>{p.name}</div>
                        <div style={{ fontSize: 11.5, color: "#b8a8e8" }}>
                          <code>{p.placementId}</code>
                          {p.partnerSiteUrl ? ` · ${p.partnerSiteUrl.replace(/^https?:\/\//, "")}` : ""}
                        </div>
                      </td>
                      <td style={{ padding: "10px", fontWeight: 700, color: "#ffffff" }}>
                        {p.impressions.toLocaleString()}
                        <div style={{ fontSize: 11, color: "#b8a8e8", fontWeight: 400 }}>
                          {p.proofsVerified} verified / {p.proofsPending} pending
                        </div>
                      </td>
                      <td style={{ padding: "10px", color: "#e5dcf5" }}>
                        {p.clicks.toLocaleString()} <span style={{ color: "#93c5fd" }}>({ctrDisplay})</span>
                      </td>
                      <td style={{ padding: "10px", minWidth: 130 }}>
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
                                width: `${Math.max(sharePct, p.impressions > 0 ? 6 : 0)}%`,
                                height: "100%",
                                background: "#34d399",
                              }}
                            />
                          </div>
                          <span style={{ fontSize: 12, color: "#a7f3d0", width: 34 }}>{sharePct}%</span>
                        </div>
                      </td>
                      <td style={{ padding: "10px", fontWeight: 700, color: "#6ee7b7" }}>${slotRev.toFixed(2)}</td>
                      <td style={{ padding: "10px" }}>
                        <button
                          type="button"
                          onClick={() => void handleCopySnippet(p.placementId)}
                          style={{
                            borderRadius: 7,
                            border: "1px solid #5e499c",
                            padding: "5px 10px",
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
                              <Copy className="w-3.5 h-3.5" /> Copy Code
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      ) : tab === "trends" ? (
        <div
          style={{
            border: "1px solid #4f3b84",
            borderRadius: 14,
            background: "rgba(31, 14, 78, 0.9)",
            padding: 20,
            display: "grid",
            gap: 14,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <BarChart3 className="w-5 h-5 text-emerald-400" />
            <h2 style={{ margin: 0, fontSize: 18, color: "#ffffff" }}>Daily Impression Volume (Last 14 Active Days)</h2>
          </div>

          {daily.length === 0 ? (
            <p style={{ margin: 0, color: "#d8ccec" }}>No daily impression history recorded yet.</p>
          ) : (
            <div style={{ display: "grid", gap: 8 }}>
              {daily.map((pt) => {
                const pct = Math.max(6, Math.round((pt.impressions / maxDailyImpressions) * 100));
                const dateLabel = String(pt.ts || "").slice(0, 10);
                return (
                  <div
                    key={pt.ts}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "92px 1fr 120px",
                      alignItems: "center",
                      gap: 10,
                      fontSize: 12.5,
                    }}
                  >
                    <span style={{ color: "#c9bce9", fontFamily: "monospace" }}>{dateLabel}</span>
                    <div
                      style={{
                        height: 16,
                        borderRadius: 6,
                        background: "rgba(255,255,255,0.08)",
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          width: `${pct}%`,
                          height: "100%",
                          background: "linear-gradient(90deg, #10b981, #34d399)",
                          borderRadius: 6,
                        }}
                      />
                    </div>
                    <span style={{ color: "#ffffff", textAlign: "right", fontWeight: 600 }}>
                      {pt.impressions} views · {pt.clicks} clicks
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div
          style={{
            border: "1px solid #4f3b84",
            borderRadius: 14,
            background: "rgba(31, 14, 78, 0.9)",
            padding: 20,
            display: "grid",
            gap: 14,
          }}
        >
          <div>
            <h2 style={{ margin: "0 0 4px 0", fontSize: 18, color: "#ffffff" }}>Create a New Website Ad Space</h2>
            <p style={{ margin: 0, fontSize: 13.5, color: "#d8ccec" }}>
              Enter your website details to generate a 1-line ad tag, or register directly on-chain with your Solana
              wallet in the Self-Serve Portal.
            </p>
          </div>

          <form onSubmit={handleGenerateSlot} style={{ display: "grid", gap: 12 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 10 }}>
              <label style={{ display: "grid", gap: 5, fontSize: 12.5, color: "#e8dff7" }}>
                Site or Newsletter Name *
                <input
                  required
                  type="text"
                  value={siteName}
                  onChange={(e) => setSiteName(e.target.value)}
                  placeholder="e.g. Daily Coffee Journal"
                  style={{
                    padding: "9px 11px",
                    borderRadius: 8,
                    border: "1px solid #5e499c",
                    background: "#150936",
                    color: "#ffffff",
                  }}
                />
              </label>

              <label style={{ display: "grid", gap: 5, fontSize: 12.5, color: "#e8dff7" }}>
                Website Domain *
                <input
                  required
                  type="text"
                  value={siteDomain}
                  onChange={(e) => setSiteDomain(e.target.value)}
                  placeholder="https://yoursite.com"
                  style={{
                    padding: "9px 11px",
                    borderRadius: 8,
                    border: "1px solid #5e499c",
                    background: "#150936",
                    color: "#ffffff",
                  }}
                />
              </label>

              <label style={{ display: "grid", gap: 5, fontSize: 12.5, color: "#e8dff7" }}>
                Ad Space Size
                <select
                  value={slotSize}
                  onChange={(e) => setSlotSize(e.target.value)}
                  style={{
                    padding: "9px 11px",
                    borderRadius: 8,
                    border: "1px solid #5e499c",
                    background: "#150936",
                    color: "#ffffff",
                  }}
                >
                  <option value="300x250">300 × 250 — Sidebar / In-Article Card</option>
                  <option value="728x90">728 × 90 — Top Leaderboard Banner</option>
                  <option value="320x100">320 × 100 — Mobile Banner</option>
                </select>
              </label>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
              <button
                type="submit"
                style={{
                  borderRadius: 9,
                  border: "none",
                  padding: "10px 16px",
                  background: "#34d399",
                  color: "#092119",
                  fontWeight: 800,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <Plus className="w-4 h-4" />
                Generate Embed Code
              </button>
              <Link
                href="/marketplace/self-serve"
                style={{
                  borderRadius: 9,
                  border: "1px solid #6d58a8",
                  padding: "10px 14px",
                  color: "#f4ecd8",
                  textDecoration: "none",
                  fontSize: 13.5,
                  fontWeight: 600,
                }}
              >
                Register Publisher On-Chain (SIWS) →
              </Link>
            </div>
          </form>

          {generatedSlotId ? (
            <div
              style={{
                borderRadius: 10,
                border: "1px solid #34d399",
                background: "rgba(10, 4, 28, 0.85)",
                padding: 14,
                display: "grid",
                gap: 8,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 12.5, fontWeight: 700, color: "#6ee7b7", display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <Code2 className="w-4 h-4" /> Paste this anywhere on your site (Payout Wallet: {ctx.solanaWallet ? `${ctx.solanaWallet.slice(0, 6)}…` : "Privy"})
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopySnippet(generatedSlotId)}
                  style={{
                    borderRadius: 7,
                    border: "1px solid #34d399",
                    padding: "5px 10px",
                    background: "rgba(16,185,129,0.16)",
                    color: "#a7f3d0",
                    fontSize: 12,
                    cursor: "pointer",
                  }}
                >
                  {copiedId === generatedSlotId ? "Copied!" : "Copy HTML"}
                </button>
              </div>
              <pre
                style={{
                  margin: 0,
                  padding: 10,
                  borderRadius: 8,
                  background: "#0b0520",
                  color: "#e9e2fb",
                  fontSize: 12,
                  overflowX: "auto",
                }}
              >
                {buildEmbedSnippet(generatedSlotId, apiUrl)}
              </pre>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

export function PublisherDashboard() {
  return (
    <WorkspaceShell
      role="publisher"
      title="Publisher Revenue & Ad Space Dashboard"
      subtitle="Track your live earnings, ad space usage, verified Proof-of-Impression traffic, and website embed snippets."
    >
      {(ctx) => <PublisherWorkspaceBody ctx={ctx} />}
    </WorkspaceShell>
  );
}
