"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FilmReelStyle } from "@/lib/embedSnippet";
import { resolveSaasApiUrl } from "@/lib/saasRoles";

export interface PlacementAnalyticsRow {
  placementId: string;
  name: string;
  publisherId: string | null;
  lifecycleStatus: string;
  partnerSiteUrl: string | null;
  domain?: string;
  category?: string;
  payoutWallet?: string;
  width?: number;
  height?: number;
  filmReel?: FilmReelStyle;
  ftdpEnabled?: boolean;
  ftdpUnionId?: string | null;
  floorOverride?: number;
  effectiveCpm?: number;
  estimatedRevenueUsd?: number;
  ownerWallet?: string | null;
  impressions: number;
  clicks: number;
  ctr: number;
  proofCoverage?: number;
  proofsPending: number;
  proofsVerified: number;
  lastImpressionAt: string | null;
  embedSnippet?: string;
}

export interface DailyMetricPoint {
  ts: string;
  impressions: number;
  clicks: number;
}

export interface PublisherSpacesTotals {
  impressions: number;
  clicks: number;
  proofsPending: number;
  proofsVerified: number;
  activeSpaces?: number;
  utilizedSpaces?: number;
  estimatedRevenueUsd?: number;
  avgCpm?: number;
}

export interface PublisherSpacesPayload {
  updatedAt?: string;
  totals?: PublisherSpacesTotals;
  placements?: PlacementAnalyticsRow[];
  daily?: DailyMetricPoint[];
  timeseries?: DailyMetricPoint[];
}

export interface OpenPlacementItem {
  id: string;
  name: string;
  publisherId: string;
  publisherName: string;
  domain: string;
  category: string;
  format: string;
  width?: number;
  height?: number;
  floorOverride: number;
}

export interface AdvertiserCampaignItem {
  lineItemId: string;
  campaignId: string;
  creativeId: string;
  title: string;
  campaignName: string;
  status: string;
  bid: number;
  budget: number;
  spend: number;
  placementId: string;
  requestedPlacementId: string;
  placementName: string;
  width: number;
  height: number;
  assetUrl: string;
  clickUrl: string;
  impressions: number;
  clicks: number;
  ctr: number;
  proofsPending: number;
  proofsVerified: number;
  humanTrafficRequired?: boolean;
  minHumanScoreBps?: number;
  verifiedHumanImpressions?: number;
  rejectedBotImpressions?: number;
  humanScoreBps?: number;
  estimatedSpendSavedUsdc?: number;
  createdAt: string | null;
}

export interface CampaignHumanProofPayload {
  campaignId: string;
  humanTrafficRequired: boolean;
  minHumanScoreBps: number;
  verifiedHumanImpressions: number;
  rejectedBotImpressions: number;
  totalEvaluatedImpressions: number;
  humanScoreBps: number;
  avgActiveReadSec: number;
  estimatedSpendSavedUsdc: number;
  refundedBotSpendUsdc: number;
  piiFields: number;
  antiReconstructionMode: string;
  kAnonymityFloor: number;
  ftdpAntiReconstructionUrl?: string;
  latestProof?: {
    proofId?: string;
    proofType?: string;
    status?: string;
    risc0ReceiptDigest?: string | null;
    imageId?: string | null;
    epochId?: string | null;
    ftdpConsentRoot?: string | null;
    arweaveUrl?: string | null;
    solanaExplorerUrl?: string | null;
    attestedBy?: string | null;
    verifiedAt?: string | null;
  } | null;
}

export interface AdvertiserCampaignTotals {
  impressions: number;
  clicks: number;
  spend: number;
  budget: number;
  activeCampaigns: number;
  totalCampaigns: number;
  proofsPending: number;
  proofsVerified: number;
}

export interface AdvertiserCampaignsPayload {
  ownerKey?: string;
  updatedAt?: string;
  totals?: AdvertiserCampaignTotals;
  campaigns?: AdvertiserCampaignItem[];
  timeseries?: DailyMetricPoint[];
}

export type RfvSubmissionStatus = "submitted" | "approved" | "revision_requested" | "rejected";

