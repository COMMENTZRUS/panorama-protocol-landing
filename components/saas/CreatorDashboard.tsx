"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  Calculator,
  CheckCircle2,
  Clock,
  DollarSign,
  ExternalLink,
  Film,
  RefreshCw,
  Save,
  Search,
  Send,
  Sparkles,
  Split,
  Trash2,
  UserCheck,
  Video,
} from "lucide-react";
import { WorkspaceShell, WorkspaceUserContext } from "@/components/saas/WorkspaceShell";
import {
  AspectRatioFrameBadge,
  DonutBreakdownChart,
  KpiGlowCard,
} from "@/components/saas/DashboardCharts";
import { resolveSaasApiUrl } from "@/lib/saasRoles";
import { sanitizeExternalUrl } from "@/lib/security";

export interface RfvRequestItem {
  id: string;
  brandName: string;
  title: string;
  category: string;
  format: string;
  durationSec: number;
  bountyUsd: number;
  revShareBps: number;
  currency: string;
  brief: string;
  deliverables: string[];
  referenceUrl: string | null;
  deadline: string;
  slotsAvailable: number;
  status: string;
  ownerKey: string;
  submissionCount: number;
  createdAt: string;
}

export interface RfvSubmissionItem {
  id: string;
  rfvId: string;
  rfvTitle: string;
  brandName: string;
  bountyUsd: number;
  creatorKey: string;
  creatorHandle: string;
  videoUrl: string;
  pitchNote: string;
  payoutWallet: string | null;
  status: "submitted" | "approved" | "revision_requested" | "rejected";
  createdAt: string;
}

const CATEGORIES = [
  "All",
  "Fintech & Crypto",
  "Beauty & Ecommerce",
  "Media & News",
  "Food & Beverage",
  "Ecommerce & Brand",
];

const FORMAT_FILTERS = ["All", "9:16 Vertical", "16:9 Landscape", "1:1 Square"];
const DONUT_COLORS = ["#f472b6", "#34d399", "#60a5fa", "#fbbf24", "#a78bfa"];

function statusMeta(status: string): { bg: string; color: string; label: string; step: number } {
  if (status === "approved") {
    return { bg: "rgba(16, 185, 129, 0.18)", color: "#6ee7b7", label: "Approved · Payout Queued", step: 3 };
  }
  if (status === "revision_requested") {
    return { bg: "rgba(245, 158, 11, 0.18)", color: "#fcd34d", label: "Revision Requested", step: 2 };
  }
  if (status === "rejected") {
    return { bg: "rgba(239, 68, 68, 0.18)", color: "#fca5a5", label: "Not Selected", step: 2 };
  }
  return { bg: "rgba(96, 165, 250, 0.18)", color: "#93c5fd", label: "Pending Brand Review", step: 1 };
}

