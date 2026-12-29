"use client";

import {
  ALLOWED_CREATIVE_IMAGE_MIMES,
  ALLOWED_CREATOR_VIDEO_MIMES,
  MAX_CREATIVE_IMAGE_BYTES,
  MAX_CREATOR_VIDEO_BYTES,
  resolveApiUrl,
  sanitizeErrorMessage,
  validateUploadFile,
} from "@/lib/security";
import { getStoredAccessToken, notifyUnauthorizedSession } from "@/lib/session";
import { marketAddress } from "@/web3/config";

const API_URL = resolveApiUrl();

export function getMarketApiUrl(): string {
  return API_URL;
}

export type DisplayPlacementRow = {
  placementId: string;
  name: string;
  publisherId: string | null;
  lifecycleStatus: string;
  partnerSiteUrl: string | null;
  impressions: number;
  clicks: number;
  ctr: number;
  proofCoverage: number;
  anomalyFlags: string[];
  proofsPending: number;
  proofsVerified: number;
  lastImpressionAt: string | null;
};

export type CampaignRollupRow = {
  campaignId: string;
  name: string;
  budget: number;
  spend: number;
  targetCpa: number | null;
  status: string;
  impressions: number;
  clicks: number;
  ctr: number;
  proofsPending: number;
  proofsVerified: number;
  proofCoverage: number;
  budgetUtilization: number;
  effectiveCpc: number | null;
  effectiveCpi: number | null;
};

export type CreativeRollupRow = {
  creativeId: string;
  title: string;
  campaignId: string | null;
  impressions: number;
  clicks: number;
  ctr: number;
};

export type DisplayAnalyticsPayload = {
  schemaVersion?: number;
  updatedAt: string;
  totals: {
    impressions: number;
    clicks: number;
    proofsPending: number;
    proofsVerified: number;
  };
  placements: DisplayPlacementRow[];
  recent: Array<{
    id: string;
    type: string;
    slotId: string;
    campaignId: string | null;
    correlationId: string | null;
    receivedAt: string | null;
    proofStatus: string | null;
    decisionId: string | null;
  }>;
  campaignRollup: CampaignRollupRow[];
  creativeRollup: CreativeRollupRow[];
  timeseries?: Array<{ ts: string; impressions: number; clicks: number }>;
  pageInfo?: { hasMoreRecent: boolean; nextRecentCursor: number | null };
  appliedFilters?: {
    placementId: string | null;
    campaignId: string | null;
    from: string | null;
    to: string | null;
    granularity: "hour" | "day";
  };
};

export type CampaignRecord = {
  id: string;
  name: string;
  budget: number;
  spend: number;
  targetCpa: number;
  status: string;
  createdAt?: string;
};

export type OptimizerActionRecord = {
  id: string;
  campaignId: string | null;
  type: string;
  reason: string;
  params?: Record<string, unknown>;
  createdAt: string;
};

export type OpsSloPayload = {
  timestamp: string;
  kpis: {
    eventsTotal: number;
    proofsPending: number;
    proofsVerified: number;
    pendingSettlementIntents: number;
    avgProofLagSec: number;
  };
  targets: {
    avgProofLagSecLt: number;
    pendingSettlementIntentsLt: number;
  };
};

export type ProtocolStatusSummary = {
  timestamp?: string;
  updatedAt?: string;
  status?: string;
  chain?: string;
  cluster?: string;
  programId?: string;
  totals?: {
    eventsTotal?: number;
    proofsPending?: number;
    proofsVerified?: number;
    settlementIntentsPending?: number;
    settlementIntentsSettled?: number;
    campaignsActive?: number;
    placementsActive?: number;
    optimizerActions?: number;
    attributionRecords?: number;
  };
  counts?: {
    events?: number;
    settledIntents?: number;
    pendingIntents?: number;
    verifiedProofs?: number;
    proofsVerified?: number;
    proofsPending?: number;
    campaignsActive?: number;
    placementsActive?: number;
    optimizerActions?: number;
    attributionRecords?: number;
  };
  events?: number;
  settledIntents?: number;
  pendingIntents?: number;
  verifiedProofs?: number;
  optimizerActions?: number;
  attributionRecords?: number;
  kpis?: OpsSloPayload["kpis"];
  targets?: OpsSloPayload["targets"];
};

