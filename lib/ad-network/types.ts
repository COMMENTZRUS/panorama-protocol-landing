/**
 * Panorama publisher ad surfaces — shared types for display + streaming video.
 * Ingestion shapes follow market-api docs; RISC Zero fields describe the prover hand-off.
 */

export type AdSurface = "display" | "video" | "dynamic";

export type VideoMilestone = "q25" | "q50" | "q75" | "complete";

export type PanoramaAdProviderConfig = {
  /** market-api origin (see /docs). */
  apiUrl: string;
  /** Fallback when /v1/display/ads has no fill (e.g. unknown placement). */
  campaignId: string;
  publisherId: string;
  placementDisplay: string;
  placementVideo: string;
  /** Initial correlation scope for this page view. */
  correlationId: string;
  /** Optional pseudonymous viewer key for session-scoped playback metrics. */
  viewerKey?: string;
  /** If false, components must not emit network I/O. */
  consentGranted: boolean;
  /**
   * `sim` — deterministic journal digest in-browser (no zkVM).
   * `exec` — reserved for risc0-prover / RISC0_PROVER_CMD (not executed here).
   */
  riscZeroMode: "sim" | "exec";
  /**
   * When true (default), fetch GET /v1/display/ads for `placementDisplay` and bind campaign + creative from market-api.
   */
  useAdDecision?: boolean;
};

/** Response shape from market-api GET /v1/display/ads */
export type DisplayAdDecision = {
  decisionId: string;
  decisionToken?: string;
  placementId: string;
  campaignId: string;
  creativeId: string;
  lineItemId?: string;
  bid?: number;
  creative: {
    id: string;
    title?: string;
    assetUrl: string;
    clickUrl?: string;
    width?: number;
    height?: number;
  };
};

export type IngestImpressionBody = {
  eventId: string;
  placementId: string;
  campaignId: string;
  decisionId?: string;
  decisionToken?: string;
  creativeId?: string;
  adType?: AdSurface;
  quartile?: VideoMilestone | string;
  schemaVersion?: number;
  publisherId?: string;
  viewerKey?: string;
};

/** Metadata carried alongside ingestion for UI / future schema expansion. */
export type ImpressionTelemetry = {
  correlationId: string;
  publisherId: string;
  surface: AdSurface;
  adType?: AdSurface;
  /** Viewability or playback context (non-PII). */
  context: Record<string, unknown>;
};

export type RiscZeroSimulatedReceipt = {
  guestTag: "VIEWABILITY_V1" | "PLAYBACK_QUARTILES_V1";
  journalDigest: `0x${string}`;
  imageId: string;
  mode: "sim" | "exec";
  /** Human-readable note for operators. */
  note: string;
};

export type EmitResult = {
  ok: boolean;
  status: number;
  bodyText?: string;
  receipt: RiscZeroSimulatedReceipt;
};