export interface RfvRequestItem {
  id: string;
  brandName: string;
  title: string;
  category: string;
  format?: string;
  aspectRatio?: string;
  durationSec?: number;
  bountyUsd?: number;
  bountyUsdc?: number;
  revShareBps?: number;
  currency?: string;
  brief?: string;
  description?: string;
  deliverables?: string[];
  referenceUrl?: string | null;
  deadline?: string;
  slotsAvailable?: number;
  status: string;
  ownerKey: string;
  submissionCount?: number;
  createdAt: string;
}

export function getRfvBountyUsd(rfv: Pick<RfvRequestItem, "bountyUsd" | "bountyUsdc">): number {
  const raw = rfv.bountyUsd ?? rfv.bountyUsdc ?? 0;
  const num = Number(raw);
  return Number.isFinite(num) ? num : 0;
}

export function getRfvBrief(rfv: Pick<RfvRequestItem, "brief" | "description">): string {
  return String(rfv.brief || rfv.description || "");
}

export function getRfvFormat(rfv: Pick<RfvRequestItem, "format" | "aspectRatio">, fallback = "9:16"): string {
  return String(rfv.format || rfv.aspectRatio || fallback);
}

export interface RfvSubmissionItem {
  id: string;
  rfvId: string;
  rfvTitle: string;
  brandName: string;
  bountyUsd: number;
  creatorKey: string;
  creatorHandle: string;
  videoUrl: string;
  pitchNote: string;
  payoutWallet: string | null;
  status: RfvSubmissionStatus;
  createdAt: string;
}

export interface AccountProfile {
  ownerKey: string;
  role: "publisher" | "advertiser" | "creator";
  displayName?: string;
  handle?: string;
  bio?: string;
  niche?: string;
  website?: string;
  portfolioUrl?: string;
  payoutWallet?: string;
  updatedAt?: string;
}

export const EMPTY_PUBLISHER_TOTALS: PublisherSpacesTotals = {
  impressions: 0,
  clicks: 0,
  proofsPending: 0,
  proofsVerified: 0,
};

export const EMPTY_ADVERTISER_TOTALS: AdvertiserCampaignTotals = {
  impressions: 0,
  clicks: 0,
  spend: 0,
  budget: 0,
  activeCampaigns: 0,
  totalCampaigns: 0,
  proofsPending: 0,
  proofsVerified: 0,
};

export const SAAS_DONUT_COLORS = ["#34d399", "#60a5fa", "#a78bfa", "#f472b6", "#fbbf24", "#2dd4bf"];

export interface SaasFetchOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  fallbackError?: string;
}

export type SaasAuthTokenProvider = () => Promise<string | null | undefined> | string | null | undefined;

let saasAuthTokenProvider: SaasAuthTokenProvider | null = null;
let saasIdentityTokenProvider: SaasAuthTokenProvider | null = null;

export function setSaasAuthTokenProvider(provider: SaasAuthTokenProvider | null): void {
  saasAuthTokenProvider = provider;
}

export function setSaasIdentityTokenProvider(provider: SaasAuthTokenProvider | null): void {
  saasIdentityTokenProvider = provider;
}

export async function getSaasAuthToken(): Promise<string | null> {
  if (!saasAuthTokenProvider) return null;
  try {
    const token = await saasAuthTokenProvider();
    return typeof token === "string" && token.trim() ? token.trim() : null;
  } catch {
    return null;
  }
}

export async function getSaasIdentityToken(): Promise<string | null> {
  if (!saasIdentityTokenProvider) return null;
  try {
    const token = await saasIdentityTokenProvider();
    return typeof token === "string" && token.trim() ? token.trim() : null;
  } catch {
    return null;
  }
}

function getAllowedSaasApiOrigin(): string | null {
  const base = resolveSaasApiUrl();
  if (!base) return null;
  try {
    return new URL(base).origin;
  } catch {
    return null;
  }
}

