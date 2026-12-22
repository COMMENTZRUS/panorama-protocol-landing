"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, ExternalLink, ShieldCheck, Sparkles } from "lucide-react";
import { sanitizeNavHref } from "@/lib/security";
import { resolveSaasApiUrl } from "@/lib/saasRoles";

interface SponsorAdDecision {
  adId?: string;
  creativeId?: string;
  campaignId?: string;
  decisionId?: string;
  decisionToken?: string;
  placementId?: string;
  title?: string;
  headline?: string;
  summary?: string;
  description?: string;
  clickUrl?: string;
  disclosure?: string;
}

const FALLBACK_SPONSOR_AD: SponsorAdDecision = {
  adId: "pan_demo_agent_slot",
  creativeId: "pan_demo_agent_slot",
  headline: "Panorama Protocol — Open-Source Verifiable Ad Network",
  title: "Panorama Protocol — Open-Source Verifiable Ad Network",
  description: "RISC Zero Proof of Impression + automatic 96.5% Solana USDC splits for web publishers and AI apps.",
  summary: "RISC Zero Proof of Impression + automatic 96.5% Solana USDC splits for web publishers and AI apps.",
  clickUrl: "https://panoramaprotocol.com/docs#agents",
};

export function parseAgentSponsorDecision(json: unknown): SponsorAdDecision {
  const obj = json && typeof json === "object" ? (json as Record<string, unknown>) : null;
  const dataObj = obj?.data && typeof obj.data === "object" ? (obj.data as Record<string, unknown>) : null;
  const nestedAd = dataObj?.ad && typeof dataObj.ad === "object" ? (dataObj.ad as Record<string, unknown>) : null;
  const topAd = obj?.ad && typeof obj.ad === "object" ? (obj.ad as Record<string, unknown>) : null;

  const picked = (nestedAd ? { ...dataObj, ...nestedAd } : dataObj || topAd) as SponsorAdDecision | null;
  if (!picked) return FALLBACK_SPONSOR_AD;
  return {
    ...picked,
    creativeId: picked.creativeId || picked.adId,
    headline: picked.headline || picked.title,
    description: picked.description || picked.summary,
  };
}

interface CitationProofReceipt {
  id: string;
  guestTag: string;
  journalDigest?: string | null;
  status: string;
  piiFields: number;
}

function randomHexNonce(byteLength = 8): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function sha256BrowserHex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const hashBuf = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hashBuf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Drop-in Zero-PII Sponsored Recommendation Card for AI Chat, Search, and Assistant Apps.
 * Fetches a labeled native sponsor card from Panorama and commits an `AGENT_CITATION_V1`
 * SHA-256 proof receipt without ever sending user prompts or PII.
 */
