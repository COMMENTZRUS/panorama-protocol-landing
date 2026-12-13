"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  DollarSign,
  ExternalLink,
  Film,
  Search,
  Send,
  Sparkles,
  Video,
} from "lucide-react";
import { WorkspaceShell, WorkspaceUserContext } from "@/components/saas/WorkspaceShell";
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

function statusStyle(status: string): { bg: string; color: string; label: string } {
  if (status === "approved") {
    return { bg: "rgba(16, 185, 129, 0.18)", color: "#6ee7b7", label: "Approved · Payout Queued" };
  }
  if (status === "revision_requested") {
    return { bg: "rgba(245, 158, 11, 0.18)", color: "#fcd34d", label: "Revision Requested" };
  }
  if (status === "rejected") {
    return { bg: "rgba(239, 68, 68, 0.18)", color: "#fca5a5", label: "Not Selected" };
  }
  return { bg: "rgba(96, 165, 250, 0.18)", color: "#93c5fd", label: "Pending Brand Review" };
}

function CreatorWorkspaceBody({ ctx }: { ctx: WorkspaceUserContext }) {
  const apiUrl = useMemo(() => resolveSaasApiUrl(), []);
  const [tab, setTab] = useState<"rfv" | "submissions">("rfv");
  const [rfvs, setRfvs] = useState<RfvRequestItem[]>([]);
  const [submissions, setSubmissions] = useState<RfvSubmissionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");

  // Active submission drawer state
  const [selectedRfv, setSelectedRfv] = useState<RfvRequestItem | null>(null);
  const [creatorHandle, setCreatorHandle] = useState(() =>
    ctx.email ? `@${ctx.email.split("@")[0]}` : ""
  );
  const [videoUrl, setVideoUrl] = useState("");
  const [pitchNote, setPitchNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [rfvRes, subRes] = await Promise.all([
        fetch(`${apiUrl}/v1/rfv/requests`, { cache: "no-store" }),
        fetch(
          `${apiUrl}/v1/rfv/submissions?creatorKey=${encodeURIComponent(ctx.ownerKey)}`,
          { cache: "no-store" }
        ),
      ]);
      if (!rfvRes.ok) throw new Error(`Failed to load brand video requests (${rfvRes.status})`);
      const rfvJson = await rfvRes.json();
      setRfvs(Array.isArray(rfvJson?.data) ? rfvJson.data : []);

      if (subRes.ok) {
        const subJson = await subRes.json();
        setSubmissions(Array.isArray(subJson?.data) ? subJson.data : []);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load RFV board");
    } finally {
      setLoading(false);
    }
  }, [apiUrl, ctx.ownerKey]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredRfvs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rfvs.filter((item) => {
      if (category !== "All" && !item.category.toLowerCase().includes(category.toLowerCase())) {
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
  }, [rfvs, search, category]);

  const totalOpenBounty = useMemo(
    () => rfvs.filter((r) => r.status === "open").reduce((acc, r) => acc + Number(r.bountyUsd || 0), 0),
    [rfvs]
  );
  const approvedEarnings = useMemo(
    () =>
      submissions
        .filter((s) => s.status === "approved")
        .reduce((acc, s) => acc + Number(s.bountyUsd || 0), 0),
    [submissions]
  );

  const handleSubmitPitch = async (e: React.FormEvent) => {
    e.preventDefault();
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
            payoutWallet: ctx.solanaWallet,
            creatorKey: ctx.ownerKey,
          }),
        }
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json?.error || `Submission failed (${res.status})`);
      }
      setSubmitSuccess(`Submitted to ${selectedRfv.brandName}! Track status under "My Submissions".`);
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
            <Film className="w-4 h-4 text-pink-400" /> Open Brand RFVs
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: "#ffffff", marginTop: 4 }}>
            {rfvs.filter((r) => r.status === "open").length}
          </div>
          <div style={{ fontSize: 12, color: "#c9bce9" }}>Active paid briefs from advertisers</div>
        </div>

        <div style={{ border: "1px solid #4f3b84", borderRadius: 14, background: "rgba(31,14,78,0.9)", padding: 16 }}>
          <div style={{ fontSize: 12, color: "#b8a8e8", display: "flex", alignItems: "center", gap: 6 }}>
            <DollarSign className="w-4 h-4 text-emerald-400" /> Available Bounties
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: "#6ee7b7", marginTop: 4 }}>
            ${totalOpenBounty.toLocaleString()}
          </div>
          <div style={{ fontSize: 12, color: "#c9bce9" }}>Plus ongoing creator revenue splits</div>
        </div>

        <div style={{ border: "1px solid #4f3b84", borderRadius: 14, background: "rgba(31,14,78,0.9)", padding: 16 }}>
          <div style={{ fontSize: 12, color: "#b8a8e8", display: "flex", alignItems: "center", gap: 6 }}>
            <Video className="w-4 h-4 text-sky-400" /> My Submitted Videos
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: "#ffffff", marginTop: 4 }}>{submissions.length}</div>
          <div style={{ fontSize: 12, color: "#c9bce9" }}>
            {submissions.filter((s) => s.status === "submitted").length} awaiting brand review
          </div>
        </div>

        <div style={{ border: "1px solid #4f3b84", borderRadius: 14, background: "rgba(31,14,78,0.9)", padding: 16 }}>
          <div style={{ fontSize: 12, color: "#b8a8e8", display: "flex", alignItems: "center", gap: 6 }}>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Approved Payouts
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: "#6ee7b7", marginTop: 4 }}>
            ${approvedEarnings.toLocaleString()}
          </div>
          <div style={{ fontSize: 12, color: "#c9bce9" }}>
            <Link href="/marketplace/splits" style={{ color: "#93c5fd", textDecoration: "underline" }}>
              Claim on-chain splits →
            </Link>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <div style={{ display: "flex", gap: 8 }}>
          <button
            type="button"
            onClick={() => setTab("rfv")}
            style={{
              borderRadius: 10,
              border: tab === "rfv" ? "1px solid #f472b6" : "1px solid #4f3b84",
              padding: "9px 16px",
              background: tab === "rfv" ? "rgba(236, 72, 153, 0.22)" : "rgba(31,14,78,0.7)",
              color: "#ffffff",
              fontWeight: 700,
              cursor: "pointer",
              fontSize: 14,
            }}
          >
            Request for Video (RFV) Board ({rfvs.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("submissions")}
            style={{
              borderRadius: 10,
              border: tab === "submissions" ? "1px solid #f472b6" : "1px solid #4f3b84",
              padding: "9px 16px",
              background: tab === "submissions" ? "rgba(236, 72, 153, 0.22)" : "rgba(31,14,78,0.7)",
              color: "#ffffff",
              fontWeight: 700,
              cursor: "pointer",
              fontSize: 14,
            }}
          >
            My Submissions ({submissions.length})
          </button>
        </div>

        <button
          type="button"
          onClick={() => void loadData()}
          style={{
            borderRadius: 8,
            border: "1px solid #5e499c",
            padding: "7px 12px",
            background: "transparent",
            color: "#d8ccec",
            cursor: "pointer",
            fontSize: 12.5,
          }}
        >
          Refresh Board
        </button>
      </div>

      {submitSuccess ? (
        <div
          style={{
            borderRadius: 10,
            border: "1px solid #34d399",
            background: "rgba(16, 185, 129, 0.14)",
            padding: "11px 14px",
            color: "#a7f3d0",
            fontSize: 13.5,
          }}
        >
          {submitSuccess}
        </div>
      ) : null}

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

      {tab === "rfv" ? (
        <div style={{ display: "grid", gap: 14 }}>
          {/* Search & Category Filter */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
            <div style={{ position: "relative", flex: "1 1 240px", maxWidth: 380 }}>
              <Search
                className="w-4 h-4"
                style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "#b8a8e8" }}
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search brands, topics, or video formats…"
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
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  style={{
                    borderRadius: 999,
                    border: category === cat ? "1px solid #f472b6" : "1px solid #4f3b84",
                    padding: "6px 12px",
                    background: category === cat ? "rgba(236, 72, 153, 0.2)" : "rgba(24, 11, 60, 0.8)",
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

          {/* Inline Submission Composer when an RFV is selected */}
          {selectedRfv ? (
            <form
              onSubmit={handleSubmitPitch}
              style={{
                border: "2px solid #f472b6",
                borderRadius: 14,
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
                  style={{
                    borderRadius: 8,
                    border: "1px solid #6d58a8",
                    padding: "5px 10px",
                    background: "transparent",
                    color: "#d8ccec",
                    cursor: "pointer",
                    fontSize: 12.5,
                  }}
                >
                  Cancel
                </button>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
                <label style={{ display: "grid", gap: 5, fontSize: 12.5, color: "#e8dff7" }}>
                  Your Creator Handle or Name *
                  <input
                    required
                    type="text"
                    value={creatorHandle}
                    onChange={(e) => setCreatorHandle(e.target.value)}
                    placeholder="@yourhandle"
                    style={{
                      padding: "9px 11px",
                      borderRadius: 8,
                      border: "1px solid #5e499c",
                      background: "#150936",
                      color: "#ffffff",
                      fontSize: 13.5,
                    }}
                  />
                </label>

                <label style={{ display: "grid", gap: 5, fontSize: 12.5, color: "#e8dff7" }}>
                  Video Draft or Portfolio Link (https://) *
                  <input
                    required
                    type="url"
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    placeholder="https://vimeo.com/... or https://drive.google.com/..."
                    style={{
                      padding: "9px 11px",
                      borderRadius: 8,
                      border: "1px solid #5e499c",
                      background: "#150936",
                      color: "#ffffff",
                      fontSize: 13.5,
                    }}
                  />
                </label>
              </div>

              <label style={{ display: "grid", gap: 5, fontSize: 12.5, color: "#e8dff7" }}>
                Quick Pitch / Delivery Notes
                <textarea
                  rows={3}
                  value={pitchNote}
                  onChange={(e) => setPitchNote(e.target.value)}
                  placeholder="Share your hook idea, filming setup, or turnaround time…"
                  style={{
                    padding: "9px 11px",
                    borderRadius: 8,
                    border: "1px solid #5e499c",
                    background: "#150936",
                    color: "#ffffff",
                    fontSize: 13.5,
                    resize: "vertical",
                  }}
                />
              </label>

              {submitError ? (
                <div style={{ color: "#fca5a5", fontSize: 13 }}>{submitError}</div>
              ) : null}

              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
                <span style={{ fontSize: 12, color: "#c9bce9" }}>
                  Payout wallet: <code>{ctx.solanaWallet || "Privy embedded wallet"}</code>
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
                  {submitting ? "Submitting…" : "Submit Video to Brand"}
                </button>
              </div>
            </form>
          ) : null}

          {/* RFV Cards Grid */}
          {loading ? (
            <div style={{ color: "#d8ccec", padding: 18 }}>Loading open brand video requests…</div>
          ) : filteredRfvs.length === 0 ? (
            <div
              style={{
                border: "1px solid #4f3b84",
                borderRadius: 14,
                padding: 24,
                textAlign: "center",
                color: "#d8ccec",
              }}
            >
              No brand RFVs match your filter right now. Try clearing your search.
            </div>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
                gap: 14,
              }}
            >
              {filteredRfvs.map((rfv) => {
                const safeRef = sanitizeExternalUrl(rfv.referenceUrl);
                const revSharePct = (Number(rfv.revShareBps || 0) / 100).toFixed(1).replace(/\.0$/, "");
                return (
                  <article
                    key={rfv.id}
                    style={{
                      border: "1px solid #4f3b84",
                      borderRadius: 14,
                      background: "rgba(31, 14, 78, 0.9)",
                      padding: 18,
                      display: "grid",
                      gap: 10,
                      alignContent: "space-between",
                    }}
                  >
                    <div style={{ display: "grid", gap: 8 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                        <div>
                          <span
                            style={{
                              display: "inline-block",
                              fontSize: 11,
                              fontWeight: 700,
                              padding: "2px 8px",
                              borderRadius: 999,
                              background: "rgba(236, 72, 153, 0.18)",
                              color: "#f9a8d4",
                              marginBottom: 4,
                            }}
                          >
                            {rfv.brandName} · {rfv.category}
                          </span>
                          <h3 style={{ margin: 0, fontSize: 16.5, color: "#ffffff", lineHeight: 1.3 }}>
                            {rfv.title}
                          </h3>
                        </div>
                        <div style={{ textAlign: "right", flexShrink: 0 }}>
                          <div style={{ fontSize: 20, fontWeight: 800, color: "#6ee7b7" }}>${rfv.bountyUsd}</div>
                          {rfv.revShareBps > 0 ? (
                            <div style={{ fontSize: 11, color: "#a7f3d0" }}>+ {revSharePct}% rev share</div>
                          ) : null}
                        </div>
                      </div>

                      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, fontSize: 12, color: "#c9bce9" }}>
                        <span>🎬 {rfv.format}</span>
                        <span>⏱ ~{rfv.durationSec}s</span>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                          <Clock className="w-3.5 h-3.5" /> Due {rfv.deadline}
                        </span>
                      </div>

                      <p style={{ margin: 0, fontSize: 13.2, lineHeight: 1.5, color: "#e5dcf5" }}>{rfv.brief}</p>

                      {rfv.deliverables?.length ? (
                        <div
                          style={{
                            borderRadius: 9,
                            background: "rgba(15, 6, 40, 0.65)",
                            padding: "9px 11px",
                            fontSize: 12,
                            color: "#d8ccec",
                          }}
                        >
                          <div style={{ fontWeight: 700, color: "#f4ecd8", marginBottom: 4 }}>Deliverables:</div>
                          <ul style={{ margin: 0, paddingLeft: 16, display: "grid", gap: 3 }}>
                            {rfv.deliverables.map((d) => (
                              <li key={d}>{d}</li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                    </div>

                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        flexWrap: "wrap",
                        gap: 8,
                        paddingTop: 8,
                        borderTop: "1px solid rgba(255,255,255,0.08)",
                      }}
                    >
                      <div style={{ fontSize: 12, color: "#b8a8e8", display: "flex", alignItems: "center", gap: 10 }}>
                        <span>
                          {rfv.slotsAvailable} slots · {rfv.submissionCount} pitches
                        </span>
                        {safeRef ? (
                          <a
                            href={safeRef}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ color: "#93c5fd", display: "inline-flex", alignItems: "center", gap: 3 }}
                          >
                            Brief <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : null}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedRfv(rfv);
                          setSubmitError(null);
                          setSubmitSuccess(null);
                          if (typeof window !== "undefined") {
                            window.scrollTo({ top: 180, behavior: "smooth" });
                          }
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
      ) : (
        /* My Submissions Tab */
        <div
          style={{
            border: "1px solid #4f3b84",
            borderRadius: 14,
            background: "rgba(31, 14, 78, 0.9)",
            padding: 18,
            display: "grid",
            gap: 12,
          }}
        >
          <h2 style={{ margin: 0, fontSize: 18, color: "#ffffff" }}>Your Submitted Brand Videos</h2>
          {submissions.length === 0 ? (
            <p style={{ margin: 0, color: "#d8ccec", fontSize: 14 }}>
              You haven&apos;t submitted a video yet. Pick any open brand brief on the RFV Board to get started!
            </p>
          ) : (
            <div style={{ display: "grid", gap: 10 }}>
              {submissions.map((sub) => {
                const badge = statusStyle(sub.status);
                const safeVideo = sanitizeExternalUrl(sub.videoUrl);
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
                        {sub.brandName} · ${sub.bountyUsd} Bounty
                      </div>
                      <div style={{ fontSize: 15, fontWeight: 700, color: "#ffffff" }}>{sub.rfvTitle}</div>
                      {sub.pitchNote ? (
                        <div style={{ fontSize: 12.5, color: "#d8ccec" }}>{sub.pitchNote}</div>
                      ) : null}
                      <div style={{ fontSize: 12, color: "#b8a8e8", display: "flex", gap: 12, flexWrap: "wrap" }}>
                        <span>Handle: {sub.creatorHandle}</span>
                        {safeVideo ? (
                          <a
                            href={safeVideo}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ color: "#93c5fd", display: "inline-flex", alignItems: "center", gap: 4 }}
                          >
                            View submitted link <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : null}
                      </div>
                    </div>
                    <span
                      style={{
                        padding: "5px 12px",
                        borderRadius: 999,
                        background: badge.bg,
                        color: badge.color,
                        fontSize: 12,
                        fontWeight: 700,
                      }}
                    >
                      {badge.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function CreatorDashboard() {
  return (
    <WorkspaceShell
      role="creator"
      title="UGC Creator RFV Board"
      subtitle="Browse live brand Requests for Video (RFVs) from advertisers, submit your videos, and track payouts."
    >
      {(ctx) => <CreatorWorkspaceBody ctx={ctx} />}
    </WorkspaceShell>
  );
}
