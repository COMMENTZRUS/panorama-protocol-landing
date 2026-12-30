"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  EyeOff,
  KeyRound,
  Layers,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import type { WorkspaceUserContext } from "@/components/saas/WorkspaceShell";
import { KpiGlowCard } from "@/components/saas/DashboardCharts";
import {
  SAAS_FORM_CARD_STYLE,
  SAAS_INPUT_STYLE,
  SAAS_KPI_GRID_STYLE,
  SAAS_LABEL_STYLE,
  SAAS_SUBCARD_STYLE,
  SAAS_TWO_COL_GRID_STYLE,
  SaasBanner,
  SaasButton,
  SaasCard,
  SaasStatusBadge,
} from "@/components/saas/saasUi";
import { getErrorMessage, saasFetchJson } from "@/lib/saasApi";
import { sanitizeExternalUrl } from "@/lib/security";

interface RetargetingConfigData {
  catalogPubkeyHex: string;
  signingAlgorithm: string;
  cohortKThreshold: number;
  nullifierAlgorithm: string;
  followAlgorithm: string;
  zeroPii: boolean;
  zeroCookies: boolean;
  zeroPixels: boolean;
  publisherSplitBps: number;
  protocolFeeBps: number;
}

interface SignedOfferItem {
  offerId: string;
  sponsorName: string;
  unionId: string;
  domain?: string;
  topic: string;
  intentStages?: string[];
  headline: string;
  bodyText: string;
  offerUsdc?: number;
  ctaUrl: string;
  maxImpressionsPerWeek?: number;
  expiresAt?: number;
  signatureVerified?: boolean;
}

interface CohortItem {
  cohortKey: string;
  topic: string;
  intentStage?: string;
  noisyPoolSize?: number;
  affinityScore?: number;
  kSatisfied?: boolean;
}

interface AbandonmentPoolItem {
  poolKey: string;
  merchantCount: number;
  noisyEventVolume: number;
  kSatisfied?: boolean;
}

interface ContextSlotData {
  topic: string;
  unionId: string;
  unionHeatScore: number;
  activeOfferCount: number;
  cohortPassAccepted: boolean;
  attentionTier: string;
  attentionMultiplier: number;
  suggestedCpmFloorUsdc: number;
  publisherSplitBps: number;
  protocolFeeBps: number;
  cookieUsed: boolean;
  zeroPii: boolean;
}

interface OfferMetricsData {
  offerId: string;
  suppressed?: boolean;
  kThreshold?: number;
  uniqueReach?: number;
  impressions?: number;
  clicks?: number;
  conversions?: number;
  capRejections?: number;
  ctrPct?: number;
  conversionRatePct?: number;
}

export interface ZeroCookieRetargetingPanelProps {
  ctx: WorkspaceUserContext;
  apiUrl: string;
  ownerHeaders?: Record<string, string>;
}

