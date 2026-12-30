"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Activity,
  Bot,
  CheckCircle2,
  Copy,
  ExternalLink,
  FlaskConical,
  Handshake,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Target,
  Zap,
} from "lucide-react";
import type { WorkspaceUserContext } from "@/components/saas/WorkspaceShell";
import { CatalogExperimentsPanel } from "@/components/saas/CatalogExperimentsPanel";
import { KpiGlowCard } from "@/components/saas/DashboardCharts";
import {
  SAAS_FORM_CARD_STYLE,
  SAAS_INPUT_STYLE,
  SAAS_KPI_GRID_STYLE,
  SAAS_LABEL_STYLE,
  SAAS_SUBCARD_STYLE,
  SAAS_TABLE_STYLE,
  SAAS_TD_STYLE,
  SAAS_THEAD_ROW_STYLE,
  SAAS_TH_STYLE,
  SAAS_TR_STYLE,
  SaasBanner,
  SaasButton,
  SaasCard,
  SaasFilterPill,
  SaasStatusBadge,
} from "@/components/saas/saasUi";
import { getErrorMessage, saasFetchJson } from "@/lib/saasApi";
import { isNonZeroSolanaAddress, sanitizeExternalUrl } from "@/lib/security";

interface CpaCampaign {
  id: string;
  name: string;
  conversionEvent: string;
  verificationMode: "hmac_webhook" | "solana_tx";
  budgetUsdc: number;
  spentUsdc: number;
  payoutPerConversionUsdc: number;
  conversionsCount: number;
  status: string;
  webhookSecretHint?: string;
  webhookSecret?: string;
  splitBps?: { publisher: number; creator: number; dataUnion: number; protocol: number };
  createdAt?: string;
}

interface CpaPayout {
  id: string;
  campaignId: string;
  outcomeHash: string;
  totalUsdc: number;
  publisherUsdc: number;
  creatorUsdc: number;
  dataUnionUsdc: number;
  protocolUsdc: number;
  createdAt?: string;
}

interface DealQuote {
  id: string;
  role: "publisher" | "creator";
  agentName: string;
  floorCpmUsd?: number | null;
  guaranteedImpressions: number;
  videoDeliverables: number;
  priceUsdc: number;
  notes?: string;
  status: string;
}

interface DealRfp {
  id: string;
  advertiserName: string;
  title: string;
  category: string;
  budgetUsdc: number;
  targetImpressions: number;
  minCtrPct: number;
  ugcVideosNeeded: number;
  deadline: string;
  status: string;
  quotes: DealQuote[];
  clearedBundle?: {
    campaignId: string;
    splitPoolId: string;
    totalClearedUsdc: number;
  } | null;
}

interface AgentAdDecision {
  decisionId: string;
  decisionToken: string;
  campaignId: string;
  creativeId: string;
  surface: string;
  topic: string;
  bidCpm: number;
  headline: string;
  description: string;
  clickUrl: string;
  disclosure: string;
}

interface CpaDiagEvent {
  id: string;
  campaignId: string;
  eventKeyHint: string;
  statusCode: number;
  ok: boolean;
  duplicate: boolean;
  errorCode?: string | null;
  latencyMs: number;
  timestamp: string;
}

interface CpaDiagPayload {
  summary: {
    totalPings: number;
    successCount: number;
    duplicateCount: number;
    errorCount: number;
    successRatePct: number;
    duplicateRatePct: number;
    avgLatencyMs: number;
  };
  events: CpaDiagEvent[];
}

interface EventsCpaDealRoomPanelProps {
  mode: "events" | "deals";
  ctx: WorkspaceUserContext;
  apiUrl: string;
  ownerHeaders?: Record<string, string>;
  campaigns?: Array<{ campaignId: string; title: string }>;
  onDataMutated?: () => void;
}

