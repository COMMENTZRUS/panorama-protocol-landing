"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ExternalLink, RefreshCw, ShieldCheck } from "lucide-react";
import { resolveSaasApiUrl } from "@/lib/saasRoles";
import { sanitizeArweaveUrl, sanitizeSolscanTxUrl } from "@/lib/security";

const DEFAULT_UNION_ID = "ftdp-panorama-behavioral-ad-union";
const FTDP_NODE_URL = "https://ftdp-node-production.up.railway.app";

interface FtdpZkReceipt {
  ok: boolean;
  offline?: boolean;
  unionId?: string;
  piiFields?: number;
  consentRoot?: string | null;
  consentRevocationRoot?: string | null;
  revokedCount?: number;
  arweaveUrl?: string | null;
  solanaExplorerUrl?: string | null;
  zkClaim?: {
    groth16Verified?: boolean;
    proofMode?: string | null;
  };
}

interface FtdpConsentRevocations {
  ok: boolean;
  offline?: boolean;
  consentRevocationRoot?: string | null;
  revokedCount?: number;
  arweaveUrl?: string | null;
}

interface FtdpCompliancePayload {
  unionId: string;
  ftdpVersion?: string;
  antiReconstructionMode?: string;
  groth16VerifiedUnions?: number;
  activeLightNodes?: number;
  edgeDpProtectedBatches?: number;
  receipt?: FtdpZkReceipt;
  revocations?: FtdpConsentRevocations;
}

export interface FtdpZeroPiiBadgeProps {
  apiUrl?: string;
  unionId?: string;
  compact?: boolean;
  showRevocationStatus?: boolean;
}

function shortenRoot(raw: string | null | undefined): string {
  const s = String(raw || "").trim();
  if (!s) return "pending";
  if (s.length <= 18) return s;
  return `${s.slice(0, 10)}…${s.slice(-6)}`;
}

type BadgeStatus = "loading" | "verified" | "verification_failed" | "offline";

