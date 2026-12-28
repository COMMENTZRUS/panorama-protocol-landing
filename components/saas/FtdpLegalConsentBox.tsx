"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ExternalLink, Globe, ShieldCheck } from "lucide-react";
import { resolveSaasApiUrl } from "@/lib/saasRoles";

const FTDP_NODE_URL = "https://ftdp-node-production.up.railway.app";
const MANIFEST_PATH = "/.well-known/ftdp-consent.json";

export type FtdpJurisdictionOption = "AUTO" | "GDPR" | "CCPA" | "TCPA" | "EU_AI_ACT" | "GLOBAL";

const JURISDICTION_OPTIONS: { value: FtdpJurisdictionOption; label: string }[] = [
  { value: "AUTO", label: "Auto-detect region" },
  { value: "GDPR", label: "EU / EEA (GDPR)" },
  { value: "CCPA", label: "California (CCPA)" },
  { value: "TCPA", label: "US SMS / Calls (TCPA)" },
  { value: "EU_AI_ACT", label: "EU AI Act" },
  { value: "GLOBAL", label: "Global Standard" },
];

export interface FtdpLegalTextActive {
  jurisdiction: string;
  version: string;
  language?: string;
  regionLabel?: string;
  statutoryReferences: string[];
  optInText: string;
  optOutText: string;
  optInTextHash?: string | null;
  optOutTextHash?: string | null;
}

interface LegalTextApiResponse {
  detected?: {
    jurisdiction?: string;
    country?: string | null;
    region?: string | null;
    source?: string;
  };
  active?: Partial<FtdpLegalTextActive>;
}

const OFFLINE_FALLBACK_WORDING: FtdpLegalTextActive = {
  jurisdiction: "GLOBAL",
  version: "2026-04-v1",
  language: "en",
  regionLabel: "Global Zero-PII Standard",
  statutoryReferences: ["GDPR Art. 6(1)(a)", "CCPA §1798.120", "TCPA 47 U.S.C. §227"],
  optInText:
    "By continuing, you consent to zero-PII verified measurement and optional FTDP compliance receipts. Panorama never publishes raw personal info on-chain, enforces Send-Gate quiet hours, and honors instant withdrawal or Solana L1 force-revocation with signed deletion acknowledgments.",
  optOutText:
    "You may withdraw consent at any time via Panorama or FTDP Solana L1 force-revoke; your salted hash is immediately suppressed across all sub-processors.",
  optInTextHash: null,
  optOutTextHash: null,
};

export interface FtdpLegalConsentBoxProps {
  apiUrl?: string;
  channel?: string;
  purposes?: string;
  title?: string;
  compact?: boolean;
  showSendGateNote?: boolean;
  onJurisdictionChange?: (jurisdiction: FtdpJurisdictionOption, resolvedRegion: string) => void;
}

function shortHash(raw: string | null | undefined): string {
  const s = String(raw || "").trim();
  if (!s) return "2026-04-v1";
  return s.length <= 18 ? s : `${s.slice(0, 10)}…${s.slice(-6)}`;
}

function normalizeActiveWording(raw: Partial<FtdpLegalTextActive> | undefined | null): FtdpLegalTextActive | null {
  if (!raw || typeof raw !== "object" || !raw.optInText) return null;
  return {
    jurisdiction: String(raw.jurisdiction || "GLOBAL"),
    version: String(raw.version || "2026-04-v1"),
    language: raw.language ? String(raw.language) : "en",
    regionLabel: raw.regionLabel ? String(raw.regionLabel) : String(raw.jurisdiction || "GLOBAL"),
    statutoryReferences: Array.isArray(raw.statutoryReferences)
      ? raw.statutoryReferences.map((s) => String(s)).filter(Boolean)
      : [],
    optInText: String(raw.optInText),
    optOutText: String(raw.optOutText || OFFLINE_FALLBACK_WORDING.optOutText),
    optInTextHash: raw.optInTextHash ? String(raw.optInTextHash) : null,
    optOutTextHash: raw.optOutTextHash ? String(raw.optOutTextHash) : null,
  };
}