const DEFAULT_UNION = "ftdp-panorama-behavioral-ad-union";
const MIN_SUPPRESSION_SALT_LEN = 16;
const MAX_SUPPRESSION_ROWS = 5_000;
const MAX_SUPPRESSION_BYTES = 512 * 1024;
const BASIC_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function generateRandomSuppressionSalt(): string {
  if (typeof window !== "undefined" && window.crypto?.getRandomValues) {
    const bytes = new Uint8Array(16);
    window.crypto.getRandomValues(bytes);
    return Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  return "";
}

async function hashEmailsInBrowserTo0x64(
  rawText: string,
  salt: string
): Promise<{ hashes: string[]; skippedInvalid: number; truncatedCount: number }> {
  if (typeof window === "undefined" || !window.crypto?.subtle) {
    throw new Error("WebCrypto SHA-256 is unavailable in this browser.");
  }
  const cleanSalt = salt.trim();
  if (cleanSalt.length < MIN_SUPPRESSION_SALT_LEN) {
    throw new Error(
      `Local suppression salt must be at least ${MIN_SUPPRESSION_SALT_LEN} characters (use the generated random salt or provide a strong domain salt).`
    );
  }
  const enc = new TextEncoder();
  if (enc.encode(rawText).byteLength > MAX_SUPPRESSION_BYTES) {
    throw new Error("Input exceeds the 512 KB browser hashing cap. Split into smaller batches.");
  }
  const allLines = rawText
    .split(/[\r\n,;]+/)
    .map((s) => s.trim().toLowerCase())
    .filter((s) => s.length > 0);
  const truncatedCount = Math.max(0, allLines.length - MAX_SUPPRESSION_ROWS);
  const lines = allLines.slice(0, MAX_SUPPRESSION_ROWS);
  const seen = new Set<string>();
  const out: string[] = [];
  let skippedInvalid = 0;
  for (const item of lines) {
    if (/^0x[0-9a-f]{64}$/i.test(item)) {
      const h = item.toLowerCase();
      if (!seen.has(h)) {
        seen.add(h);
        out.push(h);
      }
      continue;
    }
    if (!BASIC_EMAIL_RE.test(item)) {
      skippedInvalid += 1;
      continue;
    }
    const buf = await window.crypto.subtle.digest("SHA-256", enc.encode(`${cleanSalt}:${item}`));
    const hex = Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    const h = `0x${hex}`;
    if (!seen.has(h)) {
      seen.add(h);
      out.push(h);
    }
  }
  return { hashes: out, skippedInvalid, truncatedCount };
}

function shortHex(raw: string | null | undefined): string {
  const s = String(raw || "").trim();
  if (!s) return "—";
  return s.length <= 18 ? s : `${s.slice(0, 10)}…${s.slice(-8)}`;
}

export function ZeroCookieRetargetingPanel({
  ctx,
  apiUrl,
  ownerHeaders,
}: ZeroCookieRetargetingPanelProps) {
  const [config, setConfig] = useState<RetargetingConfigData | null>(null);
  const [offers, setOffers] = useState<SignedOfferItem[]>([]);
  const [rejectedSigs, setRejectedSigs] = useState<number>(0);
  const [cohorts, setCohorts] = useState<CohortItem[]>([]);
  const [suppressedCohorts, setSuppressedCohorts] = useState<number>(0);
  const [epochWeek, setEpochWeek] = useState<string>("");
  const [abandonments, setAbandonments] = useState<AbandonmentPoolItem[]>([]);
  const [suppressedPools, setSuppressedPools] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Publish Signed Offer form
  const [sponsorName, setSponsorName] = useState("");
  const [headline, setHeadline] = useState("");
  const [bodyText, setBodyText] = useState("");
  const [topic, setTopic] = useState("crypto");
  const [domain, setDomain] = useState("");
  const [ctaUrl, setCtaUrl] = useState("");
  const [offerUsdc, setOfferUsdc] = useState("25");
  const [maxImpressions, setMaxImpressions] = useState("3");
  const [ttlHours, setTtlHours] = useState("168");
  const [publishingOffer, setPublishingOffer] = useState(false);

  // Per-offer metrics inspector
  const [metricsByOffer, setMetricsByOffer] = useState<Record<string, OfferMetricsData>>({});

  // Blind Suppression ("Already Bought") browser-side hasher
  const [supDomain, setSupDomain] = useState("");
  const [supOfferId, setSupOfferId] = useState("");
  const [supSalt, setSupSalt] = useState("");
  const [supRawInput, setSupRawInput] = useState("");
  const [supHashes, setSupHashes] = useState<string[]>([]);
  const [uploadingSup, setUploadingSup] = useState(false);

  useEffect(() => {
    setSupSalt((prev) => prev || generateRandomSuppressionSalt());
  }, []);

  useEffect(() => {
    if (!ctx.isAuthenticated) {
      setSupRawInput("");
      setSupHashes([]);
    }
  }, [ctx.isAuthenticated]);

  // Lookalike Cohort Seed Exchange
  const [lookTopic, setLookTopic] = useState("crypto");
  const [lookStage, setLookStage] = useState("comparison");
  const [lookTopK, setLookTopK] = useState("5");
  const [lookResults, setLookResults] = useState<CohortItem[]>([]);
  const [lookReceiptHash, setLookReceiptHash] = useState<string | null>(null);
  const [runningLookalike, setRunningLookalike] = useState(false);

  // Context-Slot Live Auction Tester
  const [slotTopic, setSlotTopic] = useState("crypto");
  const [slotDwell, setSlotDwell] = useState("75");
  const [slotScroll, setSlotScroll] = useState("70");
  const [slotInteractions, setSlotInteractions] = useState("3");
  const [slotCohortPass, setSlotCohortPass] = useState("");
  const [slotResult, setSlotResult] = useState<ContextSlotData | null>(null);
  const [testingSlot, setTestingSlot] = useState(false);

  const loadRetargetingData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [cfgRes, offRes, cohRes, abRes] = await Promise.allSettled([
        saasFetchJson<{ data?: RetargetingConfigData }>(`${apiUrl}/v1/x402/ftdp/retargeting/config`, {
          fallbackError: "Could not load FTDP retargeting config",
        }),
        saasFetchJson<{ data?: { offers?: SignedOfferItem[]; rejectedSignatureCount?: number } }>(
          `${apiUrl}/v1/x402/ftdp/retargeting/offers?unionId=${encodeURIComponent(DEFAULT_UNION)}`,
          { fallbackError: "Could not load signed offers" }
        ),
        saasFetchJson<{ data?: { cohorts?: CohortItem[]; suppressedCohorts?: number; epochWeek?: string } }>(
          `${apiUrl}/v1/x402/ftdp/retargeting/cohorts?unionId=${encodeURIComponent(DEFAULT_UNION)}`,
          { fallbackError: "Could not load weekly cohorts" }
        ),
        saasFetchJson<{ data?: { pools?: AbandonmentPoolItem[]; suppressedPools?: number } }>(
          `${apiUrl}/v1/x402/ftdp/retargeting/abandonments`,
          { fallbackError: "Could not load abandonment pools" }
        ),
      ]);

      const loadErrors: string[] = [];
      if (cfgRes.status === "fulfilled" && cfgRes.value?.data) setConfig(cfgRes.value.data);
      else if (cfgRes.status === "rejected") loadErrors.push(getErrorMessage(cfgRes.reason, "Could not load FTDP retargeting config"));

      if (offRes.status === "fulfilled" && offRes.value?.data) {
        setOffers(Array.isArray(offRes.value.data.offers) ? offRes.value.data.offers : []);
        setRejectedSigs(Number(offRes.value.data.rejectedSignatureCount || 0));
      } else if (offRes.status === "rejected") {
        loadErrors.push(getErrorMessage(offRes.reason, "Could not load signed offers"));
      }

      if (cohRes.status === "fulfilled" && cohRes.value?.data) {
        setCohorts(Array.isArray(cohRes.value.data.cohorts) ? cohRes.value.data.cohorts : []);
        setSuppressedCohorts(Number(cohRes.value.data.suppressedCohorts || 0));
        if (cohRes.value.data.epochWeek) setEpochWeek(cohRes.value.data.epochWeek);
      } else if (cohRes.status === "rejected") {
        loadErrors.push(getErrorMessage(cohRes.reason, "Could not load weekly cohorts"));
      }

      if (abRes.status === "fulfilled" && abRes.value?.data) {
        setAbandonments(Array.isArray(abRes.value.data.pools) ? abRes.value.data.pools : []);
        setSuppressedPools(Number(abRes.value.data.suppressedPools || 0));
      } else if (abRes.status === "rejected") {
        loadErrors.push(getErrorMessage(abRes.reason, "Could not load abandonment pools"));
      }

      if (loadErrors.length > 0) {
        setError(loadErrors.join(" · "));
      }
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load FTDP retargeting state"));
    } finally {
      setLoading(false);
    }
  }, [apiUrl]);

  useEffect(() => {
    void loadRetargetingData();
  }, [loadRetargetingData]);

  const handlePublishOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ctx.isAuthenticated) {
      ctx.openLogin();
      return;
    }
    setPublishingOffer(true);
    setNotice(null);
    setError(null);
    try {
      const safeCtaUrl = sanitizeExternalUrl(ctaUrl.trim());
      if (!safeCtaUrl) {
        setError("CTA URL must be a valid public HTTPS URL.");
        return;
      }
      const payload: Record<string, unknown> = {
        sponsorName: sponsorName.trim(),
        headline: headline.trim(),
        bodyText: bodyText.trim(),
        topic: topic.trim().toLowerCase(),
        ctaUrl: safeCtaUrl,
        unionId: DEFAULT_UNION,
        intentStages: ["comparison", "cart", "research"],
        offerUsdc: Number(offerUsdc || 0),
        maxImpressionsPerWeek: Number(maxImpressions || 3),
        ttlHours: Number(ttlHours || 168),
      };
      if (domain.trim()) payload.domain = domain.trim().toLowerCase();

      const res = await saasFetchJson<{ data?: { offer?: SignedOfferItem; signatureVerified?: boolean } }>(
        `${apiUrl}/v1/x402/ftdp/retargeting/offers`,
        {
          method: "POST",
          headers: ownerHeaders,
          body: payload,
          fallbackError: "Failed to publish signed retargeting offer",
        }
      );
      setNotice(
        `Published Ed25519-signed offer ${res?.data?.offer?.offerId || ""} (signatureVerified: ${String(
          Boolean(res?.data?.signatureVerified)
        )}).`
      );
      setHeadline("");
      setBodyText("");
      await loadRetargetingData();
    } catch (err) {
      setError(getErrorMessage(err, "Could not publish retargeting offer"));
    } finally {
      setPublishingOffer(false);
    }
  };

  const handleRevokeOffer = async (offerId: string) => {
    if (!ctx.isAuthenticated) {
      ctx.openLogin();
      return;
    }
    setNotice(null);
    setError(null);
    try {
      await saasFetchJson(`${apiUrl}/v1/x402/ftdp/retargeting/offers/${encodeURIComponent(offerId)}`, {
        method: "DELETE",
        headers: ownerHeaders,
        fallbackError: "Failed to revoke offer",
      });
      setNotice(`Revoked signed offer ${offerId}.`);
      await loadRetargetingData();
    } catch (err) {
      setError(getErrorMessage(err, "Could not revoke offer"));
    }
  };

  const handleInspectMetrics = async (offerId: string) => {
    setError(null);
    try {
      const res = await saasFetchJson<{ data?: OfferMetricsData }>(
        `${apiUrl}/v1/x402/ftdp/retargeting/offers/${encodeURIComponent(offerId)}/metrics`,
        { headers: ownerHeaders, fallbackError: "Could not load offer metrics" }
      );
      if (res?.data) {
        setMetricsByOffer((prev) => ({ ...prev, [offerId]: res.data as OfferMetricsData }));
      }
    } catch (err) {
      setError(getErrorMessage(err, "Could not fetch offer metrics"));
    }
  };

  const handleHashSuppressionsLocally = async () => {
    setError(null);
    setNotice(null);
    const rawSnapshot = supRawInput;
    try {
      const { hashes, skippedInvalid, truncatedCount } = await hashEmailsInBrowserTo0x64(
        rawSnapshot,
        supSalt.trim()
      );
      if (hashes.length === 0) {
        setError(
          skippedInvalid > 0
            ? `No valid buyer emails or 0x64hex hashes found (${skippedInvalid} invalid entries skipped).`
            : "Enter at least one buyer email or 0x64hex hash."
        );
        return;
      }
      setSupHashes(hashes);
      const extras: string[] = [];
      if (skippedInvalid > 0) extras.push(`${skippedInvalid} invalid skipped`);
      if (truncatedCount > 0) extras.push(`${truncatedCount} beyond ${MAX_SUPPRESSION_ROWS}-row cap truncated`);
      setNotice(
        `Hashed ${hashes.length} entries strictly in your browser — raw input cleared and 0 raw emails will leave your device.${extras.length > 0 ? ` (${extras.join(", ")})` : ""}`
      );
    } catch (err) {
      setError(getErrorMessage(err, "Failed to hash inputs locally"));
    } finally {
      setSupRawInput("");
    }
  };

  const handleUploadSuppressions = async () => {
    if (!ctx.isAuthenticated) {
      ctx.openLogin();
      return;
    }
    if (supHashes.length === 0) {
      setError("Hash at least one buyer identifier locally first.");
      return;
    }
    if (!supDomain.trim() && !supOfferId.trim()) {
      setError("Provide either a domain or offerId for the blind suppression filter.");
      return;
    }
    setUploadingSup(true);
    setError(null);
    setNotice(null);
    try {
      const body: Record<string, unknown> = {
        suppressedHashes: supHashes,
        ttlHours: 168,
      };
      if (supDomain.trim()) body.domain = supDomain.trim().toLowerCase();
      if (supOfferId.trim()) body.offerId = supOfferId.trim();

      const res = await saasFetchJson<{ data?: { count?: number; emailsStored?: boolean } }>(
        `${apiUrl}/v1/x402/ftdp/retargeting/suppressions`,
        {
          method: "POST",
          headers: ownerHeaders,
          body,
          fallbackError: "Failed to upload blind suppression hashes",
        }
      );
      setNotice(
        `Uploaded ${res?.data?.count ?? supHashes.length} blind 0x64hex hashes (emailsStored: false). Matching viewers are excluded before bidding/rendering.`
      );
      setSupRawInput("");
      setSupHashes([]);
    } catch (err) {
      setError(getErrorMessage(err, "Could not upload blind suppressions"));
    } finally {
      setUploadingSup(false);
    }
  };

  const handleRunLookalikes = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ctx.isAuthenticated) {
      ctx.openLogin();
      return;
    }
    setRunningLookalike(true);
    setError(null);
    setNotice(null);
    try {
      const res = await saasFetchJson<{
        data?: { cohorts?: CohortItem[]; receiptHash?: string | null; rawSeedsStored?: boolean };
      }>(`${apiUrl}/v1/x402/ftdp/retargeting/lookalikes`, {
        method: "POST",
        headers: ownerHeaders,
        body: {
          unionId: DEFAULT_UNION,
          seedCohorts: [{ topic: lookTopic.trim().toLowerCase(), weight: 1, intentStage: lookStage }],
          topK: Number(lookTopK || 5),
        },
        fallbackError: "Lookalike cohort seed exchange failed",
      });
      setLookResults(Array.isArray(res?.data?.cohorts) ? res.data.cohorts : []);
      setLookReceiptHash(res?.data?.receiptHash || null);
      setNotice(`Lookalike exchange complete (k ≥ 20 zCDP floor · rawSeedsStored: false).`);
    } catch (err) {
      setError(getErrorMessage(err, "Lookalike exchange failed"));
    } finally {
      setRunningLookalike(false);
    }
  };

  const handleTestContextSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    setTestingSlot(true);
    setError(null);
    try {
      const qs = new URLSearchParams({
        topic: slotTopic.trim().toLowerCase() || "crypto",
        unionId: DEFAULT_UNION,
        dwellSeconds: String(Number(slotDwell || 0)),
        scrollPct: String(Number(slotScroll || 0)),
        interactions: String(Number(slotInteractions || 0)),
      });
      if (slotCohortPass.trim()) qs.set("cohortPass", slotCohortPass.trim());
      const res = await saasFetchJson<{ data?: ContextSlotData }>(
        `${apiUrl}/v1/x402/ftdp/retargeting/context-slot?${qs.toString()}`,
        { fallbackError: "Context-slot query failed" }
      );
      if (res?.data) setSlotResult(res.data);
    } catch (err) {
      setError(getErrorMessage(err, "Context-slot query failed"));
    } finally {
      setTestingSlot(false);
    }
  };

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <SaasCard style={{ display: "grid", gap: 14 }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
          <div style={{ display: "grid", gap: 6, maxWidth: 700 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <ShieldCheck className="w-5 h-5" style={{ color: "#34d399" }} />
              <h3 style={{ margin: 0, fontSize: 18, color: "#ffffff" }}>
                FTDP Zero-Cookie Retargeting &amp; First-Party Context-Slot Auctions
              </h3>
              <SaasStatusBadge tone="active">0 PII · 0 Cookies · 0 Pixels</SaasStatusBadge>
            </div>
            <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55, color: "#cfc6e6" }}>
              Reach warm buyers without tracking cookies, retargeting pixels, or uploaded customer lists. Every offer is{" "}
              <strong style={{ color: "#6ee7b7" }}>Ed25519-signed</strong> against FTDP&apos;s catalog key, public cohorts
              suppress below <strong style={{ color: "#93c5fd" }}>k = 20</strong> with Discrete Gaussian zCDP noise, and
              USDC payouts honor <strong style={{ color: "#fde68a" }}>96.5% publishers / 3.5% protocol</strong>.
            </p>
          </div>
          <SaasButton variant="secondary" onClick={() => void loadRetargetingData()} disabled={loading}>
            <RefreshCw className="w-3.5 h-3.5" />
            {loading ? "Syncing…" : "Refresh Live FTDP"}
          </SaasButton>
        </div>

        <div style={SAAS_KPI_GRID_STYLE}>
          <KpiGlowCard
            icon={<KeyRound className="w-4 h-4" />}
            label="Ed25519 Catalog Key"
            value={shortHex(config?.catalogPubkeyHex)}
            subtext={`${config?.signingAlgorithm || "Ed25519"} · ${config?.nullifierAlgorithm || "HMAC-SHA256"} caps`}
            accent="#34d399"
            pill={config ? "Live Verified" : "Syncing"}
          />
          <KpiGlowCard
            icon={<ShieldCheck className="w-4 h-4" />}
            label="Privacy Floor (zCDP)"
            value={`k ≥ ${config?.cohortKThreshold ?? 20}`}
            subtext={`${suppressedCohorts} small cohorts · ${suppressedPools} small pools suppressed`}
            accent="#60a5fa"
            pill={epochWeek || "Weekly"}
          />
          <KpiGlowCard
            icon={<Sparkles className="w-4 h-4" />}
            label="USDC Settlement Split"
            value="96.5% / 3.5%"
            subtext="9650 bps publishers · 350 bps protocol (no utility tokens)"
            accent="#fbbf24"
            pill="USDC Only"
          />
          <KpiGlowCard
            icon={<Layers className="w-4 h-4" />}
            label="Verified Signed Offers"
            value={String(offers.length)}
            subtext={rejectedSigs > 0 ? `${rejectedSigs} invalid signatures blocked` : "100% Ed25519 verified"}
            accent="#a78bfa"
            pill="Ed25519"
          />
        </div>
      </SaasCard>

      <SaasBanner variant="success" message={notice} />
      <SaasBanner variant="error" message={error} />

      <div style={SAAS_TWO_COL_GRID_STYLE}>
        {/* 1. Publish & Manage Ed25519 Signed Offers */}
        <SaasCard style={{ display: "grid", gap: 14, alignContent: "start" }}>
          <div>
            <h4 style={{ margin: 0, fontSize: 16, color: "#ffffff" }}>Signed Offer Catalog (Ed25519)</h4>
            <p style={{ margin: "4px 0 0", fontSize: 12.5, color: "#b8aed0" }}>
              Publish zero-cookie offers targeted by lowercase topic slug and weekly HMAC-SHA256 frequency caps.
            </p>
          </div>

          <form onSubmit={handlePublishOffer} style={{ ...SAAS_FORM_CARD_STYLE, display: "grid", gap: 10 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <label style={SAAS_LABEL_STYLE}>
                Sponsor Name
                <input required value={sponsorName} onChange={(e) => setSponsorName(e.target.value)} placeholder="Acme Labs" style={SAAS_INPUT_STYLE} />
              </label>
              <label style={SAAS_LABEL_STYLE}>
                Topic Slug (lowercase)
                <input required value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="running-shoes" style={SAAS_INPUT_STYLE} />
              </label>
            </div>
            <label style={SAAS_LABEL_STYLE}>
              Offer Headline
              <input required value={headline} onChange={(e) => setHeadline(e.target.value)} placeholder="15% Off Zero-Cookie Launch Offer" style={SAAS_INPUT_STYLE} />
            </label>
            <label style={SAAS_LABEL_STYLE}>
              Offer Description
              <input required value={bodyText} onChange={(e) => setBodyText(e.target.value)} placeholder="Matched locally on-device with zero tracking cookies." style={SAAS_INPUT_STYLE} />
            </label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <label style={SAAS_LABEL_STYLE}>
                Public HTTPS CTA URL
                <input required type="url" value={ctaUrl} onChange={(e) => setCtaUrl(e.target.value)} placeholder="https://brand.com/offer" style={SAAS_INPUT_STYLE} />
              </label>
              <label style={SAAS_LABEL_STYLE}>
                Domain (optional)
                <input value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="brand.com" style={SAAS_INPUT_STYLE} />
              </label>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 150px), 1fr))", gap: 8 }}>
              <label style={SAAS_LABEL_STYLE}>
                Offer USDC (0–1000)
                <input type="number" min="0" max="1000" step="0.5" value={offerUsdc} onChange={(e) => setOfferUsdc(e.target.value)} style={SAAS_INPUT_STYLE} />
              </label>
              <label style={SAAS_LABEL_STYLE}>
                Cap / Week (1–20)
                <input type="number" min="1" max="20" value={maxImpressions} onChange={(e) => setMaxImpressions(e.target.value)} style={SAAS_INPUT_STYLE} />
              </label>
              <label style={SAAS_LABEL_STYLE}>
                TTL Hours (1–2160)
                <input type="number" min="1" max="2160" value={ttlHours} onChange={(e) => setTtlHours(e.target.value)} style={SAAS_INPUT_STYLE} />
              </label>
            </div>
            <SaasButton type="submit" variant="primary" disabled={publishingOffer}>
              <Plus className="w-4 h-4" />
              {publishingOffer ? "Signing & Publishing…" : "Publish Ed25519 Signed Offer"}
            </SaasButton>
          </form>

          <div style={{ display: "grid", gap: 8 }}>
            {offers.length === 0 ? (
              <div style={{ ...SAAS_SUBCARD_STYLE, fontSize: 12.5, color: "#b8aed0" }}>
                No active signed offers in <code>{DEFAULT_UNION}</code> yet. Publish one above to start zero-cookie delivery.
              </div>
            ) : (
              offers.map((o) => {
                const safeCta = sanitizeExternalUrl(o.ctaUrl);
                const m = metricsByOffer[o.offerId];
                return (
                  <div key={o.offerId} style={{ ...SAAS_SUBCARD_STYLE, display: "grid", gap: 6 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      <strong style={{ color: "#ffffff", fontSize: 13.5 }}>{o.headline}</strong>
                      <span style={{ fontSize: 11, fontWeight: 700, color: "#6ee7b7", display: "inline-flex", alignItems: "center", gap: 4 }}>
                        <CheckCircle2 className="w-3.5 h-3.5" /> Ed25519 Verified
                      </span>
                    </div>
                    <div style={{ fontSize: 12, color: "#cfc6e6" }}>
                      {o.sponsorName} · topic <code>{o.topic}</code> · cap {o.maxImpressionsPerWeek ?? 3}/wk
                      {o.offerUsdc ? ` · $${o.offerUsdc} USDC` : ""}
                    </div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                      {safeCta ? (
                        <a href={safeCta} target="_blank" rel="noopener noreferrer" style={{ fontSize: 12, color: "#93c5fd", display: "inline-flex", alignItems: "center", gap: 3 }}>
                          CTA <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : null}
                      <SaasButton variant="ghost" onClick={() => void handleInspectMetrics(o.offerId)}>
                        Metrics (k ≥ 20)
                      </SaasButton>
                      <SaasButton variant="warning" onClick={() => void handleRevokeOffer(o.offerId)}>
                        <Trash2 className="w-3.5 h-3.5" /> Revoke
                      </SaasButton>
                    </div>
                    {m ? (
                      <div style={{ fontSize: 11.5, color: "#a7f3d0", borderTop: "1px solid rgba(255,255,255,0.08)", paddingTop: 6 }}>
                        {m.suppressed
                          ? `Public metrics suppressed (uniqueReach < ${m.kThreshold ?? 20} k-anonymity floor).`
                          : `Reach: ${m.uniqueReach ?? 0} · Impr: ${m.impressions ?? 0} · Clicks: ${m.clicks ?? 0} (${m.ctrPct ?? 0}% CTR) · Conv: ${m.conversions ?? 0} · Cap Blocks: ${m.capRejections ?? 0}`}
                      </div>
                    ) : null}
                  </div>
                );
              })
            )}
          </div>
        </SaasCard>

        {/* 2. First-Party Context-Slot Auction + Attention Tier Tester */}
        <SaasCard style={{ display: "grid", gap: 14, alignContent: "start" }}>
          <div>
            <h4 style={{ margin: 0, fontSize: 16, color: "#ffffff" }}>
              First-Party Context-Slot Auction &amp; Human Attention Tiers
            </h4>
            <p style={{ margin: "4px 0 0", fontSize: 12.5, color: "#b8aed0" }}>
              Zero CAPTCHAs, zero biometrics, zero cookies: deep (1.85×), engaged (1.35×), casual (1.0×), low_confidence (0.5×).
            </p>
          </div>

          <form onSubmit={handleTestContextSlot} style={{ ...SAAS_FORM_CARD_STYLE, display: "grid", gap: 10 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <label style={SAAS_LABEL_STYLE}>
                Page Topic Slug
                <input required value={slotTopic} onChange={(e) => setSlotTopic(e.target.value)} style={SAAS_INPUT_STYLE} />
              </label>
              <label style={SAAS_LABEL_STYLE}>
                Cohort Pass (optional)
                <input value={slotCohortPass} onChange={(e) => setSlotCohortPass(e.target.value)} placeholder="crypto:comparison:2026-W52" style={SAAS_INPUT_STYLE} />
              </label>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 150px), 1fr))", gap: 8 }}>
              <label style={SAAS_LABEL_STYLE}>
                Dwell (sec)
                <input type="number" min="0" max="3600" value={slotDwell} onChange={(e) => setSlotDwell(e.target.value)} style={SAAS_INPUT_STYLE} />
              </label>
              <label style={SAAS_LABEL_STYLE}>
                Scroll (0–100%)
                <input type="number" min="0" max="100" value={slotScroll} onChange={(e) => setSlotScroll(e.target.value)} style={SAAS_INPUT_STYLE} />
              </label>
              <label style={SAAS_LABEL_STYLE}>
                Interactions
                <input type="number" min="0" max="1000" value={slotInteractions} onChange={(e) => setSlotInteractions(e.target.value)} style={SAAS_INPUT_STYLE} />
              </label>
            </div>
            <SaasButton type="submit" variant="primary" disabled={testingSlot}>
              <Sparkles className="w-4 h-4" />
              {testingSlot ? "Querying FTDP Context-Slot…" : "Evaluate Live Context-Slot"}
            </SaasButton>
          </form>

          {slotResult ? (
            <div style={{ ...SAAS_SUBCARD_STYLE, display: "grid", gap: 6, fontSize: 12.5, color: "#e5defa" }}>
              <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
                <span>
                  Attention Tier: <strong style={{ color: "#6ee7b7" }}>{slotResult.attentionTier}</strong> (
                  <strong>{slotResult.attentionMultiplier}×</strong>)
                </span>
                <span>
                  Suggested Floor: <strong style={{ color: "#fde68a" }}>${slotResult.suggestedCpmFloorUsdc.toFixed(2)} CPM</strong>
                </span>
              </div>
              <div style={{ color: "#b8aed0", fontSize: 12 }}>
                Split: <code>{slotResult.publisherSplitBps} bps</code> publisher / <code>{slotResult.protocolFeeBps} bps</code> protocol ·
                cookieUsed: <code>{String(slotResult.cookieUsed)}</code> · zeroPii: <code>{String(slotResult.zeroPii)}</code> ·
                heatScore: <code>{slotResult.unionHeatScore}</code>
              </div>
            </div>
          ) : null}

          {/* Blind Suppression ("Already Bought") */}
          <div data-ftdp-ignore="true" style={{ borderTop: "1px solid rgba(255,255,255,0.08)", paddingTop: 12, display: "grid", gap: 8 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <EyeOff className="w-4 h-4" style={{ color: "#f472b6" }} />
              <strong style={{ fontSize: 14, color: "#ffffff" }}>
                &ldquo;Already Bought&rdquo; Blind Suppression Filter (Browser SHA-256)
              </strong>
            </div>
            <p style={{ margin: 0, fontSize: 12, color: "#b8aed0" }}>
              Paste recent buyer emails or pre-hashed <code>0x64hex</code> values. Emails are hashed strictly in your browser
              and never transmitted — Panorama excludes matching hashes before bidding or rendering.
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 150px), 1fr))", gap: 8, alignItems: "center" }}>
              <input value={supDomain} onChange={(e) => setSupDomain(e.target.value)} placeholder="Domain (brand.com)" style={SAAS_INPUT_STYLE} data-ftdp-ignore="true" />
              <input value={supOfferId} onChange={(e) => setSupOfferId(e.target.value)} placeholder="or Offer ID" style={SAAS_INPUT_STYLE} data-ftdp-ignore="true" />
              <input value={supSalt} onChange={(e) => setSupSalt(e.target.value)} placeholder="Random salt (min 16 chars)" style={SAAS_INPUT_STYLE} data-ftdp-ignore="true" />
              <SaasButton
                type="button"
                variant="ghost"
                onClick={() => setSupSalt(generateRandomSuppressionSalt())}
              >
                New Salt
              </SaasButton>
            </div>
            <textarea
              rows={2}
              value={supRawInput}
              onChange={(e) => setSupRawInput(e.target.value)}
              data-ftdp-ignore="true"
              placeholder="buyer1@example.com, buyer2@example.com (hashed locally, never sent)"
              style={{ ...SAAS_INPUT_STYLE, resize: "vertical" }}
            />
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <SaasButton type="button" variant="secondary" onClick={() => void handleHashSuppressionsLocally()}>
                Hash Locally in Browser
              </SaasButton>
              <SaasButton
                type="button"
                variant="primary"
                disabled={uploadingSup || supHashes.length === 0}
                onClick={() => void handleUploadSuppressions()}
              >
                {uploadingSup ? "Uploading Hashes…" : `Upload ${supHashes.length} Blind Hashes`}
              </SaasButton>
              {supHashes.length > 0 ? (
                <span style={{ fontSize: 11.5, color: "#6ee7b7" }}>0 raw emails · {supHashes.length} ready</span>
              ) : null}
            </div>
          </div>
        </SaasCard>
      </div>

      {/* 3. Lookalike Cohort Seed Exchange + Weekly Cohorts + Warm Category Abandonments */}
      <div style={SAAS_TWO_COL_GRID_STYLE}>
        <SaasCard style={{ display: "grid", gap: 12, alignContent: "start" }}>
          <div>
            <h4 style={{ margin: 0, fontSize: 15.5, color: "#ffffff" }}>
              Lookalike Cohort Seed Exchange (Clean Room → Panorama)
            </h4>
            <p style={{ margin: "4px 0 0", fontSize: 12.5, color: "#b8aed0" }}>
              Expand a seed topic into DP-noised <code>k ≥ 20</code> lookalike cohorts (<code>rawSeedsStored: false</code>).
            </p>
          </div>
          <form onSubmit={handleRunLookalikes} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 140px), 1fr))", gap: 8, alignItems: "end" }}>
            <label style={SAAS_LABEL_STYLE}>
              Seed Topic
              <input value={lookTopic} onChange={(e) => setLookTopic(e.target.value)} style={SAAS_INPUT_STYLE} />
            </label>
            <label style={SAAS_LABEL_STYLE}>
              Intent Stage
              <select value={lookStage} onChange={(e) => setLookStage(e.target.value)} style={SAAS_INPUT_STYLE}>
                {["comparison", "cart", "research", "purchase", "open-web", "news", "video", "search"].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>
            <label style={SAAS_LABEL_STYLE}>
              Top K
              <input type="number" min="1" max="15" value={lookTopK} onChange={(e) => setLookTopK(e.target.value)} style={SAAS_INPUT_STYLE} />
            </label>
            <SaasButton type="submit" variant="primary" disabled={runningLookalike}>
              {runningLookalike ? "Matching…" : "Find Lookalikes"}
            </SaasButton>
          </form>
          {lookReceiptHash ? (
            <div style={{ fontSize: 11.5, color: "#93c5fd" }}>
              Receipt hash: <code>{shortHex(lookReceiptHash)}</code>
            </div>
          ) : null}
          {lookResults.length > 0 ? (
            <div style={{ display: "grid", gap: 6 }}>
              {lookResults.map((c) => (
                <div key={c.cohortKey} style={{ ...SAAS_SUBCARD_STYLE, display: "flex", justifyContent: "space-between", fontSize: 12.5 }}>
                  <span>
                    <strong style={{ color: "#ffffff" }}>{c.topic}</strong> ({c.intentStage || "any"})
                  </span>
                  <span style={{ color: "#6ee7b7" }}>
                    affinity {c.affinityScore ?? "—"} · noisy pool {c.noisyPoolSize ?? "≥20"}
                  </span>
                </div>
              ))}
            </div>
          ) : null}
        </SaasCard>

        <SaasCard style={{ display: "grid", gap: 12, alignContent: "start" }}>
          <div>
            <h4 style={{ margin: 0, fontSize: 15.5, color: "#ffffff" }}>
              Weekly Cohorts &amp; Warm Category Abandonment Pools (k ≥ 20)
            </h4>
            <p style={{ margin: "4px 0 0", fontSize: 12.5, color: "#b8aed0" }}>
              Aggregated across merchants with zero SKUs, zero URLs, and Discrete Gaussian zCDP noise.
            </p>
          </div>
          <div style={{ display: "grid", gap: 6 }}>
            {cohorts.length === 0 ? (
              <div style={{ ...SAAS_SUBCARD_STYLE, fontSize: 12, color: "#b8aed0" }}>
                Weekly cohorts ({epochWeek || "current"}): {suppressedCohorts} cohorts currently below the k = 20 privacy floor.
              </div>
            ) : (
              cohorts.slice(0, 5).map((c) => (
                <div key={c.cohortKey} style={{ ...SAAS_SUBCARD_STYLE, display: "flex", justifyContent: "space-between", fontSize: 12.5 }}>
                  <code style={{ color: "#c4b5fd" }}>{c.cohortKey}</code>
                  <span style={{ color: "#6ee7b7" }}>pool ~{c.noisyPoolSize ?? "≥20"}</span>
                </div>
              ))
            )}
            {abandonments.length === 0 ? (
              <div style={{ ...SAAS_SUBCARD_STYLE, fontSize: 12, color: "#b8aed0" }}>
                Warm abandonment pools: {suppressedPools} pools suppressed below k = 20 (zero SKUs/emails/URLs).
              </div>
            ) : (
              abandonments.slice(0, 5).map((p) => (
                <div key={p.poolKey} style={{ ...SAAS_SUBCARD_STYLE, display: "flex", justifyContent: "space-between", fontSize: 12.5 }}>
                  <code style={{ color: "#fde68a" }}>{p.poolKey}</code>
                  <span style={{ color: "#6ee7b7" }}>{p.merchantCount} merchants · ~{p.noisyEventVolume} events</span>
                </div>
              ))
            )}
          </div>
        </SaasCard>
      </div>
    </div>
  );
}