export type NormalizedProtocolStatusCounters = {
  hasLiveData: boolean;
  events: number;
  verifiedProofs: number;
  proofsPending: number;
  settledIntents: number;
  pendingIntents: number;
  campaignsActive: number;
  placementsActive: number;
  updatedAt?: string;
};

export function normalizeProtocolStatusSummary(
  summary: ProtocolStatusSummary | null | undefined
): NormalizedProtocolStatusCounters {
  if (!summary || typeof summary !== "object") {
    return {
      hasLiveData: false,
      events: 0,
      verifiedProofs: 0,
      proofsPending: 0,
      settledIntents: 0,
      pendingIntents: 0,
      campaignsActive: 0,
      placementsActive: 0,
    };
  }
  const totals = summary.totals;
  const counts = summary.counts;
  const hasTotalsObj = Boolean(totals && typeof totals === "object");
  const events = Number(totals?.eventsTotal ?? counts?.events ?? summary.events ?? 0);
  const verifiedProofs = Number(
    totals?.proofsVerified ??
      counts?.verifiedProofs ??
      counts?.proofsVerified ??
      summary.verifiedProofs ??
      0
  );
  const proofsPending = Number(totals?.proofsPending ?? counts?.proofsPending ?? 0);
  const settledIntents = Number(
    totals?.settlementIntentsSettled ?? counts?.settledIntents ?? summary.settledIntents ?? 0
  );
  const pendingIntents = Number(
    totals?.settlementIntentsPending ??
      counts?.pendingIntents ??
      summary.pendingIntents ??
      totals?.proofsPending ??
      0
  );
  const campaignsActive = Number(
    totals?.campaignsActive ??
      counts?.campaignsActive ??
      counts?.optimizerActions ??
      summary.optimizerActions ??
      0
  );
  const placementsActive = Number(
    totals?.placementsActive ??
      counts?.placementsActive ??
      counts?.attributionRecords ??
      summary.attributionRecords ??
      0
  );

  const hasLiveData =
    hasTotalsObj ||
    events > 0 ||
    verifiedProofs > 0 ||
    settledIntents > 0 ||
    pendingIntents > 0 ||
    campaignsActive > 0 ||
    placementsActive > 0;

  return {
    hasLiveData,
    events: Number.isFinite(events) ? events : 0,
    verifiedProofs: Number.isFinite(verifiedProofs) ? verifiedProofs : 0,
    proofsPending: Number.isFinite(proofsPending) ? proofsPending : 0,
    settledIntents: Number.isFinite(settledIntents) ? settledIntents : 0,
    pendingIntents: Number.isFinite(pendingIntents) ? pendingIntents : 0,
    campaignsActive: Number.isFinite(campaignsActive) ? campaignsActive : 0,
    placementsActive: Number.isFinite(placementsActive) ? placementsActive : 0,
    updatedAt: summary.updatedAt ?? summary.timestamp,
  };
}

function authHeader(): Record<string, string> {
  const token = getStoredAccessToken();
  if (!token) return {};
  return { Authorization: `Bearer ${token}` };
}

type ApiFetchRequestOptions = {
  apiUrlOverride?: string;
  fetchImpl?: typeof fetch;
  signal?: AbortSignal;
};

async function apiFetch(
  path: string,
  options: RequestInit &
    ApiFetchRequestOptions & { operation: string; requireAuthHeader?: boolean }
): Promise<Response> {
  const {
    operation,
    requireAuthHeader = true,
    headers,
    apiUrlOverride,
    fetchImpl,
    ...rest
  } = options;
  const baseUrl = (apiUrlOverride ?? API_URL).replace(/\/+$/, "");
  const doFetch = fetchImpl ?? globalThis.fetch;
  const mergedHeaders: Record<string, string> = {
    ...(requireAuthHeader ? authHeader() : {}),
    ...(headers as Record<string, string> | undefined),
  };

  const res = await doFetch(`${baseUrl}${path}`, {
    ...rest,
    headers: mergedHeaders,
    cache: "no-store",
  });

  if (res.status === 401 && requireAuthHeader) {
    notifyUnauthorizedSession();
  }

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(sanitizeErrorMessage(res.status, text, operation));
  }

  return res;
}

function bytesToBase64(bytes: Uint8Array): string {
  const chunks: string[] = [];
  const chunkSize = 8192;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
    chunks.push(String.fromCharCode.apply(null, Array.from(slice)));
  }
  return btoa(chunks.join(""));
}

