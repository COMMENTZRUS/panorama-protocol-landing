"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Building2,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Plus,
  Printer,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserPlus,
  Wallet,
} from "lucide-react";
import type { WorkspaceUserContext } from "@/components/saas/WorkspaceShell";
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
import { sanitizeExternalUrl } from "@/lib/security";

interface BillingLedgerItem {
  id: string;
  type: string;
  method: string;
  amountUsdc: number;
  txSignature?: string | null;
  status: string;
  createdAt: string;
}

interface MonthlyInvoice {
  invoiceId: string;
  month: string;
  receiptCount: number;
  verifiedImpressions: number;
  verifiedClicks: number;
  arweaveLinks: string[];
  solscanLinks: string[];
}

interface BillingSummary {
  currency: string;
  usdcBalance: number;
  totalSpendUsdc: number;
  totalBotRefundedUsdc: number;
  publisherSplitBps: number;
  protocolFeeBps: number;
  autoReloadEnabled: boolean;
  autoReloadThresholdUsdc: number;
  autoReloadAmountUsdc: number;
  preferredMethod: string;
  ledger: BillingLedgerItem[];
  invoices: MonthlyInvoice[];
}

export interface AdAccountRecord {
  id: string;
  ownerKey: string;
  name: string;
  brandDomain?: string | null;
  currency: string;
  callerRole: "admin" | "media_buyer" | "creative_editor" | "read_only_finance" | string;
  members: Array<{
    memberKey: string;
    label: string;
    role: string;
    addedAt?: string;
  }>;
  createdAt?: string;
}

interface TeamsBillingPanelProps {
  ctx: WorkspaceUserContext;
  apiUrl: string;
  ownerHeaders?: Record<string, string>;
  activeAccountId: string;
  onSelectAccount: (accountId: string) => void;
  onAccountsLoaded?: (accounts: AdAccountRecord[]) => void;
}

const ROLE_LABELS: Record<string, string> = {
  admin: "Admin (Full Access)",
  media_buyer: "Media Buyer",
  creative_editor: "Creative Editor",
  read_only_finance: "Read-Only Finance / Client",
};

