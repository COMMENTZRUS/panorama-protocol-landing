"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  Bot,
  Check,
  CheckCircle2,
  Copy,
  KeyRound,
  Play,
  Plus,
  Power,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Webhook,
  XCircle,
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
import { buildOwnerBody, buildOwnerQuery, getErrorMessage, saasFetchJson, useClipboardCopy } from "@/lib/saasApi";
import { sanitizeExternalUrl } from "@/lib/security";
import { AgentSafetyLedgerBar } from "@/components/saas/AgentSafetyLedgerBar";
import { AgenticCommerceHubPanel } from "@/components/saas/AgenticCommerceHubPanel";

export type AgentRole = "advertiser" | "publisher" | "creator";

interface ProviderModelOption {
  id: string;
  label: string;
  tier: string;
}

interface ProviderDef {
  id: string;
  name: string;
  requiresApiKey: boolean;
  supportsCustomBaseUrl: boolean;
  badge: string;
  description: string;
  defaultModel: string;
  models: ProviderModelOption[];
}

interface RoleTemplate {
  id: string;
  name: string;
  goal: string;
  defaultActions: string[];
  defaultGuardrails: AgentGuardrails;
}

interface AgentGuardrails {
  maxDailySpendUsd: number;
  minBidCpm: number;
  maxBidCpm: number;
  maxBidDeltaPct: number;
  autoPauseBelowCtrPct: number;
  autoRfvOnFatigue: boolean;
}

interface AgentKeySummary {
  id: string;
  label: string;
  prefix: string;
  scopes: string[];
  createdAt: string;
  lastUsedAt: string | null;
  expiresAt: string | null;
}

interface AgentWebhookSummary {
  id: string;
  url: string;
  events: string[];
  enabled: boolean;
  secretHint: string;
  createdAt: string;
  lastDeliveredAt: string | null;
  lastStatus: string | null;
}

interface AgentRecord {
  id: string;
  role: AgentRole;
  name: string;
  goal: string;
  provider: string;
  model: string;
  customBaseUrl: string;
  hasStoredApiKey: boolean;
  apiKeyHint: string;
  mode: "copilot" | "autopilot";
  cadence: "manual" | "15m" | "1h" | "6h" | "24h";
  enabled: boolean;
  allowedActions: string[];
  guardrails: AgentGuardrails;
  createdAt: string;
  lastRunAt: string | null;
  lastRunSummary: string | null;
  pendingApprovalCount: number;
  activeKeyCount: number;
  keys: AgentKeySummary[];
  webhooks: AgentWebhookSummary[];
}

interface AgentActionRecord {
  id: string;
  runId: string;
  type: string;
  targetType: string;
  targetId: string;
  targetName: string;
  params: Record<string, unknown>;
  reason: string;
  confidence: number;
  guardrailStatus: "passed" | "clamped" | "blocked";
  guardrailNotes: string[];
  status: "proposed" | "executed" | "rejected" | "rolled_back" | "blocked" | "failed";
  resultSummary: string | null;
  createdAt: string;
}

interface AgentRunRecord {
  id: string;
  agentId: string;
  provider: string;
  model: string;
  mode: "copilot" | "autopilot";
  triggeredBy: string;
  summary: string;
  telemetrySummary?: {
    campaignCount: number;
    spaceCount: number;
    openRfvCount: number;
    verifiedImpressions: number;
  };
  actions: AgentActionRecord[];
  createdAt: string;
}

const FALLBACK_PROVIDERS: ProviderDef[] = [
  {
    id: "panorama-quant",
    name: "Panorama Quant Engine (Built-In)",
    requiresApiKey: false,
    supportsCustomBaseUrl: false,
    badge: "Free · Zero Setup",
    description: "Deterministic quantitative optimizer using verified RISC Zero telemetry.",
    defaultModel: "quant-v1",
    models: [{ id: "quant-v1", label: "Panorama Quant v1 (Deterministic)", tier: "free" }],
  },
  {
    id: "anthropic",
    name: "Anthropic Claude",
    requiresApiKey: true,
    supportsCustomBaseUrl: false,
    badge: "BYO Key",
    description: "Strategic reasoning for bid pacing, slot mix, and Creator RFV briefs.",
    defaultModel: "claude-sonnet-4-6",
    models: [
      { id: "claude-sonnet-4-6", label: "Claude Sonnet 4.6 (Recommended)", tier: "balanced" },
      { id: "claude-opus-4-6", label: "Claude Opus 4.6 (Deep Reasoning)", tier: "flagship" },
      { id: "claude-haiku-4-5", label: "Claude Haiku 4.5 (Fast)", tier: "fast" },
    ],
  },
  {
    id: "openai",
    name: "OpenAI",
    requiresApiKey: true,
    supportsCustomBaseUrl: false,
    badge: "BYO Key",
    description: "Structured tool-calling models for bid & campaign optimization.",
    defaultModel: "gpt-4.1",
    models: [
      { id: "gpt-5.4", label: "GPT-5.4 (Flagship)", tier: "flagship" },
      { id: "gpt-4.1", label: "GPT-4.1 (Balanced)", tier: "balanced" },
      { id: "o4-mini", label: "o4-mini (Fast Reasoning)", tier: "fast" },
    ],
  },
  {
    id: "google",
    name: "Google Gemini",
    requiresApiKey: true,
    supportsCustomBaseUrl: false,
    badge: "BYO Key",
    description: "High-speed reasoning over verified timeseries & creative metrics.",
    defaultModel: "gemini-2.5-flash",
    models: [
      { id: "gemini-2.5-pro", label: "Gemini 2.5 Pro", tier: "flagship" },
      { id: "gemini-2.5-flash", label: "Gemini 2.5 Flash", tier: "fast" },
    ],
  },
  {
    id: "xai",
    name: "xAI Grok",
    requiresApiKey: true,
    supportsCustomBaseUrl: false,
    badge: "BYO Key",
    description: "Trend-aware campaign optimization via OpenAI-compatible API.",
    defaultModel: "grok-3",
    models: [
      { id: "grok-3", label: "Grok 3", tier: "flagship" },
      { id: "grok-3-mini", label: "Grok 3 Mini", tier: "fast" },
    ],
  },
  {
    id: "openrouter",
    name: "OpenRouter (Any Model)",
    requiresApiKey: true,
    supportsCustomBaseUrl: false,
    badge: "200+ Models",
    description: "Route to any frontier or open-weights model via one OpenRouter key.",
    defaultModel: "anthropic/claude-sonnet-4.6",
    models: [
      { id: "anthropic/claude-sonnet-4.6", label: "anthropic/claude-sonnet-4.6", tier: "balanced" },
      { id: "openai/gpt-4.1", label: "openai/gpt-4.1", tier: "balanced" },
      { id: "google/gemini-2.5-pro", label: "google/gemini-2.5-pro", tier: "flagship" },
      { id: "meta-llama/llama-4-maverick", label: "meta-llama/llama-4-maverick", tier: "open" },
      { id: "deepseek/deepseek-r1", label: "deepseek/deepseek-r1", tier: "open" },
    ],
  },
  {
    id: "custom",
    name: "Custom OpenAI-Compatible",
    requiresApiKey: false,
    supportsCustomBaseUrl: true,
    badge: "Self-Hosted",
    description: "Connect your own HTTPS gateway, vLLM cluster, or local Ollama endpoint.",
    defaultModel: "llama3.3",
    models: [{ id: "llama3.3", label: "Custom Model ID", tier: "custom" }],
  },
];

