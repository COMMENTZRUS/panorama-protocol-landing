"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Check,
  Copy,
  ExternalLink,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Zap,
} from "lucide-react";
import type { WorkspaceUserContext } from "@/components/saas/WorkspaceShell";
import {
  SAAS_INPUT_STYLE,
  SAAS_SUBCARD_STYLE,
  SaasButton,
  SaasCard,
  SaasStatusBadge,
} from "@/components/saas/saasUi";
import {
  buildOwnerBody,
  buildOwnerQuery,
  getErrorMessage,
  saasFetchJson,
  useClipboardCopy,
} from "@/lib/saasApi";
import { isValidSolanaSignature, sanitizeSolscanTxUrl } from "@/lib/security";

interface LedgerEntry {
  id: string;
  agentId: string | null;
  kind: string;
  title: string;
  summary: string;
  amountUsdc: number;
  txSignature: string | null;
  status: string;
  createdAt: string;
}

interface LedgerSummary {
  totalEntries: number;
  dailySpentUsdc: number;
  maxDailyUsdcAcrossAgents: number;
  remainingDailyUsdc: number;
  globalKillSwitch: boolean;
  killSwitchReason: string | null;
  activeAgentsCount: number;
  totalAgentsCount: number;
}

interface KyaReputation {
  actorId: string;
  score: number;
  tier: "verified_partner" | "trusted" | "standard" | "unverified";
  privileges: {
    fastLaneCreativeApproval: boolean;
    escrowBufferMultiplier: number;
    autopilotAllowed: boolean;
    rateLimitMultiplier: number;
  };
  signals: {
    settledUsdc: number;
    verifiedProofsCount: number;
    executedActionsCount: number;
    disputesCount: number;
  };
}