export function PanoramaAgentSponsor({
  surface = "panorama-ai-demo",
  topic = "solana",
  variant = "card",
  apiBase = resolveSaasApiUrl(),
}: {
  surface?: string;
  topic?: string;
  variant?: "card" | "inline";
  apiBase?: string;
}) {
  const [ad, setAd] = useState<SponsorAdDecision | null>(null);
  const [receipt, setReceipt] = useState<CitationProofReceipt | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      setLoading(true);
      const base = apiBase.replace(/\/+$/, "");
      try {
        const res = await fetch(
          `${base}/v1/agent-ads/decision?surface=${encodeURIComponent(surface)}&topic=${encodeURIComponent(topic)}`
        );
        const json = res.ok ? await res.json() : null;
        const picked = parseAgentSponsorDecision(json);
        if (cancelled) return;
        setAd(picked);

        // Zero-PII browser-side SHA-256 commitment (never sends user prompt)
        const sessionNonce = `${Date.now().toString(16)}_${randomHexNonce(8)}`;
        const creativeId = String(picked.creativeId || picked.adId || "pan_demo_agent_slot");
        const campaignId = picked.campaignId ? String(picked.campaignId) : undefined;
        const decisionId = picked.decisionId ? String(picked.decisionId) : undefined;
        const decisionToken = picked.decisionToken ? String(picked.decisionToken) : undefined;
        const commitment = await sha256BrowserHex(`${surface}|${topic}|${creativeId}|${sessionNonce}`);

        if (decisionToken && campaignId) {
          void fetch(`${base}/v1/agent-ads/events`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              eventType: "impression",
              surface,
              creativeId,
              campaignId,
              decisionId,
              decisionToken,
            }),
          }).catch(() => {});
        }

        const proofResp = await fetch(`${base}/v1/agent-ads/citation-proof`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            adId: creativeId,
            creativeId,
            ...(campaignId ? { campaignId } : {}),
            ...(decisionId ? { decisionId } : {}),
            ...(decisionToken ? { decisionToken } : {}),
            surface,
            responseCommitment: commitment,
            sessionNonce,
            cited: true,
            piiFields: 0,
            renderDwellMs: 750,
            format: variant === "inline" ? "inline" : "card",
          }),
        });
        if (!cancelled && proofResp.ok) {
          const pJson = await proofResp.json();
          if (pJson?.data) setReceipt(pJson.data);
        }
      } catch {
        // non-fatal demo fallback
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void run();
    return () => {
      cancelled = true;
    };
  }, [apiBase, surface, topic, variant]);

  const handleSponsorClick = () => {
    if (!ad?.decisionToken || !ad?.campaignId) return;
    const base = apiBase.replace(/\/+$/, "");
    void fetch(`${base}/v1/agent-ads/events`, {
      method: "POST",
      keepalive: true,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        eventType: "click",
        surface,
        creativeId: ad.creativeId || ad.adId,
        campaignId: ad.campaignId,
        decisionId: ad.decisionId,
        decisionToken: ad.decisionToken,
      }),
    }).catch(() => {});
  };

  const safeHref = sanitizeNavHref(ad?.clickUrl || "https://panoramaprotocol.com/docs#agents") || "/docs#agents";
  const isExternal = /^https?:\/\//i.test(safeHref);
  const title = ad?.headline || ad?.title || "Panorama Verified Sponsor";
  const bodyCopy = ad?.description || ad?.summary || "";
  const isProofVerified = receipt?.status === "verified";
  const digestPrefix =
    typeof receipt?.journalDigest === "string" && receipt.journalDigest.trim()
      ? receipt.journalDigest.trim()
      : null;

  if (variant === "inline") {
    return (
      <div
        style={{
          display: "inline-flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: 8,
          padding: "8px 12px",
          borderRadius: 12,
          border: "1px solid rgba(52, 211, 153, 0.35)",
          background: "rgba(12, 8, 34, 0.9)",
          fontSize: 12.5,
          color: "#e9d5ff",
        }}
      >
        <span style={{ color: "#34d399", fontWeight: 800, display: "inline-flex", alignItems: "center", gap: 4 }}>
          <Sparkles className="w-3.5 h-3.5" /> Sponsored
        </span>
        <a
          href={safeHref}
          target={isExternal ? "_blank" : undefined}
          rel={isExternal ? "noopener noreferrer" : undefined}
          onClick={handleSponsorClick}
          style={{ color: "#ffffff", fontWeight: 700, textDecoration: "underline" }}
        >
          {title}
        </a>
        {receipt ? (
          <span
            style={{
              fontSize: 11,
              color: isProofVerified ? "#6ee7b7" : "#d8ccec",
              fontFamily: "monospace",
            }}
          >
            {isProofVerified ? "✓" : "·"} {receipt.guestTag}
            {digestPrefix ? ` · ${digestPrefix.slice(0, 10)}…` : ""}
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <div
      style={{
        border: "1px solid rgba(52, 211, 153, 0.38)",
        borderRadius: 16,
        background: "linear-gradient(145deg, rgba(20, 11, 56, 0.92), rgba(10, 5, 30, 0.96))",
        padding: "16px 18px",
        display: "grid",
        gap: 10,
      }}
    >
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            fontSize: 11,
            fontWeight: 800,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            color: "#34d399",
          }}
        >
          <Sparkles className="w-3.5 h-3.5" /> Sponsored Recommendation · Zero-PII
        </span>
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 5,
            fontSize: 11,
            fontWeight: 700,
            padding: "3px 9px",
            borderRadius: 999,
            background: isProofVerified ? "rgba(16, 185, 129, 0.16)" : "rgba(139, 114, 214, 0.16)",
            color: isProofVerified ? "#6ee7b7" : "#d8ccec",
            border: isProofVerified ? "1px solid rgba(52, 211, 153, 0.4)" : "1px solid rgba(139, 114, 214, 0.3)",
          }}
        >
          {isProofVerified ? <CheckCircle2 className="w-3 h-3" /> : <ShieldCheck className="w-3 h-3" />}
          {loading
            ? "Proving citation..."
            : receipt
              ? `${receipt.guestTag} · ${isProofVerified ? "VERIFIED" : String(receipt.status || "PENDING").toUpperCase()}`
              : "Zero-Cookie Slot"}
        </span>
      </div>

      <div style={{ display: "grid", gap: 4 }}>
        <a
          href={safeHref}
          target={isExternal ? "_blank" : undefined}
          rel={isExternal ? "noopener noreferrer" : undefined}
          onClick={handleSponsorClick}
          style={{
            color: "#ffffff",
            fontSize: 15.5,
            fontWeight: 800,
            textDecoration: "none",
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          {title}
          {isExternal ? <ExternalLink className="w-3.5 h-3.5" style={{ color: "#a78bfa" }} /> : null}
        </a>
        {bodyCopy ? (
          <p style={{ margin: 0, fontSize: 13, color: "#cfc3ec", lineHeight: 1.5 }}>{bodyCopy}</p>
        ) : null}
      </div>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 8,
          paddingTop: 8,
          borderTop: "1px solid rgba(255,255,255,0.08)",
          fontSize: 11.2,
          color: "#a594d4",
          fontFamily: "monospace",
        }}
      >
        <span>
          PII: 0 fields · Prompt shared: NO · Surface: {surface}
        </span>
        {receipt ? (
          <span style={{ color: isProofVerified ? "#6ee7b7" : "#d8ccec" }}>
            Receipt: {receipt.id}
            {digestPrefix ? ` (${digestPrefix.slice(0, 12)}…)` : ""}
          </span>
        ) : null}
      </div>
    </div>
  );
}
