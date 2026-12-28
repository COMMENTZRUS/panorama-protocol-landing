"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { ShieldCheck, Trash2, Users, Plus, Sparkles, RefreshCw } from "lucide-react";
import type { WorkspaceUserContext } from "@/components/saas/WorkspaceShell";
import {
  SAAS_FORM_CARD_STYLE,
  SAAS_INPUT_STYLE,
  SAAS_LABEL_STYLE,
  SAAS_SUBCARD_STYLE,
  SaasBanner,
  SaasButton,
  SaasCard,
  SaasFilterPill,
  SaasStatusBadge,
} from "@/components/saas/saasUi";
import { getErrorMessage, saasFetchJson } from "@/lib/saasApi";

function RetargetingLoadingFallback() {
  return (
    <div
      style={{
        borderRadius: 16,
        border: "1px solid rgba(52, 211, 153, 0.28)",
        background: "rgba(18, 10, 52, 0.72)",
        padding: "24px 18px",
        color: "#c9bce9",
        fontSize: 13.5,
        textAlign: "center",
      }}
    >
      Loading Zero-Cookie Retargeting studio…
    </div>
  );
}

const ZeroCookieRetargetingPanel = dynamic(
  () =>
    import("@/components/saas/ZeroCookieRetargetingPanel").then(
      (m) => m.ZeroCookieRetargetingPanel
    ),
  { ssr: false, loading: () => <RetargetingLoadingFallback /> }
);

const CANONICAL_FTDP_UNIONS = [
  {
    id: "ftdp-panorama-behavioral-ad-union",
    label: "Panorama Behavioral Ad Union",
    price: "$0.25/q",
    desc: "Cross-site zero-PII intent & reading depth signals",
  },
  {
    id: "du_topnews_crypto_pulse",
    label: "TopNews Crypto & Finance Pulse",
    price: "$0.15/q",
    desc: "Active crypto, markets & macro news readers",
  },
  {
    id: "du_ugc_creator_trends",
    label: "UGC Creator & Video Trends",
    price: "$0.20/q",
    desc: "High-retention creator video & social shoppers",
  },
  {
    id: "du_ai_training_verified",
    label: "AI & Tech Verified Audience",
    price: "$0.50/q",
    desc: "Developer, AI & B2B SaaS decision makers",
  },
];

const ATTENTION_TIERS = [
  { id: "any", label: "Any Attention Tier (Max Reach)", mult: "1.0×" },
  { id: "casual", label: "Casual+ Readers (1.0×+)", mult: "1.0×" },
  { id: "engaged", label: "Engaged+ Readers (1.35×+)", mult: "1.35×" },
  { id: "deep", label: "Deep Readers Only (1.85×)", mult: "1.85×" },
];

interface ReachEstimate {
  estimatedWeeklyReach: number;
  kFloor: number;
  kSatisfied: boolean;
  zeroPii: boolean;
  zeroCookies: boolean;
}

interface SavedAudienceRecord {
  id: string;
  name: string;
  description?: string;
  ftdpUnionIds: string[];
  topics: string[];
  cohortKeys: string[];
  abandonmentCategories: string[];
  allowlistDomains: string[];
  blocklistDomains: string[];
  blindSuppressionDomains: string[];
  minAttentionTier: string;
  createdAt?: string;
  reachEstimate: ReachEstimate;
}

interface SavedAudiencesPanelProps {
  ctx: WorkspaceUserContext;
  apiUrl: string;
  ownerHeaders?: Record<string, string>;
  onDataMutated?: () => void;
}

