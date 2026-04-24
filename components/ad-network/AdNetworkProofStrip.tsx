"use client";

import React from "react";
import { usePanoramaAd } from "./PanoramaAdContext";

/** Compact status for verifier + RISC Zero–oriented pipeline. */
export function AdNetworkProofStrip() {
  const { lastReceipt, lastEmit, lastError, config, effectiveConfig, displayDecision, displayDecisionError } =
    usePanoramaAd();

  return (
    <div className="rounded-xl border border-[rgba(178,156,230,0.35)] bg-[rgba(12,5,40,0.88)] p-4 text-sm text-[#e6dbf5]">
      <h3 className="mb-2 text-base font-semibold text-[#f2e8ff]">Proof + RISC Zero lane</h3>
      <p className="mb-3 text-xs leading-relaxed text-[#c9b9ea]">
        Panorama keeps <strong>PII off the journal</strong>: only hashed, policy-safe fields bind into the guest
        program digest. Production path: <code>market-api</code> → proof-worker → <code>risc0-prover</code> (
        <code>RISC0_PROVER_CMD</code>) → verifier-api → settlement intents (see <code>/docs</code>).
      </p>
      <dl className="grid gap-2 text-xs sm:grid-cols-2">
        <div>
          <dt className="text-violet-300/90">Correlation</dt>
          <dd className="font-mono text-[11px] text-violet-100/90">{config.correlationId}</dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-violet-300/90">Ad decision (display)</dt>
          <dd className="font-mono text-[11px] text-violet-100/90">
            {displayDecision?.decisionId
              ? `${displayDecision.decisionId.slice(0, 10)}… · campaign ${displayDecision.campaignId} · line ${
                  displayDecision.lineItemId ?? "—"
                }`
              : displayDecisionError
                ? `unavailable (${displayDecisionError})`
                : "fallback config (no fill from /v1/display/ads)"}
          </dd>
        </div>
        <div>
          <dt className="text-violet-300/90">Campaign (effective)</dt>
          <dd className="font-mono text-[11px] text-violet-100/90">{effectiveConfig.campaignId}</dd>
        </div>
        <div>
          <dt className="text-violet-300/90">RISC Zero mode</dt>
          <dd className="uppercase tracking-wide text-violet-100/90">{config.riscZeroMode}</dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-violet-300/90">Guest tag</dt>
          <dd className="font-mono text-[11px] text-violet-100/90">{lastReceipt?.guestTag ?? "—"}</dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-violet-300/90">Journal digest (simulated binding)</dt>
          <dd className="break-all font-mono text-[11px] text-violet-100/90">{lastReceipt?.journalDigest ?? "—"}</dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-violet-300/90">Image ID</dt>
          <dd className="break-all font-mono text-[11px] text-violet-100/90">{lastReceipt?.imageId ?? "—"}</dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-violet-300/90">Last ingest</dt>
          <dd className="text-[11px] text-violet-100/90">
            {lastEmit ? (
              <>
                HTTP {lastEmit.status} · {lastEmit.ok ? "ok" : "error"}
                {lastEmit.bodyText && !lastEmit.ok ? ` — ${lastEmit.bodyText.slice(0, 160)}` : null}
              </>
            ) : (
              "—"
            )}
          </dd>
        </div>
        {lastError ? (
          <div className="sm:col-span-2 text-amber-200/95">
            <dt className="text-amber-300/90">Note</dt>
            <dd>{lastError}</dd>
          </div>
        ) : null}
      </dl>
      {lastReceipt?.note ? <p className="mt-3 text-[11px] leading-relaxed text-[#a89bc4]">{lastReceipt.note}</p> : null}
    </div>
  );
}