export async function fetchProtocolStatusSummary(): Promise<ProtocolStatusSummary> {
  const res = await apiFetch("/v1/status/summary", {
    operation: "protocol status",
    requireAuthHeader: true,
  });
  const json = await res.json();
  return (json?.data ?? json ?? {}) as ProtocolStatusSummary;
}

export type DisplayAnalyticsQuery = {
  placementId?: string;
  campaignId?: string;
  from?: string;
  to?: string;
  granularity?: "hour" | "day";
  recentLimit?: number;
  recentCursor?: number;
};

export type DashboardSummaryPayload = {
  display: DisplayAnalyticsPayload;
  slo: OpsSloPayload | null;
  campaigns: CampaignRecord[];
  optimizerActions: OptimizerActionRecord[];
  attribution: AttributionRecord[];
  reconciliation: ReconciliationRun[];
  disputes: DisputeRecord[];
};

function buildDisplayAnalyticsQueryString(query: DisplayAnalyticsQuery = {}): string {
  const params = new URLSearchParams();
  if (query.placementId) params.set("placementId", query.placementId);
  if (query.campaignId) params.set("campaignId", query.campaignId);
  if (query.from) params.set("from", query.from);
  if (query.to) params.set("to", query.to);
  if (query.granularity) params.set("granularity", query.granularity);
  if (query.recentLimit) params.set("recentLimit", String(query.recentLimit));
  if (query.recentCursor != null)
    params.set("recentCursor", String(query.recentCursor));
  return params.toString();
}

function normalizeDisplayAnalyticsPayload(
  data: Partial<DisplayAnalyticsPayload> | null | undefined
): DisplayAnalyticsPayload {
  return {
    ...data,
    schemaVersion: data?.schemaVersion ?? 0,
    placements: Array.isArray(data?.placements) ? data.placements : [],
    recent: Array.isArray(data?.recent) ? data.recent : [],
    campaignRollup: Array.isArray(data?.campaignRollup) ? data.campaignRollup : [],
    creativeRollup: Array.isArray(data?.creativeRollup) ? data.creativeRollup : [],
    timeseries: Array.isArray(data?.timeseries) ? data.timeseries : [],
    pageInfo: data?.pageInfo ?? { hasMoreRecent: false, nextRecentCursor: null },
    appliedFilters: data?.appliedFilters ?? {
      placementId: null,
      campaignId: null,
      from: null,
      to: null,
      granularity: "day",
    },
    totals: data?.totals ?? {
      impressions: 0,
      clicks: 0,
      proofsPending: 0,
      proofsVerified: 0,
    },
    updatedAt: data?.updatedAt ?? new Date().toISOString(),
  };
}

export async function fetchDisplayAnalytics(
  query: DisplayAnalyticsQuery = {},
  requestOptions: ApiFetchRequestOptions = {}
): Promise<DisplayAnalyticsPayload> {
  const qs = buildDisplayAnalyticsQueryString(query);
  const res = await apiFetch(`/v1/display/analytics${qs ? `?${qs}` : ""}`, {
    operation: "display analytics",
    ...requestOptions,
  });
  const json = await res.json();
  const data = json?.data as DisplayAnalyticsPayload;
  return normalizeDisplayAnalyticsPayload(data);
}

/**
 * Consolidated analytics dashboard loader: hits GET /v1/analytics/dashboard-summary
 * in a single request instead of fanning out 7 parallel polls per tab.
 * Falls back cleanly to legacy split endpoints ONLY when a legacy API returns HTTP 404.
 */
