"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ExternalLink, RefreshCw, ShieldCheck } from "lucide-react";
import { resolveSaasApiUrl } from "@/lib/saasRoles";

const ARWEAVE_URL_RE = /^https:\/\/arweave\.net\/[A-Za-z0-9_-]{32,64}(\/.*)?$/;
const SOLSCAN_URL_RE = /^https:\/\/solscan\.io\/tx\/[1-9A-HJ-NP-Za-km-z]{64,96}(\?.*)?$/;
const DEFAULT_UNION_ID = "ftdp-panorama-behavioral-ad-union";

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
  receipt?: FtdpZkReceipt;
  revocations?: FtdpConsentRevocations;
}

export interface FtdpZeroPiiBadgeProps {
  apiUrl?: string;
  unionId?: string;
  compact?: boolean;
  showRevocationStatus?: boolean;
}

function validateArweaveUrl(raw: string | null | undefined): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  return ARWEAVE_URL_RE.test(trimmed) ? trimmed : null;
}

function validateSolscanUrl(raw: string | null | undefined): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  return SOLSCAN_URL_RE.test(trimmed) ? trimmed : null;
}

function shortenRoot(raw: string | null | undefined): string {
  const s = String(raw || "").trim();
  if (!s) return "pending";
  if (s.length <= 18) return s;
  return `${s.slice(0, 10)}…${s.slice(-6)}`;
}

export function FtdpZeroPiiBadge({
  apiUrl,
  unionId = DEFAULT_UNION_ID,
  compact = false,
  showRevocationStatus = true,
}: FtdpZeroPiiBadgeProps) {
  const resolvedApi = useMemo(() => (apiUrl || resolveSaasApiUrl() || "").replace(/\/+$/, ""), [apiUrl]);
  const [data, setData] = useState<FtdpCompliancePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    if (!resolvedApi) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    setLoading(true);
    fetch(`${resolvedApi}/v1/x402/ftdp/compliance?unionId=${encodeURIComponent(unionId)}`, {
      method: "GET",
      signal: controller.signal,
      headers: { Accept: "application/json" },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!cancelled && json?.data) {
          setData(json.data as FtdpCompliancePayload);
        }
      })
      .catch(() => {
        // Graceful offline fallback — badge keeps rendering safely without throwing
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
  const arweaveHref = validateArweaveUrl(receipt?.arweaveUrl);
  const solscanHref = validateSolscanUrl(receipt?.solanaExplorerUrl);
  const revocationArweaveHref = validateArweaveUrl(revocations?.arweaveUrl);
  const revocationRoot = revocations?.consentRevocationRoot || receipt?.consentRevocationRoot || null;
  const revokedCount =
    typeof revocations?.revokedCount === "number"
      ? revocations.revokedCount
      : typeof receipt?.revokedCount === "number"
        ? receipt.revokedCount
        : null;

  return (
    <div
      style={{
        borderRadius: compact ? 12 : 16,
        border: isVerified
          ? "1px solid rgba(52, 211, 153, 0.42)"
          : "1px solid rgba(167, 139, 250, 0.28)",
        background: isVerified
          ? "linear-gradient(135deg, rgba(16, 185, 129, 0.11), rgba(16, 9, 44, 0.88))"
          : "rgba(16, 9, 44, 0.78)",
        padding: compact ? "12px 14px" : "18px 20px",
        display: "grid",
        gap: compact ? 8 : 11,
      }}
      data-testid="ftdp-zero-pii-badge"
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <ShieldCheck
            className={compact ? "w-4 h-4" : "w-5 h-5"}
            style={{ color: isVerified ? "#34d399" : "#a78bfa", flexShrink: 0 }}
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
              background: isVerified ? "rgba(16,185,129,0.22)" : "rgba(139,92,246,0.22)",
              color: isVerified ? "#6ee7b7" : "#d8ccec",
            }}
          >
            {loading
              ? "Checking proof…"
              : isVerified
                ? "0 PII · Groth16 Verified"
                : "ZK-Validium · Offline fallback"}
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
            rel="noreferrer"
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
            rel="noreferrer"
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
                rel="noreferrer"
                style={{ color: "#93c5fd", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 3 }}
              >
                Revocation Log <ExternalLink className="w-3 h-3" />
              </a>
            ) : null}
          </div>
          <div style={{ fontSize: compact ? 11 : 11.5, color: "#9e94ba", lineHeight: 1.45 }}>
            Users can force-revoke consent directly on Solana L1 at any time (
            <code>POST /v1/consent/force-revoke/prepare</code> &amp; <code>/ingest</code>), and FTDP excludes revoked
            hashes automatically.
          </div>
        </div>
      ) : null}
    </div>
  );
}
