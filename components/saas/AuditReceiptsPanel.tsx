"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Lock,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import type { WorkspaceUserContext } from "@/components/saas/WorkspaceShell";
import {
  SAAS_FORM_CARD_STYLE,
  SAAS_INPUT_STYLE,
  SAAS_LABEL_STYLE,
  SAAS_TABLE_STYLE,
  SAAS_TD_STYLE,
  SAAS_THEAD_ROW_STYLE,
  SAAS_TH_STYLE,
  SAAS_TR_STYLE,
  SaasBanner,
  SaasButton,
  SaasCard,
  SaasRefreshButton,
  SaasStatusBadge,
} from "@/components/saas/saasUi";
import {
  buildOwnerBody,
  buildOwnerQuery,
  getErrorMessage,
  saasFetchJson,
  useClipboardCopy,
} from "@/lib/saasApi";
import {
  isSafeReceiptId,
  isValidSolanaSignature,
  sanitizeArweaveUrl,
  sanitizeSolanaCluster,
  sanitizeSolscanTxUrl,
} from "@/lib/security";
import { FtdpZeroPiiBadge } from "@/components/saas/FtdpZeroPiiBadge";

export interface AuditReceiptItem {
  receiptId: string;
  campaignId: string;
  campaignTitle?: string;
  epochDate: string;
  merkleSpec: string;
  impressionMerkleRoot: string;
  verifiedImpressions: number;
  verifiedClicks: number;
  verifiedBillableCount: number;
  pendingEventsCount: number;
  publisherCount: number;
  spendPrivacyMode: "salted" | "public";
  spendCommitment: string;
  publisherPayoutMerkleRoot: string;
  protocolFeeBps: number;
  currency: string;
  receiptSha256: string;
  arweaveTxId?: string | null;
  arweaveUrl?: string | null;
  solanaMemoTx?: string | null;
  solanaCluster?: string | null;
  solscanUrl?: string | null;
  explorerUrl?: string | null;
  anchorStatus: string;
  anchorError?: string | null;
  generatedAt?: string | null;
  anchoredAt?: string | null;
  canDownloadReveal?: boolean;
  revealRole?: "advertiser" | "publisher";
}

interface AuditReceiptsPanelProps {
  apiUrl: string;
  ownerHeaders?: Record<string, string>;
  ctx: WorkspaceUserContext;
  role: "advertiser" | "publisher";
  campaigns?: Array<{ campaignId: string; title: string }>;
  accent?: string;
}

function shortHash(hash: string | null | undefined, head = 8, tail = 6): string {
  const s = String(hash || "").trim();
  if (!s) return "—";
  if (s.length <= head + tail + 3) return s;
  return `${s.slice(0, head)}…${s.slice(-tail)}`;
}

function anchorBadgeTone(status: string): "active" | "paused" | "info" {
  if (status === "anchored") return "active";
  if (status === "pinned_pending_memo") return "info";
  return "paused";
}

function anchorStatusLabel(status: string): string {
  if (status === "anchored") return "Anchored on Arweave + Solana";
  if (status === "pinned_pending_memo") return "Pinned on Arweave (memo pending)";
  return "Ready for anchoring";
}