export function TeamsBillingPanel({
  ctx,
  apiUrl,
  ownerHeaders,
  activeAccountId,
  onSelectAccount,
  onAccountsLoaded,
}: TeamsBillingPanelProps) {
  const [subTab, setSubTab] = useState<"billing" | "teams">("billing");
  const [billing, setBilling] = useState<BillingSummary | null>(null);
  const [accounts, setAccounts] = useState<AdAccountRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Top-up form
  const [topupAmount, setTopupAmount] = useState("250");
  const [topupMethod, setTopupMethod] = useState<"solana_usdc" | "x402_usdc" | "card_onramp">("solana_usdc");
  const [topupTx, setTopupTx] = useState("");

  // Auto-reload form
  const [autoEnabled, setAutoEnabled] = useState(false);
  const [autoThreshold, setAutoThreshold] = useState("50");
  const [autoAmount, setAutoAmount] = useState("200");
  const [autoMethod, setAutoMethod] = useState<"solana_usdc" | "x402_usdc" | "card_onramp">("solana_usdc");

  // Create Account form
  const [acctName, setAcctName] = useState("");
  const [acctDomain, setAcctDomain] = useState("");
  const [ownerLabel, setOwnerLabel] = useState("Agency Admin");

  // Add Member form (per selected account)
  const [inviteAcctId, setInviteAcctId] = useState("");
  const [memberKey, setMemberKey] = useState("");
  const [memberLabel, setMemberLabel] = useState("");
  const [memberRole, setMemberRole] = useState("media_buyer");

  const loadAll = useCallback(async () => {
    if (!ctx.isAuthenticated) {
      setBilling(null);
      setAccounts([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [bRes, aRes] = await Promise.all([
        saasFetchJson<{ data?: BillingSummary }>(`${apiUrl}/v1/advertiser/billing/summary`, {
          headers: ownerHeaders,
          fallbackError: "Could not load billing summary",
        }),
        saasFetchJson<{ data?: AdAccountRecord[] }>(`${apiUrl}/v1/advertiser/accounts`, {
          headers: ownerHeaders,
          fallbackError: "Could not load agency ad accounts",
        }),
      ]);
      if (bRes.data) {
        setBilling(bRes.data);
        setAutoEnabled(Boolean(bRes.data.autoReloadEnabled));
        setAutoThreshold(String(bRes.data.autoReloadThresholdUsdc ?? 50));
        setAutoAmount(String(bRes.data.autoReloadAmountUsdc ?? 200));
        setAutoMethod(
          (bRes.data.preferredMethod as "solana_usdc" | "x402_usdc" | "card_onramp") || "solana_usdc"
        );
      }
      const list = Array.isArray(aRes.data) ? aRes.data : [];
      setAccounts(list);
      onAccountsLoaded?.(list);
      if (!inviteAcctId && list.length > 0) {
        setInviteAcctId(list[0].id);
      }
    } catch (err) {
      setError(getErrorMessage(err, "Could not load billing & team data"));
    } finally {
      setLoading(false);
    }
  }, [apiUrl, ctx.isAuthenticated, inviteAcctId, onAccountsLoaded, ownerHeaders]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleTopup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ctx.isAuthenticated) {
      ctx.openLogin();
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await saasFetchJson<{ data?: { usdcBalance: number; entry: BillingLedgerItem } }>(
        `${apiUrl}/v1/advertiser/billing/topup`,
        {
          method: "POST",
          headers: ownerHeaders,
          body: {
            amountUsdc: Number(topupAmount),
            method: topupMethod,
            txSignature: topupTx.trim() || undefined,
          },
          fallbackError: "Could not record treasury top-up",
        }
      );
      setNotice(
        topupMethod === "card_onramp"
          ? `Recorded $${topupAmount} USDC Card On-Ramp order (pending settlement).`
          : `Credited $${topupAmount} USDC! New available balance: $${(res.data?.usdcBalance ?? 0).toFixed(2)} USDC.`
      );
      setTopupTx("");
      await loadAll();
    } catch (err) {
      setError(getErrorMessage(err, "Could not record treasury top-up"));
    } finally {
      setBusy(false);
    }
  };

  const handleSaveAutoReload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ctx.isAuthenticated) {
      ctx.openLogin();
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await saasFetchJson(`${apiUrl}/v1/advertiser/billing/auto-reload`, {
        method: "PUT",
        headers: ownerHeaders,
        body: {
          autoReloadEnabled: autoEnabled,
          autoReloadThresholdUsdc: Number(autoThreshold),
          autoReloadAmountUsdc: Number(autoAmount),
          preferredMethod: autoMethod,
        },
        fallbackError: "Could not update auto-reload settings",
      });
      setNotice(
        autoEnabled
          ? `Auto-Reload enabled: top up $${autoAmount} USDC whenever balance drops below $${autoThreshold} USDC.`
          : "Auto-Reload disabled."
      );
      await loadAll();
    } catch (err) {
      setError(getErrorMessage(err, "Could not update auto-reload settings"));
    } finally {
      setBusy(false);
    }
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ctx.isAuthenticated) {
      ctx.openLogin();
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await saasFetchJson<{ data?: AdAccountRecord }>(`${apiUrl}/v1/advertiser/accounts`, {
        method: "POST",
        headers: ownerHeaders,
        body: {
          name: acctName.trim(),
          brandDomain: acctDomain.trim() || undefined,
          ownerLabel: ownerLabel.trim() || "Account Owner",
        },
        fallbackError: "Could not create client ad account",
      });
      setNotice(`Created client Ad Account "${acctName.trim()}".`);
      setAcctName("");
      setAcctDomain("");
      if (res.data?.id) setInviteAcctId(res.data.id);
      await loadAll();
    } catch (err) {
      setError(getErrorMessage(err, "Could not create client ad account"));
    } finally {
      setBusy(false);
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteAcctId) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await saasFetchJson(`${apiUrl}/v1/advertiser/accounts/${encodeURIComponent(inviteAcctId)}/members`, {
        method: "POST",
        headers: ownerHeaders,
        body: {
          memberKey: memberKey.trim(),
          label: memberLabel.trim() || memberKey.trim().slice(0, 18),
          role: memberRole,
        },
        fallbackError: "Could not add team member",
      });
      setNotice(`Added ${memberLabel || memberKey} (${ROLE_LABELS[memberRole] || memberRole}).`);
      setMemberKey("");
      setMemberLabel("");
      await loadAll();
    } catch (err) {
      setError(getErrorMessage(err, "Could not add team member"));
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveMember = async (accountId: string, mKey: string) => {
    if (typeof window !== "undefined" && !window.confirm(`Remove member "${mKey}" from this ad account?`)) return;
    setBusy(true);
    setError(null);
    try {
      await saasFetchJson(
        `${apiUrl}/v1/advertiser/accounts/${encodeURIComponent(accountId)}/members/${encodeURIComponent(mKey)}`,
        {
          method: "DELETE",
          headers: ownerHeaders,
          fallbackError: "Could not remove team member",
        }
      );
      setNotice(`Removed member ${mKey}.`);
      await loadAll();
    } catch (err) {
      setError(getErrorMessage(err, "Could not remove team member"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <SaasFilterPill active={subTab === "billing"} accent="#34d399" onClick={() => setSubTab("billing")}>
            <Wallet className="w-3.5 h-3.5" style={{ marginRight: 5 }} />
            Billing, Treasury &amp; Tax Invoices
          </SaasFilterPill>
          <SaasFilterPill active={subTab === "teams"} accent="#60a5fa" onClick={() => setSubTab("teams")}>
            <Building2 className="w-3.5 h-3.5" style={{ marginRight: 5 }} />
            Agency Accounts &amp; Team RBAC ({accounts.length})
          </SaasFilterPill>
        </div>
        <SaasButton variant="ghost" size="sm" onClick={() => void loadAll()} disabled={loading}>
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </SaasButton>
      </div>

      {error ? <SaasBanner tone="error">{error}</SaasBanner> : null}
      {notice ? <SaasBanner tone="success">{notice}</SaasBanner> : null}

      {!ctx.isAuthenticated ? (
        <SaasCard style={{ textAlign: "center", padding: 26, display: "grid", gap: 10, justifyItems: "center" }}>
          <Wallet className="w-7 h-7 text-emerald-400" />
          <strong style={{ color: "#ffffff", fontSize: 15 }}>Sign in to manage USDC Treasury, Tax Invoices &amp; Agency Teams</strong>
          <SaasButton variant="primary" size="md" accentBg="#34d399" accentColor="#06281c" onClick={ctx.openLogin}>
            Sign In Now
          </SaasButton>
        </SaasCard>
      ) : subTab === "billing" ? (
        <>
          <div style={SAAS_KPI_GRID_STYLE}>
            <KpiGlowCard
              icon={<Wallet className="w-4 h-4" />}
              label="Available USDC Balance"
              value={`$${(billing?.usdcBalance ?? 0).toFixed(2)}`}
              subtext="USDC-only · zero utility tokens"
              accent="#34d399"
            />
            <KpiGlowCard
              icon={<CreditCard className="w-4 h-4" />}
              label="Total Verified Ad Spend"
              value={`$${(billing?.totalSpendUsdc ?? 0).toFixed(2)}`}
              subtext="RISC Zero proof-backed billing"
              accent="#60a5fa"
            />
            <KpiGlowCard
              icon={<ShieldCheck className="w-4 h-4" />}
              label="Bot Spend Auto-Refunded"
              value={`$${(billing?.totalBotRefundedUsdc ?? 0).toFixed(2)}`}
              subtext="Unbilled bot impressions credited back"
              accent="#a78bfa"
            />
            <KpiGlowCard
              icon={<Building2 className="w-4 h-4" />}
              label="Transparent Fee Split"
              value="96.5% / 3.5%"
              subtext="Publishers & Creators vs Protocol"
              accent="#f59e0b"
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))", gap: 16, alignItems: "start" }}>
            {/* Top-Up Form */}
            <form
              onSubmit={handleTopup}
              style={{ ...SAAS_FORM_CARD_STYLE, border: "1px solid rgba(52, 211, 153, 0.45)", padding: 20, gap: 11 }}
            >
              <h3 style={{ margin: 0, fontSize: 16, color: "#ffffff", display: "flex", alignItems: "center", gap: 7 }}>
                <CreditCard className="w-4 h-4 text-emerald-400" /> Add Funds to Ad Treasury (USDC)
              </h3>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {["50", "250", "1000", "5000"].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setTopupAmount(amt)}
                    style={{
                      padding: "5px 11px",
                      borderRadius: 999,
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: "pointer",
                      border: topupAmount === amt ? "1px solid #34d399" : "1px solid rgba(139,114,214,0.35)",
                      background: topupAmount === amt ? "rgba(52,211,153,0.18)" : "rgba(12,5,34,0.65)",
                      color: "#ffffff",
                    }}
                  >
                    ${amt}
                  </button>
                ))}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}>
                <label style={SAAS_LABEL_STYLE}>
                  Amount (USDC) *
                  <input required type="number" min="10" max="100000" value={topupAmount} onChange={(e) => setTopupAmount(e.target.value)} style={SAAS_INPUT_STYLE} />
                </label>
                <label style={SAAS_LABEL_STYLE}>
                  Funding Rail
                  <select
                    value={topupMethod}
                    onChange={(e) => setTopupMethod(e.target.value as "solana_usdc" | "x402_usdc" | "card_onramp")}
                    style={SAAS_INPUT_STYLE}
                  >
                    <option value="solana_usdc">Solana USDC Direct</option>
                    <option value="x402_usdc">x402 Autonomous USDC</option>
                    <option value="card_onramp">Card / Fiat On-Ramp</option>
                  </select>
                </label>
              </div>
              <label style={SAAS_LABEL_STYLE}>
                Solana TX Signature (optional reference)
                <input
                  type="text"
                  value={topupTx}
                  onChange={(e) => setTopupTx(e.target.value)}
                  placeholder="Optional Solscan signature"
                  style={SAAS_INPUT_STYLE}
                />
              </label>
              <SaasButton type="submit" variant="primary" size="lg" accentBg="#34d399" accentColor="#06281c" disabled={busy}>
                <Plus className="w-4 h-4" /> Top Up ${topupAmount} USDC
              </SaasButton>
            </form>

            {/* Auto-Reload Controls */}
            <form
              onSubmit={handleSaveAutoReload}
              style={{ ...SAAS_FORM_CARD_STYLE, border: "1px solid rgba(96, 165, 250, 0.4)", padding: 20, gap: 11 }}
            >
              <h3 style={{ margin: 0, fontSize: 16, color: "#ffffff" }}>Auto-Reload Guardrails</h3>
              <p style={{ margin: 0, fontSize: 12.5, color: "#c9bce9" }}>
                Keep winning campaigns running uninterrupted when your available USDC treasury drops below your threshold.
              </p>
              <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#ffffff", cursor: "pointer" }}>
                <input type="checkbox" checked={autoEnabled} onChange={(e) => setAutoEnabled(e.target.checked)} />
                <strong>Enable Automatic Treasury Reload</strong>
              </label>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}>
                <label style={SAAS_LABEL_STYLE}>
                  Reload Below ($ USDC)
                  <input type="number" min="5" max="50000" value={autoThreshold} onChange={(e) => setAutoThreshold(e.target.value)} style={SAAS_INPUT_STYLE} />
                </label>
                <label style={SAAS_LABEL_STYLE}>
                  Reload Amount ($ USDC)
                  <input type="number" min="10" max="100000" value={autoAmount} onChange={(e) => setAutoAmount(e.target.value)} style={SAAS_INPUT_STYLE} />
                </label>
              </div>
              <label style={SAAS_LABEL_STYLE}>
                Preferred Rail
                <select
                  value={autoMethod}
                  onChange={(e) => setAutoMethod(e.target.value as "solana_usdc" | "x402_usdc" | "card_onramp")}
                  style={SAAS_INPUT_STYLE}
                >
                  <option value="solana_usdc">Solana USDC</option>
                  <option value="x402_usdc">x402 Agent Settlement</option>
                  <option value="card_onramp">Card On-Ramp</option>
                </select>
              </label>
              <SaasButton type="submit" variant="primary" size="md" accentBg="#60a5fa" accentColor="#0b1936" disabled={busy}>
                Save Auto-Reload Settings
              </SaasButton>
            </form>
          </div>

          {/* Monthly Verifiable Tax Invoices */}
          <SaasCard style={{ background: "rgba(25, 12, 66, 0.94)", display: "grid", gap: 10 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 16, color: "#ffffff", display: "flex", alignItems: "center", gap: 6 }}>
                  <ShieldCheck className="w-4 h-4 text-emerald-400" /> Monthly Tax Invoices (Linked to Arweave &amp; Solscan Proofs)
                </h3>
                <p style={{ margin: "2px 0 0", fontSize: 12, color: "#b8a8e8" }}>
                  Every monthly statement links directly to your daily RFC-6962 Arweave receipts and Solana SPL Memo anchors.
                </p>
              </div>
              <SaasButton
                variant="ghost"
                size="sm"
                onClick={() => {
                  if (typeof window !== "undefined") window.print();
                }}
              >
                <Printer className="w-3.5 h-3.5" /> Print / Save PDF Statement
              </SaasButton>
            </div>
            {!billing?.invoices || billing.invoices.length === 0 ? (
              <p style={{ margin: 0, fontSize: 13, color: "#c9bce9" }}>
                No monthly audit receipts batched yet. Generate daily campaign receipts under the <strong>Audit Receipts</strong> tab to populate verifiable monthly tax invoices.
              </p>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table style={SAAS_TABLE_STYLE}>
                  <thead>
                    <tr style={SAAS_THEAD_ROW_STYLE}>
                      <th style={SAAS_TH_STYLE}>Invoice ID</th>
                      <th style={SAAS_TH_STYLE}>Month</th>
                      <th style={SAAS_TH_STYLE}>Receipts</th>
                      <th style={SAAS_TH_STYLE}>Verified Imps / Clicks</th>
                      <th style={SAAS_TH_STYLE}>Permanent Proof Links</th>
                    </tr>
                  </thead>
                  <tbody>
                    {billing.invoices.map((inv) => {
                      const arUrl = inv.arweaveLinks[0] ? sanitizeExternalUrl(inv.arweaveLinks[0]) : null;
                      const solUrl = inv.solscanLinks[0] ? sanitizeExternalUrl(inv.solscanLinks[0]) : null;
                      return (
                        <tr key={inv.invoiceId} style={SAAS_TR_STYLE}>
                          <td style={SAAS_TD_STYLE}><strong>{inv.invoiceId}</strong></td>
                          <td style={SAAS_TD_STYLE}>{inv.month}</td>
                          <td style={SAAS_TD_STYLE}>{inv.receiptCount}</td>
                          <td style={SAAS_TD_STYLE}>
                            {inv.verifiedImpressions.toLocaleString()} / {inv.verifiedClicks.toLocaleString()}
                          </td>
                          <td style={SAAS_TD_STYLE}>
                            <div style={{ display: "flex", gap: 10 }}>
                              {arUrl ? (
                                <a href={arUrl} target="_blank" rel="noopener noreferrer" style={{ color: "#6ee7b7", fontSize: 12, display: "inline-flex", alignItems: "center", gap: 3 }}>
                                  Arweave <ExternalLink className="w-3 h-3" />
                                </a>
                              ) : null}
                              {solUrl ? (
                                <a href={solUrl} target="_blank" rel="noopener noreferrer" style={{ color: "#93c5fd", fontSize: 12, display: "inline-flex", alignItems: "center", gap: 3 }}>
                                  Solscan <ExternalLink className="w-3 h-3" />
                                </a>
                              ) : null}
                              {!arUrl && !solUrl ? <span style={{ color: "#9f92c8", fontSize: 12 }}>Pending anchor</span> : null}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </SaasCard>

          {/* Treasury Ledger */}
          <SaasCard style={{ background: "rgba(25, 12, 66, 0.94)", display: "grid", gap: 10 }}>
            <h3 style={{ margin: 0, fontSize: 16, color: "#ffffff" }}>Treasury Activity Ledger ({billing?.ledger?.length ?? 0})</h3>
            {!billing?.ledger || billing.ledger.length === 0 ? (
              <p style={{ margin: 0, fontSize: 13, color: "#c9bce9" }}>No deposits or credits recorded yet.</p>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table style={SAAS_TABLE_STYLE}>
                  <thead>
                    <tr style={SAAS_THEAD_ROW_STYLE}>
                      <th style={SAAS_TH_STYLE}>Type</th>
                      <th style={SAAS_TH_STYLE}>Rail</th>
                      <th style={SAAS_TH_STYLE}>Amount</th>
                      <th style={SAAS_TH_STYLE}>Status</th>
                      <th style={SAAS_TH_STYLE}>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {billing.ledger.map((item) => (
                      <tr key={item.id} style={SAAS_TR_STYLE}>
                        <td style={SAAS_TD_STYLE}>{item.type}</td>
                        <td style={SAAS_TD_STYLE}>{item.method}</td>
                        <td style={SAAS_TD_STYLE}><strong style={{ color: "#6ee7b7" }}>+${item.amountUsdc.toFixed(2)} USDC</strong></td>
                        <td style={SAAS_TD_STYLE}>
                          <SaasStatusBadge tone={item.status === "credited" ? "active" : "paused"}>
                            {item.status}
                          </SaasStatusBadge>
                        </td>
                        <td style={SAAS_TD_STYLE}>{String(item.createdAt || "").slice(0, 16).replace("T", " ")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </SaasCard>
        </>
      ) : (
        /* TAB 2: AGENCY MULTI-ACCOUNT MANAGER & RBAC */
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 350px), 1fr))", gap: 16, alignItems: "start" }}>
          <div style={{ display: "grid", gap: 14 }}>
            <form
              onSubmit={handleCreateAccount}
              style={{ ...SAAS_FORM_CARD_STYLE, border: "1px solid rgba(96, 165, 250, 0.45)", padding: 20, gap: 11 }}
            >
              <h3 style={{ margin: 0, fontSize: 16, color: "#ffffff" }}>Create Client Brand Ad Account</h3>
              <p style={{ margin: 0, fontSize: 12.5, color: "#c9bce9" }}>
                Separate campaigns, audiences, and roles cleanly per client brand — just like Meta Business Manager.
              </p>
              <label style={SAAS_LABEL_STYLE}>
                Client / Brand Account Name *
                <input
                  required
                  type="text"
                  value={acctName}
                  onChange={(e) => setAcctName(e.target.value)}
                  placeholder="e.g. StrideLab Running Co."
                  style={SAAS_INPUT_STYLE}
                />
              </label>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}>
                <label style={SAAS_LABEL_STYLE}>
                  Brand Domain (optional)
                  <input
                    type="text"
                    value={acctDomain}
                    onChange={(e) => setAcctDomain(e.target.value)}
                    placeholder="stridelab.com"
                    style={SAAS_INPUT_STYLE}
                  />
                </label>
                <label style={SAAS_LABEL_STYLE}>
                  Your Display Label
                  <input
                    type="text"
                    value={ownerLabel}
                    onChange={(e) => setOwnerLabel(e.target.value)}
                    placeholder="Agency Lead"
                    style={SAAS_INPUT_STYLE}
                  />
                </label>
              </div>
              <SaasButton type="submit" variant="primary" size="md" accentBg="#60a5fa" accentColor="#0b1936" disabled={busy}>
                <Plus className="w-4 h-4" /> Create Client Ad Account
              </SaasButton>
            </form>

            {accounts.length > 0 ? (
              <form
                onSubmit={handleAddMember}
                style={{ ...SAAS_FORM_CARD_STYLE, border: "1px solid rgba(167, 139, 250, 0.4)", padding: 20, gap: 11 }}
              >
                <h3 style={{ margin: 0, fontSize: 16, color: "#ffffff", display: "flex", alignItems: "center", gap: 6 }}>
                  <UserPlus className="w-4 h-4 text-violet-400" /> Add Team Member (RBAC)
                </h3>
                <label style={SAAS_LABEL_STYLE}>
                  Ad Account
                  <select value={inviteAcctId} onChange={(e) => setInviteAcctId(e.target.value)} style={SAAS_INPUT_STYLE}>
                    {accounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} ({a.callerRole})
                      </option>
                    ))}
                  </select>
                </label>
                <label style={SAAS_LABEL_STYLE}>
                  Member Wallet or Email Key *
                  <input
                    required
                    type="text"
                    value={memberKey}
                    onChange={(e) => setMemberKey(e.target.value)}
                    placeholder="email:buyer@agency.com or Solana pubkey"
                    style={SAAS_INPUT_STYLE}
                  />
                </label>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}>
                  <label style={SAAS_LABEL_STYLE}>
                    Name / Label
                    <input
                      type="text"
                      value={memberLabel}
                      onChange={(e) => setMemberLabel(e.target.value)}
                      placeholder="Alex (Media Buyer)"
                      style={SAAS_INPUT_STYLE}
                    />
                  </label>
                  <label style={SAAS_LABEL_STYLE}>
                    Access Role
                    <select value={memberRole} onChange={(e) => setMemberRole(e.target.value)} style={SAAS_INPUT_STYLE}>
                      {Object.entries(ROLE_LABELS).map(([k, l]) => (
                        <option key={k} value={k}>{l}</option>
                      ))}
                    </select>
                  </label>
                </div>
                <SaasButton type="submit" variant="primary" size="md" accentBg="#a78bfa" accentColor="#120533" disabled={busy}>
                  <UserPlus className="w-4 h-4" /> Grant Role Access
                </SaasButton>
              </form>
            ) : null}
          </div>

          {/* Right: Managed Accounts List */}
          <SaasCard style={{ background: "rgba(25, 12, 66, 0.94)", display: "grid", gap: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0, fontSize: 16, color: "#ffffff" }}>Managed Ad Accounts ({accounts.length})</h3>
              {activeAccountId ? (
                <SaasButton variant="ghost" size="sm" onClick={() => onSelectAccount("")}>
                  Show All Accounts
                </SaasButton>
              ) : null}
            </div>
            {accounts.length === 0 ? (
              <p style={{ margin: 0, fontSize: 13, color: "#c9bce9" }}>
                No agency client accounts yet. Create one on the left to manage multiple brands and team roles cleanly.
              </p>
            ) : (
              <div style={{ display: "grid", gap: 12 }}>
                {accounts.map((acc) => {
                  const isActive = activeAccountId === acc.id;
                  return (
                    <div
                      key={acc.id}
                      style={{
                        ...SAAS_SUBCARD_STYLE,
                        border: isActive ? "1px solid rgba(52, 211, 153, 0.65)" : undefined,
                        display: "grid",
                        gap: 8,
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                        <div>
                          <strong style={{ color: "#ffffff", fontSize: 14.5 }}>{acc.name}</strong>
                          {acc.brandDomain ? (
                            <div style={{ fontSize: 12, color: "#93c5fd" }}>{acc.brandDomain}</div>
                          ) : null}
                        </div>
                        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                          <SaasStatusBadge tone="info">{acc.callerRole}</SaasStatusBadge>
                          <SaasButton
                            variant={isActive ? "primary" : "ghost"}
                            size="sm"
                            accentBg={isActive ? "#34d399" : undefined}
                            accentColor={isActive ? "#06281c" : undefined}
                            onClick={() => onSelectAccount(isActive ? "" : acc.id)}
                          >
                            {isActive ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" /> Active Filter
                              </>
                            ) : (
                              "Switch To"
                            )}
                          </SaasButton>
                        </div>
                      </div>

                      <div style={{ display: "grid", gap: 5, marginTop: 2 }}>
                        {(acc.members || []).map((m) => (
                          <div
                            key={m.memberKey}
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              fontSize: 12,
                              padding: "5px 8px",
                              borderRadius: 8,
                              background: "rgba(10, 5, 30, 0.6)",
                            }}
                          >
                            <span style={{ color: "#e8dff7" }}>
                              <strong>{m.label}</strong> · <span style={{ color: "#9f92c8" }}>{m.memberKey}</span>
                            </span>
                            <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                              <SaasStatusBadge tone="neutral">{m.role}</SaasStatusBadge>
                              {acc.callerRole === "admin" && m.memberKey.toLowerCase() !== acc.ownerKey.toLowerCase() ? (
                                <button
                                  type="button"
                                  aria-label={`Remove ${m.label}`}
                                  onClick={() => void handleRemoveMember(acc.id, m.memberKey)}
                                  style={{ background: "transparent", border: "none", color: "#fca5a5", cursor: "pointer" }}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              ) : null}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </SaasCard>
        </div>
      )}
    </div>
  );
}