export function AgentSafetyLedgerBar({
  ctx,
  apiUrl,
  ownerHeaders,
  activeAgentId,
  accent = "#34d399",
}: {
  ctx: WorkspaceUserContext;
  apiUrl: string;
  ownerHeaders?: Record<string, string>;
  activeAgentId?: string | null;
  accent?: string;
}) {
  const [summary, setSummary] = useState<LedgerSummary | null>(null);
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [kya, setKya] = useState<KyaReputation | null>(null);
  const [capInput, setCapInput] = useState("500");
  const [busy, setBusy] = useState<string | null>(null);
  const [showLedger, setShowLedger] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const { copiedKey, copy } = useClipboardCopy();

  const loadSafetyAndLedger = useCallback(async () => {
    if (!ctx.isAuthenticated) return;
    setErrMsg(null);
    try {
      const qs = buildOwnerQuery(ctx.ownerKey, ctx.solanaWallet, ctx.email);
      const sep = qs ? "&" : "?";
      const res = await saasFetchJson<{ data?: { entries?: LedgerEntry[]; summary?: LedgerSummary } }>(
        `${apiUrl}/v1/agents/ledger${qs}${sep}limit=25`,
        { headers: ownerHeaders }
      );
      if (res?.data?.summary) {
        setSummary(res.data.summary);
        setCapInput(String(res.data.summary.maxDailyUsdcAcrossAgents));
      }
      setEntries(Array.isArray(res?.data?.entries) ? res.data.entries : []);

      const safeOwnerActor =
        ctx.ownerKey &&
        ctx.ownerKey !== "anon" &&
        !ctx.ownerKey.toLowerCase().startsWith("email:") &&
        !ctx.ownerKey.includes("@")
          ? ctx.ownerKey
          : "";
      const targetActor = activeAgentId || ctx.solanaWallet || safeOwnerActor;
      if (targetActor) {
        const kyaRes = await saasFetchJson<{ data?: KyaReputation }>(
          activeAgentId
            ? `${apiUrl}/v1/agents/${encodeURIComponent(activeAgentId)}/reputation`
            : `${apiUrl}/v1/kya/${encodeURIComponent(targetActor)}`,
          { headers: ownerHeaders }
        ).catch(() => null);
        if (kyaRes?.data) setKya(kyaRes.data);
      }
    } catch (err) {
      setErrMsg(getErrorMessage(err, "Could not load spend ledger"));
    }
  }, [apiUrl, activeAgentId, ctx.email, ctx.isAuthenticated, ctx.ownerKey, ctx.solanaWallet, ownerHeaders]);

  useEffect(() => {
    void loadSafetyAndLedger();
  }, [loadSafetyAndLedger]);

  const handleToggleKillSwitch = async () => {
    if (!summary) return;
    const nextPaused = !summary.globalKillSwitch;
    setBusy("kill-switch");
    setErrMsg(null);
    try {
      const qs = buildOwnerQuery(ctx.ownerKey, ctx.solanaWallet, ctx.email);
      await saasFetchJson(`${apiUrl}/v1/agents/kill-switch${qs}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(ownerHeaders || {}) },
        body: JSON.stringify({
          ...buildOwnerBody(ctx.ownerKey, ctx.solanaWallet, ctx.email),
          paused: nextPaused,
          reason: nextPaused ? "1-click dashboard emergency stop" : "Resumed from dashboard",
        }),
      });
      await loadSafetyAndLedger();
    } catch (err) {
      setErrMsg(getErrorMessage(err, "Failed to update global kill switch"));
    } finally {
      setBusy(null);
    }
  };

  const handleSaveCap = async () => {
    const val = Number(capInput);
    if (!Number.isFinite(val) || val < 1 || val > 100_000) {
      setErrMsg("Daily cap must be between $1 and $100,000 USDC.");
      return;
    }
    setBusy("cap");
    setErrMsg(null);
    try {
      const qs = buildOwnerQuery(ctx.ownerKey, ctx.solanaWallet, ctx.email);
      await saasFetchJson(`${apiUrl}/v1/agents/tenant-guardrails${qs}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...(ownerHeaders || {}) },
        body: JSON.stringify({
          ...buildOwnerBody(ctx.ownerKey, ctx.solanaWallet, ctx.email),
          maxDailyUsdcAcrossAgents: val,
        }),
      });
      await loadSafetyAndLedger();
    } catch (err) {
      setErrMsg(getErrorMessage(err, "Could not save daily ceiling"));
    } finally {
      setBusy(null);
    }
  };

  const remoteMcpUrl = `${apiUrl.replace(/\/+$/, "")}/mcp`;
  const spentPct = summary && summary.maxDailyUsdcAcrossAgents > 0
    ? Math.min(100, Math.round((summary.dailySpentUsdc / summary.maxDailyUsdcAcrossAgents) * 100))
    : 0;
  const kyaTone =
    kya?.tier === "verified_partner" || kya?.tier === "trusted"
      ? "active"
      : kya?.tier === "standard"
        ? "info"
        : "paused";

  return (
    <SaasCard
      style={{
        display: "grid",
        gap: 12,
        borderColor: summary?.globalKillSwitch ? "rgba(248, 113, 113, 0.7)" : "rgba(139, 114, 214, 0.35)",
        background: summary?.globalKillSwitch
          ? "linear-gradient(135deg, rgba(69, 10, 10, 0.85), rgba(24, 9, 52, 0.92))"
          : "rgba(17, 9, 44, 0.85)",
      }}
    >
      {/* Top Row: Emergency Kill Switch + KYA Trust Score + Hosted MCP Pill */}
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
          <SaasButton
            variant={summary?.globalKillSwitch ? "primary" : "danger"}
            size="md"
            disabled={busy === "kill-switch" || !summary}
            onClick={handleToggleKillSwitch}
          >
            {summary?.globalKillSwitch ? (
              <>
                <Zap className="w-4 h-4" /> Resume All Agents
              </>
            ) : (
              <>
                <ShieldAlert className="w-4 h-4" /> Emergency Pause All Agents
              </>
            )}
          </SaasButton>

          {summary?.globalKillSwitch ? (
            <SaasStatusBadge tone="danger">KILL SWITCH ACTIVE — ALL AUTOPILOT &amp; MCP WRITES PAUSED</SaasStatusBadge>
          ) : (
            <SaasStatusBadge tone="active">
              {summary ? `${summary.activeAgentsCount}/${summary.totalAgentsCount} Agents Armed` : "Safety Guard Active"}
            </SaasStatusBadge>
          )}

          {kya ? (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "4px 10px",
                borderRadius: 999,
                border: "1px solid rgba(139, 114, 214, 0.35)",
                background: "rgba(255,255,255,0.04)",
                fontSize: 12,
                color: "#e9d5ff",
              }}
            >
              <ShieldCheck className="w-3.5 h-3.5" style={{ color: accent }} />
              KYA Trust: <strong>{kya.score}/100</strong>
              <SaasStatusBadge tone={kyaTone}>{kya.tier.replace("_", " ").toUpperCase()}</SaasStatusBadge>
            </span>
          ) : null}
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
          <button
            type="button"
            onClick={() => copy(remoteMcpUrl, "remote-mcp")}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "6px 10px",
              borderRadius: 8,
              border: "1px solid rgba(96, 165, 250, 0.4)",
              background: "rgba(59, 130, 246, 0.12)",
              color: "#bfdbfe",
              fontSize: 11.5,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            {copiedKey === "remote-mcp" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            Hosted MCP: /mcp
          </button>

          <SaasButton variant="secondary" size="sm" onClick={() => setShowLedger((v) => !v)}>
            <Activity className="w-3.5 h-3.5" /> {showLedger ? "Hide Spend Ledger" : `Spend Ledger (${entries.length})`}
          </SaasButton>

          <SaasButton variant="ghost" size="sm" onClick={loadSafetyAndLedger} aria-label="Refresh ledger">
            <RefreshCw className="w-3.5 h-3.5" />
          </SaasButton>
        </div>
      </div>

      {/* 24h Hard Tenant Spend Ceiling Bar */}
      {summary ? (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            padding: "10px 12px",
            borderRadius: 10,
            background: "rgba(9, 4, 24, 0.7)",
            border: "1px solid rgba(139, 114, 214, 0.2)",
          }}
        >
          <div style={{ flex: "1 1 260px", display: "grid", gap: 5 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#d8ccec" }}>
              <span>24h Hard Ceiling Across All Agents</span>
              <strong>
                ${summary.dailySpentUsdc.toFixed(2)} / ${summary.maxDailyUsdcAcrossAgents.toFixed(0)} USDC ({spentPct}%)
              </strong>
            </div>
            <div style={{ height: 6, borderRadius: 999, background: "rgba(255,255,255,0.08)", overflow: "hidden" }}>
              <div
                style={{
                  width: `${spentPct}%`,
                  height: "100%",
                  background: spentPct > 85 ? "#f87171" : accent,
                  transition: "width 240ms ease",
                }}
              />
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <input
              type="number"
              min={1}
              max={100000}
              value={capInput}
              onChange={(e) => setCapInput(e.target.value)}
              aria-label="Daily USDC ceiling across agents"
              style={{ ...SAAS_INPUT_STYLE, width: 105, padding: "6px 8px", fontSize: 12 }}
            />
            <SaasButton variant="secondary" size="sm" disabled={busy === "cap"} onClick={handleSaveCap}>
              Update Cap
            </SaasButton>
          </div>
        </div>
      ) : null}

      {errMsg ? (
        <div style={{ fontSize: 12, color: "#fca5a5", display: "inline-flex", alignItems: "center", gap: 6 }}>
          <AlertTriangle className="w-3.5 h-3.5" /> {errMsg}
        </div>
      ) : null}

      {/* Expandable Live Agent Spend Ledger */}
      {showLedger ? (
        <div style={{ display: "grid", gap: 8, maxHeight: 320, overflowY: "auto", paddingRight: 4 }}>
          {entries.length === 0 ? (
            <div style={{ ...SAAS_SUBCARD_STYLE, fontSize: 12.5, color: "#b4a5dc" }}>
              No autonomous actions, x402 USDC receipts, or kill-switch events recorded yet. Run an agent or toggle the kill switch to populate the audit ledger.
            </div>
          ) : (
            entries.map((item) => (
              <div
                key={item.id}
                style={{
                  ...SAAS_SUBCARD_STYLE,
                  display: "flex",
                  flexWrap: "wrap",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 8,
                  padding: "10px 12px",
                }}
              >
                <div style={{ display: "grid", gap: 2 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                    <strong style={{ fontSize: 12.8, color: "#ffffff" }}>{item.title}</strong>
                    <SaasStatusBadge tone={item.kind === "global_kill_switch" ? "paused" : "info"}>
                      {item.kind}
                    </SaasStatusBadge>
                  </div>
                  <span style={{ fontSize: 12, color: "#cfc3ec" }}>{item.summary}</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 12 }}>
                  {item.amountUsdc > 0 ? (
                    <strong style={{ color: "#6ee7b7" }}>${item.amountUsdc.toFixed(4)} USDC</strong>
                  ) : null}
                  {(() => {
                    const sig = item.txSignature?.trim() || "";
                    const solHref = isValidSolanaSignature(sig)
                      ? sanitizeSolscanTxUrl(`https://solscan.io/tx/${sig}`)
                      : null;
                    return solHref ? (
                      <a
                        href={solHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: "#93c5fd", display: "inline-flex", alignItems: "center", gap: 3, textDecoration: "none" }}
                      >
                        Solscan <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : null;
                  })()}
                  <span style={{ color: "#9a8cc2", fontSize: 11 }}>
                    {new Date(item.createdAt).toLocaleString()}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      ) : null}
    </SaasCard>
  );
}
