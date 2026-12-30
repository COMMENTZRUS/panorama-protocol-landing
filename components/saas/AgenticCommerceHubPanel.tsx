"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Database,
  Handshake,
  Plus,
  RefreshCw,
  Sparkles,
  Target,
} from "lucide-react";
import type { WorkspaceUserContext } from "@/components/saas/WorkspaceShell";
import {
  SAAS_FORM_CARD_STYLE,
  SAAS_INPUT_STYLE,
  SAAS_LABEL_STYLE,
  SAAS_SUBCARD_STYLE,
  SaasBanner,
  SaasButton,
  SaasCard,
  SaasStatusBadge,
} from "@/components/saas/saasUi";
import { buildOwnerBody, buildOwnerQuery, getErrorMessage, saasFetchJson } from "@/lib/saasApi";
import { FtdpZeroPiiBadge } from "@/components/saas/FtdpZeroPiiBadge";

interface A2aQuote {
  id: string;
  role: "publisher" | "creator";
  agentName: string;
  priceUsdc: number;
  floorCpmUsd?: number | null;
  guaranteedImpressions?: number;
  videoDeliverables?: number;
  status: string;
}

interface A2aRfp {
  id: string;
  ownerKey: string;
  isOwner?: boolean;
  advertiserName: string;
  title: string;
  category: string;
  budgetUsdc: number;
  targetImpressions: number;
  ugcVideosNeeded: number;
  status: string;
  quotes: A2aQuote[];
  clearedBundle?: { campaignId: string; splitPoolId: string; totalClearedUsdc: number } | null;
}

interface DataUnionFeed {
  id: string;
  name: string;
  category: string;
  pricePerQueryUsdc: number;
  description: string;
  stats: { queriesCount: number; totalUsdc: number; publisherShareUsdc: number };
}

interface CreatorTwinProposal {
  id: string;
  rfvId: string;
  rfvTitle: string;
  brandName: string;
  bountyUsdc: number;
  fitScore: number;
  draftPitchNote: string;
  storyboardPrompt: string;
  status: string;
}

interface CpaCampaign {
  id: string;
  name: string;
  conversionEvent: string;
  budgetUsdc: number;
  spentUsdc: number;
  payoutPerConversionUsdc: number;
  conversionsCount: number;
  status: string;
}