const ACTION_LABELS: Record<string, string> = {
  adjust_bid: "Adjust Campaign Bid (CPM)",
  pause_campaign: "Pause Campaign",
  resume_campaign: "Resume Campaign",
  set_floor_cpm: "Tune Space Floor CPM",
  toggle_film_reel: "Switch Film-Reel Framing",
  draft_rfv_brief: "Draft Creator RFV Brief",
  publish_rfv_brief: "Publish Live Creator RFV Brief",
  recommend_rfv_brief: "Rank & Recommend RFV Briefs",
};

const ROLE_ACTIONS: Record<AgentRole, string[]> = {
  advertiser: ["adjust_bid", "pause_campaign", "resume_campaign", "draft_rfv_brief", "publish_rfv_brief"],
  publisher: ["set_floor_cpm", "toggle_film_reel"],
  creator: ["recommend_rfv_brief"],
};

const ROLE_DEFAULT_SCOPES: Record<AgentRole, string[]> = {
  advertiser: ["read:analytics", "write:bids", "write:status", "write:rfv"],
  publisher: ["read:analytics", "write:floors"],
  creator: ["read:analytics"],
};

function defaultGuardrailsFor(role: AgentRole): AgentGuardrails {
  if (role === "publisher") {
    return {
      maxDailySpendUsd: 0,
      minBidCpm: 0.5,
      maxBidCpm: 25,
      maxBidDeltaPct: 20,
      autoPauseBelowCtrPct: 0,
      autoRfvOnFatigue: false,
    };
  }
  if (role === "creator") {
    return {
      maxDailySpendUsd: 0,
      minBidCpm: 0,
      maxBidCpm: 0,
      maxBidDeltaPct: 0,
      autoPauseBelowCtrPct: 0,
      autoRfvOnFatigue: false,
    };
  }
  return {
    maxDailySpendUsd: 250,
    minBidCpm: 0.5,
    maxBidCpm: 8,
    maxBidDeltaPct: 20,
    autoPauseBelowCtrPct: 0.35,
    autoRfvOnFatigue: true,
  };
}