export function FtdpLegalConsentBox({
  apiUrl,
  channel = "",
  purposes = "",
  title = "Regional Consent Notice (FTDP 2026-04-v1)",
  compact = false,
  showSendGateNote = false,
  onJurisdictionChange,
}: FtdpLegalConsentBoxProps) {
  const resolvedApi = useMemo(() => (apiUrl || resolveSaasApiUrl() || "").replace(/\/+$/, ""), [apiUrl]);
  const [selectedJurisdiction, setSelectedJurisdiction] = useState<FtdpJurisdictionOption>("AUTO");
  const [wording, setWording] = useState<FtdpLegalTextActive>(OFFLINE_FALLBACK_WORDING);
  const [detectedSource, setDetectedSource] = useState<string>("fallback");
  const [loading, setLoading] = useState<boolean>(true);
  const [showOptOutText, setShowOptOutText] = useState<boolean>(false);
  const onJurisdictionChangeRef = useRef(onJurisdictionChange);
  useEffect(() => {
    onJurisdictionChangeRef.current = onJurisdictionChange;
  }, [onJurisdictionChange]);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);

    const params = new URLSearchParams({ jurisdiction: selectedJurisdiction });
    if (channel) params.set("channel", channel);
    if (purposes) params.set("purposes", purposes);

    const primaryUrl = resolvedApi
      ? `${resolvedApi}/v1/x402/ftdp/legal-text?${params.toString()}`
      : `${FTDP_NODE_URL}/v1/compliance/legal-text?${params.toString()}`;
    const fallbackUrl = `${FTDP_NODE_URL}/v1/compliance/legal-text?${params.toString()}`;

    const fetchLegal = async (url: string): Promise<LegalTextApiResponse | null> => {
      const res = await fetch(url, {
        method: "GET",
        signal: controller.signal,
        headers: { Accept: "application/json" },
      });
      if (!res.ok) return null;
      const json = await res.json();
      return (json?.data ?? json) as LegalTextApiResponse;
    };

    setLoading(true);
    fetchLegal(primaryUrl)
      .catch(() => null)
      .then((res) => (res ? res : primaryUrl !== fallbackUrl ? fetchLegal(fallbackUrl).catch(() => null) : null))
      .then((payload) => {
        if (cancelled) return;
        const normalized = normalizeActiveWording(payload?.active);
        if (normalized) {
          setWording(normalized);
          setDetectedSource(
            payload?.detected?.country
              ? `${payload.detected.country}${payload.detected.region ? `-${payload.detected.region}` : ""}`
              : payload?.detected?.source || "live"
          );
          onJurisdictionChangeRef.current?.(selectedJurisdiction, normalized.jurisdiction);
        } else {
          setWording(OFFLINE_FALLBACK_WORDING);
          setDetectedSource("offline-default");
          onJurisdictionChangeRef.current?.(selectedJurisdiction, "GLOBAL");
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
  }, [resolvedApi, selectedJurisdiction, channel, purposes]);

  return (
    <div
      data-testid="ftdp-legal-consent-box"
      style={{
        borderRadius: compact ? 12 : 14,
        border: "1px solid rgba(167, 139, 250, 0.32)",
        background: "rgba(18, 9, 46, 0.84)",
        padding: compact ? "12px 14px" : "15px 17px",
        display: "grid",
        gap: compact ? 8 : 10,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
          <ShieldCheck className="w-4 h-4" style={{ color: "#34d399", flexShrink: 0 }} />
          <strong style={{ fontSize: compact ? 12.5 : 13.5, color: "#ffffff" }}>{title}</strong>
          <span
            style={{
              fontSize: 10.5,
              fontWeight: 700,
              padding: "2px 8px",
              borderRadius: 999,
              background: "rgba(16, 185, 129, 0.2)",
              color: "#6ee7b7",
              border: "1px solid rgba(52, 211, 153, 0.35)",
            }}
          >
            {loading ? "Detecting region…" : `${wording.jurisdiction} · ${wording.version}`}
          </span>
        </div>

        <label
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            fontSize: 11.5,
            color: "#c9bce9",
          }}
        >
          <Globe className="w-3.5 h-3.5" style={{ color: "#a78bfa" }} />
          <select
            aria-label="Consent legal jurisdiction"
            value={selectedJurisdiction}
            onChange={(e) => setSelectedJurisdiction(e.target.value as FtdpJurisdictionOption)}
            style={{
              background: "rgba(11, 5, 32, 0.92)",
              color: "#f4ecd8",
              border: "1px solid rgba(167, 139, 250, 0.35)",
              borderRadius: 7,
              padding: "3px 8px",
              fontSize: 11.5,
              cursor: "pointer",
            }}
          >
            {JURISDICTION_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <p style={{ margin: 0, fontSize: compact ? 12 : 12.5, lineHeight: 1.55, color: "#ded5f3" }}>
        {wording.optInText}
      </p>

      {showOptOutText ? (
        <p
          style={{
            margin: 0,
            fontSize: compact ? 11.5 : 12,
            lineHeight: 1.5,
            color: "#bfdbfe",
            background: "rgba(59, 130, 246, 0.1)",
            border: "1px solid rgba(96, 165, 250, 0.26)",
            borderRadius: 9,
            padding: "8px 10px",
          }}
        >
          <strong>Withdrawal / Revocation Wording ({wording.version}):</strong> {wording.optOutText}
        </p>
      ) : null}

      {showSendGateNote ? (
        <div
          style={{
            fontSize: 11.5,
            lineHeight: 1.45,
            color: "#a7f3d0",
            background: "rgba(16, 185, 129, 0.08)",
            border: "1px solid rgba(52, 211, 153, 0.22)",
            borderRadius: 8,
            padding: "7px 10px",
          }}
        >
          <strong>Post-SSL &amp; Send-Gate Protected:</strong> Outbound webhooks and brand/creator email or SMS sends
          propagate <code>X-FTDP-Consent-Proof</code> / <code>X-FTDP-Receipt</code> / <code>X-FTDP-Manifest</code> and
          check <code>POST /v1/x402/ftdp/compliance/check</code> to block revoked hashes and enforce TCPA quiet hours.
        </div>
      ) : null}

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          fontSize: 11,
          color: "#a89dc7",
          borderTop: "1px solid rgba(255,255,255,0.08)",
          paddingTop: 7,
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
          {wording.statutoryReferences.length > 0 ? (
            <span>
              <strong style={{ color: "#d8ccec" }}>Statutes:</strong> {wording.statutoryReferences.join(" · ")}
            </span>
          ) : null}
          {wording.optInTextHash ? (
            <span>
              Hash: <code style={{ color: "#c4b5fd" }}>{shortHash(wording.optInTextHash)}</code>
            </span>
          ) : null}
          {detectedSource !== "fallback" ? (
            <span>
              Edge tag: <code style={{ color: "#93c5fd" }}>{detectedSource}</code>
            </span>
          ) : null}
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
          <button
            type="button"
            onClick={() => setShowOptOutText((v) => !v)}
            style={{
              background: "transparent",
              border: "none",
              padding: 0,
              color: "#c4b5fd",
              fontSize: 11,
              fontWeight: 700,
              cursor: "pointer",
              textDecoration: "underline",
            }}
          >
            {showOptOutText ? "Hide revocation wording" : "View revocation wording"}
          </button>
          <a
            href={MANIFEST_PATH}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              color: "#6ee7b7",
              fontWeight: 700,
              textDecoration: "none",
              display: "inline-flex",
              alignItems: "center",
              gap: 3,
            }}
          >
            Verified Permission Manifest <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>
    </div>
  );
}