function CreatorWorkspaceBody({ ctx }: { ctx: WorkspaceUserContext }) {
  const apiUrl = useMemo(() => resolveSaasApiUrl(), []);
  const [tab, setTab] = useState<"rfv" | "submissions" | "profile">("rfv");
  const [rfvs, setRfvs] = useState<RfvRequestItem[]>([]);
  const [submissions, setSubmissions] = useState<RfvSubmissionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [formatFilter, setFormatFilter] = useState("All");

  // Interactive Creator Earnings + Rev-Share Calculator
  const [calcBounty, setCalcBounty] = useState(350);
  const [calcRevPct, setCalcRevPct] = useState(6);
  const [calcViewsK, setCalcViewsK] = useState(50);

  // Saved Creator Profile & Payout Wallet
  const [displayName, setDisplayName] = useState("");
  const [creatorHandle, setCreatorHandle] = useState(() =>
    ctx.email ? `@${ctx.email.split("@")[0]}` : ""
  );
  const [niche, setNiche] = useState("Short-Form UGC & Product Demos");
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [bio, setBio] = useState("");
  const [payoutWallet, setPayoutWallet] = useState(ctx.solanaWallet || "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileNotice, setProfileNotice] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Active submission drawer state
  const [selectedRfv, setSelectedRfv] = useState<RfvRequestItem | null>(null);
  const [videoUrl, setVideoUrl] = useState("");
  const [pitchNote, setPitchNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [busySubId, setBusySubId] = useState<string | null>(null);

  useEffect(() => {
    if (ctx.solanaWallet && !payoutWallet) {
      setPayoutWallet(ctx.solanaWallet);
    }
  }, [ctx.solanaWallet, payoutWallet]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const hasOwner = ctx.isAuthenticated && ctx.ownerKey && ctx.ownerKey !== "anon";
      const [rfvRes, subRes, profRes] = await Promise.all([
        fetch(`${apiUrl}/v1/rfv/requests`, { cache: "no-store" }),
        hasOwner
          ? fetch(`${apiUrl}/v1/rfv/submissions?creatorKey=${encodeURIComponent(ctx.ownerKey)}`, {
              cache: "no-store",
            })
          : Promise.resolve(null),
        hasOwner
          ? fetch(`${apiUrl}/v1/account/profile?ownerKey=${encodeURIComponent(ctx.ownerKey)}`, {
              cache: "no-store",
            })
          : Promise.resolve(null),
      ]);
      if (!rfvRes.ok) throw new Error(`Failed to load brand video requests (${rfvRes.status})`);
      const rfvJson = await rfvRes.json();
      setRfvs(Array.isArray(rfvJson?.data) ? rfvJson.data : []);

      if (subRes && subRes.ok) {
        const subJson = await subRes.json();
        setSubmissions(Array.isArray(subJson?.data) ? subJson.data : []);
      } else if (!hasOwner) {
        setSubmissions([]);
      }

      if (profRes && profRes.ok) {
        const profJson = await profRes.json();
        const p = profJson?.data;
        if (p) {
          if (p.displayName) setDisplayName(p.displayName);
          if (p.handle) setCreatorHandle(p.handle);
          if (p.niche) setNiche(p.niche);
          if (p.portfolioUrl) setPortfolioUrl(p.portfolioUrl);
          if (p.bio) setBio(p.bio);
          if (p.payoutWallet) setPayoutWallet(p.payoutWallet);
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load RFV board");
    } finally {
      setLoading(false);
    }
  }, [apiUrl, ctx.isAuthenticated, ctx.ownerKey]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredRfvs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rfvs.filter((item) => {
      if (item.status !== "open") return false;
      if (category !== "All" && !item.category.toLowerCase().includes(category.toLowerCase())) {
        return false;
      }
      if (formatFilter !== "All" && !item.format.toLowerCase().includes(formatFilter.toLowerCase())) {
        return false;
      }
      if (!q) return true;
      return (
        item.brandName.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.brief.toLowerCase().includes(q) ||
        item.format.toLowerCase().includes(q)
      );
    });
  }, [rfvs, search, category, formatFilter]);

  const openRfvs = useMemo(() => rfvs.filter((r) => r.status === "open"), [rfvs]);
  const totalOpenBounty = useMemo(
    () => openRfvs.reduce((acc, r) => acc + Number(r.bountyUsd || 0), 0),
    [openRfvs]
  );
  const approvedEarnings = useMemo(
    () =>
      submissions
        .filter((s) => s.status === "approved")
        .reduce((acc, s) => acc + Number(s.bountyUsd || 0), 0),
    [submissions]
  );

  const categoryDonutSlices = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of openRfvs) {
      map.set(r.category, (map.get(r.category) || 0) + Number(r.bountyUsd || 0));
    }
    return Array.from(map.entries()).map(([cat, amount], idx) => ({
      id: cat,
      label: cat,
      value: amount,
      color: DONUT_COLORS[idx % DONUT_COLORS.length],
      detail: `$${amount.toLocaleString()}`,
    }));
  }, [openRfvs]);

  const projectedSplitUsd = Math.round(calcViewsK * 10 * (calcRevPct / 100));
  const projectedTotalUsd = calcBounty + projectedSplitUsd;
  const bountyShareBar = projectedTotalUsd > 0 ? Math.round((calcBounty / projectedTotalUsd) * 100) : 100;

  const handleSubmitPitch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ctx.isAuthenticated) {
      ctx.openLogin();
      return;
    }
    if (!selectedRfv) return;
    setSubmitting(true);
    setSubmitError(null);
    setSubmitSuccess(null);
    try {
      const res = await fetch(
        `${apiUrl}/v1/rfv/requests/${encodeURIComponent(selectedRfv.id)}/submissions`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            creatorHandle: creatorHandle.trim(),
            videoUrl: videoUrl.trim(),
            pitchNote: pitchNote.trim(),
            payoutWallet: payoutWallet.trim() || ctx.solanaWallet,
            creatorKey: ctx.ownerKey,
          }),
        }
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || `Submission failed (${res.status})`);
      setSubmitSuccess(`Submitted to ${selectedRfv.brandName}! Track review progress under "My Submissions & Pipeline".`);
      setVideoUrl("");
      setPitchNote("");
      setSelectedRfv(null);
      await loadData();
      setTab("submissions");
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Could not submit video");
    } finally {
      setSubmitting(false);
    }
  };

  const handleWithdrawSubmission = async (sub: RfvSubmissionItem) => {
    if (typeof window !== "undefined" && !window.confirm(`Withdraw your video pitch for "${sub.rfvTitle}"?`)) {
      return;
    }
    setBusySubId(sub.id);
    setSubmitSuccess(null);
    try {
      const res = await fetch(
        `${apiUrl}/v1/rfv/submissions/${encodeURIComponent(sub.id)}?creatorKey=${encodeURIComponent(ctx.ownerKey)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        setSubmitSuccess(`Withdrew pitch for "${sub.rfvTitle}".`);
        await loadData();
      }
    } finally {
      setBusySubId(null);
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
          role: "creator",
          displayName: displayName.trim(),
          handle: creatorHandle.trim(),
          niche: niche.trim(),
          bio: bio.trim(),
          portfolioUrl: portfolioUrl.trim() || undefined,
          payoutWallet: payoutWallet.trim() || undefined,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || `Failed to save profile (${res.status})`);
      setProfileNotice("Saved creator profile! Your handle and Solana payout wallet will auto-fill on every RFV pitch.");
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : "Could not save creator profile");
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div style={{ display: "grid", gap: 20 }}>
      {/* KPI Glow Strip */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
        <KpiGlowCard
          icon={<Film className="w-4 h-4" />}
          label="Open Brand RFVs"
          value={`${openRfvs.length}`}
          subtext="Active paid video briefs ready for pitches"
          accent="#f472b6"
          pill="Live Briefs"
        />
        <KpiGlowCard
          icon={<DollarSign className="w-4 h-4" />}
          label="Open Bounty Pool"
          value={`$${totalOpenBounty.toLocaleString()}`}
          subtext="Upfront bounties + ongoing Solana revenue splits"
          accent="#34d399"
          pill="USDC / SOL"
        />
        <KpiGlowCard
          icon={<Video className="w-4 h-4" />}
          label="My Submitted Videos"
          value={`${submissions.length}`}
          subtext={`${submissions.filter((s) => s.status === "submitted").length} currently in brand review`}
          accent="#60a5fa"
          pill="Your Pipeline"
        />
        <KpiGlowCard
          icon={<CheckCircle2 className="w-4 h-4" />}
          label="My Approved Payouts"
          value={`$${approvedEarnings.toLocaleString()}`}
          subtext={
            <Link href="/marketplace/splits" style={{ color: "#93c5fd", textDecoration: "underline" }}>
              Claim on-chain creator splits →
            </Link>
          }
          accent="#fbbf24"
          pill="Instant Split"
        />
      </div>

      {/* Visual Row: Bounty Pool Breakdown + Interactive Earnings Estimator */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 14 }}>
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
            <h2 style={{ margin: 0, fontSize: 16.5, color: "#ffffff" }}>Brand Bounty Pool by Category</h2>
            <p style={{ margin: "2px 0 0", fontSize: 12, color: "#b8a8e8" }}>
              Hover any slice to see where advertisers are offering the highest creator payouts
            </p>
          </div>
          <DonutBreakdownChart
            slices={categoryDonutSlices}
            centerValue={`$${totalOpenBounty.toLocaleString()}`}
            centerLabel="Open Pool"
          />
        </div>

        <div
          style={{
            border: "1px solid rgba(244, 114, 182, 0.38)",
            borderRadius: 16,
            background: "linear-gradient(155deg, rgba(46, 16, 86, 0.94), rgba(18, 8, 46, 0.96))",
            padding: 18,
            display: "grid",
            gap: 11,
            alignContent: "space-between",
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: 16.5, color: "#ffffff", display: "flex", alignItems: "center", gap: 7 }}>
              <Calculator className="w-4 h-4 text-pink-400" /> Creator Payout &amp; Rev-Share Estimator
            </h2>
            <p style={{ margin: "2px 0 0", fontSize: 12, color: "#b8a8e8" }}>
              Estimate your upfront bounty plus ongoing Solana split royalties
            </p>
          </div>

          <div style={{ display: "grid", gap: 8, fontSize: 12.5, color: "#e5dcf5" }}>
            <label style={{ display: "grid", gap: 3 }}>
              <span style={{ display: "flex", justifyContent: "space-between" }}>
                <span>Upfront Video Bounty</span>
                <strong style={{ color: "#f9a8d4" }}>${calcBounty}</strong>
              </span>
              <input type="range" min={100} max={2000} step={25} value={calcBounty} onChange={(e) => setCalcBounty(Number(e.target.value))} />
            </label>

            <label style={{ display: "grid", gap: 3 }}>
              <span style={{ display: "flex", justifyContent: "space-between" }}>
                <span>Creator Revenue Share</span>
                <strong style={{ color: "#6ee7b7" }}>{calcRevPct}%</strong>
              </span>
              <input type="range" min={0} max={25} step={1} value={calcRevPct} onChange={(e) => setCalcRevPct(Number(e.target.value))} />
            </label>

            <label style={{ display: "grid", gap: 3 }}>
              <span style={{ display: "flex", justifyContent: "space-between" }}>
                <span>Verified Ad Views</span>
                <strong style={{ color: "#93c5fd" }}>{calcViewsK.toLocaleString()}k views</strong>
              </span>
              <input type="range" min={10} max={500} step={10} value={calcViewsK} onChange={(e) => setCalcViewsK(Number(e.target.value))} />
            </label>
          </div>

          <div style={{ display: "grid", gap: 6 }}>
            <div style={{ height: 10, borderRadius: 999, overflow: "hidden", display: "flex", background: "rgba(255,255,255,0.1)" }}>
              <div style={{ width: `${bountyShareBar}%`, background: "#f472b6" }} />
              <div style={{ flex: 1, background: "#34d399" }} />
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5 }}>
              <span style={{ color: "#fbcfe8" }}>Upfront: <strong>${calcBounty}</strong></span>
              <span style={{ color: "#a7f3d0" }}>Solana Split: <strong>+${projectedSplitUsd}</strong></span>
              <span style={{ color: "#ffffff", fontWeight: 800 }}>Total: ${projectedTotalUsd.toLocaleString()}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          <button
            type="button"
            onClick={() => setTab("rfv")}
            style={{
              borderRadius: 10,
              border: tab === "rfv" ? "1px solid #f472b6" : "1px solid #4f3b84",
              padding: "9px 15px",
              background: tab === "rfv" ? "rgba(236, 72, 153, 0.24)" : "rgba(31,14,78,0.7)",
              color: "#ffffff",
              fontWeight: 700,
              cursor: "pointer",
              fontSize: 13.5,
            }}
          >
            Request for Video (RFV) Board ({openRfvs.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("submissions")}
            style={{
              borderRadius: 10,
              border: tab === "submissions" ? "1px solid #f472b6" : "1px solid #4f3b84",
              padding: "9px 15px",
              background: tab === "submissions" ? "rgba(236, 72, 153, 0.24)" : "rgba(31,14,78,0.7)",
              color: "#ffffff",
              fontWeight: 700,
              cursor: "pointer",
              fontSize: 13.5,
            }}
          >
            My Submissions &amp; Pipeline ({submissions.length})
          </button>
          {ctx.isAuthenticated ? (
            <button
              type="button"
              onClick={() => setTab("profile")}
              style={{
                borderRadius: 10,
                border: tab === "profile" ? "1px solid #f472b6" : "1px solid #4f3b84",
                padding: "9px 15px",
                background: tab === "profile" ? "rgba(236, 72, 153, 0.24)" : "rgba(31,14,78,0.7)",
                color: "#ffffff",
                fontWeight: 700,
                cursor: "pointer",
                fontSize: 13.5,
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <UserCheck className="w-4 h-4" />
              Creator Profile &amp; Payouts
            </button>
          ) : null}
        </div>

        <button
          type="button"
          onClick={() => void loadData()}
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
          <RefreshCw className="w-3.5 h-3.5" /> Refresh Board
        </button>
      </div>

      {submitSuccess ? (
        <div style={{ borderRadius: 10, border: "1px solid #34d399", background: "rgba(16,185,129,0.15)", padding: "11px 14px", color: "#a7f3d0", fontSize: 13.5 }}>
          {submitSuccess}
        </div>
      ) : null}
      {error ? (
        <div style={{ borderRadius: 10, border: "1px solid #f87171", background: "rgba(239,68,68,0.14)", padding: "11px 14px", color: "#fecaca", fontSize: 13.5 }}>
          {error}
        </div>
      ) : null}

      {tab === "rfv" ? (
        <div style={{ display: "grid", gap: 14 }}>
          {/* Search + Category + Format Filters */}
          <div style={{ display: "grid", gap: 10 }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
              <div style={{ position: "relative", flex: "1 1 240px", maxWidth: 380 }}>
                <Search className="w-4 h-4" style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "#b8a8e8" }} />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search brands, products, or keywords…"
                  style={{
                    width: "100%",
                    padding: "9px 12px 9px 34px",
                    borderRadius: 9,
                    border: "1px solid #594496",
                    background: "rgba(18, 8, 46, 0.85)",
                    color: "#ffffff",
                    fontSize: 13.5,
                  }}
                />
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {FORMAT_FILTERS.map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setFormatFilter(fmt)}
                    style={{
                      borderRadius: 8,
                      border: formatFilter === fmt ? "1px solid #60a5fa" : "1px solid #4f3b84",
                      padding: "6px 11px",
                      background: formatFilter === fmt ? "rgba(59,130,246,0.22)" : "rgba(24,11,60,0.8)",
                      color: formatFilter === fmt ? "#bfdbfe" : "#d8ccec",
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    {fmt}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  style={{
                    borderRadius: 999,
                    border: category === cat ? "1px solid #f472b6" : "1px solid #4f3b84",
                    padding: "5px 12px",
                    background: category === cat ? "rgba(236, 72, 153, 0.22)" : "rgba(24, 11, 60, 0.8)",
                    color: category === cat ? "#fbcfe8" : "#d8ccec",
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Inline Submission Drawer */}
          {selectedRfv ? (
            <form
              onSubmit={handleSubmitPitch}
              style={{
                border: "2px solid #f472b6",
                borderRadius: 16,
                background: "rgba(38, 16, 94, 0.96)",
                padding: 20,
                display: "grid",
                gap: 12,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                <div>
                  <span style={{ fontSize: 11.5, fontWeight: 700, textTransform: "uppercase", color: "#f9a8d4" }}>
                    Submit Video for {selectedRfv.brandName} · ${selectedRfv.bountyUsd} Bounty
                  </span>
                  <h3 style={{ margin: "2px 0 0", fontSize: 18, color: "#ffffff" }}>{selectedRfv.title}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRfv(null);
                    setSubmitError(null);
                  }}
                  style={{ borderRadius: 8, border: "1px solid #6d58a8", padding: "5px 10px", background: "transparent", color: "#d8ccec", cursor: "pointer", fontSize: 12.5 }}
                >
                  Cancel
                </button>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
                <label style={{ display: "grid", gap: 5, fontSize: 12.5, color: "#e8dff7" }}>
                  Your Creator Handle *
                  <input required type="text" value={creatorHandle} onChange={(e) => setCreatorHandle(e.target.value)} placeholder="@yourhandle" style={{ padding: "9px 11px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }} />
                </label>
                <label style={{ display: "grid", gap: 5, fontSize: 12.5, color: "#e8dff7" }}>
                  Video Draft or Portfolio Link (https://) *
                  <input required type="url" value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="https://vimeo.com/... or https://drive.google.com/..." style={{ padding: "9px 11px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }} />
                </label>
              </div>

              <label style={{ display: "grid", gap: 5, fontSize: 12.5, color: "#e8dff7" }}>
                Quick Pitch / Filming Notes
                <textarea rows={3} value={pitchNote} onChange={(e) => setPitchNote(e.target.value)} placeholder="Share your hook idea, lighting/audio setup, or delivery timeline…" style={{ padding: "9px 11px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff", resize: "vertical" }} />
              </label>

              {submitError ? <div style={{ color: "#fca5a5", fontSize: 13 }}>{submitError}</div> : null}

              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
                <span style={{ fontSize: 12, color: "#c9bce9" }}>
                  Solana Payout Wallet: <code>{payoutWallet || ctx.solanaWallet || "Privy embedded wallet"}</code>
                </span>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    borderRadius: 9,
                    border: "none",
                    padding: "10px 18px",
                    background: "#f472b6",
                    color: "#160830",
                    fontWeight: 800,
                    fontSize: 14,
                    cursor: submitting ? "not-allowed" : "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <Send className="w-4 h-4" />
                  {submitting ? "Submitting…" : ctx.isAuthenticated ? "Submit Video to Brand" : "Sign in to Submit Video"}
                </button>
              </div>
            </form>
          ) : null}

          {/* RFV Cards Grid */}
          {loading ? (
            <div style={{ color: "#d8ccec", padding: 18 }}>Loading open brand video requests…</div>
          ) : filteredRfvs.length === 0 ? (
            <div style={{ border: "1px solid #4f3b84", borderRadius: 14, padding: 24, textAlign: "center", color: "#d8ccec" }}>
              No brand RFVs match your filters right now. Try selecting &quot;All&quot; categories or formats.
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 14 }}>
              {filteredRfvs.map((rfv) => {
                const safeRef = sanitizeExternalUrl(rfv.referenceUrl);
                const revSharePct = (Number(rfv.revShareBps || 0) / 100).toFixed(1).replace(/\.0$/, "");
                const isStarter = String(rfv.ownerKey || "").startsWith("seed:");
                return (
                  <article
                    key={rfv.id}
                    style={{
                      border: "1px solid rgba(139, 114, 214, 0.38)",
                      borderRadius: 16,
                      background: "linear-gradient(160deg, rgba(35, 16, 88, 0.92), rgba(18, 8, 48, 0.96))",
                      padding: 18,
                      display: "grid",
                      gap: 10,
                      alignContent: "space-between",
                    }}
                  >
                    <div style={{ display: "grid", gap: 8 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                        <div>
                          <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginBottom: 5 }}>
                            <span style={{ display: "inline-block", fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 999, background: "rgba(236, 72, 153, 0.18)", color: "#f9a8d4" }}>
                              {rfv.brandName} · {rfv.category}
                            </span>
                            <span
                              style={{
                                display: "inline-block",
                                fontSize: 10.5,
                                fontWeight: 700,
                                padding: "2px 7px",
                                borderRadius: 999,
                                background: isStarter ? "rgba(139,114,214,0.22)" : "rgba(16,185,129,0.2)",
                                color: isStarter ? "#d8ccec" : "#6ee7b7",
                              }}
                            >
                              {isStarter ? "Network Starter Brief" : "Live Advertiser Brief"}
                            </span>
                          </div>
                          <h3 style={{ margin: 0, fontSize: 16.5, color: "#ffffff", lineHeight: 1.3 }}>{rfv.title}</h3>
                        </div>
                        <div style={{ textAlign: "right", flexShrink: 0 }}>
                          <div style={{ fontSize: 22, fontWeight: 800, color: "#6ee7b7", lineHeight: 1.1 }}>${rfv.bountyUsd}</div>
                          {rfv.revShareBps > 0 ? (
                            <div style={{ fontSize: 11, color: "#a7f3d0", fontWeight: 600 }}>+ {revSharePct}% split</div>
                          ) : null}
                        </div>
                      </div>

                      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, fontSize: 12, color: "#c9bce9" }}>
                        <AspectRatioFrameBadge format={rfv.format} />
                        <span>~{rfv.durationSec}s</span>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                          <Clock className="w-3.5 h-3.5" /> Due {rfv.deadline}
                        </span>
                      </div>

                      <p style={{ margin: 0, fontSize: 13.2, lineHeight: 1.5, color: "#e5dcf5" }}>{rfv.brief}</p>

                      {rfv.deliverables?.length ? (
                        <div style={{ borderRadius: 10, background: "rgba(12, 5, 34, 0.72)", padding: "9px 11px", fontSize: 12, color: "#d8ccec" }}>
                          <div style={{ fontWeight: 700, color: "#f4ecd8", marginBottom: 4 }}>Deliverables:</div>
                          <ul style={{ margin: 0, paddingLeft: 16, display: "grid", gap: 3 }}>
                            {rfv.deliverables.map((d) => (
                              <li key={d}>{d}</li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                    </div>

                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8, paddingTop: 8, borderTop: "1px solid rgba(255,255,255,0.08)" }}>
                      <div style={{ fontSize: 12, color: "#b8a8e8", display: "flex", alignItems: "center", gap: 10 }}>
                        <span>{rfv.slotsAvailable} slots · {rfv.submissionCount} pitches</span>
                        {safeRef ? (
                          <a href={safeRef} target="_blank" rel="noopener noreferrer" style={{ color: "#93c5fd", display: "inline-flex", alignItems: "center", gap: 3 }}>
                            Brief <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : null}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedRfv(rfv);
                          setCalcBounty(rfv.bountyUsd);
                          setCalcRevPct(Math.round((rfv.revShareBps || 0) / 100));
                          setSubmitError(null);
                          setSubmitSuccess(null);
                        }}
                        style={{
                          borderRadius: 9,
                          border: "none",
                          padding: "8px 14px",
                          background: "#f4ecd8",
                          color: "#1b0d42",
                          fontWeight: 800,
                          fontSize: 13,
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 5,
                        }}
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        Submit Video →
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : tab === "submissions" ? (
        /* My Submissions Pipeline Tab */
        <div
          style={{
            border: "1px solid rgba(139, 114, 214, 0.35)",
            borderRadius: 16,
            background: "rgba(25, 12, 66, 0.92)",
            padding: 18,
            display: "grid",
            gap: 12,
          }}
        >
          <h2 style={{ margin: 0, fontSize: 18, color: "#ffffff" }}>Your Video Submission Pipeline</h2>
          {submissions.length === 0 ? (
            <p style={{ margin: 0, color: "#d8ccec", fontSize: 14 }}>
              You haven&apos;t submitted a video yet. Pick any open brand brief on the RFV Board to submit your first pitch!
            </p>
          ) : (
            <div style={{ display: "grid", gap: 12 }}>
              {submissions.map((sub) => {
                const badge = statusMeta(sub.status);
                const safeVideo = sanitizeExternalUrl(sub.videoUrl);
                return (
                  <div
                    key={sub.id}
                    style={{
                      border: "1px solid rgba(255,255,255,0.1)",
                      borderRadius: 12,
                      padding: 16,
                      background: "rgba(12, 5, 34, 0.72)",
                      display: "grid",
                      gap: 10,
                    }}
                  >
                    <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                      <div style={{ display: "grid", gap: 3 }}>
                        <div style={{ fontSize: 12, color: "#f9a8d4", fontWeight: 700 }}>
                          {sub.brandName} · ${sub.bountyUsd} Bounty
                        </div>
                        <div style={{ fontSize: 15.5, fontWeight: 700, color: "#ffffff" }}>{sub.rfvTitle}</div>
                        {sub.pitchNote ? <div style={{ fontSize: 12.5, color: "#d8ccec" }}>{sub.pitchNote}</div> : null}
                      </div>
                      <span style={{ padding: "5px 12px", borderRadius: 999, background: badge.bg, color: badge.color, fontSize: 12, fontWeight: 700 }}>
                        {badge.label}
                      </span>
                    </div>

                    {/* Visual 3-Step Pipeline Tracker */}
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, fontSize: 11.5 }}>
                      {["1. Submitted", "2. Brand Review", "3. Approved & Paid"].map((stepLabel, idx) => {
                        const active = badge.step >= idx + 1;
                        return (
                          <div key={stepLabel} style={{ display: "grid", gap: 4 }}>
                            <div style={{ height: 5, borderRadius: 999, background: active ? "#f472b6" : "rgba(255,255,255,0.1)" }} />
                            <span style={{ color: active ? "#fbcfe8" : "#8b7bb8", fontWeight: active ? 700 : 400 }}>{stepLabel}</span>
                          </div>
                        );
                      })}
                    </div>

                    <div style={{ fontSize: 12, color: "#b8a8e8", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
                      <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
                        <span>Handle: {sub.creatorHandle}</span>
                        {safeVideo ? (
                          <a href={safeVideo} target="_blank" rel="noopener noreferrer" style={{ color: "#93c5fd", display: "inline-flex", alignItems: "center", gap: 4 }}>
                            View submitted link <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : null}
                      </div>
                      {sub.status !== "approved" ? (
                        <button
                          type="button"
                          disabled={busySubId === sub.id}
                          onClick={() => void handleWithdrawSubmission(sub)}
                          style={{
                            borderRadius: 7,
                            border: "1px solid rgba(248,113,113,0.5)",
                            padding: "5px 10px",
                            background: "rgba(239,68,68,0.12)",
                            color: "#fca5a5",
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: "pointer",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 4,
                          }}
                        >
                          <Trash2 className="w-3 h-3" /> Withdraw
                        </button>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* Creator Profile & Payout Wallet Tab */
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
            <h2 style={{ margin: "0 0 4px 0", fontSize: 18, color: "#ffffff" }}>UGC Creator Profile &amp; Payout Wallet</h2>
            <p style={{ margin: 0, fontSize: 13, color: "#d8ccec" }}>
              Save your creator handle, portfolio link, and Solana payout wallet. Your details automatically populate every time you pitch a brand brief.
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <label style={{ display: "grid", gap: 4, fontSize: 12.5, color: "#e8dff7" }}>
              Display Name
              <input type="text" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="e.g. Maya Chen" style={{ padding: "9px 11px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }} />
            </label>
            <label style={{ display: "grid", gap: 4, fontSize: 12.5, color: "#e8dff7" }}>
              Creator Handle *
              <input required type="text" value={creatorHandle} onChange={(e) => setCreatorHandle(e.target.value)} placeholder="@yourhandle" style={{ padding: "9px 11px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }} />
            </label>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <label style={{ display: "grid", gap: 4, fontSize: 12.5, color: "#e8dff7" }}>
              Specialty / Niche
              <input type="text" value={niche} onChange={(e) => setNiche(e.target.value)} placeholder="e.g. Ecommerce Unboxings & Fintech" style={{ padding: "9px 11px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }} />
            </label>
            <label style={{ display: "grid", gap: 4, fontSize: 12.5, color: "#e8dff7" }}>
              Portfolio / Reel URL (https://)
              <input type="url" value={portfolioUrl} onChange={(e) => setPortfolioUrl(e.target.value)} placeholder="https://vimeo.com/yourreel" style={{ padding: "9px 11px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }} />
            </label>
          </div>

          <label style={{ display: "grid", gap: 4, fontSize: 12.5, color: "#e8dff7" }}>
            Creator Bio &amp; Gear Notes
            <textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Tell brands about your filming setup, turnaround time, and niche…" style={{ padding: "9px 11px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff" }} />
          </label>

          <label style={{ display: "grid", gap: 4, fontSize: 12.5, color: "#e8dff7" }}>
            Solana Payout Wallet Address
            <input type="text" value={payoutWallet} onChange={(e) => setPayoutWallet(e.target.value)} placeholder={ctx.solanaWallet || "Your Solana wallet address"} style={{ padding: "9px 11px", borderRadius: 8, border: "1px solid #5e499c", background: "#120732", color: "#fff", fontFamily: "monospace" }} />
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
                background: "#f472b6",
                color: "#160830",
                fontWeight: 800,
                fontSize: 13.5,
                cursor: savingProfile ? "not-allowed" : "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <Save className="w-4 h-4" />
              {savingProfile ? "Saving…" : "Save Creator Profile"}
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
        <span style={{ color: "#b8a8e8", fontWeight: 600 }}>Full On-Chain &amp; Original Creator Tools:</span>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          <Link href="/marketplace/splits" style={{ color: "#6ee7b7", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 4 }}>
            <Split className="w-3.5 h-3.5" /> Claim Creator Solana Splits
          </Link>
          <Link href="/ad-network" style={{ color: "#f9a8d4", textDecoration: "none" }}>
            UGC Ad Network Overview
          </Link>
          <Link href="/demo" style={{ color: "#93c5fd", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 4 }}>
            <Activity className="w-3.5 h-3.5" /> Live Video &amp; Display Demo
          </Link>
        </div>
      </div>
    </div>
  );
}

export function CreatorDashboard() {
  return (
    <WorkspaceShell
      role="creator"
      title="UGC Creator RFV Board"
      subtitle="Browse paid brand Requests for Video (RFVs), estimate your upfront bounty + Solana rev-share, manage your creator profile, and track submissions."
    >
      {(ctx) => <CreatorWorkspaceBody ctx={ctx} />}
    </WorkspaceShell>
  );
}