export function AgentManagerPanel({
  role,
  ctx,
  apiUrl,
  accent,
  onDataMutated,
}: {
  role: AgentRole;
  ctx: WorkspaceUserContext;
  apiUrl: string;
  accent: string;
  onDataMutated?: () => void | Promise<void>;
}) {
  const [providers, setProviders] = useState<ProviderDef[]>(FALLBACK_PROVIDERS);
  const [templates, setTemplates] = useState<RoleTemplate[]>([]);
  const [agents, setAgents] = useState<AgentRecord[]>([]);
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);
  const [runs, setRuns] = useState<AgentRunRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Builder state ("+ Add AI Agent")
  const [showBuilder, setShowBuilder] = useState(false);
  const [name, setName] = useState(
    role === "publisher" ? "Yield & Floor Optimizer" : role === "creator" ? "RFV Brief Scout" : "CTR Bid Maximizer"
  );
  const [goal, setGoal] = useState(
    role === "publisher"
      ? "Maximize verified publisher revenue by adjusting floor CPMs and framing."
      : role === "creator"
        ? "Surface the highest-upside brand RFV briefs with upfront USDC + Solana rev share."
        : "Maximize verified RISC Zero CTR while staying strictly under max CPM and budget caps."
  );
  const [provider, setProvider] = useState("panorama-quant");
  const [model, setModel] = useState("quant-v1");
  const [customModel, setCustomModel] = useState("");
  const [customBaseUrl, setCustomBaseUrl] = useState("");
  const [providerApiKey, setProviderApiKey] = useState("");
  const [storeApiKey, setStoreApiKey] = useState(true);
  const [mode, setMode] = useState<"copilot" | "autopilot">("copilot");
  const [cadence, setCadence] = useState<"manual" | "15m" | "1h" | "6h" | "24h">("1h");
  const [allowedActions, setAllowedActions] = useState<string[]>(ROLE_ACTIONS[role].slice(0, 4));
  const [guardrails, setGuardrails] = useState<AgentGuardrails>(() => defaultGuardrailsFor(role));

  // Ephemeral key run prompt (when BYO model key wasn't stored)
  const [ephemeralRunAgentId, setEphemeralRunAgentId] = useState<string | null>(null);
  const [ephemeralKey, setEphemeralKey] = useState("");

  // MCP Key Drawer state
  const [mcpAgentId, setMcpAgentId] = useState<string | null>(null);
  const [keyLabel, setKeyLabel] = useState("Claude / Cursor MCP");
  const [keyScopes, setKeyScopes] = useState<string[]>(ROLE_DEFAULT_SCOPES[role]);
  const [mintedKeySecret, setMintedKeySecret] = useState<string | null>(null);
  const { isCopied, copy } = useClipboardCopy(2000);

  // Webhook Drawer state
  const [webhookAgentId, setWebhookAgentId] = useState<string | null>(null);
  const [webhookUrl, setWebhookUrl] = useState("");
  const [webhookSecretOnce, setWebhookSecretOnce] = useState<string | null>(null);

  // Clear secrets and drawers whenever authentication or owner account changes
  useEffect(() => {
    setProviderApiKey("");
    setEphemeralKey("");
    setEphemeralRunAgentId(null);
    setMintedKeySecret(null);
    setWebhookSecretOnce(null);
    setShowBuilder(false);
    setMcpAgentId(null);
    setWebhookAgentId(null);
  }, [ctx.isAuthenticated, ctx.ownerKey]);

  const selectedProviderDef = useMemo(
    () => providers.find((p) => p.id === provider) || providers[0],
    [providers, provider]
  );

  const ownerHeaders = useMemo(
    () => (ctx.ownerKey ? { "x-panorama-owner-key": ctx.ownerKey } : undefined),
    [ctx.ownerKey]
  );

  const loadCatalogAndAgents = useCallback(async () => {
    setLoading(true);
    try {
      const cat = await saasFetchJson<{
        data?: { providers?: ProviderDef[]; templates?: Record<string, RoleTemplate[]> };
      }>(`${apiUrl}/v1/agents/models`).catch(() => null);
      if (cat?.data?.providers?.length) setProviders(cat.data.providers);
      if (cat?.data?.templates?.[role]) setTemplates(cat.data.templates[role]);

      if (!ctx.isAuthenticated || !ctx.ownerKey) {
        setAgents([]);
        setRuns([]);
        return;
      }
      const q = buildOwnerQuery(ctx.ownerKey, ctx.solanaWallet, ctx.email);
      const res = await saasFetchJson<{ data?: AgentRecord[] }>(
        `${apiUrl}/v1/agents?role=${role}${q ? `&${q.replace(/^\?/, "")}` : ""}`,
        { headers: ownerHeaders }
      );
      const list = Array.isArray(res?.data) ? res.data : [];
      setAgents(list);
      if (list.length > 0) {
        setSelectedAgentId((prev) => (prev && list.some((a) => a.id === prev) ? prev : list[0].id));
      } else {
        setSelectedAgentId(null);
        setRuns([]);
      }
    } catch (err) {
      setError(getErrorMessage(err, "Could not load AI agents"));
    } finally {
      setLoading(false);
    }
  }, [apiUrl, ctx.isAuthenticated, ctx.ownerKey, ctx.solanaWallet, ctx.email, ownerHeaders, role]);

  const loadRunsForAgent = useCallback(
    async (agentId: string | null) => {
      if (!agentId || !ctx.isAuthenticated || !ctx.ownerKey) {
        setRuns([]);
        return;
      }
      try {
        const q = buildOwnerQuery(ctx.ownerKey, ctx.solanaWallet, ctx.email);
        const res = await saasFetchJson<{ data?: AgentRunRecord[] }>(
          `${apiUrl}/v1/agents/${encodeURIComponent(agentId)}/runs?limit=10${q ? `&${q.replace(/^\?/, "")}` : ""}`,
          { headers: ownerHeaders }
        );
        setRuns(Array.isArray(res?.data) ? res.data : []);
      } catch {
        setRuns([]);
      }
    },
    [apiUrl, ctx.isAuthenticated, ctx.ownerKey, ctx.solanaWallet, ctx.email, ownerHeaders]
  );

  useEffect(() => {
    void loadCatalogAndAgents();
  }, [loadCatalogAndAgents]);

  useEffect(() => {
    void loadRunsForAgent(selectedAgentId);
  }, [loadRunsForAgent, selectedAgentId]);

  const applyTemplate = (tpl: RoleTemplate) => {
    setName(tpl.name);
    setGoal(tpl.goal);
    setAllowedActions(tpl.defaultActions);
    setGuardrails(tpl.defaultGuardrails);
    setShowBuilder(true);
  };

  const handleSelectProvider = (providerId: string) => {
    setProvider(providerId);
    const def = providers.find((p) => p.id === providerId);
    if (def) {
      setModel(def.defaultModel);
      setCustomModel("");
    }
  };

  const handleCreateAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    let safeCustomBaseUrl = "";
    if (provider === "custom") {
      const sanitized = sanitizeExternalUrl(customBaseUrl.trim());
      if (!sanitized) {
        setError("Custom model endpoint URL must be a valid HTTPS URL.");
        return;
      }
      safeCustomBaseUrl = sanitized;
    }
    setBusyId("create");
    try {
      const resolvedModel =
        (provider === "custom" || provider === "openrouter") && customModel.trim()
          ? customModel.trim()
          : model;
      const res = await saasFetchJson<{ data?: AgentRecord }>(`${apiUrl}/v1/agents`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(ownerHeaders || {}) },
        body: JSON.stringify({
          ...buildOwnerBody(ctx.ownerKey, ctx.solanaWallet, ctx.email),
          role,
          name: name.trim(),
          goal: goal.trim(),
          provider,
          model: resolvedModel,
          customBaseUrl: safeCustomBaseUrl,
          providerApiKey: providerApiKey.trim(),
          storeApiKey,
          mode,
          cadence,
          allowedActions,
          guardrails,
        }),
      });
      setProviderApiKey("");
      setShowBuilder(false);
      setNotice(`AI Agent "${res?.data?.name || name}" created (${provider} / ${resolvedModel}).`);
      await loadCatalogAndAgents();
      if (res?.data?.id) setSelectedAgentId(res.data.id);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to create AI agent"));
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleAgentEnabled = async (agent: AgentRecord) => {
    setError(null);
    setBusyId(`toggle:${agent.id}`);
    try {
      await saasFetchJson(`${apiUrl}/v1/agents/${encodeURIComponent(agent.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...(ownerHeaders || {}) },
        body: JSON.stringify({ ...buildOwnerBody(ctx.ownerKey, ctx.solanaWallet, ctx.email), enabled: !agent.enabled }),
      });
      setNotice(
        !agent.enabled
          ? `Resumed agent "${agent.name}".`
          : `Kill-switch engaged — "${agent.name}" is now disabled.`
      );
      await loadCatalogAndAgents();
    } catch (err) {
      setError(getErrorMessage(err, "Could not update agent status"));
    } finally {
      setBusyId(null);
    }
  };

  const handleSwitchMode = async (agent: AgentRecord, nextMode: "copilot" | "autopilot") => {
    setError(null);
    setBusyId(`mode:${agent.id}`);
    try {
      await saasFetchJson(`${apiUrl}/v1/agents/${encodeURIComponent(agent.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...(ownerHeaders || {}) },
        body: JSON.stringify({ ...buildOwnerBody(ctx.ownerKey, ctx.solanaWallet, ctx.email), mode: nextMode }),
      });
      setNotice(`Switched "${agent.name}" to ${nextMode === "autopilot" ? "Autopilot" : "Co-Pilot (Approve-in-1-Click)"}.`);
      await loadCatalogAndAgents();
    } catch (err) {
      setError(getErrorMessage(err, "Could not switch agent mode"));
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteAgent = async (agent: AgentRecord) => {
    if (
      typeof window !== "undefined" &&
      !window.confirm(`Delete AI agent "${agent.name}" and revoke all its scoped MCP keys and webhooks?`)
    ) {
      return;
    }
    setError(null);
    setBusyId(`del:${agent.id}`);
    try {
      const qs = buildOwnerQuery(ctx.ownerKey, ctx.solanaWallet, ctx.email);
      await saasFetchJson(`${apiUrl}/v1/agents/${encodeURIComponent(agent.id)}${qs}`, {
        method: "DELETE",
        headers: ownerHeaders,
      });
      setNotice(`Deleted agent "${agent.name}" and revoked its scoped keys.`);
      await loadCatalogAndAgents();
    } catch (err) {
      setError(getErrorMessage(err, "Could not delete agent"));
    } finally {
      setBusyId(null);
    }
  };

  const handleRunAgent = async (agent: AgentRecord, oneTimeApiKey?: string) => {
    const provDef = providers.find((p) => p.id === agent.provider);
    if (provDef?.requiresApiKey && !agent.hasStoredApiKey && !oneTimeApiKey) {
      setEphemeralRunAgentId(agent.id);
      setEphemeralKey("");
      return;
    }
    setError(null);
    setNotice(null);
    setBusyId(`run:${agent.id}`);
    try {
      const res = await saasFetchJson<{ data?: AgentRunRecord }>(
        `${apiUrl}/v1/agents/${encodeURIComponent(agent.id)}/run`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", ...(ownerHeaders || {}) },
          body: JSON.stringify({
            ...buildOwnerBody(ctx.ownerKey, ctx.solanaWallet, ctx.email),
            ...(oneTimeApiKey ? { providerApiKey: oneTimeApiKey } : {}),
          }),
        }
      );
      setEphemeralRunAgentId(null);
      setEphemeralKey("");
      setSelectedAgentId(agent.id);
      setNotice(res?.data?.summary || "Optimization run completed.");
      await loadCatalogAndAgents();
      await loadRunsForAgent(agent.id);
      await onDataMutated?.();
    } catch (err) {
      setError(getErrorMessage(err, "Optimization run failed"));
    } finally {
      setBusyId(null);
    }
  };

  const handleActionVerb = async (runId: string, actionId: string, verb: "approve" | "reject" | "rollback") => {
    setError(null);
    setBusyId(`${verb}:${actionId}`);
    try {
      const res = await saasFetchJson<{ data?: AgentActionRecord }>(
        `${apiUrl}/v1/agents/runs/${encodeURIComponent(runId)}/actions/${encodeURIComponent(actionId)}/${verb}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", ...(ownerHeaders || {}) },
          body: JSON.stringify(buildOwnerBody(ctx.ownerKey, ctx.solanaWallet, ctx.email)),
        }
      );
      setNotice(
        res?.data?.resultSummary ||
          (verb === "approve" ? "Action executed." : verb === "rollback" ? "Action rolled back." : "Proposal dismissed.")
      );
      await loadCatalogAndAgents();
      await loadRunsForAgent(selectedAgentId);
      await onDataMutated?.();
    } catch (err) {
      setError(getErrorMessage(err, `Failed to ${verb} action`));
    } finally {
      setBusyId(null);
    }
  };

  const handleMintKey = async (agentId: string) => {
    setError(null);
    setBusyId(`mint:${agentId}`);
    try {
      const res = await saasFetchJson<{ data?: { apiKey?: string } }>(
        `${apiUrl}/v1/agents/${encodeURIComponent(agentId)}/keys`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", ...(ownerHeaders || {}) },
          body: JSON.stringify({
            ...buildOwnerBody(ctx.ownerKey, ctx.solanaWallet, ctx.email),
            label: keyLabel.trim() || "External MCP Key",
            scopes: keyScopes,
            expiresInDays: 90,
          }),
        }
      );
      setMintedKeySecret(res?.data?.apiKey || null);
      setNotice("Scoped Agent API Key minted — copy it now (shown only once).");
      await loadCatalogAndAgents();
    } catch (err) {
      setError(getErrorMessage(err, "Could not mint scoped key"));
    } finally {
      setBusyId(null);
    }
  };

  const handleRevokeKey = async (agentId: string, keyId: string) => {
    setError(null);
    setBusyId(`rev:${keyId}`);
    try {
      const qs = buildOwnerQuery(ctx.ownerKey, ctx.solanaWallet, ctx.email);
      await saasFetchJson(
        `${apiUrl}/v1/agents/${encodeURIComponent(agentId)}/keys/${encodeURIComponent(keyId)}${qs}`,
        {
          method: "DELETE",
          headers: ownerHeaders,
        }
      );
      setNotice("Scoped key revoked immediately.");
      await loadCatalogAndAgents();
    } catch (err) {
      setError(getErrorMessage(err, "Could not revoke key"));
    } finally {
      setBusyId(null);
    }
  };

  const handleAddWebhook = async (agentId: string) => {
    setError(null);
    const safeWebhookUrl = sanitizeExternalUrl(webhookUrl.trim());
    if (!safeWebhookUrl) {
      setError("Agent webhook URL must be a valid HTTPS URL.");
      return;
    }
    setBusyId(`wh:${agentId}`);
    try {
      const res = await saasFetchJson<{ data?: { signingSecret?: string } }>(
        `${apiUrl}/v1/agents/${encodeURIComponent(agentId)}/webhooks`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", ...(ownerHeaders || {}) },
          body: JSON.stringify({
            ...buildOwnerBody(ctx.ownerKey, ctx.solanaWallet, ctx.email),
            url: safeWebhookUrl,
            events: ["agent.run_completed", "agent.action_executed", "proof.verified", "ctr.drop"],
          }),
        }
      );
      setWebhookUrl("");
      setWebhookSecretOnce(res?.data?.signingSecret || null);
      setNotice("Signed agent webhook added — copy the HMAC signing secret below.");
      await loadCatalogAndAgents();
    } catch (err) {
      setError(getErrorMessage(err, "Could not add webhook"));
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteWebhook = async (agentId: string, webhookId: string) => {
    setError(null);
    setBusyId(`del-wh:${webhookId}`);
    try {
      const qs = buildOwnerQuery(ctx.ownerKey, ctx.solanaWallet, ctx.email);
      await saasFetchJson(
        `${apiUrl}/v1/agents/${encodeURIComponent(agentId)}/webhooks/${encodeURIComponent(webhookId)}${qs}`,
        {
          method: "DELETE",
          headers: ownerHeaders,
        }
      );
      setNotice("Webhook removed.");
      await loadCatalogAndAgents();
    } catch (err) {
      setError(getErrorMessage(err, "Could not delete webhook"));
    } finally {
      setBusyId(null);
    }
  };

  const buildMcpConfigJson = (keyPlaceholder: string) =>
    JSON.stringify(
      {
        mcpServers: {
          "panorama-protocol-remote": {
            url: `${apiUrl.replace(/\/+$/, "")}/mcp`,
            headers: {
              Authorization: `Bearer ${keyPlaceholder}`,
            },
          },
          "panorama-protocol-local": {
            command: "npx",
            args: ["-y", "@panorama-protocol/mcp-server"],
            env: {
              PANORAMA_API_URL: apiUrl,
              PANORAMA_AGENT_KEY: keyPlaceholder,
            },
          },
        },
      },
      null,
      2
    );

  const selectedAgent = agents.find((a) => a.id === selectedAgentId) || null;

  if (!ctx.isAuthenticated) {
    return (
      <SaasCard style={{ display: "grid", gap: 16 }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
          <div style={{ display: "grid", gap: 6, maxWidth: 680 }}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 12, fontWeight: 700, color: accent, textTransform: "uppercase", letterSpacing: "0.08em" }}>
              <Bot className="w-4 h-4" /> Agentic Ad Commerce · Bring Your Own Model
            </div>
            <h3 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: "#ffffff" }}>
              Add Autonomous AI Agents to Optimize Your {role === "publisher" ? "Ad Yield" : role === "creator" ? "RFV Earnings" : "Campaigns"}
            </h3>
            <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6, color: "#c4b5fd" }}>
              Sign in with your email or Solana wallet to deploy agents powered by <strong>Panorama&apos;s free Built-in Quant Engine</strong> or connect your own <strong>Claude, OpenAI, Gemini, Grok, OpenRouter, or local model</strong> — with hard CPM/spend guardrails, 1-click Co-Pilot approvals, and scoped MCP keys.
            </p>
          </div>
          <Link
            href="/saas/signup"
            style={{
              padding: "10px 18px",
              borderRadius: 10,
              background: accent,
              color: "#0b0522",
              fontWeight: 800,
              fontSize: 13.5,
              textDecoration: "none",
              whiteSpace: "nowrap",
            }}
          >
            Sign In to Add an AI Agent →
          </Link>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 10 }}>
          {providers.slice(0, 6).map((p) => (
            <div key={p.id} style={{ ...SAAS_SUBCARD_STYLE, display: "grid", gap: 4 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                <strong style={{ fontSize: 13, color: "#ffffff" }}>{p.name}</strong>
                <span style={{ fontSize: 10, fontWeight: 700, color: "#6ee7b7", border: "1px solid rgba(52,211,153,0.35)", borderRadius: 999, padding: "2px 7px" }}>
                  {p.badge}
                </span>
              </div>
              <span style={{ fontSize: 11.5, color: "#a89dc7" }}>{p.description}</span>
            </div>
          ))}
        </div>
      </SaasCard>
    );
  }

  return (
    <div style={{ display: "grid", gap: 16 }}>
      {/* Header + Quick Add CTA */}
      <SaasCard style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 14 }}>
        <div style={{ display: "grid", gap: 4, maxWidth: 680 }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: 11.5, fontWeight: 700, color: accent, textTransform: "uppercase", letterSpacing: "0.08em" }}>
            <Bot className="w-4 h-4" /> AI Agents &amp; Model Integrations
          </div>
          <h3 style={{ margin: 0, fontSize: 19, fontWeight: 800, color: "#ffffff" }}>
            Optimize Using RISC Zero Verified Telemetry + Your Choice of Model
          </h3>
          <p style={{ margin: 0, fontSize: 13, color: "#c4b5fd", lineHeight: 1.5 }}>
            Add an agent using our free <strong>Panorama Quant Engine</strong> or bring your own <strong>Claude, OpenAI, Gemini, Grok, OpenRouter, or custom model</strong>. Every action is protocol-enforced against your hard CPM &amp; spend caps.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <SaasButton
            variant="primary"
            size="md"
            accentBg={accent}
            accentColor="#0b0522"
            onClick={() => setShowBuilder((v) => !v)}
          >
            <Plus className="w-4 h-4" /> {showBuilder ? "Close Builder" : "Add AI Agent"}
          </SaasButton>
        </div>
      </SaasCard>

      <SaasBanner variant="success" message={notice} />
      <SaasBanner variant="error" message={error} />

      <AgentSafetyLedgerBar
        ctx={ctx}
        apiUrl={apiUrl}
        ownerHeaders={ownerHeaders}
        activeAgentId={selectedAgent?.id || agents[0]?.id || null}
        accent={accent}
      />

      {/* Quick Role Templates */}
      {templates.length > 0 && !showBuilder ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 10 }}>
          {templates.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => applyTemplate(tpl)}
              style={{
                ...SAAS_SUBCARD_STYLE,
                textAlign: "left",
                cursor: "pointer",
                display: "grid",
                gap: 6,
                borderColor: `${accent}44`,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                <span style={{ fontSize: 13.5, fontWeight: 800, color: "#ffffff", display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <Sparkles className="w-3.5 h-3.5" style={{ color: accent }} /> {tpl.name}
                </span>
                <span style={{ fontSize: 10.5, fontWeight: 700, color: accent }}>Use Template →</span>
              </div>
              <span style={{ fontSize: 12, color: "#c4b5fd", lineHeight: 1.45 }}>{tpl.goal}</span>
            </button>
          ))}
        </div>
      ) : null}

      {/* "+ Add AI Agent" Form Builder */}
      {showBuilder ? (
        <form onSubmit={handleCreateAgent} style={{ ...SAAS_FORM_CARD_STYLE, display: "grid", gap: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
            <h4 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#ffffff" }}>
              🤖 Configure New {role.charAt(0).toUpperCase() + role.slice(1)} AI Agent
            </h4>
            <span style={{ fontSize: 11, color: "#a89dc7" }}>Zero PII · Protocol Guardrails Enforced</span>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))", gap: 12 }}>
            <label style={SAAS_LABEL_STYLE}>
              Agent Name
              <input
                style={SAAS_INPUT_STYLE}
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                minLength={2}
                placeholder="e.g., TopNews CTR Maximizer"
              />
            </label>
            <label style={SAAS_LABEL_STYLE}>
              Execution Mode
              <select
                style={SAAS_INPUT_STYLE}
                value={mode}
                onChange={(e) => setMode(e.target.value as "copilot" | "autopilot")}
              >
                <option value="copilot">🛡️ Co-Pilot (Propose actions — you approve in 1 click)</option>
                <option value="autopilot">⚡ Autopilot (Execute automatically within guardrail caps)</option>
              </select>
            </label>
            <label style={SAAS_LABEL_STYLE}>
              Auto-Run Schedule
              <select
                style={SAAS_INPUT_STYLE}
                value={cadence}
                onChange={(e) => setCadence(e.target.value as typeof cadence)}
              >
                <option value="manual">Manual only</option>
                <option value="15m">Every 15 minutes</option>
                <option value="1h">Every hour</option>
                <option value="6h">Every 6 hours</option>
                <option value="24h">Once daily</option>
              </select>
            </label>
          </div>

          <label style={SAAS_LABEL_STYLE}>
            Optimization Goal (Instructions for your agent)
            <input
              style={SAAS_INPUT_STYLE}
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="e.g., Keep effective CPM under $3.00 and draft a Creator RFV video if verified CTR drops below 0.5%"
            />
          </label>

          {/* Model Provider Picker */}
          <div style={{ display: "grid", gap: 8 }}>
            <span style={SAAS_LABEL_STYLE}>Choose Model Provider</span>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 195px), 1fr))", gap: 8 }}>
              {providers.map((p) => {
                const active = provider === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectProvider(p.id)}
                    style={{
                      textAlign: "left",
                      padding: "10px 12px",
                      borderRadius: 10,
                      cursor: "pointer",
                      background: active ? "rgba(139, 92, 246, 0.24)" : "rgba(12, 6, 36, 0.72)",
                      border: active ? `1.5px solid ${accent}` : "1px solid rgba(167, 139, 250, 0.22)",
                      display: "grid",
                      gap: 4,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                      <strong style={{ fontSize: 12.5, color: "#ffffff" }}>{p.name}</strong>
                    </div>
                    <span style={{ fontSize: 10, fontWeight: 700, color: p.requiresApiKey ? "#c4b5fd" : "#6ee7b7" }}>
                      {p.badge}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Model ID + Optional BYO API Key */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 230px), 1fr))", gap: 12 }}>
            <label style={SAAS_LABEL_STYLE}>
              Model
              <select style={SAAS_INPUT_STYLE} value={model} onChange={(e) => setModel(e.target.value)}>
                {(selectedProviderDef?.models || []).map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </label>

            {provider === "openrouter" || provider === "custom" ? (
              <label style={SAAS_LABEL_STYLE}>
                Custom Model Slug (optional override)
                <input
                  style={SAAS_INPUT_STYLE}
                  value={customModel}
                  onChange={(e) => setCustomModel(e.target.value)}
                  placeholder={provider === "openrouter" ? "e.g., anthropic/claude-sonnet-4.6" : "e.g., llama3.3"}
                />
              </label>
            ) : null}

            {selectedProviderDef?.supportsCustomBaseUrl ? (
              <label style={SAAS_LABEL_STYLE}>
                OpenAI-Compatible HTTPS Base URL
                <input
                  style={SAAS_INPUT_STYLE}
                  value={customBaseUrl}
                  onChange={(e) => setCustomBaseUrl(e.target.value)}
                  required
                  placeholder="https://your-gateway.example.com/v1"
                />
              </label>
            ) : null}

            {provider !== "panorama-quant" ? (
              <div style={{ display: "grid", gap: 6 }}>
                <label style={SAAS_LABEL_STYLE}>
                  {selectedProviderDef?.name} API Key {selectedProviderDef?.requiresApiKey ? "" : "(Optional)"}
                  <input
                    type="password"
                    autoComplete="off"
                    data-ftdp-ignore="true"
                    style={SAAS_INPUT_STYLE}
                    value={providerApiKey}
                    onChange={(e) => setProviderApiKey(e.target.value)}
                    placeholder={storeApiKey ? "Encrypted with AES-256-GCM at rest" : "Leave blank to prompt per run"}
                  />
                </label>
                <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 11.5, color: "#c4b5fd", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={storeApiKey}
                    onChange={(e) => setStoreApiKey(e.target.checked)}
                  />
                  Encrypt &amp; store key for scheduled Autopilot runs (uncheck to prompt per run)
                </label>
              </div>
            ) : null}
          </div>

          {/* Guardrails / Mandate Caps */}
          {role !== "creator" ? (
            <div style={{ ...SAAS_SUBCARD_STYLE, display: "grid", gap: 10 }}>
              <div style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 800, color: "#6ee7b7" }}>
                <ShieldCheck className="w-4 h-4" /> Hard Protocol Mandate Guardrails (Agent cannot exceed these caps)
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 150px), 1fr))", gap: 10 }}>
                {role === "advertiser" ? (
                  <label style={SAAS_LABEL_STYLE}>
                    Max Daily Spend ($)
                    <input
                      type="number"
                      min={0}
                      step={10}
                      style={SAAS_INPUT_STYLE}
                      value={guardrails.maxDailySpendUsd}
                      onChange={(e) => setGuardrails((g) => ({ ...g, maxDailySpendUsd: Number(e.target.value) }))}
                    />
                  </label>
                ) : null}
                <label style={SAAS_LABEL_STYLE}>
                  {role === "publisher" ? "Min Floor CPM ($)" : "Min Bid CPM ($)"}
                  <input
                    type="number"
                    min={0}
                    step={0.1}
                    style={SAAS_INPUT_STYLE}
                    value={guardrails.minBidCpm}
                    onChange={(e) => setGuardrails((g) => ({ ...g, minBidCpm: Number(e.target.value) }))}
                  />
                </label>
                <label style={SAAS_LABEL_STYLE}>
                  {role === "publisher" ? "Max Floor CPM ($)" : "Max Bid CPM ($)"}
                  <input
                    type="number"
                    min={0}
                    step={0.5}
                    style={SAAS_INPUT_STYLE}
                    value={guardrails.maxBidCpm}
                    onChange={(e) => setGuardrails((g) => ({ ...g, maxBidCpm: Number(e.target.value) }))}
                  />
                </label>
                <label style={SAAS_LABEL_STYLE}>
                  Max Shift / Run (%)
                  <input
                    type="number"
                    min={1}
                    max={100}
                    style={SAAS_INPUT_STYLE}
                    value={guardrails.maxBidDeltaPct}
                    onChange={(e) => setGuardrails((g) => ({ ...g, maxBidDeltaPct: Number(e.target.value) }))}
                  />
                </label>
                {role === "advertiser" ? (
                  <label style={SAAS_LABEL_STYLE}>
                    Fatigue CTR Floor (%)
                    <input
                      type="number"
                      min={0}
                      max={100}
                      step={0.05}
                      style={SAAS_INPUT_STYLE}
                      value={guardrails.autoPauseBelowCtrPct}
                      onChange={(e) => setGuardrails((g) => ({ ...g, autoPauseBelowCtrPct: Number(e.target.value) }))}
                    />
                  </label>
                ) : null}
              </div>

              {role === "advertiser" ? (
                <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 12.5, color: "#e9e2ff", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={guardrails.autoRfvOnFatigue}
                    onChange={(e) => setGuardrails((g) => ({ ...g, autoRfvOnFatigue: e.target.checked }))}
                  />
                  🎬 Auto-draft a paid Creator Request-for-Video (RFV) brief when verified CTR signals creative fatigue
                </label>
              ) : null}
            </div>
          ) : null}

          {/* Allowed Actions */}
          <div style={{ display: "grid", gap: 6 }}>
            <span style={SAAS_LABEL_STYLE}>Permitted Actions</span>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {ROLE_ACTIONS[role].map((act) => {
                const checked = allowedActions.includes(act);
                return (
                  <label
                    key={act}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "6px 10px",
                      borderRadius: 8,
                      fontSize: 12,
                      cursor: "pointer",
                      background: checked ? "rgba(52, 211, 153, 0.14)" : "rgba(255,255,255,0.04)",
                      border: checked ? "1px solid rgba(52, 211, 153, 0.45)" : "1px solid rgba(255,255,255,0.12)",
                      color: checked ? "#a7f3d0" : "#c4b5fd",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setAllowedActions((prev) =>
                          prev.includes(act) ? prev.filter((x) => x !== act) : [...prev, act]
                        )
                      }
                    />
                    {ACTION_LABELS[act] || act}
                  </label>
                );
              })}
            </div>
          </div>

          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
            <SaasButton
              variant="secondary"
              size="md"
              onClick={() => {
                setShowBuilder(false);
                setProviderApiKey("");
              }}
            >
              Cancel
            </SaasButton>
            <SaasButton
              type="submit"
              variant="primary"
              size="md"
              accentBg={accent}
              accentColor="#0b0522"
              disabled={busyId === "create"}
            >
              {busyId === "create" ? "Creating Agent…" : "Create AI Agent"}
            </SaasButton>
          </div>
        </form>
      ) : null}

      {/* Agent Fleet List */}
      {loading ? (
        <SaasCard>
          <p style={{ margin: 0, fontSize: 13, color: "#c4b5fd" }}>Loading your AI agents…</p>
        </SaasCard>
      ) : agents.length === 0 ? (
        <SaasCard style={{ textAlign: "center", padding: 28, display: "grid", gap: 10, justifyItems: "center" }}>
          <Bot className="w-8 h-8" style={{ color: accent }} />
          <strong style={{ fontSize: 16, color: "#ffffff" }}>No AI Agents Added Yet</strong>
          <p style={{ margin: 0, maxWidth: 480, fontSize: 13, color: "#c4b5fd" }}>
            Click <strong>Add AI Agent</strong> above (or pick a 1-click template) to start optimizing on live RISC Zero verified telemetry — free with our built-in Quant Engine or with your own Claude / OpenAI / Gemini key.
          </p>
        </SaasCard>
      ) : (
        <div style={{ display: "grid", gap: 12 }}>
          {agents.map((agent) => {
            const isSelected = selectedAgentId === agent.id;
            return (
              <SaasCard
                key={agent.id}
                style={{
                  borderColor: isSelected ? accent : undefined,
                  display: "grid",
                  gap: 12,
                }}
              >
                <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
                  <button
                    type="button"
                    onClick={() => setSelectedAgentId(agent.id)}
                    aria-pressed={isSelected}
                    style={{
                      display: "grid",
                      gap: 5,
                      cursor: "pointer",
                      textAlign: "left",
                      background: "transparent",
                      border: "none",
                      padding: 0,
                      color: "inherit",
                      flex: "1 1 280px",
                    }}
                  >
                    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
                      <strong style={{ fontSize: 16, color: "#ffffff" }}>{agent.name}</strong>
                      <SaasStatusBadge tone={agent.enabled ? "active" : "paused"}>
                        {agent.enabled ? "Active" : "Killed"}
                      </SaasStatusBadge>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          padding: "2px 8px",
                          borderRadius: 999,
                          background: "rgba(139, 92, 246, 0.2)",
                          border: "1px solid rgba(167, 139, 250, 0.35)",
                          color: "#ddd6fe",
                        }}
                      >
                        {agent.provider} · {agent.model}
                      </span>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          padding: "2px 8px",
                          borderRadius: 999,
                          background: agent.mode === "autopilot" ? "rgba(16,185,129,0.18)" : "rgba(59,130,246,0.18)",
                          color: agent.mode === "autopilot" ? "#6ee7b7" : "#93c5fd",
                        }}
                      >
                        {agent.mode === "autopilot" ? `⚡ Autopilot (${agent.cadence})` : "🛡️ Co-Pilot"}
                      </span>
                      {agent.pendingApprovalCount > 0 ? (
                        <span style={{ fontSize: 11, fontWeight: 800, padding: "2px 8px", borderRadius: 999, background: "rgba(251,191,36,0.2)", color: "#fde68a" }}>
                          {agent.pendingApprovalCount} pending approval
                        </span>
                      ) : null}
                    </div>
                    {agent.goal ? (
                      <p style={{ margin: 0, fontSize: 12.5, color: "#c4b5fd" }}>{agent.goal}</p>
                    ) : null}
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 12, fontSize: 11.5, color: "#a89dc7" }}>
                      {role !== "creator" ? (
                        <>
                          <span>CPM Band: ${agent.guardrails.minBidCpm}–${agent.guardrails.maxBidCpm}</span>
                          <span>Max Shift: ±{agent.guardrails.maxBidDeltaPct}%</span>
                        </>
                      ) : null}
                      {role === "advertiser" ? (
                        <span>Daily Cap: ${agent.guardrails.maxDailySpendUsd}</span>
                      ) : null}
                      {agent.hasStoredApiKey ? <span>Key: {agent.apiKeyHint} (AES-256)</span> : null}
                      <span>MCP Keys: {agent.activeKeyCount}</span>
                      <span>Webhooks: {agent.webhooks.length}</span>
                    </div>
                  </button>

                  {/* Agent Action Buttons */}
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    <SaasButton
                      variant="primary"
                      size="sm"
                      accentBg={accent}
                      accentColor="#0b0522"
                      disabled={!agent.enabled || busyId === `run:${agent.id}`}
                      onClick={() => void handleRunAgent(agent)}
                    >
                      <Play className="w-3.5 h-3.5" /> {busyId === `run:${agent.id}` ? "Running…" : "Run Now"}
                    </SaasButton>
                    <SaasButton
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        void handleSwitchMode(agent, agent.mode === "autopilot" ? "copilot" : "autopilot")
                      }
                    >
                      {agent.mode === "autopilot" ? "Switch to Co-Pilot" : "Enable Autopilot"}
                    </SaasButton>
                    <SaasButton
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setMcpAgentId((cur) => (cur === agent.id ? null : agent.id));
                        setMintedKeySecret(null);
                      }}
                    >
                      <KeyRound className="w-3.5 h-3.5" /> MCP / API Key
                    </SaasButton>
                    <SaasButton
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setWebhookAgentId((cur) => (cur === agent.id ? null : agent.id));
                        setWebhookSecretOnce(null);
                      }}
                    >
                      <Webhook className="w-3.5 h-3.5" /> Webhooks
                    </SaasButton>
                    <SaasButton
                      variant="secondary"
                      size="sm"
                      onClick={() => void handleToggleAgentEnabled(agent)}
                      title="Instant Kill-Switch"
                    >
                      <Power className="w-3.5 h-3.5" style={{ color: agent.enabled ? "#34d399" : "#fb7185" }} />
                      {agent.enabled ? "Kill Switch" : "Resume"}
                    </SaasButton>
                    <SaasButton
                      variant="danger"
                      size="sm"
                      aria-label={`Delete agent ${agent.name}`}
                      disabled={busyId === `del:${agent.id}`}
                      onClick={() => void handleDeleteAgent(agent)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </SaasButton>
                  </div>
                </div>

                {/* Ephemeral BYO API Key prompt (when user chose not to store key on server) */}
                {ephemeralRunAgentId === agent.id ? (
                  <div style={{ ...SAAS_SUBCARD_STYLE, display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
                    <input
                      type="password"
                      autoComplete="off"
                      data-ftdp-ignore="true"
                      style={{ ...SAAS_INPUT_STYLE, flex: "1 1 260px" }}
                      value={ephemeralKey}
                      onChange={(e) => setEphemeralKey(e.target.value)}
                      placeholder={`Enter one-time ${agent.provider} API key (never stored)`}
                    />
                    <SaasButton
                      variant="primary"
                      size="sm"
                      accentBg={accent}
                      accentColor="#0b0522"
                      disabled={!ephemeralKey.trim()}
                      onClick={() => void handleRunAgent(agent, ephemeralKey.trim())}
                    >
                      Run With One-Time Key
                    </SaasButton>
                    <SaasButton
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setEphemeralRunAgentId(null);
                        setEphemeralKey("");
                      }}
                    >
                      Cancel
                    </SaasButton>
                  </div>
                ) : null}

                {/* MCP / Scoped Key Drawer */}
                {mcpAgentId === agent.id ? (
                  <div style={{ ...SAAS_SUBCARD_STYLE, display: "grid", gap: 12, borderColor: "rgba(96, 165, 250, 0.35)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                      <strong style={{ fontSize: 13.5, color: "#ffffff" }}>
                        🔑 Connect External AI Agents (Claude Desktop, Cursor, ChatGPT, OpenClaw via MCP)
                      </strong>
                    </div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
                      <input
                        style={{ ...SAAS_INPUT_STYLE, maxWidth: 240 }}
                        value={keyLabel}
                        onChange={(e) => setKeyLabel(e.target.value)}
                        placeholder="Key label (e.g., Claude Desktop)"
                      />
                      <SaasButton
                        variant="primary"
                        size="sm"
                        accentBg="#34d399"
                        accentColor="#052e16"
                        disabled={busyId === `mint:${agent.id}`}
                        onClick={() => void handleMintKey(agent.id)}
                      >
                        Mint Scoped Key
                      </SaasButton>
                    </div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                      {["read:analytics", "write:bids", "write:status", "write:floors", "write:rfv"].map((sc) => {
                        const on = keyScopes.includes(sc);
                        return (
                          <label key={sc} style={{ fontSize: 11.5, color: on ? "#a7f3d0" : "#a89dc7", display: "inline-flex", alignItems: "center", gap: 4, cursor: "pointer" }}>
                            <input
                              type="checkbox"
                              checked={on}
                              onChange={() =>
                                setKeyScopes((prev) => (prev.includes(sc) ? prev.filter((x) => x !== sc) : [...prev, sc]))
                              }
                            />
                            <code>{sc}</code>
                          </label>
                        );
                      })}
                    </div>

                    {mintedKeySecret ? (
                      <div
                        data-ftdp-ignore="true"
                        style={{ padding: 12, borderRadius: 10, background: "rgba(16, 185, 129, 0.14)", border: "1px solid rgba(52, 211, 153, 0.45)", display: "grid", gap: 8 }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                          <strong style={{ fontSize: 12, color: "#6ee7b7" }}>New Scoped Key (Copy now — shown once):</strong>
                          <SaasButton variant="secondary" size="sm" onClick={() => void copy(mintedKeySecret, "key")}>
                            {isCopied("key") ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                            {isCopied("key") ? "Copied" : "Copy Key"}
                          </SaasButton>
                        </div>
                        <code data-ftdp-ignore="true" style={{ fontSize: 11.5, wordBreak: "break-all", color: "#ffffff" }}>{mintedKeySecret}</code>
                      </div>
                    ) : null}

                    {/* Copy-paste MCP JSON snippet */}
                    <div data-ftdp-ignore="true" style={{ display: "grid", gap: 6 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span style={{ fontSize: 11.5, fontWeight: 700, color: "#c4b5fd" }}>MCP Client Config JSON:</span>
                        <SaasButton
                          variant="secondary"
                          size="sm"
                          onClick={() =>
                            void copy(buildMcpConfigJson(mintedKeySecret || "pan_agt_YOUR_SCOPED_KEY"), "mcp")
                          }
                        >
                          {isCopied("mcp") ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          {isCopied("mcp") ? "Copied JSON" : "Copy MCP JSON"}
                        </SaasButton>
                      </div>
                      <pre data-ftdp-ignore="true" style={{ margin: 0, padding: 10, borderRadius: 8, background: "rgba(6, 2, 22, 0.9)", color: "#e9e2ff", fontSize: 11, overflowX: "auto" }}>
                        {buildMcpConfigJson(mintedKeySecret || "pan_agt_YOUR_SCOPED_KEY")}
                      </pre>
                    </div>

                    {agent.keys.length > 0 ? (
                      <div style={{ display: "grid", gap: 6 }}>
                        <span style={{ fontSize: 11.5, fontWeight: 700, color: "#a89dc7" }}>Active Keys ({agent.keys.length}):</span>
                        {agent.keys.map((k) => (
                          <div key={k.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, fontSize: 12, padding: "6px 10px", borderRadius: 8, background: "rgba(255,255,255,0.04)" }}>
                            <div>
                              <strong style={{ color: "#ffffff" }}>{k.label}</strong>{" "}
                              <code style={{ color: "#a78bfa" }}>{k.prefix}…</code>{" "}
                              <span style={{ color: "#9ca3af", fontSize: 11 }}>({k.scopes.join(", ")})</span>
                            </div>
                            <SaasButton variant="danger" size="sm" onClick={() => void handleRevokeKey(agent.id, k.id)}>
                              Revoke
                            </SaasButton>
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {/* Webhooks Drawer */}
                {webhookAgentId === agent.id ? (
                  <div style={{ ...SAAS_SUBCARD_STYLE, display: "grid", gap: 10, borderColor: "rgba(251, 191, 36, 0.35)" }}>
                    <strong style={{ fontSize: 13.5, color: "#ffffff" }}>
                      🔔 Signed Outbound Agent Webhooks (HMAC-SHA256)
                    </strong>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                      <input
                        data-ftdp-ignore="true"
                        style={{ ...SAAS_INPUT_STYLE, flex: "1 1 280px" }}
                        value={webhookUrl}
                        onChange={(e) => setWebhookUrl(e.target.value)}
                        placeholder="https://your-agent.example.com/webhooks/panorama"
                      />
                      <SaasButton
                        variant="primary"
                        size="sm"
                        accentBg="#fbbf24"
                        accentColor="#1c1917"
                        disabled={!webhookUrl.trim() || busyId === `wh:${agent.id}`}
                        onClick={() => void handleAddWebhook(agent.id)}
                      >
                        Add Webhook
                      </SaasButton>
                    </div>
                    {webhookSecretOnce ? (
                      <div
                        data-ftdp-ignore="true"
                        style={{ padding: 10, borderRadius: 8, background: "rgba(251,191,36,0.14)", fontSize: 12, color: "#fde68a" }}
                      >
                        Signing secret (shown once): <code data-ftdp-ignore="true">{webhookSecretOnce}</code>
                      </div>
                    ) : null}
                    {agent.webhooks.map((w) => (
                      <div key={w.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, fontSize: 12, padding: "6px 10px", borderRadius: 8, background: "rgba(255,255,255,0.04)" }}>
                        <div style={{ overflow: "hidden", textOverflow: "ellipsis" }}>
                          <code style={{ color: "#ffffff" }}>{w.url}</code>{" "}
                          <span style={{ color: "#9ca3af", fontSize: 11 }}>
                            ({w.events.join(", ")}) {w.lastStatus ? `· last: ${w.lastStatus}` : ""}
                          </span>
                        </div>
                        <SaasButton
                          variant="danger"
                          size="sm"
                          disabled={busyId === `del-wh:${w.id}`}
                          onClick={() => void handleDeleteWebhook(agent.id, w.id)}
                        >
                          {busyId === `del-wh:${w.id}` ? "Removing…" : "Remove"}
                        </SaasButton>
                      </div>
                    ))}
                  </div>
                ) : null}
              </SaasCard>
            );
          })}
        </div>
      )}

      {/* Recent Runs & Proposed Actions Feed */}
      {selectedAgent ? (
        <SaasCard style={{ display: "grid", gap: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
              <Activity className="w-4 h-4" style={{ color: accent }} />
              <strong style={{ fontSize: 15, color: "#ffffff" }}>
                Optimization Runs &amp; Approval Queue — {selectedAgent.name}
              </strong>
            </div>
            <span style={{ fontSize: 11.5, color: "#a89dc7" }}>
              Verified RISC Zero telemetry only · 1-click Undo on executed actions
            </span>
          </div>

          {runs.length === 0 ? (
            <p style={{ margin: 0, fontSize: 13, color: "#c4b5fd" }}>
              No optimization runs yet. Click <strong>Run Now</strong> on your agent above to analyze live verified metrics.
            </p>
          ) : (
            <div style={{ display: "grid", gap: 12 }}>
              {runs.map((run) => (
                <div key={run.id} style={{ ...SAAS_SUBCARD_STYLE, display: "grid", gap: 10 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
                      <strong style={{ fontSize: 13, color: "#ffffff" }}>{run.summary}</strong>
                    </div>
                    <span style={{ fontSize: 11, color: "#a89dc7" }}>
                      {run.provider}/{run.model} · {new Date(run.createdAt).toLocaleString()}
                    </span>
                  </div>

                  {run.actions.length > 0 ? (
                    <div style={{ display: "grid", gap: 8 }}>
                      {run.actions.map((act) => (
                        <div
                          key={act.id}
                          style={{
                            padding: "10px 12px",
                            borderRadius: 10,
                            background: "rgba(9, 4, 28, 0.72)",
                            border: "1px solid rgba(167, 139, 250, 0.22)",
                            display: "flex",
                            flexWrap: "wrap",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: 10,
                          }}
                        >
                          <div style={{ display: "grid", gap: 4, flex: "1 1 320px" }}>
                            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
                              <strong style={{ fontSize: 12.5, color: "#ffffff" }}>
                                {ACTION_LABELS[act.type] || act.type}
                              </strong>
                              <span style={{ fontSize: 11.5, color: "#a78bfa" }}>→ {act.targetName || act.targetId}</span>
                              <span
                                style={{
                                  fontSize: 10,
                                  fontWeight: 800,
                                  textTransform: "uppercase",
                                  padding: "2px 7px",
                                  borderRadius: 999,
                                  background:
                                    act.status === "executed"
                                      ? "rgba(16,185,129,0.2)"
                                      : act.status === "proposed"
                                        ? "rgba(251,191,36,0.2)"
                                        : "rgba(244,63,94,0.2)",
                                  color:
                                    act.status === "executed"
                                      ? "#6ee7b7"
                                      : act.status === "proposed"
                                        ? "#fde68a"
                                        : "#fda4af",
                                }}
                              >
                                {act.status}
                              </span>
                              <span style={{ fontSize: 10, color: act.guardrailStatus === "blocked" ? "#fda4af" : "#6ee7b7" }}>
                                {act.guardrailStatus === "passed"
                                  ? "✅ Guardrails Passed"
                                  : act.guardrailStatus === "clamped"
                                    ? "🛡️ Clamped to Mandate"
                                    : "🚫 Blocked"}
                              </span>
                            </div>
                            <p style={{ margin: 0, fontSize: 12, color: "#d8cdf5", lineHeight: 1.45 }}>{act.reason}</p>
                            {act.resultSummary ? (
                              <span style={{ fontSize: 11.5, color: "#6ee7b7" }}>{act.resultSummary}</span>
                            ) : null}
                            {act.guardrailNotes?.length ? (
                              <span style={{ fontSize: 11, color: "#fde68a" }}>{act.guardrailNotes.join(" · ")}</span>
                            ) : null}
                          </div>

                          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                            {act.status === "proposed" ? (
                              <>
                                <SaasButton
                                  variant="primary"
                                  size="sm"
                                  accentBg="#22c55e"
                                  accentColor="#052e16"
                                  disabled={busyId === `approve:${act.id}`}
                                  onClick={() => void handleActionVerb(run.id, act.id, "approve")}
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                                </SaasButton>
                                <SaasButton
                                  variant="secondary"
                                  size="sm"
                                  disabled={busyId === `reject:${act.id}`}
                                  onClick={() => void handleActionVerb(run.id, act.id, "reject")}
                                >
                                  <XCircle className="w-3.5 h-3.5" /> Reject
                                </SaasButton>
                              </>
                            ) : null}
                            {act.status === "executed" && act.type !== "recommend_rfv_brief" ? (
                              <SaasButton
                                variant="secondary"
                                size="sm"
                                disabled={busyId === `rollback:${act.id}`}
                                onClick={() => void handleActionVerb(run.id, act.id, "rollback")}
                              >
                                <RotateCcw className="w-3.5 h-3.5" /> Undo
                              </SaasButton>
                            ) : null}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </SaasCard>
      ) : null}

      <AgenticCommerceHubPanel
        ctx={ctx}
        role={role}
        apiUrl={apiUrl}
        ownerHeaders={ownerHeaders}
        accent={accent}
      />
    </div>
  );
}
