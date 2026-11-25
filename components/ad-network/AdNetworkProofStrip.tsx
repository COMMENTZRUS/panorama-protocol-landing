"use client";

import React, { useState } from "react";
import { ShieldCheck, ShieldOff, Code2, ChevronDown, ChevronUp } from "lucide-react";
import { usePanoramaAd } from "./PanoramaAdContext";

type AdNetworkProofStripProps = {
  creativeSha256?: string;
  creativeLabel?: string;
  lastViewMetrics?: {
    visiblePercent: number;
    dwellMs: number;
    thresholdPercent: number;
  } | null;
};

const EXCLUDED_PII_FIELDS = [
  "IP address",
  "Third-party tracking cookies",
  "Wallet address or email",
  "Cross-site device fingerprint",
];

/** Two-column privacy receipt for verifier + RISC Zero–oriented pipeline. */
export function AdNetworkProofStrip({
  creativeSha256,
  creativeLabel,
  lastViewMetrics,
}: AdNetworkProofStripProps = {}) {
  const { lastReceipt, lastEmit, lastError, config, effectiveConfig, displayDecision, displayDecisionError } =
    usePanoramaAd();
  const [showRawJson, setShowRawJson] = useState(false);

  const rawProofPayload = {
    protocol: "panorama-poi-v1",
    guestTag: lastReceipt?.guestTag ?? "VIEWABILITY_V1",
    riscZeroMode: config.riscZeroMode,
    correlationId: config.correlationId,
    placementId: effectiveConfig.placementDisplay,
    campaignId: effectiveConfig.campaignId,
    decisionId: displayDecision?.decisionId ?? null,
    ...(creativeSha256 ? { creativeSha256 } : {}),
    ...(lastViewMetrics
      ? {
          viewabilityCheck: {
            visiblePercent: lastViewMetrics.visiblePercent,
            requiredPercent: lastViewMetrics.thresholdPercent,
            dwellMs: lastViewMetrics.dwellMs,
            passed: lastViewMetrics.visiblePercent >= lastViewMetrics.thresholdPercent,
          },
        }
      : {}),
    journalDigest: lastReceipt?.journalDigest ?? null,
    imageId: lastReceipt?.imageId ?? null,
    piiFieldsIncluded: 0,
  };

  return (
    <div className="w-full rounded-xl border border-[rgba(178,156,230,0.35)] bg-[rgba(12,5,40,0.88)] p-4 text-sm text-[#e6dbf5]">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-[#f2e8ff]">Live Proof of Impression Receipt</h3>
          <p className="text-xs text-[#c9b9ea]">
            What gets signed into the RISC Zero journal vs. what stays strictly private.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowRawJson((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-violet-400/35 bg-violet-500/15 px-2.5 py-1 text-xs font-medium text-violet-100 hover:bg-violet-500/25 transition cursor-pointer"
        >
          <Code2 size={13} aria-hidden />
          {showRawJson ? "Hide raw proof JSON" : "Inspect raw proof JSON"}
          {showRawJson ? <ChevronUp size={13} aria-hidden /> : <ChevronDown size={13} aria-hidden />}
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-5">
        {/* Left: Proven & signed fields */}
        <div className="md:col-span-3 rounded-lg border border-emerald-400/25 bg-emerald-950/15 p-3">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-emerald-300">
            <ShieldCheck size={14} aria-hidden />
            Proven &amp; signed in receipt
          </div>
          <dl className="grid gap-2 text-xs sm:grid-cols-2">
            <div>
              <dt className="text-violet-300/90">Correlation ID</dt>
              <dd className="font-mono text-[11px] text-violet-100/90 break-all">
                {config.correlationId || "initializing…"}
              </dd>
            </div>
            <div>
              <dt className="text-violet-300/90">Guest / Mode</dt>
              <dd className="font-mono text-[11px] text-violet-100/90">
                {lastReceipt?.guestTag ?? "VIEWABILITY_V1"} · {config.riscZeroMode.toUpperCase()}
              </dd>
            </div>
            {lastViewMetrics ? (
              <div className="sm:col-span-2">
                <dt className="text-violet-300/90">Viewability rule</dt>
                <dd className="font-mono text-[11px] text-emerald-200">
                  PASSED · {lastViewMetrics.visiblePercent}% visible (≥{lastViewMetrics.thresholdPercent}%) for{" "}
                  {lastViewMetrics.dwellMs} ms
                </dd>
              </div>
            ) : null}
            {creativeSha256 ? (
              <div className="sm:col-span-2">
                <dt className="text-violet-300/90">
                  Creative SHA-256 {creativeLabel ? `(${creativeLabel})` : ""}
                </dt>
                <dd className="break-all font-mono text-[11px] text-cyan-200">{creativeSha256}</dd>
              </div>
            ) : null}
            <div className="sm:col-span-2">
              <dt className="text-violet-300/90">Ad decision</dt>
              <dd className="font-mono text-[11px] text-violet-100/90">
                {displayDecision?.decisionId
                  ? `${displayDecision.decisionId.slice(0, 12)}… · campaign ${displayDecision.campaignId}`
                  : displayDecisionError
                    ? `local sandbox (${displayDecisionError})`
                    : `campaign ${effectiveConfig.campaignId}`}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-violet-300/90">Journal digest</dt>
              <dd className="break-all font-mono text-[11px] text-violet-100/90">
                {lastReceipt?.journalDigest ?? "Scroll ad into view to generate…"}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-violet-300/90">Ingest status</dt>
              <dd className="text-[11px] text-violet-100/90">
                {lastEmit ? (
                  <>
                    HTTP {lastEmit.status} · {lastEmit.ok ? "accepted by market-api" : "local preview / offline"}
                  </>
                ) : (
                  "Waiting for viewability threshold…"
                )}
              </dd>
            </div>
          </dl>
        </div>

        {/* Right: Explicitly excluded PII */}
        <div className="md:col-span-2 rounded-lg border border-violet-400/20 bg-black/30 p-3 flex flex-col justify-between">
          <div>
            <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-violet-200">
              <ShieldOff size={14} aria-hidden />
              Never collected (Zero PII)
            </div>
            <ul className="space-y-1.5 text-xs text-violet-200/90">
              {EXCLUDED_PII_FIELDS.map((field) => (
                <li key={field} className="flex items-center justify-between border-b border-white/5 pb-1 last:border-0">
                  <span>{field}</span>
                  <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-rose-200">
                    EXCLUDED
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-[#a89bc4]">
            Only hashed, policy-safe delivery facts reach <code>risc0-prover</code>, <code>verifier-api</code>, and
            Solana settlement.
          </p>
        </div>
      </div>

      {lastError ? (
        <p className="mt-3 rounded-md border border-amber-400/30 bg-amber-950/30 px-3 py-2 text-[11px] text-amber-200">
          <strong>API note:</strong> {lastError} — your local viewability check and simulated RISC Zero journal digest
          still succeeded above.
        </p>
      ) : null}

      {showRawJson ? (
        <pre className="mt-3 max-h-64 overflow-auto rounded-lg border border-white/15 bg-black/60 p-3 font-mono text-[11px] text-emerald-200">
          {JSON.stringify(rawProofPayload, null, 2)}
        </pre>
      ) : null}
    </div>
  );
}