export function FtdpZeroPiiBadge({
  apiUrl,
  unionId = DEFAULT_UNION_ID,
  compact = false,
  showRevocationStatus = true,
}: FtdpZeroPiiBadgeProps) {
  const resolvedApi = useMemo(() => (apiUrl || resolveSaasApiUrl() || "").replace(/\/+$/, ""), [apiUrl]);
  const [data, setData] = useState<FtdpCompliancePayload | null>(null);
  const [fetchError, setFetchError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    if (!resolvedApi) {
      setData(null);
      setFetchError(true);
      setLoading(false);
      return;
    }
    let cancelled = false;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    setLoading(true);
    setFetchError(false);
    fetch(`${resolvedApi}/v1/x402/ftdp/compliance?unionId=${encodeURIComponent(unionId)}`, {
      method: "GET",
      signal: controller.signal,
      headers: { Accept: "application/json" },
    })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))))
      .then((json) => {
        if (!cancelled) {
          if (json?.data) {
            setData(json.data as FtdpCompliancePayload);
          } else {
            setData(null);
            setFetchError(true);
          }
        }
      })
      .catch(() => {
        if (!cancelled) {
          setData(null);
          setFetchError(true);
        }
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
  }, [resolvedApi, unionId, reloadTick]);

  const receipt = data?.receipt;
  const revocations = data?.revocations;
  const isVerified = Boolean(receipt?.ok && receipt.piiFields === 0 && receipt.zkClaim?.groth16Verified);
  const isOffline = fetchError || !receipt || receipt.offline === true;
  const status: BadgeStatus = loading
    ? "loading"
    : isOffline
      ? "offline"
      : isVerified
        ? "verified"
        : "verification_failed";
  const isFailed = status === "verification_failed";
  const arweaveHref = sanitizeArweaveUrl(receipt?.arweaveUrl);
  const solscanHref = sanitizeSolscanTxUrl(receipt?.solanaExplorerUrl);
  const revocationArweaveHref = sanitizeArweaveUrl(revocations?.arweaveUrl);
  const revocationRoot = revocations?.consentRevocationRoot || receipt?.consentRevocationRoot || null;
  const revokedCount =
    typeof revocations?.revokedCount === "number"
      ? revocations.revokedCount
      : typeof receipt?.revokedCount === "number"
        ? receipt.revokedCount
        : null;

  const badgeLabel =
    status === "loading"
      ? "Checking proof…"
      : status === "verified"
        ? "0 PII · Groth16 Verified"
        : status === "verification_failed"
          ? "Verification failed"
          : "ZK-Validium · Offline";

  return (
    <div
      style={{
        borderRadius: compact ? 12 : 16,
        border: isVerified && status === "verified"
          ? "1px solid rgba(52, 211, 153, 0.42)"
          : isFailed
            ? "1px solid rgba(248, 113, 113, 0.48)"
            : "1px solid rgba(167, 139, 250, 0.28)",
        background: isVerified && status === "verified"
          ? "linear-gradient(135deg, rgba(16, 185, 129, 0.11), rgba(16, 9, 44, 0.88))"
          : isFailed
            ? "linear-gradient(135deg, rgba(239, 68, 68, 0.12), rgba(16, 9, 44, 0.88))"
            : "rgba(16, 9, 44, 0.78)",
        padding: compact ? "12px 14px" : "18px 20px",
        display: "grid",
        gap: compact ? 8 : 11,
      }}
      data-testid="ftdp-zero-pii-badge"
      data-status={status}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <ShieldCheck
            className={compact ? "w-4 h-4" : "w-5 h-5"}
            style={{
              color: status === "verified" ? "#34d399" : isFailed ? "#f87171" : "#a78bfa",
              flexShrink: 0,
            }}
          />
          <strong style={{ fontSize: compact ? 12.5 : 14.5, color: "#ffffff" }}>
            Zero Personal Info Verified (Solana + Arweave)
          </strong>
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              padding: "2px 8px",
              borderRadius: 999,
              background:
                status === "verified"
                  ? "rgba(16,185,129,0.22)"
                  : isFailed
                    ? "rgba(239,68,68,0.22)"
                    : "rgba(139,92,246,0.22)",
              color: status === "verified" ? "#6ee7b7" : isFailed ? "#fca5a5" : "#d8ccec",
            }}
          >
            {badgeLabel}
          </span>
          <span
            style={{
              fontSize: 10.5,
              fontWeight: 700,
              padding: "2px 8px",
              borderRadius: 999,
              border: "1px solid rgba(96, 165, 250, 0.35)",
              background: "rgba(59, 130, 246, 0.14)",
              color: "#bfdbfe",
            }}
          >
            Zero-Operator Ed25519 Keycards &amp; Solana Permission Receipts (USDC-only)
          </span>
        </div>

        <button
          type="button"
          onClick={() => setReloadTick((n) => n + 1)}
          title="Refresh live FTDP zero-PII proof"
          aria-label="Refresh live FTDP zero-PII proof"
          style={{
            background: "transparent",
            border: "1px solid rgba(255,255,255,0.14)",
            color: "#cfc6e6",
            borderRadius: 7,
            padding: "4px 7px",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: 4,
            fontSize: 11,
          }}
        >
          <RefreshCw className="w-3 h-3" />
          {!compact ? "Refresh" : null}
        </button>
      </div>

      <p style={{ margin: 0, fontSize: compact ? 11.5 : 13, lineHeight: 1.5, color: "#cfc6e6" }}>
        Raw user browsing data and personal info never touch a public blockchain. Only a tiny math proof showing{" "}
        <strong style={{ color: "#6ee7b7" }}>0 bytes of personal info shared</strong> is timestamped on Solana and
        archived permanently on Arweave.
      </p>

      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12 }}>
        {arweaveHref ? (
          <a
            href={arweaveHref}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              fontSize: 12,
              fontWeight: 700,
              color: "#93c5fd",
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              textDecoration: "none",
            }}
          >
            Permanent Arweave Receipt <ExternalLink className="w-3 h-3" />
          </a>
        ) : (
          <span style={{ fontSize: 11.5, color: "#9c90bf" }}>
            Permanent Arweave Receipt (unavailable offline)
          </span>
        )}
        {solscanHref ? (
          <a
            href={solscanHref}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              fontSize: 12,
              fontWeight: 700,
              color: "#6ee7b7",
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              textDecoration: "none",
            }}
          >
            Solana Timestamp <ExternalLink className="w-3 h-3" />
          </a>
        ) : (
          <span style={{ fontSize: 11.5, color: "#9c90bf" }}>
            Solana Timestamp (unavailable offline)
          </span>
        )}
      </div>

      {showRevocationStatus ? (
        <div
          style={{
            borderTop: "1px solid rgba(255,255,255,0.08)",
            paddingTop: compact ? 8 : 10,
            display: "grid",
            gap: 4,
            fontSize: compact ? 11 : 12,
            color: "#b8aed0",
          }}
        >
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
            <span>
              <strong style={{ color: "#e5defa" }}>Consent revocations:</strong>{" "}
              <span style={{ color: "#6ee7b7", fontWeight: 700 }}>
                {revokedCount !== null ? revokedCount : "—"}
              </span>
            </span>
            <span>
              <strong style={{ color: "#e5defa" }}>Revocation root:</strong>{" "}
              <code style={{ fontSize: 11, color: "#c4b5fd" }}>{shortenRoot(revocationRoot)}</code>
            </span>
            {!compact && receipt?.consentRoot ? (
              <span>
                <strong style={{ color: "#e5defa" }}>Consent root:</strong>{" "}
                <code style={{ fontSize: 11, color: "#93c5fd" }}>{shortenRoot(receipt.consentRoot)}</code>
              </span>
            ) : null}
            {revocationArweaveHref && revocationArweaveHref !== arweaveHref ? (
              <a
                href={revocationArweaveHref}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: "#93c5fd", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 3 }}
              >
                Revocation Log <ExternalLink className="w-3 h-3" />
              </a>
            ) : null}
          </div>
          <div style={{ fontSize: compact ? 11 : 11.5, color: "#9e94ba", lineHeight: 1.45 }}>
            {data?.antiReconstructionMode ? (
              <>
                <strong style={{ color: "#fcd34d" }}>FTDP v{data.ftdpVersion || "3.6.0"}:</strong>{" "}
                Anti-reconstruction <code>{data.antiReconstructionMode}</code>
                {typeof data.groth16VerifiedUnions === "number" ? ` · ${data.groth16VerifiedUnions} Groth16 unions` : ""}
                {typeof data.activeLightNodes === "number" && data.activeLightNodes > 0
                  ? ` · ${data.activeLightNodes} light nodes`
                  : ""}
                {typeof data.edgeDpProtectedBatches === "number" && data.edgeDpProtectedBatches > 0
                  ? ` · ${data.edgeDpProtectedBatches} Edge-DP batches`
                  : ""}
                {" · "}
                <a
                  href="https://fairtradedata.org/#data-attacks"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: "#fcd34d", textDecoration: "none" }}
                >
                  Spec ↗
                </a>
                <br />
              </>
            ) : null}
            Users can force-revoke consent directly on Solana L1 at any time via the FTDP node (
            <code>{FTDP_NODE_URL}</code> — <code>POST /v1/consent/force-revoke/prepare</code> &amp;{" "}
            <code>/ingest</code>), and FTDP excludes revoked hashes automatically.
          </div>
        </div>
      ) : null}
    </div>
  );
}