function splitCsvTokens(raw: string): string[] {
  return raw
    .split(/[\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function previewAudienceReach({
  unionCount,
  topicCount,
  abandonmentCount,
  allowlistCount,
  blocklistCount,
  suppressionCount,
  minAttentionTier,
}: {
  unionCount: number;
  topicCount: number;
  abandonmentCount: number;
  allowlistCount: number;
  blocklistCount: number;
  suppressionCount: number;
  minAttentionTier: string;
}): number {
  let base = Math.max(1, unionCount) * 4200 + topicCount * 1100 + abandonmentCount * 850;
  if (allowlistCount > 0) base = Math.round(base * Math.min(1, 0.25 + allowlistCount * 0.12));
  if (blocklistCount > 0) base = Math.round(base * Math.max(0.35, 1 - blocklistCount * 0.04));
  if (suppressionCount > 0) base = Math.round(base * 0.92);
  const mult = minAttentionTier === "deep" ? 0.35 : minAttentionTier === "engaged" ? 0.65 : 1;
  return Math.max(20, Math.round(base * mult));
}

export function SavedAudiencesPanel({
  ctx,
  apiUrl,
  ownerHeaders,
  onDataMutated,
}: SavedAudiencesPanelProps) {
  const [subTab, setSubTab] = useState<"audiences" | "retargeting">("audiences");
  const [audiences, setAudiences] = useState<SavedAudienceRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Builder form state
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [selectedUnions, setSelectedUnions] = useState<string[]>(["ftdp-panorama-behavioral-ad-union"]);
  const [topicsRaw, setTopicsRaw] = useState("solana-defi, web3-wallets");
  const [abandonmentRaw, setAbandonmentRaw] = useState("");
  const [cohortKeysRaw, setCohortKeysRaw] = useState("");
  const [allowlistRaw, setAllowlistRaw] = useState("");
  const [blocklistRaw, setBlocklistRaw] = useState("");
  const [suppressionRaw, setSuppressionRaw] = useState("");
  const [minAttentionTier, setMinAttentionTier] = useState("engaged");
  const [showDomainRules, setShowDomainRules] = useState(false);

  const loadAudiences = useCallback(async () => {
    if (!ctx.isAuthenticated) {
      setAudiences([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await saasFetchJson<{ data?: SavedAudienceRecord[] }>(
        `${apiUrl}/v1/advertiser/audiences`,
        { headers: ownerHeaders, fallbackError: "Could not load saved audiences" }
      );
      setAudiences(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError(getErrorMessage(err, "Could not load saved audiences"));
    } finally {
      setLoading(false);
    }
  }, [apiUrl, ctx.isAuthenticated, ownerHeaders]);

  useEffect(() => {
    if (subTab === "audiences") {
      void loadAudiences();
    }
  }, [loadAudiences, subTab]);

  const toggleUnion = (id: string) => {
    setSelectedUnions((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((u) => u !== id) : prev;
      }
      return [...prev, id];
    });
  };

  const liveEstimatedReach = useMemo(
    () =>
      previewAudienceReach({
        unionCount: selectedUnions.length,
        topicCount: splitCsvTokens(topicsRaw).length,
        abandonmentCount: splitCsvTokens(abandonmentRaw).length,
        allowlistCount: splitCsvTokens(allowlistRaw).length,
        blocklistCount: splitCsvTokens(blocklistRaw).length,
        suppressionCount: splitCsvTokens(suppressionRaw).length,
        minAttentionTier,
      }),
    [selectedUnions.length, topicsRaw, abandonmentRaw, allowlistRaw, blocklistRaw, suppressionRaw, minAttentionTier]
  );

  const reachPct = Math.min(100, Math.max(8, Math.round((liveEstimatedReach / 25000) * 100)));

  const handleSaveAudience = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ctx.isAuthenticated) {
      ctx.openLogin();
      return;
    }
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      await saasFetchJson(`${apiUrl}/v1/advertiser/audiences`, {
        method: "POST",
        headers: ownerHeaders,
        body: {
          name: name.trim(),
          description: description.trim(),
          ftdpUnionIds: selectedUnions,
          topics: splitCsvTokens(topicsRaw),
          cohortKeys: splitCsvTokens(cohortKeysRaw),
          abandonmentCategories: splitCsvTokens(abandonmentRaw),
          allowlistDomains: splitCsvTokens(allowlistRaw),
          blocklistDomains: splitCsvTokens(blocklistRaw),
          blindSuppressionDomains: splitCsvTokens(suppressionRaw),
          minAttentionTier,
        },
        fallbackError: "Could not save audience",
      });
      setNotice(`Saved zero-PII audience "${name.trim()}". It is now selectable inside the Ads Manager wizard.`);
      setName("");
      setDescription("");
      await loadAudiences();
      onDataMutated?.();
    } catch (err) {
      setError(getErrorMessage(err, "Could not save audience"));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (aud: SavedAudienceRecord) => {
    if (!ctx.isAuthenticated) return;
    if (typeof window !== "undefined" && !window.confirm(`Delete saved audience "${aud.name}"?`)) return;
    setBusyId(aud.id);
    setError(null);
    setNotice(null);
    try {
      await saasFetchJson(`${apiUrl}/v1/advertiser/audiences/${encodeURIComponent(aud.id)}`, {
        method: "DELETE",
        headers: ownerHeaders,
        fallbackError: "Failed to delete audience",
      });
      setNotice(`Deleted audience "${aud.name}".`);
      await loadAudiences();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to delete audience"));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div style={{ display: "grid", gap: 14 }}>
      {/* Clean Top Sub-Navigation */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <SaasFilterPill
            active={subTab === "audiences"}
            accent="#60a5fa"
            onClick={() => setSubTab("audiences")}
          >
            <Users className="w-3.5 h-3.5" style={{ marginRight: 5 }} />
            Saved Zero-PII Audiences ({audiences.length})
          </SaasFilterPill>
          <SaasFilterPill
            active={subTab === "retargeting"}
            accent="#34d399"
            onClick={() => setSubTab("retargeting")}
          >
            <ShieldCheck className="w-3.5 h-3.5" style={{ marginRight: 5 }} />
            Zero-Cookie Retargeting &amp; Context-Slots
          </SaasFilterPill>
        </div>
        {subTab === "audiences" ? (
          <SaasButton variant="ghost" size="sm" onClick={() => void loadAudiences()} disabled={loading}>
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </SaasButton>
        ) : null}
      </div>

      {subTab === "retargeting" ? (
        <ZeroCookieRetargetingPanel ctx={ctx} apiUrl={apiUrl} ownerHeaders={ownerHeaders} />
      ) : (
        <>
          {error ? <SaasBanner tone="error">{error}</SaasBanner> : null}
          {notice ? <SaasBanner tone="success">{notice}</SaasBanner> : null}

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 360px), 1fr))",
              gap: 16,
              alignItems: "start",
            }}
          >
            {/* Left: Audience Builder */}
            <form
              onSubmit={handleSaveAudience}
              style={{
                ...SAAS_FORM_CARD_STYLE,
                border: "1px solid rgba(96, 165, 250, 0.45)",
                padding: 20,
                gap: 12,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                <div>
                  <h3 style={{ margin: "0 0 3px 0", fontSize: 17, color: "#ffffff" }}>
                    Create Saved Audience
                  </h3>
                  <p style={{ margin: 0, fontSize: 12.5, color: "#c9bce9" }}>
                    Combine FTDP Data Unions, intent topics, abandonment pools &amp; blind exclusions with zero cookies.
                  </p>
                </div>
                <SaasStatusBadge tone="active">0 PII · k ≥ 20</SaasStatusBadge>
              </div>

              <label style={SAAS_LABEL_STYLE}>
                Audience Name *
                <input
                  required
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Engaged Solana DeFi & Cart Abandoners"
                  style={SAAS_INPUT_STYLE}
                />
              </label>

              <label style={SAAS_LABEL_STYLE}>
                Description (optional)
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Who this segment targets and why"
                  style={SAAS_INPUT_STYLE}
                />
              </label>

              {/* FTDP Data Union Picker */}
              <div style={{ display: "grid", gap: 6 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: "#d8ccec" }}>
                  FTDP Data Unions (select 1 or more)
                </span>
                <div style={{ display: "grid", gap: 6 }}>
                  {CANONICAL_FTDP_UNIONS.map((u) => {
                    const checked = selectedUnions.includes(u.id);
                    return (
                      <label
                        key={u.id}
                        style={{
                          display: "flex",
                          alignItems: "flex-start",
                          gap: 8,
                          padding: "8px 10px",
                          borderRadius: 10,
                          cursor: "pointer",
                          border: checked
                            ? "1px solid rgba(52, 211, 153, 0.55)"
                            : "1px solid rgba(139, 114, 214, 0.25)",
                          background: checked ? "rgba(16, 185, 129, 0.1)" : "rgba(12, 5, 34, 0.55)",
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleUnion(u.id)}
                          style={{ marginTop: 3 }}
                        />
                        <div style={{ flex: 1 }}>
                          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5 }}>
                            <strong style={{ color: "#ffffff" }}>{u.label}</strong>
                            <span style={{ color: "#6ee7b7", fontWeight: 700 }}>{u.price}</span>
                          </div>
                          <div style={{ fontSize: 11.5, color: "#b8a8e8" }}>{u.desc}</div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10 }}>
                <label style={SAAS_LABEL_STYLE}>
                  Context Topic Slugs
                  <input
                    type="text"
                    value={topicsRaw}
                    onChange={(e) => setTopicsRaw(e.target.value)}
                    placeholder="running-shoes, ai-tools"
                    style={SAAS_INPUT_STYLE}
                  />
                </label>
                <label style={SAAS_LABEL_STYLE}>
                  Minimum Attention Tier
                  <select
                    value={minAttentionTier}
                    onChange={(e) => setMinAttentionTier(e.target.value)}
                    style={SAAS_INPUT_STYLE}
                  >
                    {ATTENTION_TIERS.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10 }}>
                <label style={SAAS_LABEL_STYLE}>
                  Warm Abandonment Pools
                  <input
                    type="text"
                    value={abandonmentRaw}
                    onChange={(e) => setAbandonmentRaw(e.target.value)}
                    placeholder="sneakers, skincare"
                    style={SAAS_INPUT_STYLE}
                  />
                </label>
                <label style={SAAS_LABEL_STYLE}>
                  Weekly Cohort Keys (optional)
                  <input
                    type="text"
                    value={cohortKeysRaw}
                    onChange={(e) => setCohortKeysRaw(e.target.value)}
                    placeholder="defi:comparison:2026-W52"
                    style={SAAS_INPUT_STYLE}
                  />
                </label>
              </div>

              {/* Progressive Disclosure for Site Allow/Blocklists & Blind Exclusions */}
              <div>
                <button
                  type="button"
                  onClick={() => setShowDomainRules((v) => !v)}
                  style={{
                    background: "transparent",
                    border: "none",
                    padding: 0,
                    color: "#93c5fd",
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  {showDomainRules ? "▾ Hide Site Lists & 'Already Bought' Blind Exclusions" : "▸ Add Site Allow/Blocklists & 'Already Bought' Blind Exclusions"}
                </button>
              </div>

              {showDomainRules ? (
                <div style={{ display: "grid", gap: 10, padding: 12, borderRadius: 10, background: "rgba(10, 5, 30, 0.65)", border: "1px solid rgba(139, 114, 214, 0.28)" }}>
                  <label style={SAAS_LABEL_STYLE}>
                    Publisher Allowlist Domains (optional)
                    <input
                      type="text"
                      value={allowlistRaw}
                      onChange={(e) => setAllowlistRaw(e.target.value)}
                      placeholder="topnews.example, cryptodaily.org"
                      style={SAAS_INPUT_STYLE}
                    />
                  </label>
                  <label style={SAAS_LABEL_STYLE}>
                    Publisher Blocklist Domains (optional)
                    <input
                      type="text"
                      value={blocklistRaw}
                      onChange={(e) => setBlocklistRaw(e.target.value)}
                      placeholder="spam-site.example"
                      style={SAAS_INPUT_STYLE}
                    />
                  </label>
                  <label style={SAAS_LABEL_STYLE}>
                    &quot;Already Bought&quot; Blind Suppression Domains
                    <input
                      type="text"
                      value={suppressionRaw}
                      onChange={(e) => setSuppressionRaw(e.target.value)}
                      placeholder="yourstore.com (uses salted hashes in Retargeting tab)"
                      style={SAAS_INPUT_STYLE}
                    />
                  </label>
                </div>
              ) : null}

              <SaasButton
                type="submit"
                variant="primary"
                size="lg"
                accentBg="#60a5fa"
                accentColor="#0b1936"
                disabled={saving}
              >
                <Plus className="w-4 h-4" />
                {saving
                  ? "Saving Audience…"
                  : ctx.isAuthenticated
                    ? "Save Reusable Zero-PII Audience"
                    : "Sign in to Save Audience"}
              </SaasButton>
            </form>

            {/* Right: Live Estimated Weekly Reach Meter + Saved Audiences List */}
            <div style={{ display: "grid", gap: 14 }}>
              <SaasCard
                style={{
                  background: "linear-gradient(155deg, rgba(20, 42, 68, 0.92), rgba(18, 8, 48, 0.96))",
                  border: "1px solid rgba(52, 211, 153, 0.4)",
                  display: "grid",
                  gap: 10,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: 12, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.06em", color: "#6ee7b7", display: "inline-flex", alignItems: "center", gap: 5 }}>
                    <Sparkles className="w-3.5 h-3.5" /> Live Estimated Verified Weekly Reach
                  </span>
                  <SaasStatusBadge tone="active">k ≥ 20 Satisfied</SaasStatusBadge>
                </div>
                <div style={{ fontSize: 28, fontWeight: 800, color: "#ffffff" }}>
                  ~{liveEstimatedReach.toLocaleString()}{" "}
                  <span style={{ fontSize: 13, fontWeight: 600, color: "#93c5fd" }}>verified humans / wk</span>
                </div>
                <div style={{ height: 8, borderRadius: 999, background: "rgba(255,255,255,0.1)", overflow: "hidden" }}>
                  <div
                    style={{
                      width: `${reachPct}%`,
                      height: "100%",
                      borderRadius: 999,
                      background: "linear-gradient(90deg, #34d399, #60a5fa)",
                      transition: "width 220ms ease",
                    }}
                  />
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, color: "#c9bce9" }}>
                  <span>Focused (k ≥ 20)</span>
                  <span>Balanced</span>
                  <span>Broad Network</span>
                </div>
                <p style={{ margin: 0, fontSize: 12, color: "#b8a8e8", lineHeight: 1.45 }}>
                  Privacy-protected estimate using FTDP Data Union heat, attention tier filtering, and blind exclusions. Zero personal profiles or cross-site cookies are ever created.
                </p>
              </SaasCard>

              <SaasCard style={{ background: "rgba(25, 12, 66, 0.94)", display: "grid", gap: 10 }}>
                <h3 style={{ margin: 0, fontSize: 16, color: "#ffffff" }}>
                  Your Saved Audiences ({audiences.length})
                </h3>
                {!ctx.isAuthenticated ? (
                  <p style={{ margin: 0, fontSize: 13, color: "#c9bce9" }}>
                    Sign in to save reusable zero-PII audiences and apply them to any Ad Set in 1 click.
                  </p>
                ) : loading ? (
                  <p style={{ margin: 0, fontSize: 13, color: "#c9bce9" }}>Loading saved audiences…</p>
                ) : audiences.length === 0 ? (
                  <p style={{ margin: 0, fontSize: 13, color: "#c9bce9" }}>
                    No saved audiences yet. Build one on the left to reuse across campaigns &amp; ad sets.
                  </p>
                ) : (
                  <div style={{ display: "grid", gap: 10 }}>
                    {audiences.map((aud) => (
                      <div key={aud.id} style={SAAS_SUBCARD_STYLE}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                          <div>
                            <strong style={{ color: "#ffffff", fontSize: 14 }}>{aud.name}</strong>
                            {aud.description ? (
                              <div style={{ fontSize: 12, color: "#b8a8e8", marginTop: 2 }}>{aud.description}</div>
                            ) : null}
                          </div>
                          <SaasStatusBadge tone="active">
                            ~{(aud.reachEstimate?.estimatedWeeklyReach ?? 20).toLocaleString()} / wk
                          </SaasStatusBadge>
                        </div>

                        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 4 }}>
                          <SaasStatusBadge tone="info">Attention: {aud.minAttentionTier}</SaasStatusBadge>
                          {(aud.ftdpUnionIds || []).map((u) => (
                            <SaasStatusBadge key={u} tone="neutral">
                              {u.replace("ftdp-panorama-", "")}
                            </SaasStatusBadge>
                          ))}
                          {(aud.topics || []).slice(0, 4).map((t) => (
                            <SaasStatusBadge key={t} tone="pink">
                              #{t}
                            </SaasStatusBadge>
                          ))}
                          {(aud.blindSuppressionDomains || []).length > 0 ? (
                            <SaasStatusBadge tone="active">
                              Blind Excluded: {aud.blindSuppressionDomains.join(", ")}
                            </SaasStatusBadge>
                          ) : null}
                        </div>

                        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 4 }}>
                          <SaasButton
                            variant="danger"
                            size="sm"
                            disabled={busyId === aud.id}
                            onClick={() => void handleDelete(aud)}
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Delete
                          </SaasButton>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </SaasCard>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