async function computeHmacSha256Hex(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function computeSha256Hex(message: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(message));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function EventsCpaDealRoomPanel({
  mode,
  ctx,
  apiUrl,
  ownerHeaders,
  campaigns = [],
  onDataMutated,
}: EventsCpaDealRoomPanelProps) {
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // =========================================================================
  // MODE: EVENTS & CPA MANAGER
  // =========================================================================
  const [eventsSubTab, setEventsSubTab] = useState<"goals" | "diagnostics" | "experiments">("goals");
  const [cpaCampaigns, setCpaCampaigns] = useState<CpaCampaign[]>([]);
  const [cpaPayouts, setCpaPayouts] = useState<CpaPayout[]>([]);
  const [diagnostics, setDiagnostics] = useState<CpaDiagPayload | null>(null);
  const [loadingCpa, setLoadingCpa] = useState(false);

  const [cpaName, setCpaName] = useState("");
  const [cpaEvent, setCpaEvent] = useState("wallet_signup");
  const [cpaMode, setCpaMode] = useState<"hmac_webhook" | "solana_tx">("hmac_webhook");
  const [cpaBudget, setCpaBudget] = useState("250");
  const [cpaPayout, setCpaPayout] = useState("10");
  const [cpaEscrowPda, setCpaEscrowPda] = useState("");
  const [freshSecretCard, setFreshSecretCard] = useState<{ campaignId: string; name: string; secret: string } | null>(null);

  const loadCpa = useCallback(async () => {
    setLoadingCpa(true);
    setError(null);
    try {
      const [cRes, pRes, dRes] = await Promise.allSettled([
        saasFetchJson<{ data?: CpaCampaign[] }>(`${apiUrl}/v1/cpa/campaigns`, {
          headers: ownerHeaders,
          fallbackError: "Could not load CPA conversion goals",
        }),
        saasFetchJson<{ data?: CpaPayout[] }>(`${apiUrl}/v1/cpa/payouts`, {
          headers: ownerHeaders,
          fallbackError: "Could not load CPA payouts",
        }),
        ctx.isAuthenticated
          ? saasFetchJson<{ data?: CpaDiagPayload }>(`${apiUrl}/v1/cpa/diagnostics`, {
              headers: ownerHeaders,
              fallbackError: "Could not load live conversion diagnostics",
            })
          : Promise.resolve(null),
      ]);
      const loadErrors: string[] = [];
      if (cRes.status === "fulfilled") setCpaCampaigns(Array.isArray(cRes.value.data) ? cRes.value.data : []);
      else loadErrors.push(getErrorMessage(cRes.reason, "Could not load CPA conversion goals"));
      if (pRes.status === "fulfilled") setCpaPayouts(Array.isArray(pRes.value.data) ? pRes.value.data : []);
      else loadErrors.push(getErrorMessage(pRes.reason, "Could not load CPA payouts"));
      if (dRes.status === "fulfilled" && dRes.value?.data) setDiagnostics(dRes.value.data);
      else if (dRes.status === "rejected") {
        loadErrors.push(getErrorMessage(dRes.reason, "Could not load live conversion diagnostics"));
      }
      if (loadErrors.length > 0) {
        setError(loadErrors.join(" · "));
      }
    } catch (err) {
      setError(getErrorMessage(err, "Could not load Events & CPA data"));
    } finally {
      setLoadingCpa(false);
    }
  }, [apiUrl, ctx.isAuthenticated, ownerHeaders]);

  // =========================================================================
  // MODE: DEAL ROOM & AI CHAT ADS
  // =========================================================================
  const [dealSubTab, setDealSubTab] = useState<"rfps" | "ai_ads">("rfps");
  const [rfps, setRfps] = useState<DealRfp[]>([]);
  const [loadingDeals, setLoadingDeals] = useState(false);
  const [selectedQuoteIds, setSelectedQuoteIds] = useState<Record<string, string[]>>({});

  // Post RFP form
  const [rfpTitle, setRfpTitle] = useState("");
  const [rfpBrand, setRfpBrand] = useState("");
  const [rfpCategory, setRfpCategory] = useState("crypto");
  const [rfpBudget, setRfpBudget] = useState("500");
  const [rfpImps, setRfpImps] = useState("100000");
  const [rfpMinCtr, setRfpMinCtr] = useState("1.5");
  const [rfpVideos, setRfpVideos] = useState("2");

  // AI Chat Sponsor Simulator
  const [aiSurface, setAiSurface] = useState("ai-assistant");
  const [aiTopic, setAiTopic] = useState("solana");
  const [aiDecision, setAiDecision] = useState<AgentAdDecision | null>(null);
  const [citationProof, setCitationProof] = useState<{ id: string; journalDigest: string; status: string } | null>(null);

  const loadRfps = useCallback(async () => {
    setLoadingDeals(true);
    setError(null);
    try {
      const res = await saasFetchJson<{ data?: DealRfp[] }>(`${apiUrl}/v1/a2a/rfps`, {
        headers: ownerHeaders,
        fallbackError: "Could not load Deal Room RFPs",
      });
      setRfps(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError(getErrorMessage(err, "Could not load Deal Room RFPs"));
    } finally {
      setLoadingDeals(false);
    }
  }, [apiUrl, ownerHeaders]);

  useEffect(() => {
    if (mode === "events") {
      void loadCpa();
    } else if (dealSubTab === "rfps") {
      void loadRfps();
    }
  }, [mode, dealSubTab, loadCpa, loadRfps]);

  const handleCreateCpa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ctx.isAuthenticated) {
      ctx.openLogin();
      return;
    }
    const trimmedEscrowPda = cpaEscrowPda.trim();
    if (cpaMode === "solana_tx") {
      if (!trimmedEscrowPda || !isNonZeroSolanaAddress(trimmedEscrowPda)) {
        setError("Please enter a valid non-zero Solana Base58 Escrow PDA / Vault address.");
        return;
      }
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await saasFetchJson<{ data?: CpaCampaign }>(`${apiUrl}/v1/cpa/campaigns`, {
        method: "POST",
        headers: ownerHeaders,
        body: {
          name: cpaName.trim(),
          conversionEvent: cpaEvent,
          verificationMode: cpaMode,
          budgetUsdc: Number(cpaBudget),
          payoutPerConversionUsdc: Number(cpaPayout),
          ...(cpaMode === "solana_tx" && trimmedEscrowPda ? { escrowPda: trimmedEscrowPda } : {}),
        },
        fallbackError: "Could not create CPA goal",
      });
      if (res.data?.webhookSecret) {
        setFreshSecretCard({
          campaignId: res.data.id,
          name: res.data.name,
          secret: res.data.webhookSecret,
        });
      }
      setNotice(`Created zero-PII CPA goal "${cpaName.trim()}". Save your one-time HMAC secret below.`);
      setCpaName("");
      await loadCpa();
      onDataMutated?.();
    } catch (err) {
      setError(getErrorMessage(err, "Could not create CPA goal"));
    } finally {
      setBusy(false);
    }
  };

  const handleTestConversionPing = async () => {
    if (!freshSecretCard) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const eventKey = `test_conv_${Date.now()}`;
      const timestamp = String(Date.now());
      const signature = await computeHmacSha256Hex(
        freshSecretCard.secret,
        `${freshSecretCard.campaignId}|${eventKey}|${timestamp}`
      );
      await saasFetchJson(`${apiUrl}/v1/cpa/conversions`, {
        method: "POST",
        headers: ownerHeaders,
        body: {
          campaignId: freshSecretCard.campaignId,
          eventKey,
          timestamp,
          signature,
        },
        fallbackError: "Test conversion ping failed",
      });
      setNotice(`Verified HMAC conversion ping (${eventKey}) settled 4-way USDC split cleanly!`);
      await loadCpa();
    } catch (err) {
      setError(getErrorMessage(err, "Test conversion ping failed"));
    } finally {
      setBusy(false);
    }
  };

  const handleCreateRfp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ctx.isAuthenticated) {
      ctx.openLogin();
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await saasFetchJson(`${apiUrl}/v1/a2a/rfps`, {
        method: "POST",
        headers: ownerHeaders,
        body: {
          title: rfpTitle.trim(),
          advertiserName: rfpBrand.trim() || "Brand Advertiser",
          category: rfpCategory,
          budgetUsdc: Number(rfpBudget),
          targetImpressions: Number(rfpImps),
          minCtrPct: Number(rfpMinCtr),
          ugcVideosNeeded: Number(rfpVideos),
        },
        fallbackError: "Could not publish Deal Room RFP",
      });
      setNotice(`Published Direct Media RFP "${rfpTitle.trim()}" to publishers & creator agents.`);
      setRfpTitle("");
      await loadRfps();
      onDataMutated?.();
    } catch (err) {
      setError(getErrorMessage(err, "Could not publish Deal Room RFP"));
    } finally {
      setBusy(false);
    }
  };

  const handleClearRfp = async (rfpId: string) => {
    if (!ctx.isAuthenticated) {
      ctx.openLogin();
      return;
    }
    const chosen = selectedQuoteIds[rfpId] || [];
    if (chosen.length === 0) {
      setError("Check at least one incoming quote before clearing the deal.");
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await saasFetchJson<{
        data?: { rfp?: DealRfp; splitPool?: { id: string } };
      }>(`${apiUrl}/v1/a2a/rfps/${encodeURIComponent(rfpId)}/clear`, {
        method: "POST",
        headers: ownerHeaders,
        body: { acceptedQuoteIds: chosen },
        fallbackError: "Could not clear Deal Room quotes",
      });
      setNotice(
        `Deal cleared atomically! Spawned Campaign + Solana Split Vault (${res.data?.splitPool?.id || "ready"}).`
      );
      await loadRfps();
      onDataMutated?.();
    } catch (err) {
      setError(getErrorMessage(err, "Could not clear Deal Room quotes"));
    } finally {
      setBusy(false);
    }
  };

  const handlePreviewAiAd = async () => {
    setBusy(true);
    setError(null);
    setCitationProof(null);
    try {
      const res = await saasFetchJson<{ data?: AgentAdDecision }>(
        `${apiUrl}/v1/agent-ads/decision?surface=${encodeURIComponent(aiSurface)}&topic=${encodeURIComponent(aiTopic)}`,
        { fallbackError: "Could not fetch AI chat sponsor decision" }
      );
      if (res.data) setAiDecision(res.data);
    } catch (err) {
      setError(getErrorMessage(err, "Could not fetch AI chat sponsor decision"));
    } finally {
      setBusy(false);
    }
  };

  const handleTestCitationProof = async () => {
    if (!aiDecision) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const responseCommitment = await computeSha256Hex(
        `panorama-ai-citation:${aiDecision.decisionId}:${Date.now()}`
      );
      const res = await saasFetchJson<{ data?: { id: string; journalDigest: string; status: string } }>(
        `${apiUrl}/v1/agent-ads/citation-proof`,
        {
          method: "POST",
          headers: ownerHeaders,
          body: {
            decisionToken: aiDecision.decisionToken,
            adId: aiDecision.creativeId,
            surface: aiDecision.surface,
            responseCommitment,
            cited: true,
            piiFields: 0,
            renderDwellMs: 1200,
            format: "card",
          },
          fallbackError: "Could not queue AGENT_CITATION_V1 proof",
        }
      );
      if (res.data) {
        setCitationProof(res.data);
        setNotice(`Queued RISC Zero AGENT_CITATION_V1 proof (${res.data.id}) with 0 PII!`);
      }
    } catch (err) {
      setError(getErrorMessage(err, "Could not queue AGENT_CITATION_V1 proof"));
    } finally {
      setBusy(false);
    }
  };

  if (mode === "events") {
    const totalConvs = cpaCampaigns.reduce((s, c) => s + Number(c.conversionsCount || 0), 0);
    const totalSpent = cpaCampaigns.reduce((s, c) => s + Number(c.spentUsdc || 0), 0);
    const curlSnippet = freshSecretCard
      ? `curl -X POST ${apiUrl}/v1/cpa/conversions \\\n  -H "Content-Type: application/json" \\\n  -d '{"campaignId":"${freshSecretCard.campaignId}","eventKey":"order_1042","timestamp":"<UNIX_MS>","signature":"<HMAC_SHA256_HEX>"}'`
      : "";

    return (
      <div style={{ display: "grid", gap: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <SaasFilterPill active={eventsSubTab === "goals"} accent="#34d399" onClick={() => setEventsSubTab("goals")}>
              <Target className="w-3.5 h-3.5" style={{ marginRight: 5 }} />
              CPA Goals &amp; Payouts ({cpaCampaigns.length})
            </SaasFilterPill>
            <SaasFilterPill active={eventsSubTab === "diagnostics"} accent="#60a5fa" onClick={() => setEventsSubTab("diagnostics")}>
              <Activity className="w-3.5 h-3.5" style={{ marginRight: 5 }} />
              Live Diagnostics Stream ({diagnostics?.summary?.totalPings ?? 0})
            </SaasFilterPill>
            <SaasFilterPill active={eventsSubTab === "experiments"} accent="#a78bfa" onClick={() => setEventsSubTab("experiments")}>
              <FlaskConical className="w-3.5 h-3.5" style={{ marginRight: 5 }} />
              50/50 Split &amp; Lift Experiments
            </SaasFilterPill>
          </div>
          {eventsSubTab !== "experiments" ? (
            <SaasButton variant="ghost" size="sm" onClick={() => void loadCpa()} disabled={loadingCpa}>
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </SaasButton>
          ) : null}
        </div>

        {eventsSubTab === "experiments" ? (
          <CatalogExperimentsPanel
            mode="experiments"
            ctx={ctx}
            apiUrl={apiUrl}
            ownerHeaders={ownerHeaders}
            campaigns={campaigns}
            onDataMutated={onDataMutated}
          />
        ) : eventsSubTab === "diagnostics" ? (
          <div style={{ display: "grid", gap: 14 }}>
            <div style={SAAS_KPI_GRID_STYLE}>
              <KpiGlowCard icon={<Activity className="w-4 h-4" />} label="Total Event Pings" value={String(diagnostics?.summary?.totalPings ?? 0)} subtext="Recent CAPI & Solana TX checks" accent="#60a5fa" />
              <KpiGlowCard icon={<CheckCircle2 className="w-4 h-4" />} label="Match / Success Rate" value={`${diagnostics?.summary?.successRatePct ?? 100}%`} subtext={`${diagnostics?.summary?.errorCount ?? 0} signature/payload error(s)`} accent="#34d399" />
              <KpiGlowCard icon={<ShieldCheck className="w-4 h-4" />} label="Duplicate Rate" value={`${diagnostics?.summary?.duplicateRatePct ?? 0}%`} subtext={`${diagnostics?.summary?.duplicateCount ?? 0} replay(s) deduplicated`} accent="#f59e0b" />
              <KpiGlowCard icon={<Zap className="w-4 h-4" />} label="Avg Verify Latency" value={`${diagnostics?.summary?.avgLatencyMs ?? 0} ms`} subtext="Server-to-server zero-PII oracle" accent="#a78bfa" />
            </div>

            <SaasCard style={{ background: "rgba(25, 12, 66, 0.94)", display: "grid", gap: 10 }}>
              <h3 style={{ margin: 0, fontSize: 16, color: "#ffffff" }}>Real-Time Conversion Events Stream (Zero PII)</h3>
              {!diagnostics?.events || diagnostics.events.length === 0 ? (
                <p style={{ margin: 0, fontSize: 13, color: "#c9bce9" }}>
                  No conversion pings received yet. Create a goal and click <strong>Fire Live Test Conversion Ping</strong> to inspect latency, HMAC verification, and deduplication live.
                </p>
              ) : (
                <div style={{ overflowX: "auto" }}>
                  <table style={SAAS_TABLE_STYLE}>
                    <caption className="sr-only">Real-time zero-PII conversion events diagnostics stream</caption>
                    <thead>
                      <tr style={SAAS_THEAD_ROW_STYLE}>
                        <th scope="col" style={SAAS_TH_STYLE}>Status</th>
                        <th scope="col" style={SAAS_TH_STYLE}>Campaign</th>
                        <th scope="col" style={SAAS_TH_STYLE}>Event Hint</th>
                        <th scope="col" style={SAAS_TH_STYLE}>Result / Error</th>
                        <th scope="col" style={SAAS_TH_STYLE}>Latency</th>
                        <th scope="col" style={SAAS_TH_STYLE}>Timestamp</th>
                      </tr>
                    </thead>
                    <tbody>
                      {diagnostics.events.map((ev) => (
                        <tr key={ev.id} style={SAAS_TR_STYLE}>
                          <td style={SAAS_TD_STYLE}>
                            <SaasStatusBadge tone={ev.ok ? "active" : ev.duplicate ? "paused" : "danger"}>
                              HTTP {ev.statusCode}
                            </SaasStatusBadge>
                          </td>
                          <td style={SAAS_TD_STYLE}><code>{ev.campaignId}</code></td>
                          <td style={SAAS_TD_STYLE}><code>{ev.eventKeyHint || "—"}</code></td>
                          <td style={SAAS_TD_STYLE}>{ev.errorCode ? <code style={{ color: "#fca5a5" }}>{ev.errorCode}</code> : <span style={{ color: "#6ee7b7" }}>Verified &amp; Settled</span>}</td>
                          <td style={SAAS_TD_STYLE}>{ev.latencyMs} ms</td>
                          <td style={SAAS_TD_STYLE}>{String(ev.timestamp || "").slice(11, 19)} UTC</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </SaasCard>
          </div>
        ) : (
        <>
        {error ? <SaasBanner tone="error">{error}</SaasBanner> : null}
        {notice ? <SaasBanner tone="success">{notice}</SaasBanner> : null}

        <div style={SAAS_KPI_GRID_STYLE}>
          <KpiGlowCard
            icon={<Target className="w-4 h-4" />}
            label="Active CPA Goals"
            value={cpaCampaigns.filter((c) => c.status === "active").length.toString()}
            subtext="Pay only per verified outcome"
            accent="#34d399"
          />
          <KpiGlowCard
            icon={<CheckCircle2 className="w-4 h-4" />}
            label="Verified Conversions"
            value={totalConvs.toLocaleString()}
            subtext="HMAC CAPI or Solana TX verified"
            accent="#60a5fa"
          />
          <KpiGlowCard
            icon={<Zap className="w-4 h-4" />}
            label="CPA Outcomes Settled"
            value={`$${totalSpent.toFixed(2)}`}
            subtext="USDC · 0 raw user PII"
            accent="#a78bfa"
          />
          <KpiGlowCard
            icon={<ShieldCheck className="w-4 h-4" />}
            label="4-Way Split Engine"
            value="96.5% Net"
            subtext="65% Pub · 25% Creator · 6.5% DU · 3.5% Fee"
            accent="#f59e0b"
          />
        </div>

        {/* One-Time Secret & Live CAPI Tester */}
        {freshSecretCard ? (
          <SaasCard style={{ background: "rgba(16, 48, 38, 0.72)", border: "1px solid rgba(52, 211, 153, 0.55)", display: "grid", gap: 10 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <strong style={{ color: "#ffffff", fontSize: 15 }}>
                🔑 One-Time Server-to-Server CAPI Secret ({freshSecretCard.name})
              </strong>
              <SaasStatusBadge tone="active">Shown Once · Zero Pixels</SaasStatusBadge>
            </div>
            <div data-ftdp-ignore="true" style={{ fontSize: 12, color: "#a7f3d0" }}>
              HMAC Secret: <code data-ftdp-ignore="true" style={{ background: "#071a14", padding: "3px 7px", borderRadius: 6 }}>{freshSecretCard.secret}</code>
            </div>
            <pre
              data-ftdp-ignore="true"
              style={{
                margin: 0,
                padding: 12,
                borderRadius: 10,
                background: "#070b1a",
                color: "#c4b5fd",
                fontSize: 11.5,
                overflowX: "auto",
              }}
            >
              {curlSnippet}
            </pre>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <SaasButton
                variant="primary"
                size="sm"
                accentBg="#34d399"
                accentColor="#06281c"
                disabled={busy}
                onClick={() => void handleTestConversionPing()}
              >
                <Zap className="w-3.5 h-3.5" /> Fire Live Test Conversion Ping
              </SaasButton>
              <SaasButton
                variant="ghost"
                size="sm"
                onClick={() => {
                  if (typeof navigator !== "undefined" && navigator.clipboard) {
                    void navigator.clipboard.writeText(freshSecretCard.secret);
                    setNotice("Copied HMAC webhook secret to clipboard.");
                  }
                }}
              >
                <Copy className="w-3.5 h-3.5" /> Copy Secret
              </SaasButton>
            </div>
          </SaasCard>
        ) : null}

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 350px), 1fr))", gap: 16, alignItems: "start" }}>
          {/* Create Conversion Goal */}
          <form
            onSubmit={handleCreateCpa}
            data-ftdp-ignore="true"
            style={{ ...SAAS_FORM_CARD_STYLE, border: "1px solid rgba(52, 211, 153, 0.45)", padding: 20, gap: 11 }}
          >
            <h3 style={{ margin: 0, fontSize: 16.5, color: "#ffffff", display: "flex", alignItems: "center", gap: 6 }}>
              <Target className="w-4 h-4 text-emerald-400" /> Create Conversion Event Goal (CPA)
            </h3>
            <p style={{ margin: 0, fontSize: 12.5, color: "#c9bce9" }}>
              Meta Events Manager equivalent with zero tracking pixels. Verify signups, checkouts, or wallet connects via HMAC CAPI or Solana TX.
            </p>
            <label style={SAAS_LABEL_STYLE}>
              Goal Name *
              <input
                required
                type="text"
                value={cpaName}
                onChange={(e) => setCpaName(e.target.value)}
                placeholder="e.g. New Verified Checkout"
                style={SAAS_INPUT_STYLE}
              />
            </label>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}>
              <label style={SAAS_LABEL_STYLE}>
                Event Type
                <select value={cpaEvent} onChange={(e) => setCpaEvent(e.target.value)} style={SAAS_INPUT_STYLE}>
                  <option value="wallet_signup">Wallet Signup</option>
                  <option value="checkout">Checkout Completed</option>
                  <option value="wallet_connect">Wallet Connect</option>
                  <option value="demo_booked">Demo Booked</option>
                </select>
              </label>
              <label style={SAAS_LABEL_STYLE}>
                Verification Oracle
                <select
                  value={cpaMode}
                  onChange={(e) => setCpaMode(e.target.value as "hmac_webhook" | "solana_tx")}
                  style={SAAS_INPUT_STYLE}
                >
                  <option value="hmac_webhook">HMAC Server-to-Server CAPI</option>
                  <option value="solana_tx">On-Chain Solana TX</option>
                </select>
              </label>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}>
              <label style={SAAS_LABEL_STYLE}>
                Total Escrow Budget (USDC)
                <input required type="number" min="1" max="1000000" value={cpaBudget} onChange={(e) => setCpaBudget(e.target.value)} style={SAAS_INPUT_STYLE} />
              </label>
              <label style={SAAS_LABEL_STYLE}>
                Payout per Conversion (USDC)
                <input required type="number" min="0.1" step="0.1" value={cpaPayout} onChange={(e) => setCpaPayout(e.target.value)} style={SAAS_INPUT_STYLE} />
              </label>
            </div>
            {cpaMode === "solana_tx" ? (
              <label style={SAAS_LABEL_STYLE}>
                Solana Escrow PDA / Vault Address *
                <input
                  required
                  type="text"
                  value={cpaEscrowPda}
                  onChange={(e) => setCpaEscrowPda(e.target.value)}
                  placeholder="Base58 Solana account address"
                  style={SAAS_INPUT_STYLE}
                />
              </label>
            ) : null}
            <SaasButton type="submit" variant="primary" size="lg" accentBg="#34d399" accentColor="#06281c" disabled={busy}>
              <Plus className="w-4 h-4" /> {ctx.isAuthenticated ? "Create Conversion Goal & Secret" : "Sign in to Create Goal"}
            </SaasButton>
          </form>

          {/* Active Goals + Recent Payouts */}
          <div style={{ display: "grid", gap: 14 }}>
            <SaasCard style={{ background: "rgba(25, 12, 66, 0.94)", display: "grid", gap: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h3 style={{ margin: 0, fontSize: 16, color: "#ffffff" }}>Conversion Goals ({cpaCampaigns.length})</h3>
                <SaasButton variant="ghost" size="sm" onClick={() => void loadCpa()} disabled={loadingCpa}>
                  <RefreshCw className="w-3.5 h-3.5" />
                </SaasButton>
              </div>
              {cpaCampaigns.length === 0 ? (
                <p style={{ margin: 0, fontSize: 13, color: "#c9bce9" }}>
                  No CPA goals yet. Create your first server-to-server conversion goal on the left.
                </p>
              ) : (
                <div style={{ display: "grid", gap: 8 }}>
                  {cpaCampaigns.map((c) => (
                    <div key={c.id} style={SAAS_SUBCARD_STYLE}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                        <strong style={{ color: "#ffffff", fontSize: 14 }}>{c.name}</strong>
                        <SaasStatusBadge tone={c.status === "active" ? "active" : "neutral"}>{c.status}</SaasStatusBadge>
                      </div>
                      <div style={{ fontSize: 12, color: "#c9bce9", display: "flex", flexWrap: "wrap", gap: 10 }}>
                        <span>Event: <strong>{c.conversionEvent}</strong></span>
                        <span>Mode: <strong>{c.verificationMode}</strong></span>
                        <span>Payout: <strong style={{ color: "#6ee7b7" }}>${c.payoutPerConversionUsdc} USDC</strong></span>
                        <span>Spent: <strong>${c.spentUsdc} / ${c.budgetUsdc}</strong> ({c.conversionsCount} conv)</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </SaasCard>

            <SaasCard style={{ background: "rgba(25, 12, 66, 0.94)", display: "grid", gap: 10 }}>
              <h3 style={{ margin: 0, fontSize: 16, color: "#ffffff" }}>Settled Outcome Payouts ({cpaPayouts.length})</h3>
              {cpaPayouts.length === 0 ? (
                <p style={{ margin: 0, fontSize: 13, color: "#c9bce9" }}>
                  No conversions settled yet. Fire a test ping after creating a goal to watch the 4-way USDC split live.
                </p>
              ) : (
                <div style={{ overflowX: "auto" }}>
                  <table style={SAAS_TABLE_STYLE}>
                    <caption className="sr-only">Settled CPA outcome payouts and 4-way USDC splits</caption>
                    <thead>
                      <tr style={SAAS_THEAD_ROW_STYLE}>
                        <th scope="col" style={SAAS_TH_STYLE}>Outcome Hash</th>
                        <th scope="col" style={SAAS_TH_STYLE}>Total</th>
                        <th scope="col" style={SAAS_TH_STYLE}>Publisher</th>
                        <th scope="col" style={SAAS_TH_STYLE}>Creator</th>
                        <th scope="col" style={SAAS_TH_STYLE}>Data Union</th>
                      </tr>
                    </thead>
                    <tbody>
                      {cpaPayouts.slice(0, 12).map((p) => (
                        <tr key={p.id} style={SAAS_TR_STYLE}>
                          <td style={SAAS_TD_STYLE}><code>{String(p.outcomeHash || "").slice(0, 14)}…</code></td>
                          <td style={SAAS_TD_STYLE}><strong>${p.totalUsdc.toFixed(2)}</strong></td>
                          <td style={SAAS_TD_STYLE}>${p.publisherUsdc.toFixed(2)}</td>
                          <td style={SAAS_TD_STYLE}>${p.creatorUsdc.toFixed(2)}</td>
                          <td style={SAAS_TD_STYLE}>${p.dataUnionUsdc.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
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

  // =========================================================================
  // MODE: DEAL ROOM & AI CHAT SPONSOR CAMPAIGNS
  // =========================================================================
  const safeAiClickUrl = aiDecision ? sanitizeExternalUrl(aiDecision.clickUrl) : null;

  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <SaasFilterPill active={dealSubTab === "rfps"} accent="#60a5fa" onClick={() => setDealSubTab("rfps")}>
            <Handshake className="w-3.5 h-3.5" style={{ marginRight: 5 }} />
            Direct Media Deal Room ({rfps.length})
          </SaasFilterPill>
          <SaasFilterPill active={dealSubTab === "ai_ads"} accent="#a78bfa" onClick={() => setDealSubTab("ai_ads")}>
            <Bot className="w-3.5 h-3.5" style={{ marginRight: 5 }} />
            AI Chat Sponsor Campaigns
          </SaasFilterPill>
        </div>
        {dealSubTab === "rfps" ? (
          <SaasButton variant="ghost" size="sm" onClick={() => void loadRfps()} disabled={loadingDeals}>
            <RefreshCw className="w-3.5 h-3.5" /> Refresh Deals
          </SaasButton>
        ) : null}
      </div>

      {error ? <SaasBanner tone="error">{error}</SaasBanner> : null}
      {notice ? <SaasBanner tone="success">{notice}</SaasBanner> : null}

      {dealSubTab === "rfps" ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 350px), 1fr))", gap: 16, alignItems: "start" }}>
          {/* Post RFP */}
          <form
            onSubmit={handleCreateRfp}
            style={{ ...SAAS_FORM_CARD_STYLE, border: "1px solid rgba(96, 165, 250, 0.45)", padding: 20, gap: 11 }}
          >
            <h3 style={{ margin: 0, fontSize: 16.5, color: "#ffffff" }}>Post Direct Media RFP (Reservation Buying)</h3>
            <p style={{ margin: 0, fontSize: 12.5, color: "#c9bce9" }}>
              Lock in guaranteed impressions &amp; creator deliverables directly with top publishers and creators. Accepting quotes clears into a Solana Split Vault automatically.
            </p>
            <label style={SAAS_LABEL_STYLE}>
              Deal Title *
              <input
                required
                type="text"
                value={rfpTitle}
                onChange={(e) => setRfpTitle(e.target.value)}
                placeholder="e.g. Q1 Product Launch Takeover — 100k Verified Views"
                style={SAAS_INPUT_STYLE}
              />
            </label>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}>
              <label style={SAAS_LABEL_STYLE}>
                Brand Name
                <input type="text" value={rfpBrand} onChange={(e) => setRfpBrand(e.target.value)} placeholder="Acme Labs" style={SAAS_INPUT_STYLE} />
              </label>
              <label style={SAAS_LABEL_STYLE}>
                Category
                <select value={rfpCategory} onChange={(e) => setRfpCategory(e.target.value)} style={SAAS_INPUT_STYLE}>
                  <option value="crypto">Crypto &amp; Web3</option>
                  <option value="ecommerce">Ecommerce &amp; DTC</option>
                  <option value="ai-saas">AI &amp; SaaS</option>
                  <option value="finance">Finance &amp; News</option>
                </select>
              </label>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}>
              <label style={SAAS_LABEL_STYLE}>
                Deal Budget (USDC) *
                <input required type="number" min="5" max="1000000" value={rfpBudget} onChange={(e) => setRfpBudget(e.target.value)} style={SAAS_INPUT_STYLE} />
              </label>
              <label style={SAAS_LABEL_STYLE}>
                Target Impressions
                <input type="number" min="1000" value={rfpImps} onChange={(e) => setRfpImps(e.target.value)} style={SAAS_INPUT_STYLE} />
              </label>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}>
              <label style={SAAS_LABEL_STYLE}>
                Min CTR Target (%)
                <input type="number" step="0.1" min="0" max="50" value={rfpMinCtr} onChange={(e) => setRfpMinCtr(e.target.value)} style={SAAS_INPUT_STYLE} />
              </label>
              <label style={SAAS_LABEL_STYLE}>
                Creator Videos Needed
                <input type="number" min="0" max="20" value={rfpVideos} onChange={(e) => setRfpVideos(e.target.value)} style={SAAS_INPUT_STYLE} />
              </label>
            </div>
            <SaasButton type="submit" variant="primary" size="lg" accentBg="#60a5fa" accentColor="#0b1936" disabled={busy}>
              <Send className="w-4 h-4" /> {ctx.isAuthenticated ? "Broadcast Direct Media RFP" : "Sign in to Post RFP"}
            </SaasButton>
          </form>

          {/* Open RFPs & Quotes */}
          <SaasCard style={{ background: "rgba(25, 12, 66, 0.94)", display: "grid", gap: 12 }}>
            <h3 style={{ margin: 0, fontSize: 16, color: "#ffffff" }}>Active Direct Media Deals ({rfps.length})</h3>
            {rfps.length === 0 ? (
              <p style={{ margin: 0, fontSize: 13, color: "#c9bce9" }}>
                No active RFPs yet. Broadcast your first guaranteed sponsorship deal on the left.
              </p>
            ) : (
              <div style={{ display: "grid", gap: 12 }}>
                {rfps.slice(0, 12).map((rfp) => {
                  const picked = selectedQuoteIds[rfp.id] || [];
                  const pickedTotal = (rfp.quotes || [])
                    .filter((q) => picked.includes(q.id))
                    .reduce((s, q) => s + Number(q.priceUsdc || 0), 0);
                  return (
                    <div key={rfp.id} style={{ ...SAAS_SUBCARD_STYLE, display: "grid", gap: 8 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                        <strong style={{ color: "#ffffff", fontSize: 14.5 }}>{rfp.title}</strong>
                        <SaasStatusBadge tone={rfp.status === "cleared" ? "active" : "info"}>
                          {rfp.status}
                        </SaasStatusBadge>
                      </div>
                      <div style={{ fontSize: 12, color: "#c9bce9", display: "flex", flexWrap: "wrap", gap: 10 }}>
                        <span>Budget: <strong style={{ color: "#6ee7b7" }}>${rfp.budgetUsdc} USDC</strong></span>
                        <span>Target: <strong>{Number(rfp.targetImpressions || 0).toLocaleString()} imps</strong></span>
                        <span>Videos: <strong>{rfp.ugcVideosNeeded}</strong></span>
                        <span>Deadline: <strong>{rfp.deadline}</strong></span>
                      </div>

                      {rfp.clearedBundle ? (
                        <div style={{ fontSize: 12, color: "#6ee7b7", display: "flex", alignItems: "center", gap: 6 }}>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Cleared ${rfp.clearedBundle.totalClearedUsdc} USDC → Split Vault {rfp.clearedBundle.splitPoolId}
                        </div>
                      ) : (rfp.quotes || []).length === 0 ? (
                        <div style={{ fontSize: 12, color: "#9f92c8" }}>
                          Awaiting publisher &amp; creator agent quotes via <code>POST /v1/a2a/rfps/{rfp.id}/quotes</code>.
                        </div>
                      ) : (
                        <div style={{ display: "grid", gap: 6 }}>
                          {rfp.quotes.map((q) => {
                            const isChecked = picked.includes(q.id);
                            return (
                              <label
                                key={q.id}
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "space-between",
                                  gap: 8,
                                  padding: "7px 10px",
                                  borderRadius: 8,
                                  background: "rgba(10, 5, 30, 0.7)",
                                  border: isChecked ? "1px solid rgba(52,211,153,0.55)" : "1px solid rgba(139,114,214,0.22)",
                                  cursor: "pointer",
                                  fontSize: 12,
                                }}
                              >
                                <span style={{ display: "flex", alignItems: "center", gap: 7, color: "#e8dff7" }}>
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={() => {
                                      setSelectedQuoteIds((prev) => {
                                        const cur = prev[rfp.id] || [];
                                        return {
                                          ...prev,
                                          [rfp.id]: cur.includes(q.id)
                                            ? cur.filter((x) => x !== q.id)
                                            : [...cur, q.id],
                                        };
                                      });
                                    }}
                                  />
                                  <strong>{q.agentName}</strong> ({q.role}) · {q.guaranteedImpressions.toLocaleString()} imps
                                </span>
                                <strong style={{ color: "#6ee7b7" }}>${q.priceUsdc} USDC</strong>
                              </label>
                            );
                          })}
                          <SaasButton
                            variant="primary"
                            size="sm"
                            accentBg="#34d399"
                            accentColor="#06281c"
                            disabled={busy || picked.length === 0 || pickedTotal > rfp.budgetUsdc}
                            onClick={() => void handleClearRfp(rfp.id)}
                          >
                            Accept &amp; Clear {picked.length} Quote(s) (${pickedTotal.toFixed(2)} USDC) →
                          </SaasButton>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </SaasCard>
        </div>
      ) : (
        /* TAB 2: AI CHAT SPONSOR CAMPAIGNS */
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))", gap: 16, alignItems: "start" }}>
          <SaasCard style={{ background: "rgba(25, 12, 66, 0.94)", border: "1px solid rgba(167, 139, 250, 0.45)", display: "grid", gap: 12 }}>
            <h3 style={{ margin: 0, fontSize: 16.5, color: "#ffffff", display: "flex", alignItems: "center", gap: 7 }}>
              <Bot className="w-4 h-4 text-violet-400" /> AI Chat &amp; Search Agent Sponsor Preview
            </h3>
            <p style={{ margin: 0, fontSize: 12.5, color: "#c9bce9", lineHeight: 1.5 }}>
              Active campaigns with matching topics automatically compete to render native sponsored answers inside AI assistants &amp; MCP copilots — verified via RISC Zero <code>AGENT_CITATION_V1</code> with zero user prompt logging.
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}>
              <label style={SAAS_LABEL_STYLE}>
                AI Surface
                <select value={aiSurface} onChange={(e) => setAiSurface(e.target.value)} style={SAAS_INPUT_STYLE}>
                  <option value="ai-assistant">General AI Assistant</option>
                  <option value="search-agent">AI Answer Engine</option>
                  <option value="mcp-copilot">MCP Developer Copilot</option>
                  <option value="shopping-agent">Commerce Shopping Agent</option>
                </select>
              </label>
              <label style={SAAS_LABEL_STYLE}>
                Context Topic (Zero PII)
                <input
                  type="text"
                  value={aiTopic}
                  onChange={(e) => setAiTopic(e.target.value)}
                  placeholder="solana, running-shoes, saas"
                  style={SAAS_INPUT_STYLE}
                />
              </label>
            </div>
            <SaasButton
              variant="primary"
              size="md"
              accentBg="#a78bfa"
              accentColor="#120533"
              disabled={busy}
              onClick={() => void handlePreviewAiAd()}
            >
              <Sparkles className="w-4 h-4" /> Fetch Live AI Sponsor Decision
            </SaasButton>
            <div style={{ fontSize: 11.5, color: "#b8a8e8" }}>
              Tip: Launch a campaign with objective <strong>AI Chat Sponsor</strong> in Ads Manager to bid on native AI surfaces alongside web display slots.
            </div>
          </SaasCard>

          <SaasCard style={{ background: "rgba(15, 8, 42, 0.96)", border: "1px solid rgba(96, 165, 250, 0.35)", display: "grid", gap: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <strong style={{ color: "#ffffff", fontSize: 15 }}>Simulated AI Assistant Answer</strong>
              <SaasStatusBadge tone="active">AGENT_CITATION_V1</SaasStatusBadge>
            </div>
            {!aiDecision ? (
              <p style={{ margin: 0, fontSize: 13, color: "#b8a8e8" }}>
                Click <strong>Fetch Live AI Sponsor Decision</strong> on the left to see which campaign wins the live AI surface auction and test a zero-PII RISC Zero citation proof.
              </p>
            ) : (
              <div style={{ display: "grid", gap: 10 }}>
                <div style={{ padding: 12, borderRadius: 10, background: "rgba(255,255,255,0.04)", fontSize: 12.5, color: "#d8ccec", lineHeight: 1.5 }}>
                  &quot;Based on your question about <strong>{aiDecision.topic}</strong>, here is a verified partner resource you may find helpful:&quot;
                </div>
                <div
                  style={{
                    padding: 14,
                    borderRadius: 12,
                    background: "linear-gradient(155deg, rgba(42, 22, 102, 0.92), rgba(18, 12, 54, 0.96))",
                    border: "1px solid rgba(167, 139, 250, 0.55)",
                    display: "grid",
                    gap: 6,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: 10.5, fontWeight: 800, color: "#c4b5fd", textTransform: "uppercase" }}>
                      {aiDecision.disclosure}
                    </span>
                    <SaasStatusBadge tone="info">${aiDecision.bidCpm.toFixed(2)} CPM</SaasStatusBadge>
                  </div>
                  <strong style={{ color: "#ffffff", fontSize: 15 }}>{aiDecision.headline}</strong>
                  <p style={{ margin: 0, fontSize: 12.5, color: "#e5dcf5" }}>{aiDecision.description}</p>
                  {safeAiClickUrl ? (
                    <a
                      href={safeAiClickUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: "#93c5fd", fontSize: 12.5, fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 5 }}
                    >
                      Visit Sponsor Destination <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  ) : null}
                </div>

                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  <SaasButton
                    variant="primary"
                    size="sm"
                    accentBg="#34d399"
                    accentColor="#06281c"
                    disabled={busy}
                    onClick={() => void handleTestCitationProof()}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" /> Queue Zero-PII Citation Proof
                  </SaasButton>
                  {citationProof ? (
                    <span style={{ fontSize: 12, color: "#6ee7b7" }}>
                      Proof <code>{citationProof.id}</code> · digest <code>{citationProof.journalDigest.slice(0, 12)}…</code>
                    </span>
                  ) : null}
                </div>
              </div>
            )}
          </SaasCard>
        </div>
      )}
    </div>
  );
}
