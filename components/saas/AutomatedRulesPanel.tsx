"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Play,
  Plus,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Trash2,
  Zap,
} from "lucide-react";
import type { WorkspaceUserContext } from "@/components/saas/WorkspaceShell";
import { AgentManagerPanel } from "@/components/saas/AgentManagerPanel";
import {
  SAAS_FORM_CARD_STYLE,
  SAAS_INPUT_STYLE,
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
import { sanitizeExternalUrl } from "@/lib/security";

interface RuleCondition {
  metric: string;
  operator: string;
  threshold: number;
}

interface AutomatedRule {
  id: string;
  name: string;
  enabled: boolean;
  scopeCampaignId: string;
  conditions: RuleCondition[];
  actionType: string;
  actionValue: number;
  maxBudgetCapUsdc: number;
  alertChannel?: string;
  alertWebhookUrl?: string | null;
  scheduleMinutes?: number;
  lastEvaluatedAt?: string | null;
  triggerCount: number;
}

interface RuleLogEntry {
  id: string;
  ruleName: string;
  campaignName: string;
  actionType: string;
  dryRun: boolean;
  summary: string;
  executedAt: string;
}

interface CampaignOption {
  campaignId: string;
  title: string;
}

interface AutomatedRulesPanelProps {
  ctx: WorkspaceUserContext;
  apiUrl: string;
  ownerHeaders?: Record<string, string>;
  campaigns: CampaignOption[];
  onDataMutated?: () => void;
}

const METRIC_LABELS: Record<string, string> = {
  spend: "Spend ($ USDC)",
  impressions: "Verified Impressions",
  clicks: "Verified Clicks",
  ctr_pct: "CTR (%)",
  bot_blocked_pct: "Bot-Blocked Rate (%)",
  verified_roas: "Verified ROAS (×)",
  cpa_usdc: "CPA ($ USDC)",
};

const OP_LABELS: Record<string, string> = {
  gt: ">",
  gte: "≥",
  lt: "<",
  lte: "≤",
};

const ACTION_LABELS: Record<string, string> = {
  pause_campaign: "Pause Campaign",
  activate_campaign: "Activate Campaign",
  increase_budget_pct: "Increase Budget (%)",
  decrease_bid_pct: "Decrease Bid (%)",
  blocklist_placement: "Flag Placement Blocklist",
  notify_only: "Alert / Notify Only",
};

const RULE_TEMPLATES = [
  {
    label: "Pause Low-CTR Spend",
    name: "Pause if Spend > $100 & CTR < 0.6%",
    c1: { metric: "spend", operator: "gt", threshold: "100" },
    c2: { enabled: true, metric: "ctr_pct", operator: "lt", threshold: "0.6" },
    actionType: "pause_campaign",
    actionValue: "20",
    cap: "500",
  },
  {
    label: "Scale 3× ROAS Winners",
    name: "Boost Budget +20% if Verified ROAS > 3.0× (cap $500)",
    c1: { metric: "verified_roas", operator: "gt", threshold: "3" },
    c2: { enabled: false, metric: "impressions", operator: "gte", threshold: "100" },
    actionType: "increase_budget_pct",
    actionValue: "20",
    cap: "500",
  },
  {
    label: "Bot Spike Guard",
    name: "Pause if Bot-Blocked Rate > 25%",
    c1: { metric: "bot_blocked_pct", operator: "gt", threshold: "25" },
    c2: { enabled: false, metric: "impressions", operator: "gte", threshold: "50" },
    actionType: "pause_campaign",
    actionValue: "15",
    cap: "500",
  },
];

export function AutomatedRulesPanel({
  ctx,
  apiUrl,
  ownerHeaders,
  campaigns,
  onDataMutated,
}: AutomatedRulesPanelProps) {
  const [subTab, setSubTab] = useState<"rules" | "agents">("rules");
  const [rules, setRules] = useState<AutomatedRule[]>([]);
  const [logs, setLogs] = useState<RuleLogEntry[]>([]);
  const [dryRunMatches, setDryRunMatches] = useState<RuleLogEntry[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Rule builder form
  const [name, setName] = useState("");
  const [scopeCampaignId, setScopeCampaignId] = useState("*");
  const [metric1, setMetric1] = useState("spend");
  const [op1, setOp1] = useState("gt");
  const [val1, setVal1] = useState("100");
  const [useSecondCond, setUseSecondCond] = useState(true);
  const [metric2, setMetric2] = useState("ctr_pct");
  const [op2, setOp2] = useState("lt");
  const [val2, setVal2] = useState("0.6");
  const [actionType, setActionType] = useState("pause_campaign");
  const [actionValue, setActionValue] = useState("20");
  const [maxBudgetCap, setMaxBudgetCap] = useState("500");
  const [scheduleMinutes, setScheduleMinutes] = useState("15");
  const [alertChannel, setAlertChannel] = useState("none");
  const [alertWebhookUrl, setAlertWebhookUrl] = useState("");

  const loadRules = useCallback(async () => {
    if (!ctx.isAuthenticated) {
      setRules([]);
      setLogs([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await saasFetchJson<{
        data?: { rules?: AutomatedRule[]; logs?: RuleLogEntry[] };
      }>(`${apiUrl}/v1/advertiser/rules`, {
        headers: ownerHeaders,
        fallbackError: "Could not load automated rules",
      });
      setRules(Array.isArray(res.data?.rules) ? res.data.rules : []);
      setLogs(Array.isArray(res.data?.logs) ? res.data.logs : []);
    } catch (err) {
      setError(getErrorMessage(err, "Could not load automated rules"));
    } finally {
      setLoading(false);
    }
  }, [apiUrl, ctx.isAuthenticated, ownerHeaders]);

  useEffect(() => {
    if (subTab === "rules") {
      void loadRules();
    }
  }, [loadRules, subTab]);

  const applyTemplate = (tpl: (typeof RULE_TEMPLATES)[number]) => {
    setName(tpl.name);
    setMetric1(tpl.c1.metric);
    setOp1(tpl.c1.operator);
    setVal1(tpl.c1.threshold);
    setUseSecondCond(tpl.c2.enabled);
    setMetric2(tpl.c2.metric);
    setOp2(tpl.c2.operator);
    setVal2(tpl.c2.threshold);
    setActionType(tpl.actionType);
    setActionValue(tpl.actionValue);
    setMaxBudgetCap(tpl.cap);
  };

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ctx.isAuthenticated) {
      ctx.openLogin();
      return;
    }
    let safeAlertWebhookUrl: string | undefined;
    if (alertChannel !== "none" && alertWebhookUrl.trim()) {
      const sanitized = sanitizeExternalUrl(alertWebhookUrl.trim());
      if (!sanitized) {
        setError("Alert Webhook URL must be a valid HTTPS URL.");
        return;
      }
      safeAlertWebhookUrl = sanitized;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    const conditions: RuleCondition[] = [
      { metric: metric1, operator: op1, threshold: Number(val1) },
    ];
    if (useSecondCond) {
      conditions.push({ metric: metric2, operator: op2, threshold: Number(val2) });
    }
    try {
      await saasFetchJson(`${apiUrl}/v1/advertiser/rules`, {
        method: "POST",
        headers: ownerHeaders,
        body: {
          name: name.trim(),
          scopeCampaignId,
          conditions,
          actionType,
          actionValue: Number(actionValue) || 20,
          maxBudgetCapUsdc: Number(maxBudgetCap) || 500,
          scheduleMinutes: Number(scheduleMinutes) || 15,
          alertChannel,
          alertWebhookUrl: safeAlertWebhookUrl,
        },
        fallbackError: "Could not save automated rule",
      });
      setNotice(`Created automated rule "${name.trim()}".`);
      setName("");
      await loadRules();
    } catch (err) {
      setError(getErrorMessage(err, "Could not save automated rule"));
    } finally {
      setBusy(false);
    }
  };

  const handleToggleRule = async (rule: AutomatedRule) => {
    setBusy(true);
    setError(null);
    try {
      await saasFetchJson(`${apiUrl}/v1/advertiser/rules/${encodeURIComponent(rule.id)}`, {
        method: "PATCH",
        headers: ownerHeaders,
        body: { enabled: !rule.enabled },
        fallbackError: "Could not update rule",
      });
      await loadRules();
    } catch (err) {
      setError(getErrorMessage(err, "Could not update rule"));
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteRule = async (rule: AutomatedRule) => {
    if (typeof window !== "undefined" && !window.confirm(`Delete rule "${rule.name}"?`)) return;
    setBusy(true);
    setError(null);
    try {
      await saasFetchJson(`${apiUrl}/v1/advertiser/rules/${encodeURIComponent(rule.id)}`, {
        method: "DELETE",
        headers: ownerHeaders,
        fallbackError: "Could not delete rule",
      });
      setNotice(`Deleted rule "${rule.name}".`);
      await loadRules();
    } catch (err) {
      setError(getErrorMessage(err, "Could not delete rule"));
    } finally {
      setBusy(false);
    }
  };

  const handleEvaluate = async (dryRun: boolean) => {
    if (!ctx.isAuthenticated) {
      ctx.openLogin();
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await saasFetchJson<{
        data?: { dryRun: boolean; matchedCount: number; matches: RuleLogEntry[] };
      }>(`${apiUrl}/v1/advertiser/rules/evaluate`, {
        method: "POST",
        headers: ownerHeaders,
        body: { dryRun },
        fallbackError: "Rule evaluation failed",
      });
      const matches = res.data?.matches || [];
      if (dryRun) {
        setDryRunMatches(matches);
        setNotice(
          matches.length > 0
            ? `Dry-Run matched ${matches.length} campaign action(s). Review below before running live.`
            : "Dry-Run complete: 0 campaigns currently match active rule thresholds."
        );
      } else {
        setDryRunMatches(null);
        setNotice(
          matches.length > 0
            ? `Executed ${matches.length} live automated rule action(s)!`
            : "Live evaluation complete: all active campaigns are within guardrails."
        );
        await loadRules();
        onDataMutated?.();
      }
    } catch (err) {
      setError(getErrorMessage(err, "Rule evaluation failed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <SaasFilterPill active={subTab === "rules"} accent="#f59e0b" onClick={() => setSubTab("rules")}>
            <Zap className="w-3.5 h-3.5" style={{ marginRight: 5 }} />
            No-Code Automated Rules ({rules.length})
          </SaasFilterPill>
          <SaasFilterPill active={subTab === "agents"} accent="#a78bfa" onClick={() => setSubTab("agents")}>
            <Sparkles className="w-3.5 h-3.5" style={{ marginRight: 5 }} />
            AI Campaign Agents &amp; MCP
          </SaasFilterPill>
        </div>
        {subTab === "rules" ? (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <SaasButton variant="ghost" size="sm" disabled={busy || rules.length === 0} onClick={() => void handleEvaluate(true)}>
              Dry-Run Test
            </SaasButton>
            <SaasButton
              variant="primary"
              size="sm"
              accentBg="#f59e0b"
              accentColor="#1f1200"
              disabled={busy || rules.length === 0}
              onClick={() => void handleEvaluate(false)}
            >
              <Play className="w-3.5 h-3.5" /> Run Live Now
            </SaasButton>
            <SaasButton variant="ghost" size="sm" disabled={loading} onClick={() => void loadRules()}>
              <RefreshCw className="w-3.5 h-3.5" />
            </SaasButton>
          </div>
        ) : null}
      </div>

      {subTab === "agents" ? (
        <AgentManagerPanel
          role="advertiser"
          ctx={ctx}
          apiUrl={apiUrl}
          accent="#a78bfa"
          onDataMutated={onDataMutated}
        />
      ) : (
        <>
          {error ? <SaasBanner tone="error">{error}</SaasBanner> : null}
          {notice ? <SaasBanner tone="success">{notice}</SaasBanner> : null}

          {dryRunMatches && dryRunMatches.length > 0 ? (
            <SaasCard style={{ background: "rgba(62, 42, 12, 0.45)", border: "1px solid rgba(251, 191, 36, 0.45)", display: "grid", gap: 8 }}>
              <strong style={{ color: "#fde68a", fontSize: 13.5, display: "flex", alignItems: "center", gap: 6 }}>
                <ShieldAlert className="w-4 h-4" /> Dry-Run Preview ({dryRunMatches.length} Pending Match{dryRunMatches.length === 1 ? "" : "es"})
              </strong>
              {dryRunMatches.map((m) => (
                <div key={m.id} style={{ fontSize: 12.5, color: "#fef3c7" }}>
                  • <strong>{m.ruleName}</strong> → {m.summary}
                </div>
              ))}
            </SaasCard>
          ) : null}

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 350px), 1fr))", gap: 16, alignItems: "start" }}>
            {/* Rule Builder */}
            <form
              onSubmit={handleCreateRule}
              style={{ ...SAAS_FORM_CARD_STYLE, border: "1px solid rgba(245, 158, 11, 0.45)", padding: 20, gap: 11 }}
            >
              <h3 style={{ margin: 0, fontSize: 16.5, color: "#ffffff" }}>Create IF / THEN Automated Rule</h3>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {RULE_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.label}
                    type="button"
                    onClick={() => applyTemplate(tpl)}
                    style={{
                      fontSize: 11.5,
                      fontWeight: 700,
                      padding: "5px 10px",
                      borderRadius: 999,
                      border: "1px solid rgba(251, 191, 36, 0.4)",
                      background: "rgba(245, 158, 11, 0.14)",
                      color: "#fde68a",
                      cursor: "pointer",
                    }}
                  >
                    + {tpl.label}
                  </button>
                ))}
              </div>

              <label style={SAAS_LABEL_STYLE}>
                Rule Name *
                <input
                  required
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Pause if Spend > $100 & CTR < 0.6%"
                  style={SAAS_INPUT_STYLE}
                />
              </label>

              <label style={SAAS_LABEL_STYLE}>
                Applies To
                <select value={scopeCampaignId} onChange={(e) => setScopeCampaignId(e.target.value)} style={SAAS_INPUT_STYLE}>
                  <option value="*">All Active Campaigns</option>
                  {campaigns.map((c) => (
                    <option key={c.campaignId} value={c.campaignId}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </label>

              {/* Condition 1 */}
              <div style={{ padding: 10, borderRadius: 10, background: "rgba(10, 5, 30, 0.65)", border: "1px solid rgba(139,114,214,0.28)", display: "grid", gap: 8 }}>
                <span style={{ fontSize: 11.5, fontWeight: 800, color: "#93c5fd" }}>IF CONDITION 1</span>
                <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: 6 }}>
                  <select value={metric1} onChange={(e) => setMetric1(e.target.value)} style={SAAS_INPUT_STYLE}>
                    {Object.entries(METRIC_LABELS).map(([k, l]) => (
                      <option key={k} value={k}>{l}</option>
                    ))}
                  </select>
                  <select value={op1} onChange={(e) => setOp1(e.target.value)} style={SAAS_INPUT_STYLE}>
                    {Object.entries(OP_LABELS).map(([k, l]) => (
                      <option key={k} value={k}>{l}</option>
                    ))}
                  </select>
                  <input type="number" step="0.01" value={val1} onChange={(e) => setVal1(e.target.value)} style={SAAS_INPUT_STYLE} />
                </div>

                <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "#c9bce9", cursor: "pointer" }}>
                  <input type="checkbox" checked={useSecondCond} onChange={(e) => setUseSecondCond(e.target.checked)} />
                  AND add second condition
                </label>

                {useSecondCond ? (
                  <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: 6 }}>
                    <select value={metric2} onChange={(e) => setMetric2(e.target.value)} style={SAAS_INPUT_STYLE}>
                      {Object.entries(METRIC_LABELS).map(([k, l]) => (
                        <option key={k} value={k}>{l}</option>
                      ))}
                    </select>
                    <select value={op2} onChange={(e) => setOp2(e.target.value)} style={SAAS_INPUT_STYLE}>
                      {Object.entries(OP_LABELS).map(([k, l]) => (
                        <option key={k} value={k}>{l}</option>
                      ))}
                    </select>
                    <input type="number" step="0.01" value={val2} onChange={(e) => setVal2(e.target.value)} style={SAAS_INPUT_STYLE} />
                  </div>
                ) : null}
              </div>

              {/* THEN Action */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 8 }}>
                <label style={SAAS_LABEL_STYLE}>
                  THEN Action
                  <select value={actionType} onChange={(e) => setActionType(e.target.value)} style={SAAS_INPUT_STYLE}>
                    {Object.entries(ACTION_LABELS).map(([k, l]) => (
                      <option key={k} value={k}>{l}</option>
                    ))}
                  </select>
                </label>
                {actionType === "increase_budget_pct" || actionType === "decrease_bid_pct" ? (
                  <label style={SAAS_LABEL_STYLE}>
                    Change (%)
                    <input type="number" min="1" max="200" value={actionValue} onChange={(e) => setActionValue(e.target.value)} style={SAAS_INPUT_STYLE} />
                  </label>
                ) : null}
                {actionType === "increase_budget_pct" ? (
                  <label style={SAAS_LABEL_STYLE}>
                    Hard Cap ($ USDC)
                    <input type="number" min="10" value={maxBudgetCap} onChange={(e) => setMaxBudgetCap(e.target.value)} style={SAAS_INPUT_STYLE} />
                  </label>
                ) : null}
              </div>

              {/* 24/7 Cron Schedule & Slack/Discord/Webhook Alerts */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 8 }}>
                <label style={SAAS_LABEL_STYLE}>
                  24/7 Auto-Check Cadence
                  <select value={scheduleMinutes} onChange={(e) => setScheduleMinutes(e.target.value)} style={SAAS_INPUT_STYLE}>
                    <option value="15">Every 15 min (proof-worker)</option>
                    <option value="30">Every 30 min</option>
                    <option value="60">Hourly</option>
                  </select>
                </label>
                <label style={SAAS_LABEL_STYLE}>
                  Trigger Alert Channel
                  <select value={alertChannel} onChange={(e) => setAlertChannel(e.target.value)} style={SAAS_INPUT_STYLE}>
                    <option value="none">Log Only</option>
                    <option value="slack">Slack Webhook</option>
                    <option value="discord">Discord Webhook</option>
                    <option value="webhook">Custom HTTPS Webhook</option>
                  </select>
                </label>
              </div>
              {alertChannel !== "none" ? (
                <label style={SAAS_LABEL_STYLE}>
                  Alert Webhook URL (https://, SSRF-guarded)
                  <input
                    type="url"
                    value={alertWebhookUrl}
                    onChange={(e) => setAlertWebhookUrl(e.target.value)}
                    placeholder="https://hooks.slack.com/services/..."
                    style={SAAS_INPUT_STYLE}
                  />
                </label>
              ) : null}

              <SaasButton type="submit" variant="primary" size="lg" accentBg="#f59e0b" accentColor="#1f1200" disabled={busy}>
                <Plus className="w-4 h-4" /> {ctx.isAuthenticated ? "Save 24/7 Automated Rule" : "Sign in to Save Rule"}
              </SaasButton>
            </form>

            {/* Active Rules + Execution Log */}
            <div style={{ display: "grid", gap: 14 }}>
              <SaasCard style={{ background: "rgba(25, 12, 66, 0.94)", display: "grid", gap: 10 }}>
                <h3 style={{ margin: 0, fontSize: 16, color: "#ffffff" }}>Your Automated Rules ({rules.length})</h3>
                {rules.length === 0 ? (
                  <p style={{ margin: 0, fontSize: 13, color: "#c9bce9" }}>
                    No automated rules yet. Pick a 1-click template on the left to protect your ad spend automatically.
                  </p>
                ) : (
                  <div style={{ display: "grid", gap: 8 }}>
                    {rules.map((r) => (
                      <div key={r.id} style={SAAS_SUBCARD_STYLE}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                          <strong style={{ color: "#ffffff", fontSize: 14 }}>{r.name}</strong>
                          <SaasStatusBadge tone={r.enabled ? "active" : "paused"}>
                            {r.enabled ? "Active" : "Paused"}
                          </SaasStatusBadge>
                        </div>
                        <div style={{ fontSize: 12, color: "#c9bce9" }}>
                          IF{" "}
                          {r.conditions
                            .map((c) => `${METRIC_LABELS[c.metric] || c.metric} ${OP_LABELS[c.operator] || c.operator} ${c.threshold}`)
                            .join(" AND ")}{" "}
                          → <strong style={{ color: "#fde68a" }}>{ACTION_LABELS[r.actionType] || r.actionType}</strong>
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 4 }}>
                          <span style={{ fontSize: 11.5, color: "#9f92c8" }}>
                            Triggered {r.triggerCount || 0} time(s)
                          </span>
                          <div style={{ display: "flex", gap: 6 }}>
                            <SaasButton variant="ghost" size="sm" disabled={busy} onClick={() => void handleToggleRule(r)}>
                              {r.enabled ? "Pause" : "Enable"}
                            </SaasButton>
                            <SaasButton variant="danger" size="sm" disabled={busy} onClick={() => void handleDeleteRule(r)}>
                              <Trash2 className="w-3.5 h-3.5" />
                            </SaasButton>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </SaasCard>

              <SaasCard style={{ background: "rgba(25, 12, 66, 0.94)", display: "grid", gap: 10 }}>
                <h3 style={{ margin: 0, fontSize: 16, color: "#ffffff" }}>Rule Execution Audit Log ({logs.length})</h3>
                {logs.length === 0 ? (
                  <p style={{ margin: 0, fontSize: 13, color: "#c9bce9" }}>
                    No live rule executions yet. Click <strong>Run Live Now</strong> above when rules match.
                  </p>
                ) : (
                  <div style={{ overflowX: "auto" }}>
                    <table style={SAAS_TABLE_STYLE}>
                      <caption className="sr-only">Automated rule execution audit log</caption>
                      <thead>
                        <tr style={SAAS_THEAD_ROW_STYLE}>
                          <th scope="col" style={SAAS_TH_STYLE}>Rule</th>
                          <th scope="col" style={SAAS_TH_STYLE}>Action Taken</th>
                          <th scope="col" style={SAAS_TH_STYLE}>Time</th>
                        </tr>
                      </thead>
                      <tbody>
                        {logs.slice(0, 10).map((l) => (
                          <tr key={l.id} style={SAAS_TR_STYLE}>
                            <td style={SAAS_TD_STYLE}><strong>{l.ruleName}</strong></td>
                            <td style={SAAS_TD_STYLE}>{l.summary}</td>
                            <td style={SAAS_TD_STYLE}>{String(l.executedAt || "").slice(0, 16).replace("T", " ")}</td>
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