export async function fetchDashboardSummary(
  query: DisplayAnalyticsQuery = {},
  options: ApiFetchRequestOptions = {}
): Promise<DashboardSummaryPayload> {
  const baseUrl = (options.apiUrlOverride ?? API_URL).replace(/\/+$/, "");
  const doFetch = options.fetchImpl ?? globalThis.fetch;
  const qs = buildDisplayAnalyticsQueryString(query);
  const path = `/v1/analytics/dashboard-summary${qs ? `?${qs}` : ""}`;

  const res = await doFetch(`${baseUrl}${path}`, {
    headers: authHeader(),
    cache: "no-store",
    signal: options.signal,
  });

  if (res.status === 401) {
    notifyUnauthorizedSession();
  }

  if (res.status === 404) {
    const fallbackOptions: ApiFetchRequestOptions = {
      apiUrlOverride: options.apiUrlOverride,
      fetchImpl: options.fetchImpl,
      signal: options.signal,
    };
    const [d, s, c, o, a, r, di] = await Promise.allSettled([
      fetchDisplayAnalytics(query, fallbackOptions),
      fetchOpsSlo(fallbackOptions),
      fetchCampaigns(fallbackOptions),
      fetchOptimizerActions(fallbackOptions),
      fetchAttributionRecords(fallbackOptions),
      fetchReconciliationRuns(fallbackOptions),
      fetchDisputes(fallbackOptions),
    ]);
    if (d.status !== "fulfilled") {
      throw d.reason instanceof Error ? d.reason : new Error(String(d.reason));
    }
    return {
      display: d.value,
      slo: s.status === "fulfilled" ? s.value : null,
      campaigns: c.status === "fulfilled" ? c.value : [],
      optimizerActions: o.status === "fulfilled" ? o.value : [],
      attribution: a.status === "fulfilled" ? a.value : [],
      reconciliation: r.status === "fulfilled" ? r.value : [],
      disputes: di.status === "fulfilled" ? di.value : [],
    };
  }

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(sanitizeErrorMessage(res.status, text, "dashboard summary"));
  }

  const json = await res.json();
  const data = (json?.data ?? json ?? {}) as Partial<DashboardSummaryPayload>;
  return {
    display: normalizeDisplayAnalyticsPayload(data.display),
    slo: data.slo ?? null,
    campaigns: Array.isArray(data.campaigns) ? data.campaigns : [],
    optimizerActions: Array.isArray(data.optimizerActions) ? data.optimizerActions : [],
    attribution: Array.isArray(data.attribution) ? data.attribution : [],
    reconciliation: Array.isArray(data.reconciliation) ? data.reconciliation : [],
    disputes: Array.isArray(data.disputes) ? data.disputes : [],
  };
}

export type CampaignSummary = {
  schemaVersion: number;
  campaignId: string;
  name: string;
  status: string;
  budget: number;
  spend: number;
  targetCpa: number | null;
  delivery: {
    impressions: number;
    clicks: number;
    ctr: number;
    proofsPending: number;
    proofsVerified: number;
    proofCoverage: number;
  };
  economics: {
    budgetUtilization: number;
    effectiveCpc: number | null;
    effectiveCpi: number | null;
  };
  lineItemIds: string[];
  creativeIds: string[];
  updatedAt: string;
};

export async function fetchCampaignSummary(
  campaignId: string,
  query: { from?: string; to?: string } = {}
): Promise<CampaignSummary> {
  const params = new URLSearchParams();
  if (query.from) params.set("from", query.from);
  if (query.to) params.set("to", query.to);
  const qs = params.toString();
  const res = await apiFetch(
    `/v1/analytics/campaigns/${encodeURIComponent(campaignId)}/summary${qs ? `?${qs}` : ""}`,
    { operation: "campaign summary" }
  );
  const json = await res.json();
  return json.data as CampaignSummary;
}

export type PublisherAnalyticsPayload = {
  schemaVersion: number;
  publisherId: string;
  totals: {
    impressions: number;
    clicks: number;
    ctr: number;
    proofsVerified: number;
    proofCoverage: number;
  };
  placements: {
    placementId: string;
    name: string;
    lifecycleStatus: string;
    impressions: number;
    clicks: number;
    ctr: number;
  }[];
  updatedAt: string;
};

export async function fetchPublisherAnalytics(
  publisherId: string,
  opts: { publisherKey?: string; from?: string; to?: string } = {}
): Promise<PublisherAnalyticsPayload> {
  const params = new URLSearchParams();
  if (opts.from) params.set("from", opts.from);
  if (opts.to) params.set("to", opts.to);
  const qs = params.toString();
  const headers: Record<string, string> = {};
  if (opts.publisherKey) headers["X-Panorama-Publisher-Key"] = opts.publisherKey;
  const res = await apiFetch(
    `/v1/publisher/${encodeURIComponent(publisherId)}/analytics${qs ? `?${qs}` : ""}`,
    {
      operation: "publisher analytics",
      headers,
      requireAuthHeader: false,
    }
  );
  const json = await res.json();
  return json.data as PublisherAnalyticsPayload;
}

export async function fetchOpsSlo(
  requestOptions: ApiFetchRequestOptions = {}
): Promise<OpsSloPayload> {
  const res = await apiFetch("/ops/slo", {
    operation: "ops/slo",
    ...requestOptions,
  });
  const json = await res.json();
  return json?.data as OpsSloPayload;
}

