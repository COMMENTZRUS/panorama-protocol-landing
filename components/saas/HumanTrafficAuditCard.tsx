"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ExternalLink, ShieldCheck } from "lucide-react";
import { saasFetchJson, type CampaignHumanProofPayload } from "@/lib/saasApi";
import { sanitizeArweaveUrl, sanitizeSolscanTxUrl } from "@/lib/security";

const FTDP_ANTI_RECONSTRUCTION_SPEC_URL = "https://fairtradedata.org/#data-attacks";

export interface HumanTrafficAuditCardProps {
  apiUrl: string;
  campaignId: string;
  campaignTitle?: string;
  compact?: boolean;
}

function shortDigest(raw: string | null | undefined): string {
  const s = String(raw || "").trim();
  if (!s) return "pending";
  if (s.length <= 16) return s;
  return `${s.slice(0, 8)}…${s.slice(-6)}`;
}

export function HumanTrafficAuditCard({
  apiUrl,
  campaignId,
  campaignTitle,
  compact = false,
}: HumanTrafficAuditCardProps) {
  const [payload, setPayload] = useState<CampaignHumanProofPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const base = String(apiUrl || "").replace(/\/+$/, "");
    if (!base || !campaignId) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    setLoading(true);
    saasFetchJson<{ data?: CampaignHumanProofPayload }>(
      `${base}/v1/campaigns/${encodeURIComponent(campaignId)}/human-proofs`,
      {
        method: "GET",
        signal: controller.signal,
        headers: { Accept: "application/json" },
      }
    )
      .then((json) => {
        if (!cancelled && json?.data) {
          setPayload(json.data);
        }
      })
      .catch(() => {
        if (!cancelled) setPayload(null);
      })
      .finally(() => {
        clearTimeout(timer);
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, [apiUrl, campaignId]);

  const verifiedHuman = payload?.verifiedHumanImpressions ?? 0;
  const blockedBots = payload?.rejectedBotImpressions ?? 0;
  const savedUsdc = payload?.estimatedSpendSavedUsdc ?? 0;
  const scorePct = ((payload?.humanScoreBps ?? 10000) / 100).toFixed(1);
  const arweaveHref = sanitizeArweaveUrl(payload?.latestProof?.arweaveUrl);
  const solscanHref = sanitizeSolscanTxUrl(payload?.latestProof?.solanaExplorerUrl);

  return (
    <div
      data-testid="human-traffic-audit-card"
      style={{
        borderRadius: compact ? 12 : 14,
        border: "1px solid rgba(52, 211, 153, 0.36)",
        background: "linear-gradient(135deg, rgba(16, 185, 129, 0.08), rgba(18, 10, 50, 0.92))",
        padding: compact ? "10px 12px" : "14px 16px",
        display: "grid",
        gap: compact ? 8 : 10,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <strong style={{ fontSize: 13, color: "#ffffff" }}>
            {campaignTitle ? `Human Traffic Audit · ${campaignTitle}` : "Zero-Biometric Human Traffic Audit"}
          </strong>
          <span
            style={{
              fontSize: 10.5,
              fontWeight: 700,
              padding: "2px 8px",
              borderRadius: 999,
              background: "rgba(16,185,129,0.2)",
              color: "#6ee7b7",
            }}
          >
            {loading ? "Checking…" : payload?.humanTrafficRequired ? `Shield ON · ${scorePct}% Human` : "0 Bytes PII · k ≥ 10"}
          </span>
        </div>
        <span style={{ fontSize: 11, color: "#b8aed0" }}>
          {payload?.latestProof?.status === "verified"
            ? `HUMAN_TRAFFIC_V1 Verified`
            : "Awaiting k ≥ 10 cohort proof"}
        </span>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",
          gap: 8,
        }}
      >
        <div style={{ background: "rgba(8, 4, 24, 0.65)", borderRadius: 9, padding: "8px 10px" }}>
          <div style={{ fontSize: 10.5, color: "#b8aed0" }}>Verified Human Impressions</div>
          <div style={{ fontSize: 16, fontWeight: 800, color: "#6ee7b7" }}>{verifiedHuman.toLocaleString()}</div>
        </div>
        <div style={{ background: "rgba(8, 4, 24, 0.65)", borderRadius: 9, padding: "8px 10px" }}>
          <div style={{ fontSize: 10.5, color: "#b8aed0" }}>Bot Impressions Blocked (Not Billed)</div>
          <div style={{ fontSize: 16, fontWeight: 800, color: "#fbbf24" }}>{blockedBots.toLocaleString()}</div>
        </div>
        <div style={{ background: "rgba(8, 4, 24, 0.65)", borderRadius: 9, padding: "8px 10px" }}>
          <div style={{ fontSize: 10.5, color: "#b8aed0" }}>Estimated Ad Spend Saved (USDC)</div>
          <div style={{ fontSize: 16, fontWeight: 800, color: "#93c5fd" }}>${savedUsdc.toFixed(4)}</div>
        </div>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12, fontSize: 11.5 }}>
        <Link
          href="/human-traffic"
          style={{ color: "#c4b5fd", fontWeight: 700, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 4 }}
        >
          RISC Zero Proof ({shortDigest(payload?.latestProof?.risc0ReceiptDigest)}) <ExternalLink className="w-3 h-3" />
        </Link>
        {arweaveHref ? (
          <a
            href={arweaveHref}
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: "#93c5fd", fontWeight: 700, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 4 }}
          >
            Arweave Permanent Receipt <ExternalLink className="w-3 h-3" />
          </a>
        ) : (
          <span style={{ color: "#8e82ad" }}>Arweave Permanent Receipt (pending)</span>
        )}
        {solscanHref ? (
          <a
            href={solscanHref}
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: "#6ee7b7", fontWeight: 700, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 4 }}
          >
            Solscan Anchor <ExternalLink className="w-3 h-3" />
          </a>
        ) : (
          <span style={{ color: "#8e82ad" }}>Solscan Anchor (pending)</span>
        )}
        <a
          href={FTDP_ANTI_RECONSTRUCTION_SPEC_URL}
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: "#fcd34d", fontWeight: 700, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 4 }}
        >
          FTDP Anti-Reconstruction Spec <ExternalLink className="w-3 h-3" />
        </a>
      </div>
    </div>
  );
}
