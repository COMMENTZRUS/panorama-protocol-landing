"use client";

import React, { useMemo, useState } from "react";
import { Check, CheckCircle2, Copy, Mail, ShieldAlert } from "lucide-react";
import { getApiAuthSession } from "@/lib/apiClient";
import { getApiBaseUrl, isJwtExpired } from "@/lib/security";

const SAFE_ID_RE = /^[A-Za-z0-9._:-]{3,128}$/;

type SubmittedDispute = {
  referenceId: string;
  submittedViaApi: boolean;
  createdAt: string;
  packetJson: string;
  mailtoHref: string;
  apiMessage?: string;
};

export function DisputesClient() {
  const apiUrl = useMemo(() => getApiBaseUrl(), []);
  const [eventId, setEventId] = useState("");
  const [correlationId, setCorrelationId] = useState("");
  const [campaignId, setCampaignId] = useState("");
  const [role, setRole] = useState<"advertiser" | "publisher" | "creator" | "data_union" | "other">("advertiser");
  const [category, setCategory] = useState<
    "viewability_bot_traffic" | "settlement_split_mismatch" | "click_bounty_verification" | "audit_receipt_mismatch" | "other"
  >("viewability_bot_traffic");
  const [contact, setContact] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<SubmittedDispute | null>(null);
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitted(null);

    const cleanEventId = eventId.trim();
    const cleanCorrId = correlationId.trim();
    const cleanCampaignId = campaignId.trim();
    const cleanContact = contact
      .replace(/[|\u0000-\u001f\u007f]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 128);
    const cleanReason = reason.trim();

    if (!cleanEventId || !SAFE_ID_RE.test(cleanEventId)) {
      setError("Please enter a valid eventId (3–128 alphanumeric, '.', '_', ':', or '-' characters).");
      return;
    }
    if (!cleanCorrId || !SAFE_ID_RE.test(cleanCorrId)) {
      setError("Please enter a valid correlationId (3–128 alphanumeric, '.', '_', ':', or '-' characters).");
      return;
    }
    if (cleanCampaignId && !SAFE_ID_RE.test(cleanCampaignId)) {
      setError("Please enter a valid Campaign / Placement ID (3–128 alphanumeric, '.', '_', ':', or '-' characters).");
      return;
    }
    if (cleanReason.length < 12) {
      setError("Please describe the discrepancy in at least 12 characters so our verification team can audit it.");
      return;
    }

    setSubmitting(true);
    const createdAt = new Date().toISOString();
    const localRef = `DSP-${Date.now().toString(36).toUpperCase()}-${cleanEventId.slice(-6).toUpperCase()}`;

    const fullReason = [
      `[${category}]`,
      `role=${role}`,
      cleanCampaignId ? `campaignId=${cleanCampaignId}` : null,
      cleanContact ? `contact=${cleanContact}` : null,
      cleanReason,
    ]
      .filter(Boolean)
      .join(" | ")
      .slice(0, 1024);

    let submittedViaApi = false;
    let referenceId = localRef;
    let apiMessage: string | undefined;

    // If an authenticated API session token is present and unexpired, log directly to market-api POST /disputes.
    try {
      const sessionToken = getApiAuthSession().accessToken;
      const token = sessionToken && !isJwtExpired(sessionToken) ? sessionToken : "";
      if (token && apiUrl) {
        const res = await fetch(`${apiUrl.replace(/\/$/, "")}/disputes`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            eventId: cleanEventId,
            correlationId: cleanCorrId,
            reason: fullReason,
          }),
        });
        if (res.ok) {
          const json = (await res.json().catch(() => null)) as { data?: { id?: string } } | null;
          submittedViaApi = true;
          const apiDisputeId = typeof json?.data?.id === "string" ? json.data.id.trim() : "";
          if (apiDisputeId && SAFE_ID_RE.test(apiDisputeId)) {
            referenceId = apiDisputeId;
          }
        } else if (res.status === 401 || res.status === 403) {
          apiMessage =
            "Direct API filing requires operator/service credentials. Your structured dispute packet is ready below to email to Unstoppable Code LLC.";
        }
      }
    } catch {
      // Fall back smoothly to structured dispute packet + email submission
    }

    const packet = {
      schema: "panorama-dispute.v1",
      referenceId,
      createdAt,
      eventId: cleanEventId,
      correlationId: cleanCorrId,
      ...(cleanCampaignId ? { campaignId: cleanCampaignId } : {}),
      role,
      category,
      ...(cleanContact ? { replyContact: cleanContact } : {}),
      reason: cleanReason,
    };
    const packetJson = JSON.stringify(packet, null, 2);
    const subject = `Panorama Protocol Dispute [${referenceId}] — ${cleanEventId}`;
    const bodyText = `Panorama Protocol Pre-Settlement Dispute Packet\n\n${packetJson}\n`;
    const mailtoHref = `mailto:hello@unstoppablecode.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyText)}`;

    setSubmitted({
      referenceId,
      submittedViaApi,
      createdAt,
      packetJson,
      mailtoHref,
      apiMessage,
    });
    setSubmitting(false);
  };

  const handleCopy = async () => {
    if (!submitted) return;
    try {
      await navigator.clipboard.writeText(submitted.packetJson);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* ignore clipboard error */
    }
  };

  return (
    <section className="copy" aria-label="Submit a proof or settlement dispute">
      <div className="mb-4">
        <h3>Submit a Proof or Settlement Dispute</h3>
        <p className="text-sm text-[#d4cae8]">
          Generate a standardized <code>panorama-dispute.v1</code> ticket bound to your <code>eventId</code> and{" "}
          <code>correlationId</code>. Operator-authenticated sessions log directly to <code>POST /disputes</code>;
          advertisers, publishers, and creators can copy or email the generated ticket directly to our dispute desk.
        </p>
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} className="grid gap-4" data-ftdp-ignore="true">
        <div className="grid gap-4 md:grid-cols-2">
          <label className="block text-xs">
            <span className="mb-1.5 block font-semibold text-[#f3ebdd]">
              Event ID <span className="text-rose-300">*</span>
            </span>
            <input
              type="text"
              required
              value={eventId}
              onChange={(e) => setEventId(e.target.value)}
              placeholder="e.g. evt_display_9a7c21f"
              maxLength={128}
              className="w-full rounded-lg border border-violet-400/35 bg-[#120733] px-3 py-2 text-sm text-white placeholder:text-violet-300/45"
            />
          </label>

          <label className="block text-xs">
            <span className="mb-1.5 block font-semibold text-[#f3ebdd]">
              Correlation ID <span className="text-rose-300">*</span>
            </span>
            <input
              type="text"
              required
              value={correlationId}
              onChange={(e) => setCorrelationId(e.target.value)}
              placeholder="e.g. 550e8400-e29b-41d4-a716-446655440000"
              maxLength={128}
              className="w-full rounded-lg border border-violet-400/35 bg-[#120733] px-3 py-2 text-sm text-white placeholder:text-violet-300/45"
            />
          </label>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <label className="block text-xs">
            <span className="mb-1.5 block font-semibold text-[#f3ebdd]">Your Role</span>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as typeof role)}
              className="w-full rounded-lg border border-violet-400/35 bg-[#120733] px-3 py-2 text-sm text-white"
            >
              <option value="advertiser">Advertiser / Brand</option>
              <option value="publisher">Publisher / Website</option>
              <option value="creator">UGC Creator</option>
              <option value="data_union">Data Union Contributor</option>
              <option value="other">Other</option>
            </select>
          </label>

          <label className="block text-xs">
            <span className="mb-1.5 block font-semibold text-[#f3ebdd]">Dispute Category</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as typeof category)}
              className="w-full rounded-lg border border-violet-400/35 bg-[#120733] px-3 py-2 text-sm text-white"
            >
              <option value="viewability_bot_traffic">Viewability / Bot Traffic</option>
              <option value="settlement_split_mismatch">Settlement or Split Discrepancy</option>
              <option value="click_bounty_verification">Click Bounty Verification</option>
              <option value="audit_receipt_mismatch">Arweave / Solana Audit Receipt Mismatch</option>
              <option value="other">Other</option>
            </select>
          </label>

          <label className="block text-xs">
            <span className="mb-1.5 block font-semibold text-[#f3ebdd]">Campaign / Placement ID (optional)</span>
            <input
              type="text"
              value={campaignId}
              onChange={(e) => setCampaignId(e.target.value)}
              placeholder="e.g. cmp_... or plc_..."
              maxLength={128}
              className="w-full rounded-lg border border-violet-400/35 bg-[#120733] px-3 py-2 text-sm text-white placeholder:text-violet-300/45"
            />
          </label>
        </div>

        <label className="block text-xs">
          <span className="mb-1.5 block font-semibold text-[#f3ebdd]">
            Reply Email or Solana Wallet (optional, for resolution notice)
          </span>
          <input
            type="text"
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            placeholder="ops@yourcompany.com or Solana Base58 wallet"
            maxLength={128}
            className="w-full rounded-lg border border-violet-400/35 bg-[#120733] px-3 py-2 text-sm text-white placeholder:text-violet-300/45"
          />
        </label>

        <label className="block text-xs">
          <span className="mb-1.5 block font-semibold text-[#f3ebdd]">
            Discrepancy Details &amp; Evidence <span className="text-rose-300">*</span>
          </span>
          <textarea
            required
            rows={4}
            maxLength={1024}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Describe the expected vs. observed proof status, viewability/dwell metric, Arweave receipt TX, or Solana settlement discrepancy (do not include viewer PII)."
            className="w-full rounded-lg border border-violet-400/35 bg-[#120733] px-3 py-2 text-sm text-white placeholder:text-violet-300/45"
          />
        </label>

        {error ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-rose-400/45 bg-rose-950/35 px-3.5 py-2.5 text-xs text-rose-100"
          >
            <ShieldAlert size={15} className="mt-0.5 shrink-0 text-rose-300" aria-hidden />
            <span>{error}</span>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={submitting}
            className="v2-btn-primary"
            style={{ padding: "10px 18px", fontSize: 13.5 }}
          >
            {submitting ? "Generating Dispute Packet…" : "Log Dispute & Generate Packet"}
          </button>
          <span className="text-xs text-[#b8aed0]">
            Pre-settlement disputes are reviewed by Unstoppable Code LLC against RISC Zero receipts and Arweave anchors.
          </span>
        </div>
      </form>

      {submitted ? (
        <div
          className="mt-5 rounded-xl border border-emerald-400/40 bg-emerald-950/25 p-4 text-xs text-emerald-100 space-y-3"
          role="status"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-emerald-200">
              <CheckCircle2 size={17} aria-hidden />
              {submitted.submittedViaApi
                ? `Dispute logged on market-api (${submitted.referenceId})`
                : `Dispute packet ready (${submitted.referenceId})`}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-black/30 px-3 py-1.5 text-xs font-semibold text-emerald-100 hover:bg-emerald-500/20 cursor-pointer"
              >
                {copied ? <Check size={13} aria-hidden /> : <Copy size={13} aria-hidden />}
                {copied ? "Copied JSON" : "Copy Packet JSON"}
              </button>
              <a
                href={submitted.mailtoHref}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-400 px-3 py-1.5 text-xs font-bold text-[#041d15] no-underline hover:bg-emerald-300"
              >
                <Mail size={13} aria-hidden />
                Send to Dispute Desk
              </a>
            </div>
          </div>

          {submitted.apiMessage ? (
            <p className="text-amber-200/95 m-0">{submitted.apiMessage}</p>
          ) : !submitted.submittedViaApi ? (
            <p className="text-emerald-200/90 m-0">
              Click <strong>Send to Dispute Desk</strong> (or copy the JSON packet below and email{" "}
              <a href="mailto:hello@unstoppablecode.com" className="underline text-emerald-200">
                hello@unstoppablecode.com
              </a>
              ) to file your pre-settlement ticket.
            </p>
          ) : null}

          <pre className="overflow-x-auto rounded-lg border border-white/10 bg-[#08041c] p-3 font-mono text-[11.5px] leading-relaxed text-[#e9e2fb]">
            {submitted.packetJson}
          </pre>
        </div>
      ) : null}
    </section>
  );
}