export function isAllowedSaasApiOrigin(url: string): boolean {
  const allowedApiOrigin = getAllowedSaasApiOrigin();
  if (!allowedApiOrigin) return false;
  try {
    const baseOrigin =
      typeof window !== "undefined" && window.location?.origin
        ? window.location.origin
        : undefined;
    const targetOrigin = baseOrigin ? new URL(url, baseOrigin).origin : new URL(url).origin;
    return targetOrigin === allowedApiOrigin;
  } catch {
    return false;
  }
}

/**
 * Shared JSON fetch wrapper for SaaS endpoints with consistent no-store caching,
 * automatic Privy Bearer JWT + identity token forwarding strictly to the configured
 * Panorama API origin, and error extraction.
 */
export async function saasFetchJson<T = unknown>(url: string, options: SaasFetchOptions = {}): Promise<T> {
  const { body, fallbackError, headers, cache = "no-store", ...rest } = options;
  const hasBody = body !== undefined;
  const resolvedHeaders = new Headers(headers);
  if (hasBody && !resolvedHeaders.has("Content-Type")) {
    resolvedHeaders.set("Content-Type", "application/json");
  }
  if (isAllowedSaasApiOrigin(url)) {
    if (!resolvedHeaders.has("Authorization")) {
      const authToken = await getSaasAuthToken();
      if (authToken) {
        resolvedHeaders.set("Authorization", `Bearer ${authToken}`);
      }
    }
    const currentAuth = (resolvedHeaders.get("Authorization") || "").trim();
    const isAgentKeyAuth = /^Bearer\s+pan_agt_/i.test(currentAuth);
    if (!resolvedHeaders.has("x-privy-id-token") && !isAgentKeyAuth) {
      const identityToken = await getSaasIdentityToken();
      if (identityToken) {
        resolvedHeaders.set("x-privy-id-token", identityToken);
      }
    }
  } else {
    resolvedHeaders.delete("Authorization");
    resolvedHeaders.delete("x-privy-id-token");
  }

  const res = await fetch(url, {
    ...rest,
    cache,
    headers: resolvedHeaders,
    ...(hasBody ? { body: typeof body === "string" ? body : JSON.stringify(body) } : {}),
  });

  const json = (await res.json().catch(() => ({}))) as { error?: string } & Record<string, unknown>;
  if (!res.ok) {
    throw new Error(json?.error || fallbackError || `Request failed (${res.status})`);
  }
  return json as T;
}

/**
 * Build owner query string without placing email addresses in URL query params (M20).
 */
export function buildOwnerQuery(ownerKey: string, solanaWallet?: string, _email?: string): string {
  void _email;
  const params = new URLSearchParams({ ownerKey });
  if (solanaWallet) params.set("wallet", solanaWallet);
  return `?${params.toString()}`;
}

export function buildOwnerBody(
  ownerKey: string,
  solanaWallet?: string,
  email?: string
): { ownerKey: string; wallet?: string; email?: string } {
  return {
    ownerKey,
    ...(solanaWallet ? { wallet: solanaWallet } : {}),
    ...(email && email.trim() ? { email: email.trim().toLowerCase() } : {}),
  };
}

export function resolvePlacementDimensions(row: {
  placementId: string;
  width?: number;
  height?: number;
}): { width: number; height: number } {
  const isLeaderboard = row.placementId.includes("leaderboard");
  return {
    width: Number(row.width || (isLeaderboard ? 728 : 300)),
    height: Number(row.height || (isLeaderboard ? 90 : 250)),
  };
}

export function clampDimension(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.round(value)));
}

export function formatCtrPct(clicks: number, impressions: number): string {
  return impressions > 0 ? ((clicks / impressions) * 100).toFixed(2) : "0.00";
}

export function extractDailySeries(payload: {
  timeseries?: DailyMetricPoint[];
  daily?: DailyMetricPoint[];
} | null | undefined): DailyMetricPoint[] {
  if (!payload) return [];
  if (Array.isArray(payload.timeseries)) return payload.timeseries.slice(-14);
  if (Array.isArray(payload.daily)) return payload.daily.slice(-14);
  return [];
}