export function AuditReceiptsPanel({
  apiUrl,
  ownerHeaders,
  ctx,
  role,
  campaigns = [],
  accent = "#a78bfa",
}: AuditReceiptsPanelProps) {
  const { isCopied, copy } = useClipboardCopy();
  const [receipts, setReceipts] = useState<AuditReceiptItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [selectedCampaignId, setSelectedCampaignId] = useState<string>(campaigns[0]?.campaignId || "");
  const [epochDate, setEpochDate] = useState<string>("");
  const [spendPrivacyMode, setSpendPrivacyMode] = useState<"salted" | "public">("salted");
  const [generating, setGenerating] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  useEffect(() => {
    setEpochDate((prev) => prev || new Date().toISOString().slice(0, 10));
  }, []);

  useEffect(() => {
    if (!selectedCampaignId && campaigns.length > 0 && campaigns[0]?.campaignId) {
      setSelectedCampaignId(campaigns[0].campaignId);
    }
  }, [campaigns, selectedCampaignId]);

  const loadReceipts = useCallback(async () => {
    if (!ctx.isAuthenticated || !ctx.ownerKey || ctx.ownerKey === "anon") {
      setReceipts([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const baseQuery = buildOwnerQuery(ctx.ownerKey, ctx.solanaWallet, ctx.email);
      const sep = baseQuery ? "&" : "?";
      const json = await saasFetchJson<{ data?: { receipts?: AuditReceiptItem[] } }>(
        `${apiUrl}/v1/audit/receipts${baseQuery}${sep}role=${encodeURIComponent(role)}`,
        {
          headers: ownerHeaders,
          fallbackError: "Could not load audit receipts",
        }
      );
      setReceipts(Array.isArray(json?.data?.receipts) ? json.data.receipts : []);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load audit receipts"));
    } finally {
      setLoading(false);
    }
  }, [apiUrl, ctx.email, ctx.isAuthenticated, ctx.ownerKey, ctx.solanaWallet, ownerHeaders, role]);

  useEffect(() => {
    void loadReceipts();
  }, [loadReceipts]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ctx.isAuthenticated) {
      ctx.openLogin();
      return;
    }
    const cid = selectedCampaignId.trim();
    if (!cid) {
      setError("Enter or select a campaign ID to generate its daily audit receipt.");
      return;
    }
    const targetEpochDate = epochDate || new Date().toISOString().slice(0, 10);
    setGenerating(true);
    setError(null);
    setNotice(null);
    try {
      const json = await saasFetchJson<{ data?: AuditReceiptItem }>(
        `${apiUrl}/v1/audit/receipts/generate`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", ...(ownerHeaders || {}) },
          body: JSON.stringify({
            ...buildOwnerBody(ctx.ownerKey, ctx.solanaWallet, ctx.email),
            campaignId: cid,
            epochDate: targetEpochDate,
            spendPrivacyMode,
          }),
          fallbackError: "Could not generate daily audit receipt",
        }
      );
      const created = json?.data;
      setNotice(
        created
          ? `Generated receipt ${created.receiptId} (${created.verifiedBillableCount} verified events, ${created.spendPrivacyMode === "salted" ? "salted private spend" : "public spend"}).`
          : "Daily audit receipt generated."
      );
      await loadReceipts();
    } catch (err) {
      setError(getErrorMessage(err, "Could not generate daily audit receipt"));
    } finally {
      setGenerating(false);
    }
  };

  const handleDownloadReveal = async (receipt: AuditReceiptItem) => {
    if (!ctx.isAuthenticated || !receipt.canDownloadReveal) return;
    if (!isSafeReceiptId(receipt.receiptId)) {
      setError("Invalid receipt ID; refusing to download reveal bundle.");
      return;
    }
    setDownloadingId(receipt.receiptId);
    setError(null);
    try {
      const baseQuery = buildOwnerQuery(ctx.ownerKey, ctx.solanaWallet, ctx.email);
      const json = await saasFetchJson<{ data?: Record<string, unknown> }>(
        `${apiUrl}/v1/audit/receipts/${encodeURIComponent(receipt.receiptId)}/reveal${baseQuery}`,
        {
          headers: ownerHeaders,
          fallbackError: "Could not download private reveal bundle",
        }
      );
      const payload = json?.data;
      if (!payload) throw new Error("Empty reveal bundle");
      const filename = `panorama-reveal-${receipt.receiptId}.json`;
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 1000);
      setNotice(`Downloaded ${filename}. Verify it offline anytime using scripts/verify-campaign.mjs.`);
    } catch (err) {
      setError(getErrorMessage(err, "Could not download reveal bundle"));
    } finally {
      setDownloadingId(null);
    }
  };

  const buildCliCommand = (receipt: AuditReceiptItem): string | null => {
    if (!isSafeReceiptId(receipt.receiptId)) return null;
    const revealFile = `panorama-reveal-${receipt.receiptId}.json`;
    if (receipt.solanaMemoTx) {
      const memoTx = receipt.solanaMemoTx.trim();
      if (!isValidSolanaSignature(memoTx)) return null;
      let clusterFlag = "";
      if (receipt.solanaCluster) {
        const safeCluster = sanitizeSolanaCluster(receipt.solanaCluster);
        if (!safeCluster) return null;
        if (safeCluster !== "mainnet-beta") {
          clusterFlag = ` --cluster ${safeCluster}`;
        }
      }
      return `node scripts/verify-campaign.mjs --tx ${memoTx}${clusterFlag} --reveal ${revealFile}`;
    }
    return `node scripts/verify-campaign.mjs --receipt ${receipt.receiptId}.json --reveal ${revealFile}`;
  };

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <SaasCard style={{ display: "grid", gap: 10, borderColor: "rgba(167,139,250,0.28)" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
            <ShieldCheck className="w-5 h-5" style={{ color: accent }} />
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#fff" }}>
              Independent Audit Receipts — Zero Trust in Panorama&apos;s Database
            </h3>
          </div>
          <SaasRefreshButton loading={loading} onClick={() => void loadReceipts()} />
        </div>
        <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55, color: "#cfc6e6" }}>
          Each day, verified impressions and clicks are batched into an <strong>RFC-6962 SHA-256 Merkle root</strong> (with zero personal data),
          pinned permanently to <strong>Arweave</strong>, and anchored on <strong>Solana SPL Memo v2</strong>.
          By default, spend totals use <strong>salted private commitments</strong> so competitors cannot scrape your budgets or earnings —
          only you can download the private reveal JSON and verify your invoice independently with our open-source CLI.
        </p>
      </SaasCard>

      <FtdpZeroPiiBadge apiUrl={apiUrl} showRevocationStatus />

      {!ctx.isAuthenticated ? (
        <div
          style={{
            borderRadius: 12,
            border: "1px solid rgba(96,165,250,0.4)",
            background: "rgba(59,130,246,0.14)",
            padding: "12px 14px",
            color: "#dbeafe",
            fontSize: 13.5,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 10,
          }}
        >
          <span>Sign in to view your campaign audit receipts, download private spend reveals, and generate daily proofs.</span>
          <SaasButton variant="primary" size="sm" onClick={ctx.openLogin}>
            Sign in now
          </SaasButton>
        </div>
      ) : (
        <form onSubmit={handleGenerate} style={{ ...SAAS_FORM_CARD_STYLE, display: "grid", gap: 12 }}>
          <div style={{ fontSize: 13.5, fontWeight: 700, color: "#fff" }}>
            Generate Daily Audit Receipt
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
              gap: 12,
              alignItems: "end",
            }}
          >
            <label style={SAAS_LABEL_STYLE}>
              <span>Campaign ID</span>
              {role === "advertiser" && campaigns.length > 0 ? (
                <select
                  value={selectedCampaignId}
                  onChange={(e) => setSelectedCampaignId(e.target.value)}
                  style={SAAS_INPUT_STYLE}
                >
                  {campaigns.map((c) => (
                    <option key={c.campaignId} value={c.campaignId}>
                      {c.title ? `${c.title} (${c.campaignId})` : c.campaignId}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={selectedCampaignId}
                  onChange={(e) => setSelectedCampaignId(e.target.value)}
                  placeholder="e.g. camp_..."
                  style={SAAS_INPUT_STYLE}
                />
              )}
            </label>

            <label style={SAAS_LABEL_STYLE}>
              <span>Epoch Date (UTC)</span>
              <input
                type="date"
                value={epochDate}
                onChange={(e) => setEpochDate(e.target.value)}
                style={SAAS_INPUT_STYLE}
              />
            </label>

            <label style={SAAS_LABEL_STYLE}>
              <span>Spend Privacy Mode</span>
              <select
                value={spendPrivacyMode}
                onChange={(e) => setSpendPrivacyMode(e.target.value === "public" ? "public" : "salted")}
                style={SAAS_INPUT_STYLE}
              >
                <option value="salted">Salted Private Spend (Recommended)</option>
                <option value="public">Public Spend (Transparent)</option>
              </select>
            </label>

            <div>
              <SaasButton
                type="submit"
                variant="primary"
                size="md"
                disabled={generating}
                style={{ width: "100%", justifyContent: "center" }}
              >
                <Lock className="w-3.5 h-3.5" />
                {generating ? "Generating…" : "Generate Receipt"}
              </SaasButton>
            </div>
          </div>
        </form>
      )}

      <SaasBanner variant="error" message={error} />
      <SaasBanner variant="success" message={notice} />

      <SaasCard style={{ overflowX: "auto" }}>
        {loading ? (
          <div style={{ padding: 20, fontSize: 13.5, color: "#b8aed0" }}>Loading audit receipts…</div>
        ) : receipts.length === 0 ? (
          <div style={{ padding: 20, fontSize: 13.5, color: "#b8aed0" }}>
            No daily audit receipts yet. Generate one above for any active campaign date to seal its RFC-6962 Merkle root.
          </div>
        ) : (
          <table style={SAAS_TABLE_STYLE}>
            <caption className="sr-only">Daily RFC-6962 campaign audit receipts with Arweave and Solscan anchors</caption>
            <thead>
              <tr style={SAAS_THEAD_ROW_STYLE}>
                <th scope="col" style={SAAS_TH_STYLE}>Epoch</th>
                <th scope="col" style={SAAS_TH_STYLE}>Campaign</th>
                <th scope="col" style={SAAS_TH_STYLE}>Verified</th>
                <th scope="col" style={SAAS_TH_STYLE}>RFC-6962 Root</th>
                <th scope="col" style={SAAS_TH_STYLE}>Privacy &amp; Status</th>
                <th scope="col" style={SAAS_TH_STYLE}>Permanent Links</th>
                <th scope="col" style={SAAS_TH_STYLE}>Independent Verify</th>
              </tr>
            </thead>
            <tbody>
              {receipts.map((receipt) => {
                const arHref = sanitizeArweaveUrl(receipt.arweaveUrl);
                const solHref = sanitizeSolscanTxUrl(receipt.solscanUrl);
                const safeReceiptId = isSafeReceiptId(receipt.receiptId);
                const cliCmd = buildCliCommand(receipt);
                const rootCopyKey = `root:${receipt.receiptId}`;
                const cliCopyKey = `cli:${receipt.receiptId}`;
                return (
                  <tr key={receipt.receiptId} style={SAAS_TR_STYLE}>
                    <td style={{ ...SAAS_TD_STYLE, whiteSpace: "nowrap", fontWeight: 700, color: "#fff" }}>
                      {receipt.epochDate}
                    </td>
                    <td style={SAAS_TD_STYLE}>
                      <div style={{ fontWeight: 700, color: "#fff", fontSize: 13 }}>
                        {receipt.campaignTitle || receipt.campaignId}
                      </div>
                      <div style={{ fontSize: 11.5, color: "#9e94ba", fontFamily: "monospace" }}>
                        {receipt.campaignId}
                      </div>
                    </td>
                    <td style={{ ...SAAS_TD_STYLE, whiteSpace: "nowrap" }}>
                      <div style={{ fontWeight: 700, color: "#6ee7b7" }}>
                        {receipt.verifiedBillableCount} verified
                      </div>
                      <div style={{ fontSize: 11.5, color: "#9e94ba" }}>
                        {receipt.verifiedImpressions} imp · {receipt.verifiedClicks} clk
                      </div>
                    </td>
                    <td style={{ ...SAAS_TD_STYLE, fontFamily: "monospace", fontSize: 12 }}>
                      <button
                        type="button"
                        onClick={() => copy(receipt.impressionMerkleRoot, rootCopyKey)}
                        title="Copy full RFC-6962 Merkle root"
                        style={{
                          background: "transparent",
                          border: "1px solid rgba(255,255,255,0.12)",
                          borderRadius: 6,
                          color: "#d8cff0",
                          padding: "4px 8px",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          cursor: "pointer",
                          fontSize: 11.5,
                        }}
                      >
                        {shortHash(receipt.impressionMerkleRoot)}
                        {isCopied(rootCopyKey) ? <Check className="w-3 h-3" style={{ color: "#6ee7b7" }} /> : <Copy className="w-3 h-3" />}
                      </button>
                    </td>
                    <td style={SAAS_TD_STYLE}>
                      <div style={{ display: "grid", gap: 4 }}>
                        <SaasStatusBadge tone={anchorBadgeTone(receipt.anchorStatus)}>
                          {anchorStatusLabel(receipt.anchorStatus)}
                        </SaasStatusBadge>
                        <span style={{ fontSize: 11.5, color: "#b8aed0" }}>
                          {receipt.spendPrivacyMode === "salted" ? "Salted Private Spend" : "Public Spend"}
                        </span>
                      </div>
                    </td>
                    <td style={SAAS_TD_STYLE}>
                      <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                        {arHref ? (
                          <a
                            href={arHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ color: "#93c5fd", fontSize: 12, fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 4 }}
                          >
                            Arweave Receipt <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <span style={{ fontSize: 11.5, color: "#8c82a8" }}>Arweave pending key</span>
                        )}
                        {solHref ? (
                          <a
                            href={solHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ color: "#6ee7b7", fontSize: 12, fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 4 }}
                          >
                            Solscan Anchor <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <span style={{ fontSize: 11.5, color: "#8c82a8" }}>Memo pending anchor</span>
                        )}
                      </div>
                    </td>
                    <td style={SAAS_TD_STYLE}>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                        {receipt.canDownloadReveal ? (
                          <SaasButton
                            variant="secondary"
                            size="sm"
                            disabled={!safeReceiptId || downloadingId === receipt.receiptId}
                            onClick={() => void handleDownloadReveal(receipt)}
                          >
                            <Download className="w-3.5 h-3.5" />
                            {downloadingId === receipt.receiptId ? "…" : "Reveal JSON"}
                          </SaasButton>
                        ) : null}
                        <SaasButton
                          variant="secondary"
                          size="sm"
                          disabled={!cliCmd}
                          onClick={() => {
                            if (cliCmd) void copy(cliCmd, cliCopyKey);
                          }}
                          title={cliCmd || "Invalid receipt ID, signature, or cluster"}
                        >
                          {isCopied(cliCopyKey) ? <Check className="w-3.5 h-3.5" style={{ color: "#6ee7b7" }} /> : <Terminal className="w-3.5 h-3.5" />}
                          {isCopied(cliCopyKey) ? "Copied CLI" : "Copy CLI"}
                        </SaasButton>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </SaasCard>
    </div>
  );
}