export async function fetchCampaigns(
  requestOptions: ApiFetchRequestOptions = {}
): Promise<CampaignRecord[]> {
  const res = await apiFetch("/campaigns?limit=200", {
    operation: "campaigns",
    ...requestOptions,
  });
  const json = await res.json();
  return (json?.data || []) as CampaignRecord[];
}

export async function fetchOptimizerActions(
  requestOptions: ApiFetchRequestOptions = {}
): Promise<OptimizerActionRecord[]> {
  const res = await apiFetch("/optimizer/actions", {
    operation: "optimizer/actions",
    ...requestOptions,
  });
  const json = await res.json();
  return (json?.data || []) as OptimizerActionRecord[];
}

export type PlacementRecord = {
  id: string;
  name: string;
  publisherId: string | null;
  format: string;
  acceptedAdTypes?: string[];
  lifecycleStatus: string;
  floorOverride: number;
  allowlistCampaignIds: string[];
  blocklistCampaignIds: string[];
  createdAt?: string;
};

export type CreatePlacementInput = {
  id?: string;
  name: string;
  publisherId?: string | null;
  format?: string;
  acceptedAdTypes?: string[];
  lifecycleStatus?: string;
  floorOverride?: number;
  allowlistCampaignIds?: string[];
  blocklistCampaignIds?: string[];
};

export async function createPlacement(
  input: CreatePlacementInput
): Promise<PlacementRecord> {
  const res = await apiFetch("/placements", {
    operation: "create placement",
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const json = await res.json();
  return json.data as PlacementRecord;
}

export async function fetchPlacements(): Promise<PlacementRecord[]> {
  const res = await apiFetch("/placements?limit=200", {
    operation: "placements",
    headers: { "Content-Type": "application/json" },
  });
  const json = await res.json();
  return (json?.data || []) as PlacementRecord[];
}

export type CreativeRecord = {
  id: string;
  campaignId?: string;
  adType?: string;
  title?: string;
  assetUrl?: string;
  clickUrl?: string;
  width?: number;
  height?: number;
  poster?: string;
  sources?: { src: string; type: string }[];
  renderEndpoint?: string;
  templateUrl?: string;
  params?: Record<string, unknown>;
  contentHash?: string;
};

export type CreateCreativeInput = {
  id?: string;
  campaignId: string;
  adType: "static" | "video" | "dynamic";
  title?: string;
  assetUrl?: string;
  clickUrl?: string;
  width?: number;
  height?: number;
  poster?: string;
  sources?: { src: string; type: string }[];
  renderEndpoint?: string;
  templateUrl?: string;
  params?: Record<string, unknown>;
  contentHash?: string;
};

export type CreativeUploadResult = {
  assetPath: string;
  assetUrl: string;
  mimeType: string;
  bytes: number;
};

export type LineItemRecord = {
  id: string;
  placementId: string;
  campaignId: string;
  creativeId: string;
  bid: number;
  status: string;
  publisherId?: string | null;
  offerId?: string | null;
};

export type CreateLineItemInput = {
  id?: string;
  placementId: string;
  campaignId: string;
  creativeId: string;
  bid?: number;
  status?: string;
  publisherId?: string | null;
  offerId?: string | null;
};

export type OfferRecord = {
  id: string;
  title: string;
  description?: string;
  bid?: number;
  qualityScore?: number;
  campaignId?: string | null;
  lineItemId?: string | null;
  marketAddress?: string;
  account_address?: string;
};

export type PatchOfferInput = {
  bid?: number;
  campaignId?: string | null;
  qualityScore?: number;
  lineItemId?: string | null;
  placementId?: string;
  creativeId?: string;
  unlinkLineItem?: boolean;
};

export async function fetchCreatives(): Promise<CreativeRecord[]> {
  const res = await apiFetch("/creatives?limit=200", {
    operation: "creatives",
    headers: { "Content-Type": "application/json" },
  });
  const json = await res.json();
  return (json?.data || []) as CreativeRecord[];
}

export async function uploadCreativeAsset(
  file: File
): Promise<CreativeUploadResult> {
  validateUploadFile(file, {
    maxBytes: MAX_CREATIVE_IMAGE_BYTES,
    allowedMimeTypes: ALLOWED_CREATIVE_IMAGE_MIMES,
    label: "Creative image",
  });
  const buf = await file.arrayBuffer();
  const dataBase64 = bytesToBase64(new Uint8Array(buf));
  const res = await apiFetch("/creatives/upload", {
    operation: "creative upload",
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      filename: file.name,
      mimeType: file.type,
      dataBase64,
    }),
  });
  const json = await res.json();
  return json.data as CreativeUploadResult;
}