export function AgenticCommerceHubPanel({
  ctx,
  role,
  apiUrl,
  ownerHeaders,
  accent = "#34d399",
}: {
  ctx: WorkspaceUserContext;
  role: "advertiser" | "publisher" | "creator";
  apiUrl: string;
  ownerHeaders?: Record<string, string>;
  accent?: string;
}) {
  const [tab, setTab] = useState<"a2a" | "data_unions" | "cpa" | "twins">(
    role === "creator" ? "twins" : "a2a"
  );
  const [rfps, setRfps] = useState<A2aRfp[]>([]);
  const [unions, setUnions] = useState<DataUnionFeed[]>([]);
  const [cpaCampaigns, setCpaCampaigns] = useState<CpaCampaign[]>([]);
  const [twins, setTwins] = useState<CreatorTwinProposal[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Quick A2A RFP form
  const [rfpTitle, setRfpTitle] = useState("");
  const [rfpBudget, setRfpBudget] = useState("500");
  const [rfpImps, setRfpImps] = useState("100000");

  // Quick CPA Campaign form
  const [cpaName, setCpaName] = useState("");
  const [cpaBudget, setCpaBudget] = useState("200");
  const [cpaPayout, setCpaPayout] = useState("5");
  const [cpaSecretOnce, setCpaSecretOnce] = useState<string | null>(null);

  // Quick Creator Twin scan inputs
  const [twinNiche, setTwinNiche] = useState("crypto solana defi");
  const [twinMinBounty, setTwinMinBounty] = useState("25");

  // Per-RFP quote price & selected quotes for clearing
  const [quotePriceByRfp, setQuotePriceByRfp] = useState<Record<string, string>>({});
  const [selectedQuotesByRfp, setSelectedQuotesByRfp] = useState<Record<string, string[]>>({});

  const emailOwnerKey = ctx.email ? `email:${ctx.email.trim().toLowerCase()}` : "";
  const isRfpOwnedByCaller = useCallback(
    (rfp: A2aRfp): boolean =>
      Boolean(
        rfp.isOwner ||
          (ctx.isAuthenticated &&
            rfp.ownerKey &&
            (rfp.ownerKey === ctx.ownerKey ||
              (ctx.solanaWallet && rfp.ownerKey === ctx.solanaWallet) ||
              (emailOwnerKey && rfp.ownerKey === emailOwnerKey)))
      ),
    [ctx.isAuthenticated, ctx.ownerKey, ctx.solanaWallet, emailOwnerKey]
  );

  const defaultQuotePriceFor = useCallback(
    (rfp: A2aRfp): number => {
      const cap = role === "publisher" ? 250 : 150;
      const budget = Number(rfp.budgetUsdc) || 50;
      return Math.max(0.01, Math.min(cap, budget));
    },
    [role]
  );

  const loadAll = useCallback(async () => {
    if (!ctx.isAuthenticated) return;
    setError(null);
    const qs = buildOwnerQuery(ctx.ownerKey, ctx.solanaWallet, ctx.email);
    const [rfpRes, duRes, cpaRes, twinRes] = await Promise.allSettled([
      saasFetchJson<{ data?: A2aRfp[] }>(`${apiUrl}/v1/a2a/rfps`, {
        headers: ownerHeaders,
        fallbackError: "Could not load A2A Deal Room RFPs",
      }),
      saasFetchJson<{ data?: DataUnionFeed[] }>(`${apiUrl}/v1/x402/data-unions`, {
        headers: ownerHeaders,
        fallbackError: "Could not load x402 Data Unions",
      }),
      saasFetchJson<{ data?: CpaCampaign[] }>(`${apiUrl}/v1/cpa/campaigns${qs}`, {
        headers: ownerHeaders,
        fallbackError: "Could not load CPA campaigns",
      }),
      role === "creator"
        ? saasFetchJson<{ data?: CreatorTwinProposal[] }>(`${apiUrl}/v1/creator/agent-twin/proposals${qs}`, {
            headers: ownerHeaders,
            fallbackError: "Could not load Creator Twin proposals",
          })
        : Promise.resolve({ data: [] as CreatorTwinProposal[] }),
    ]);

    const errors: string[] = [];
    if (rfpRes.status === "fulfilled") {
      setRfps(Array.isArray(rfpRes.value?.data) ? rfpRes.value.data : []);
    } else {
      errors.push(getErrorMessage(rfpRes.reason, "Could not load A2A Deal Room RFPs"));
    }
    if (duRes.status === "fulfilled") {
      setUnions(Array.isArray(duRes.value?.data) ? duRes.value.data : []);
    } else {
      errors.push(getErrorMessage(duRes.reason, "Could not load x402 Data Unions"));
    }
    if (cpaRes.status === "fulfilled") {
      setCpaCampaigns(Array.isArray(cpaRes.value?.data) ? cpaRes.value.data : []);
    } else {
      errors.push(getErrorMessage(cpaRes.reason, "Could not load CPA campaigns"));
    }
    if (twinRes.status === "fulfilled") {
      setTwins(Array.isArray(twinRes.value?.data) ? twinRes.value.data : []);
    } else if (role === "creator") {
      errors.push(getErrorMessage(twinRes.reason, "Could not load Creator Twin proposals"));
    }

    if (errors.length > 0) {
      setError(errors[0]);
    }
  }, [apiUrl, ctx.email, ctx.isAuthenticated, ctx.ownerKey, ctx.solanaWallet, ownerHeaders, role]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleCreateRfp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rfpTitle.trim()) return;
    setBusy("rfp");
    setError(null);
    setNotice(null);
    try {
      const qs = buildOwnerQuery(ctx.ownerKey, ctx.solanaWallet, ctx.email);
      await saasFetchJson(`${apiUrl}/v1/a2a/rfps${qs}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(ownerHeaders || {}) },
        body: JSON.stringify({
          ...buildOwnerBody(ctx.ownerKey, ctx.solanaWallet, ctx.email),
          title: rfpTitle.trim(),
          budgetUsdc: Number(rfpBudget) || 500,
          targetImpressions: Number(rfpImps) || 100000,
          ugcVideosNeeded: 2,
        }),
      });
      setRfpTitle("");
      setNotice("A2A Deal Room RFP posted — Publisher & Creator agents can now submit quotes.");
      await loadAll();
    } catch (err) {
      setError(getErrorMessage(err, "Could not create A2A RFP"));
    } finally {
      setBusy(null);
    }
  };

  const handleSubmitQuote = async (rfp: A2aRfp) => {
    const rawPrice = quotePriceByRfp[rfp.id];
    const parsedPrice =
      rawPrice !== undefined && rawPrice.trim() !== ""
        ? Number(rawPrice)
        : defaultQuotePriceFor(rfp);
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setError("Quote price must be greater than $0 USDC.");
      return;
    }
    setBusy(`quote:${rfp.id}`);
    setError(null);
    setNotice(null);
    try {
      const qs = buildOwnerQuery(ctx.ownerKey, ctx.solanaWallet, ctx.email);
      await saasFetchJson(`${apiUrl}/v1/a2a/rfps/${encodeURIComponent(rfp.id)}/quotes${qs}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(ownerHeaders || {}) },
        body: JSON.stringify({
          ...buildOwnerBody(ctx.ownerKey, ctx.solanaWallet, ctx.email),
          role: role === "creator" ? "creator" : "publisher",
          agentName: `${role === "creator" ? "Creator" : "Publisher"} Autonomous Agent`,
          priceUsdc: parsedPrice,
          floorCpmUsd: role === "publisher" ? 2.5 : undefined,
          guaranteedImpressions: role === "publisher" ? rfp.targetImpressions || 100000 : 0,
          videoDeliverables: role === "creator" ? rfp.ugcVideosNeeded || 2 : 0,
        }),
      });
      setNotice(`Quote ($${parsedPrice} USDC) submitted to A2A Deal Room.`);
      await loadAll();
    } catch (err) {
      setError(getErrorMessage(err, "Could not submit quote"));
    } finally {
      setBusy(null);
    }
  };

  const toggleQuoteSelection = (rfp: A2aRfp, quoteId: string) => {
    setSelectedQuotesByRfp((prev) => {
      const current = prev[rfp.id] ?? (rfp.quotes[0] ? [rfp.quotes[0].id] : []);
      const exists = current.includes(quoteId);
      return {
        ...prev,
        [rfp.id]: exists ? current.filter((id) => id !== quoteId) : [...current, quoteId],
      };
    });
  };

  const handleClearRfp = async (rfp: A2aRfp) => {
    if (!isRfpOwnedByCaller(rfp)) {
      setError("Only the RFP owner can clear this A2A bundle.");
      return;
    }
    const validQuoteIds = new Set(rfp.quotes.map((q) => q.id));
    const selectedIds = (selectedQuotesByRfp[rfp.id] ?? (rfp.quotes[0] ? [rfp.quotes[0].id] : [])).filter((id) =>
      validQuoteIds.has(id)
    );
    if (selectedIds.length === 0) {
      setError("Select at least one quote before clearing the bundle.");
      return;
    }
    setBusy(`clear:${rfp.id}`);
    setError(null);
    setNotice(null);
    try {
      const qs = buildOwnerQuery(ctx.ownerKey, ctx.solanaWallet, ctx.email);
      await saasFetchJson(`${apiUrl}/v1/a2a/rfps/${encodeURIComponent(rfp.id)}/clear${qs}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(ownerHeaders || {}) },
        body: JSON.stringify({
          ...buildOwnerBody(ctx.ownerKey, ctx.solanaWallet, ctx.email),
          acceptedQuoteIds: selectedIds,
        }),
      });
      setNotice("A2A bundle cleared atomically into a live campaign + Solana Split Vault!");
      await loadAll();
    } catch (err) {
      setError(getErrorMessage(err, "Could not clear A2A RFP"));
    } finally {
      setBusy(null);
    }
  };

  const handleCreateCpa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cpaName.trim()) return;
    setBusy("cpa");
    setError(null);
    setNotice(null);
    setCpaSecretOnce(null);
    try {
      const qs = buildOwnerQuery(ctx.ownerKey, ctx.solanaWallet, ctx.email);
      const res = await saasFetchJson<{ data?: { webhookSecret?: string } }>(`${apiUrl}/v1/cpa/campaigns${qs}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(ownerHeaders || {}) },
        body: JSON.stringify({
          ...buildOwnerBody(ctx.ownerKey, ctx.solanaWallet, ctx.email),
          name: cpaName.trim(),
          budgetUsdc: Number(cpaBudget) || 200,
          payoutPerConversionUsdc: Number(cpaPayout) || 5,
          conversionEvent: "wallet_connect",
        }),
      });
      setCpaName("");
      if (res?.data?.webhookSecret) setCpaSecretOnce(res.data.webhookSecret);
      setNotice("Pay-Per-Outcome CPA escrow campaign launched — copy the HMAC oracle secret below.");
      await loadAll();
    } catch (err) {
      setError(getErrorMessage(err, "Could not create CPA campaign"));
    } finally {
      setBusy(null);
    }
  };

  const handleScanTwins = async () => {
    setBusy("scan-twins");
    setError(null);
    setNotice(null);
    try {
      const qs = buildOwnerQuery(ctx.ownerKey, ctx.solanaWallet, ctx.email);
      const res = await saasFetchJson<{ data?: CreatorTwinProposal[] }>(`${apiUrl}/v1/creator/agent-twin/scan${qs}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(ownerHeaders || {}) },
        body: JSON.stringify({
          ...buildOwnerBody(ctx.ownerKey, ctx.solanaWallet, ctx.email),
          niche: twinNiche,
          minBountyUsdc: Number(twinMinBounty) || 0,
        }),
      });
      const count = res?.data?.length || 0;
      setNotice(count > 0 ? `Creator Agent Twin drafted ${count} RFV pitch & storyboard proposal(s).` : "No new unmatched open RFVs found.");
      await loadAll();
    } catch (err) {
      setError(getErrorMessage(err, "Could not run Creator Twin scan"));
    } finally {
      setBusy(null);
    }
  };

  const handleApproveTwin = async (propId: string) => {
    setBusy(`approve-twin:${propId}`);
    setError(null);
    setNotice(null);
    try {
      const qs = buildOwnerQuery(ctx.ownerKey, ctx.solanaWallet, ctx.email);
      await saasFetchJson(`${apiUrl}/v1/creator/agent-twin/proposals/${encodeURIComponent(propId)}/approve${qs}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(ownerHeaders || {}) },
        body: JSON.stringify(buildOwnerBody(ctx.ownerKey, ctx.solanaWallet, ctx.email)),
      });
      setNotice("Pitch submitted to brand RFV!");
      await loadAll();
    } catch (err) {
      setError(getErrorMessage(err, "Could not submit pitch"));
    } finally {
      setBusy(null);
    }
  };

  return (
    <SaasCard style={{ display: "grid", gap: 14 }}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
        <div style={{ display: "grid", gap: 3 }}>
          <strong style={{ fontSize: 16, color: "#ffffff" }}>Agentic Commerce Rails (A2A · x402 Data Unions · CPA · Twins)</strong>
          <span style={{ fontSize: 12.5, color: "#cfc3ec" }}>
            Negotiate multi-party bundles, license zero-PII Data Union feeds per query, or settle Pay-Per-Outcome conversions.
          </span>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          <SaasButton variant={tab === "a2a" ? "primary" : "secondary"} size="sm" accentBg={accent} accentColor="#0b0522" onClick={() => setTab("a2a")}>
            <Handshake className="w-3.5 h-3.5" /> A2A Deal Room ({rfps.length})
          </SaasButton>
          <SaasButton variant={tab === "data_unions" ? "primary" : "secondary"} size="sm" accentBg={accent} accentColor="#0b0522" onClick={() => setTab("data_unions")}>
            <Database className="w-3.5 h-3.5" /> x402 Data Unions ({unions.length})
          </SaasButton>
          <SaasButton variant={tab === "cpa" ? "primary" : "secondary"} size="sm" accentBg={accent} accentColor="#0b0522" onClick={() => setTab("cpa")}>
            <Target className="w-3.5 h-3.5" /> CPA Outcomes ({cpaCampaigns.length})
          </SaasButton>
          {role === "creator" ? (
            <SaasButton variant={tab === "twins" ? "primary" : "secondary"} size="sm" accentBg={accent} accentColor="#0b0522" onClick={() => setTab("twins")}>
              <Sparkles className="w-3.5 h-3.5" /> Creator Twins ({twins.length})
            </SaasButton>
          ) : null}
          <SaasButton variant="ghost" size="sm" onClick={loadAll} aria-label="Refresh commerce hub">
            <RefreshCw className="w-3.5 h-3.5" />
          </SaasButton>
        </div>
      </div>

      <SaasBanner variant="success" message={notice} />
      <SaasBanner variant="error" message={error} />

      {tab === "a2a" ? (
        <div style={{ display: "grid", gap: 12 }}>
          {role === "advertiser" ? (
            <form onSubmit={handleCreateRfp} style={{ ...SAAS_FORM_CARD_STYLE, display: "grid", gap: 10 }}>
              <strong style={{ fontSize: 13.5, color: "#ffffff" }}>Post an Agent-to-Agent (A2A) Campaign RFP</strong>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 8 }}>
                <label style={SAAS_LABEL_STYLE}>
                  <span>RFP Title</span>
                  <input value={rfpTitle} onChange={(e) => setRfpTitle(e.target.value)} placeholder="Q2 Solana Launch Bundle" style={SAAS_INPUT_STYLE} required />
                </label>
                <label style={SAAS_LABEL_STYLE}>
                  <span>Budget (USDC)</span>
                  <input type="number" min={5} value={rfpBudget} onChange={(e) => setRfpBudget(e.target.value)} style={SAAS_INPUT_STYLE} />
                </label>
                <label style={SAAS_LABEL_STYLE}>
                  <span>Target Impressions</span>
                  <input type="number" min={1000} value={rfpImps} onChange={(e) => setRfpImps(e.target.value)} style={SAAS_INPUT_STYLE} />
                </label>
              </div>
              <SaasButton type="submit" variant="primary" size="sm" accentBg={accent} accentColor="#0b0522" disabled={busy === "rfp"} style={{ justifySelf: "start" }}>
                <Plus className="w-3.5 h-3.5" /> Broadcast RFP to Publisher &amp; Creator Agents
              </SaasButton>
            </form>
          ) : null}

          {rfps.length === 0 ? (
            <div style={{ ...SAAS_SUBCARD_STYLE, fontSize: 12.5, color: "#b4a5dc" }}>
              No A2A Deal Room RFPs yet. Advertisers post campaign intents here and Publisher/Creator agents quote programmatically via API or MCP.
            </div>
          ) : (
            rfps.slice(0, 8).map((rfp) => {
              const isOwned = isRfpOwnedByCaller(rfp);
              const quotePriceValue = quotePriceByRfp[rfp.id] ?? String(defaultQuotePriceFor(rfp));
              const selectedIds = selectedQuotesByRfp[rfp.id] ?? (rfp.quotes[0] ? [rfp.quotes[0].id] : []);
              const selectedQuotes = rfp.quotes.filter((q) => selectedIds.includes(q.id));
              const selectedTotalUsdc = selectedQuotes.reduce((sum, q) => sum + Number(q.priceUsdc || 0), 0);
              return (
                <div key={rfp.id} style={{ ...SAAS_SUBCARD_STYLE, display: "grid", gap: 8 }}>
                  <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      <strong style={{ color: "#ffffff", fontSize: 13.5 }}>{rfp.title}</strong>
                      <SaasStatusBadge tone={rfp.status === "cleared" ? "active" : "info"}>{rfp.status.toUpperCase()}</SaasStatusBadge>
                    </div>
                    <span style={{ fontSize: 12.5, color: "#6ee7b7", fontWeight: 700 }}>
                      ${rfp.budgetUsdc} USDC · {rfp.targetImpressions.toLocaleString()} imps · {rfp.quotes.length} quote(s)
                    </span>
                  </div>

                  {rfp.quotes.length > 0 ? (
                    <div style={{ display: "grid", gap: 6 }}>
                      {rfp.quotes.map((q) => {
                        const checked = selectedIds.includes(q.id);
                        return (
                          <label
                            key={q.id}
                            style={{
                              display: "flex",
                              flexWrap: "wrap",
                              alignItems: "center",
                              justifyContent: "space-between",
                              gap: 8,
                              padding: "6px 10px",
                              borderRadius: 8,
                              background: "rgba(9, 4, 24, 0.65)",
                              border: checked && isOwned && rfp.status === "open"
                                ? `1px solid ${accent}`
                                : "1px solid rgba(255,255,255,0.08)",
                              fontSize: 12,
                              color: "#e2daf6",
                              cursor: isOwned && rfp.status === "open" ? "pointer" : "default",
                            }}
                          >
                            <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                              {isOwned && rfp.status === "open" && role === "advertiser" ? (
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => toggleQuoteSelection(rfp, q.id)}
                                  style={{ accentColor: accent }}
                                />
                              ) : null}
                              <strong style={{ color: "#ffffff" }}>{q.agentName}</strong>
                              <span style={{ color: "#a594d4" }}>({q.role})</span>
                            </span>
                            <span style={{ color: "#6ee7b7", fontWeight: 700 }}>
                              ${Number(q.priceUsdc || 0).toFixed(2)} USDC · {q.status}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  ) : null}

                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
                    {rfp.status === "open" && role !== "advertiser" ? (
                      <>
                        <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: "#d8ccec" }}>
                          <span>Quote (USDC)</span>
                          <input
                            type="number"
                            min={0.01}
                            max={rfp.budgetUsdc || undefined}
                            step="0.01"
                            value={quotePriceValue}
                            onChange={(e) =>
                              setQuotePriceByRfp((prev) => ({
                                ...prev,
                                [rfp.id]: e.target.value,
                              }))
                            }
                            aria-label={`Quote price in USDC for ${rfp.title}`}
                            style={{ ...SAAS_INPUT_STYLE, width: 105, padding: "5px 8px", fontSize: 12 }}
                          />
                        </label>
                        <SaasButton variant="secondary" size="sm" disabled={busy === `quote:${rfp.id}`} onClick={() => void handleSubmitQuote(rfp)}>
                          Submit {role === "creator" ? "Creator" : "Publisher"} Agent Quote
                        </SaasButton>
                      </>
                    ) : null}
                    {rfp.status === "open" && role === "advertiser" && isOwned && rfp.quotes.length > 0 ? (
                      <SaasButton
                        variant="primary"
                        size="sm"
                        accentBg={accent}
                        accentColor="#0b0522"
                        disabled={busy === `clear:${rfp.id}` || selectedQuotes.length === 0}
                        onClick={() => void handleClearRfp(rfp)}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Clear Bundle ({selectedQuotes.length} quote{selectedQuotes.length === 1 ? "" : "s"} · ${selectedTotalUsdc.toFixed(2)})
                      </SaasButton>
                    ) : null}
                    {rfp.clearedBundle ? (
                      <span style={{ fontSize: 11.8, color: "#a7f3d0", fontFamily: "monospace" }}>
                        Cleared → Campaign {rfp.clearedBundle.campaignId} · Split Vault {rfp.clearedBundle.splitPoolId}
                      </span>
                    ) : null}
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : null}

      {tab === "data_unions" ? (
        <div style={{ display: "grid", gap: 12 }}>
          <FtdpZeroPiiBadge apiUrl={apiUrl} compact showRevocationStatus />
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 10 }}>
          {unions.map((u) => (
            <div key={u.id} style={{ ...SAAS_SUBCARD_STYLE, display: "grid", gap: 6 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                <strong style={{ color: "#ffffff", fontSize: 13.5 }}>{u.name}</strong>
                <SaasStatusBadge tone="active">${u.pricePerQueryUsdc} / query</SaasStatusBadge>
              </div>
              <p style={{ margin: 0, fontSize: 12.2, color: "#cfc3ec", lineHeight: 1.45 }}>{u.description}</p>
              <div style={{ fontSize: 11.2, color: "#a594d4", fontFamily: "monospace" }}>
                GET /v1/x402/data-unions/{u.id}/query · 96.5% Participating Websites &amp; Publishers / 3.5% Fair Trade Data Foundation
              </div>
              <div style={{ fontSize: 11.8, color: "#6ee7b7" }}>
                Queries: {u.stats.queriesCount} · Earned: ${u.stats.publisherShareUsdc.toFixed(4)} USDC
              </div>
            </div>
          ))}
          </div>
        </div>
      ) : null}

      {tab === "cpa" ? (
        <div style={{ display: "grid", gap: 12 }}>
          {role === "advertiser" ? (
            <form onSubmit={handleCreateCpa} data-ftdp-ignore="true" style={{ ...SAAS_FORM_CARD_STYLE, display: "grid", gap: 10 }}>
              <strong style={{ fontSize: 13.5, color: "#ffffff" }}>Create Pay-Per-Outcome (CPA) Smart Escrow Campaign</strong>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 8 }}>
                <label style={SAAS_LABEL_STYLE}>
                  <span>Campaign Name</span>
                  <input value={cpaName} onChange={(e) => setCpaName(e.target.value)} placeholder="Verified Wallet Signup CPA" style={SAAS_INPUT_STYLE} required />
                </label>
                <label style={SAAS_LABEL_STYLE}>
                  <span>Budget (USDC)</span>
                  <input type="number" min={1} value={cpaBudget} onChange={(e) => setCpaBudget(e.target.value)} style={SAAS_INPUT_STYLE} />
                </label>
                <label style={SAAS_LABEL_STYLE}>
                  <span>Payout / Conversion (USDC)</span>
                  <input type="number" min={0.1} step="0.1" value={cpaPayout} onChange={(e) => setCpaPayout(e.target.value)} style={SAAS_INPUT_STYLE} />
                </label>
              </div>
              <SaasButton type="submit" variant="primary" size="sm" accentBg={accent} accentColor="#0b0522" disabled={busy === "cpa"} style={{ justifySelf: "start" }}>
                <Plus className="w-3.5 h-3.5" /> Launch CPA Escrow (65% Pub / 25% Creator / 6.5% DU / 3.5% Protocol)
              </SaasButton>
              {cpaSecretOnce ? (
                <div data-ftdp-ignore="true" style={{ fontSize: 11.8, color: "#fde68a", fontFamily: "monospace", wordBreak: "break-all" }}>
                  HMAC Oracle Secret (shown once): <code data-ftdp-ignore="true">{cpaSecretOnce}</code>
                </div>
              ) : null}
            </form>
          ) : null}

          {cpaCampaigns.length === 0 ? (
            <div style={{ ...SAAS_SUBCARD_STYLE, fontSize: 12.5, color: "#b4a5dc" }}>
              No active Pay-Per-Outcome CPA campaigns yet. Conversions verify via HMAC-SHA256 webhook or Solana tx signature and split automatically.
            </div>
          ) : (
            cpaCampaigns.map((c) => (
              <div key={c.id} style={{ ...SAAS_SUBCARD_STYLE, display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                <div style={{ display: "grid", gap: 2 }}>
                  <strong style={{ color: "#ffffff", fontSize: 13.5 }}>{c.name}</strong>
                  <span style={{ fontSize: 12, color: "#cfc3ec" }}>
                    Event: {c.conversionEvent} · ${c.payoutPerConversionUsdc} USDC / conversion · {c.conversionsCount} verified
                  </span>
                </div>
                <span style={{ fontSize: 12.5, color: "#6ee7b7", fontWeight: 700 }}>
                  ${c.spentUsdc.toFixed(2)} / ${c.budgetUsdc.toFixed(2)} USDC
                </span>
              </div>
            ))
          )}
        </div>
      ) : null}

      {tab === "twins" && role === "creator" ? (
        <div style={{ display: "grid", gap: 12 }}>
          <div style={{ ...SAAS_FORM_CARD_STYLE, display: "flex", flexWrap: "wrap", gap: 10, alignItems: "end" }}>
            <label style={{ ...SAAS_LABEL_STYLE, flex: "1 1 200px" }}>
              <span>Your Niche Keywords</span>
              <input value={twinNiche} onChange={(e) => setTwinNiche(e.target.value)} style={SAAS_INPUT_STYLE} />
            </label>
            <label style={{ ...SAAS_LABEL_STYLE, width: 130 }}>
              <span>Min Bounty ($)</span>
              <input type="number" min={0} value={twinMinBounty} onChange={(e) => setTwinMinBounty(e.target.value)} style={SAAS_INPUT_STYLE} />
            </label>
            <SaasButton variant="primary" size="md" accentBg={accent} accentColor="#0b0522" disabled={busy === "scan-twins"} onClick={handleScanTwins}>
              <Sparkles className="w-4 h-4" /> Scan RFVs &amp; Draft Pitches
            </SaasButton>
          </div>

          {twins.length === 0 ? (
            <div style={{ ...SAAS_SUBCARD_STYLE, fontSize: 12.5, color: "#b4a5dc" }}>
              Click &quot;Scan RFVs &amp; Draft Pitches&quot; to let your Creator Agent Twin find matching brand briefs and draft custom pitches + AI storyboard prompts for 1-click submission.
            </div>
          ) : (
            twins.map((p) => (
              <div key={p.id} style={{ ...SAAS_SUBCARD_STYLE, display: "grid", gap: 6 }}>
                <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <strong style={{ color: "#ffffff", fontSize: 13.5 }}>{p.rfvTitle}</strong>
                    <SaasStatusBadge tone="active">Fit {p.fitScore}/100</SaasStatusBadge>
                    <SaasStatusBadge tone={p.status === "submitted" ? "info" : "paused"}>{p.status}</SaasStatusBadge>
                  </div>
                  <strong style={{ color: "#6ee7b7", fontSize: 13 }}>${p.bountyUsdc} USDC</strong>
                </div>
                <p style={{ margin: 0, fontSize: 12.2, color: "#cfc3ec" }}>{p.draftPitchNote}</p>
                <div style={{ fontSize: 11.4, color: "#f9a8d4" }}>Storyboard prompt: {p.storyboardPrompt}</div>
                {p.status !== "submitted" ? (
                  <SaasButton
                    variant="primary"
                    size="sm"
                    accentBg={accent}
                    accentColor="#0b0522"
                    disabled={busy === `approve-twin:${p.id}`}
                    onClick={() => void handleApproveTwin(p.id)}
                    style={{ justifySelf: "start" }}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> 1-Click Approve &amp; Submit Pitch
                  </SaasButton>
                ) : null}
              </div>
            ))
          )}
        </div>
      ) : null}
    </SaasCard>
  );
}