export function getErrorMessage(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

/**
 * Reusable clipboard copy hook with automatic timer cleanup (supports keyed or single copy feedback).
 */
export function useClipboardCopy(resetMs = 1800) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const copy = useCallback(
    async (text: string, key = "default"): Promise<boolean> => {
      if (!text || typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
        return false;
      }
      try {
        await navigator.clipboard.writeText(text);
        setCopiedKey(key);
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => {
          setCopiedKey(null);
          timerRef.current = null;
        }, resetMs);
        return true;
      } catch {
        return false;
      }
    },
    [resetMs]
  );

  const isCopied = useCallback((key = "default") => copiedKey === key, [copiedKey]);

  return { copiedKey, isCopied, copy };
}

export type CreatorAttributionChannel = "youtube" | "podcast" | "newsletter" | "ugc";
export type CreatorAttributionModel = "position_based" | "time_decay" | "equal_multi_touch";

export interface CreatorAttributionAllocationRow {
  creatorId: string;
  handle: string;
  channel: CreatorAttributionChannel;
  role: string;
  wallet: string;
  weightBps: number;
  amountLamports: string;
  amountUsdc: number;
}

export interface CreatorAttributionComparisonRow {
  creatorId: string;
  handle: string;
  channel: CreatorAttributionChannel;
  role: string;
  wallet: string;
  fairTradeWeightBps: number;
  fairTradeUsdc: number;
  legacyLastClickBps: number;
  legacyLastClickUsdc: number;
  deltaUsdc: number;
}

export interface CreatorAttributionCampaign {
  id: string;
  title: string;
  brandName: string;
  ownerKey: string;
  ftdpCleanRoomId: string;
  ftdpRemoteBacked?: boolean;
  hashingSalt: string;
  attributionModel: CreatorAttributionModel;
  minK: number;
  roasBudgetUsdc: number;
  roasBudgetMicros: string;
  status: string;
  creators: Array<{
    creatorId: string;
    handle: string;
    channel: CreatorAttributionChannel;
    role: string;
    wallet: string;
  }>;
  cohortSummary: Array<{
    id: string;
    role: string;
    creatorId: string | null;
    channel: string | null;
    label: string;
    rowCount: number;
    exposedCount: number;
    convertedCount: number;
    uploadedAt: string;
    forwardedToFtdp?: boolean;
  }>;
  odometer: {
    epsilonBudget: number;
    epsilonSpent: number;
    remainingEpsilon: number;
    queriesRun: number;
    perKeyLimit: number;
    maxKeyQueries: number;
    ok: boolean;
  };
  splitPoolId: string | null;
  poolPda: string | null;
  latestEpoch: {
    id: string;
    poolId: string;
    epochIndex: number;
    poolPda: string;
    merkleRoot: string;
    totalAllocatedLamports: string;
    claimantCount: number;
    dustLamports: string;
    createdAt: string;
  } | null;
  latestProof: {
    id: string;
    proofType: string;
    status: string;
    ftdpCleanRoomId: string;
    ftdpReceiptHash: string;
    attributionModel: CreatorAttributionModel;
    matchedConverters: number;
    attributedRevenueUsdcMicros: number;
    verifiedLiftBps: number;
    splitsMerkleRoot: string;
    piiFields: number;
    odometerOk: boolean;
    risc0ReceiptDigest: string | null;
    imageId: string | null;
    arweaveUrl: string | null;
    solanaExplorerUrl: string | null;
    createdAt: string;
    verifiedAt: string | null;
  } | null;
  allocations: CreatorAttributionAllocationRow[];
  legacyLastClickComparison: CreatorAttributionComparisonRow[] | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreatorAttributionSimulationPayload {
  simulated: boolean;
  piiFields: number;
  minK: number;
  model: CreatorAttributionModel;
  budgetUsdc: number;
  totalWeightBps: number;
  dustLamports: string;
  matchedConvertersDemo: number;
  verifiedLiftBpsDemo: number;
  comparison: CreatorAttributionComparisonRow[];
  allocations: CreatorAttributionAllocationRow[];
  legacyNote: string;
  differentialPrivacy?: {
    mechanism: string;
    epsilonCost: number;
    kAnonymityFloor: number;
  };
}