export async function createCreative(
  input: CreateCreativeInput
): Promise<CreativeRecord> {
  const res = await apiFetch("/creatives", {
    operation: "create creative",
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const json = await res.json();
  return json.data as CreativeRecord;
}

export async function patchCreative(
  id: string,
  patch: Partial<CreateCreativeInput>
): Promise<CreativeRecord> {
  const res = await apiFetch(`/creatives/${encodeURIComponent(id)}`, {
    operation: "patch creative",
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patch),
  });
  const json = await res.json();
  return json.data as CreativeRecord;
}

export async function fetchLineItems(): Promise<LineItemRecord[]> {
  const res = await apiFetch("/line-items?limit=200", {
    operation: "line-items",
    headers: { "Content-Type": "application/json" },
  });
  const json = await res.json();
  return (json?.data || []) as LineItemRecord[];
}

export async function createLineItem(
  input: CreateLineItemInput
): Promise<LineItemRecord> {
  const res = await apiFetch("/line-items", {
    operation: "create line item",
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const json = await res.json();
  return json.data as LineItemRecord;
}

export async function patchLineItem(
  id: string,
  patch: Partial<
    Pick<
      LineItemRecord,
      | "placementId"
      | "campaignId"
      | "creativeId"
      | "bid"
      | "status"
      | "publisherId"
      | "offerId"
    >
  >
): Promise<LineItemRecord> {
  const res = await apiFetch(`/line-items/${encodeURIComponent(id)}`, {
    operation: "patch line item",
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patch),
  });
  const json = await res.json();
  return json.data as LineItemRecord;
}

export async function fetchOffers(): Promise<OfferRecord[]> {
  const res = await apiFetch(
    `/market_public/${encodeURIComponent(marketAddress)}/offers`,
    { operation: "offers", requireAuthHeader: false }
  );
  const json = await res.json();
  return (json?.data || []) as OfferRecord[];
}

export async function patchOffer(
  offerId: string,
  patch: PatchOfferInput
): Promise<OfferRecord> {
  const res = await apiFetch(
    `/market/${encodeURIComponent(marketAddress)}/offers/${encodeURIComponent(offerId)}`,
    {
      operation: "patch offer",
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    }
  );
  const json = await res.json();
  return json.data as OfferRecord;
}

export async function patchPlacement(
  id: string,
  patch: Partial<
    Pick<
      PlacementRecord,
      | "name"
      | "lifecycleStatus"
      | "floorOverride"
      | "allowlistCampaignIds"
      | "blocklistCampaignIds"
      | "acceptedAdTypes"
    >
  >
): Promise<PlacementRecord> {
  const res = await apiFetch(`/placements/${encodeURIComponent(id)}`, {
    operation: "patch placement",
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patch),
  });
  const json = await res.json();
  return json.data as PlacementRecord;
}

export async function patchCampaign(
  id: string,
  patch: Partial<
    Pick<CampaignRecord, "name" | "budget" | "spend" | "targetCpa" | "status">
  >
): Promise<CampaignRecord> {
  const res = await apiFetch(`/campaigns/${encodeURIComponent(id)}`, {
    operation: "patch campaign",
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patch),
  });
  const json = await res.json();
  return json.data as CampaignRecord;
}

export type AttributionRecord = {
  id: string;
  proofEventId: string;
  campaignId: string;
  correlationId: string | null;
  conversionType: string;
  value: number;
  createdAt?: string;
};

export type ReconciliationRun = {
  id?: string;
  startedAt?: string;
  trigger?: string;
  summary?: Record<string, unknown>;
  [key: string]: unknown;
};

export type DisputeRecord = {
  id: string;
  eventId?: string;
  reason?: string;
  status?: string;
  createdAt?: string;
  [key: string]: unknown;
};

export async function fetchAttributionRecords(
  requestOptions: ApiFetchRequestOptions = {}
): Promise<AttributionRecord[]> {
  const res = await apiFetch("/attribution/records", {
    operation: "attribution/records",
    ...requestOptions,
  });
  const json = await res.json();
  return (json?.data || []) as AttributionRecord[];
}

export async function fetchReconciliationRuns(
  requestOptions: ApiFetchRequestOptions = {}
): Promise<ReconciliationRun[]> {
  const res = await apiFetch("/settlement/reconciliation/runs", {
    operation: "reconciliation/runs",
    ...requestOptions,
  });
  const json = await res.json();
  return (json?.data || []) as ReconciliationRun[];
}

export async function fetchDisputes(
  requestOptions: ApiFetchRequestOptions = {}
): Promise<DisputeRecord[]> {
  const res = await apiFetch("/disputes", {
    operation: "disputes",
    ...requestOptions,
  });
  const json = await res.json();
  return (json?.data || []) as DisputeRecord[];
}

export type AuctionWinnerRow = {
  offerId?: string;
  campaignId?: string;
  placementId?: string;
  bid?: number;
  quality?: number;
  score?: number;
  pacingPenalty?: number;
  remainingBudget?: number;
};

export type AuctionDecisionSnapshot = {
  id: string;
  placementId: string;
  marketAddress: string | null;
  policy?: Record<string, unknown>;
  winners: AuctionWinnerRow[];
  evaluatedOffers?: number;
  scoredOffers?: number;
  context?: Record<string, unknown>;
  createdAt: string;
};

export async function fetchAuctionDecisions(
  options: { limit?: number; placementId?: string } = {}
): Promise<AuctionDecisionSnapshot[]> {
  const params = new URLSearchParams();
  if (options.placementId) params.set("placementId", options.placementId);
  if (options.limit) params.set("limit", String(options.limit));
  const qs = params.toString();
  const res = await apiFetch(`/auction/decisions${qs ? `?${qs}` : ""}`, {
    operation: "auction/decisions",
  });
  const json = await res.json();
  return (json?.data || []) as AuctionDecisionSnapshot[];
}

export type CreatorVideoRecord = {
  id: string;
  creatorId: string;
  title: string;
  sources: { src: string; type: string }[];
  poster?: string;
  status: string;
  placementId?: string;
  adPolicy?: {
    skipAfterSec: number;
    maxAdDurationSec: number;
    defaultMidrollAtPercent: number;
  };
  allowlistedCampaignIds?: string[];
  externalIds?: Record<string, string>;
  createdAt?: string;
  updatedAt?: string;
};

export type VideoAdSlotRecord = {
  id: string;
  videoId: string;
  slotType: "preroll" | "midroll" | "postroll";
  creativeId: string;
  lineItemId?: string;
  campaignId?: string;
  sortOrder?: number;
  midrollAtPercent?: number;
};

export type CreateCreatorVideoInput = {
  id?: string;
  creatorId: string;
  title: string;
  sources: { src: string; type: string }[];
  poster?: string;
  status?: string;
  placementId?: string;
  adPolicy?: {
    skipAfterSec?: number;
    maxAdDurationSec?: number;
    defaultMidrollAtPercent?: number;
  };
  allowlistedCampaignIds?: string[];
  externalIds?: Record<string, string>;
};

export type VideoPlaybackManifest = {
  schemaVersion: number;
  videoId: string;
  creatorId: string;
  title: string;
  poster?: string | null;
  sources: { src: string; type: string }[];
  placementId?: string | null;
  adSlots: Array<{
    slotId: string;
    slotType: string;
    campaignId: string | null;
    creativeId: string;
    placementId: string | null;
    creative: CreativeRecord;
  }>;
  timestamp: string;
};

export async function fetchCreatorVideos(
  creatorId?: string
): Promise<CreatorVideoRecord[]> {
  const params = new URLSearchParams({ limit: "200" });
  if (creatorId) params.set("creatorId", creatorId);
  const res = await apiFetch(`/v1/creator-videos?${params.toString()}`, {
    operation: "creator-videos",
  });
  const json = await res.json();
  return (json?.data || []) as CreatorVideoRecord[];
}

export async function createCreatorVideo(
  input: CreateCreatorVideoInput
): Promise<CreatorVideoRecord> {
  const res = await apiFetch("/v1/creator-videos", {
    operation: "create creator video",
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const json = await res.json();
  return json.data as CreatorVideoRecord;
}

export async function patchCreatorVideo(
  id: string,
  patch: Partial<CreateCreatorVideoInput>
): Promise<CreatorVideoRecord> {
  const res = await apiFetch(`/v1/creator-videos/${encodeURIComponent(id)}`, {
    operation: "patch creator video",
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patch),
  });
  const json = await res.json();
  return json.data as CreatorVideoRecord;
}

export async function fetchVideoAdSlots(
  videoId: string
): Promise<VideoAdSlotRecord[]> {
  const res = await apiFetch(
    `/v1/creator-videos/${encodeURIComponent(videoId)}/ad-slots`,
    { operation: "video ad-slots" }
  );
  const json = await res.json();
  return (json?.data || []) as VideoAdSlotRecord[];
}

export async function setVideoAdSlots(
  videoId: string,
  slots: Omit<VideoAdSlotRecord, "videoId">[]
): Promise<VideoAdSlotRecord[]> {
  const res = await apiFetch(
    `/v1/creator-videos/${encodeURIComponent(videoId)}/ad-slots`,
    {
      operation: "set video ad-slots",
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slots }),
    }
  );
  const json = await res.json();
  return (json?.data || []) as VideoAdSlotRecord[];
}

export async function fetchVideoPlayback(
  videoId: string
): Promise<VideoPlaybackManifest> {
  const res = await apiFetch(
    `/v1/creator-videos/${encodeURIComponent(videoId)}/playback`,
    { operation: "video playback", requireAuthHeader: false }
  );
  const json = await res.json();
  return json.data as VideoPlaybackManifest;
}

export type VideoUploadResult = {
  assetPath: string;
  assetUrl: string;
  mimeType: string;
  bytes: number;
  source: { src: string; type: string };
};

export async function uploadCreatorVideoFile(
  file: File
): Promise<VideoUploadResult> {
  validateUploadFile(file, {
    maxBytes: MAX_CREATOR_VIDEO_BYTES,
    allowedMimeTypes: ALLOWED_CREATOR_VIDEO_MIMES,
    label: "Creator video",
  });
  const buffer = await file.arrayBuffer();
  const dataBase64 = bytesToBase64(new Uint8Array(buffer));
  const res = await apiFetch("/v1/creator-videos/upload", {
    operation: "video upload",
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      mimeType: file.type,
      filename: file.name,
      dataBase64,
    }),
  });
  const json = await res.json();
  return json.data as VideoUploadResult;
}

export async function fetchVideoPlaybackByExternal(
  platform: string,
  externalId: string
): Promise<VideoPlaybackManifest> {
  const res = await apiFetch(
    `/v1/creator-videos/by-external/${encodeURIComponent(platform)}/${encodeURIComponent(externalId)}/playback`,
    { operation: "external video playback", requireAuthHeader: false }
  );
  const json = await res.json();
  return json.data as VideoPlaybackManifest;
}

export type CreatorVideoAnalyticsPayload = {
  schemaVersion: number;
  creatorId: string;
  totals: { videos: number; impressions: number; clicks: number };
  videos: Array<{
    videoId: string;
    title: string;
    status: string;
    impressions: number;
    clicks: number;
    slots: Array<{
      slotId: string;
      slotType: string;
      creativeId: string;
      impressions: number;
      milestones: { q25: number; q50: number; q75: number; complete: number };
    }>;
  }>;
  updatedAt: string;
};

export async function fetchCreatorVideoAnalytics(
  creatorId: string,
  query: { from?: string; to?: string } = {}
): Promise<CreatorVideoAnalyticsPayload> {
  const params = new URLSearchParams();
  if (query.from) params.set("from", query.from);
  if (query.to) params.set("to", query.to);
  const qs = params.toString();
  const res = await apiFetch(
    `/v1/creator/${encodeURIComponent(creatorId)}/video-analytics${qs ? `?${qs}` : ""}`,
    { operation: "creator video analytics" }
  );
  const json = await res.json();
  return json.data as CreatorVideoAnalyticsPayload;
}

export async function fetchCreatorBindings(): Promise<Record<string, string>> {
  const res = await apiFetch("/v1/creator-bindings", {
    operation: "creator bindings",
  });
  const json = await res.json();
  return (json?.data || {}) as Record<string, string>;
}

export async function setCreatorBindings(
  bindings: Record<string, string>
): Promise<Record<string, string>> {
  const res = await apiFetch("/v1/creator-bindings", {
    operation: "set creator bindings",
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ bindings }),
  });
  const json = await res.json();
  return (json?.data || {}) as Record<string, string>;
}
