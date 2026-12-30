"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type {
  DisplayAdDecision,
  EmitResult,
  PanoramaAdProviderConfig,
  RiscZeroSimulatedReceipt,
} from "@/lib/ad-network/types";
import { emitSignedClick, emitSignedImpression } from "@/lib/ad-network/ingest";
import { newEventId } from "@/lib/ad-network/ids";
import { buildSimulatedRiscZeroReceipt } from "@/lib/ad-network/riscZero";
import { sanitizeExternalUrl, sanitizeMediaUrl } from "@/lib/security";

function assetOriginBase(): string {
  if (typeof process === "undefined" || !process.env.NEXT_PUBLIC_PANORAMA_ASSET_ORIGIN) return "";
  const safe = sanitizeExternalUrl(process.env.NEXT_PUBLIC_PANORAMA_ASSET_ORIGIN);
  return safe ? safe.replace(/\/$/, "") : "";
}

/** Resolve catalog `assetUrl` to a browser-loadable safe URL (relative path or HTTPS). */
export function resolvePublisherAssetUrl(assetUrl: string): string {
  const safe = sanitizeMediaUrl(assetUrl);
  if (!safe) return "";
  if (/^https?:\/\//i.test(safe)) return safe;
  const envBase = assetOriginBase();
  if (envBase) return `${envBase}${safe}`;
  if (typeof window === "undefined") return safe;
  return `${window.location.origin}${safe}`;
}

type PanoramaAdContextValue = {
  config: PanoramaAdProviderConfig;
  effectiveConfig: PanoramaAdProviderConfig;
  displayDecision: DisplayAdDecision | null;
  displayDecisionLoading: boolean;
  displayDecisionError: string | null;
  resolvePublisherAssetUrl: typeof resolvePublisherAssetUrl;
  lastEmit: EmitResult | null;
  lastReceipt: RiscZeroSimulatedReceipt | null;
  lastError: string | null;
  recordEmit: (result: EmitResult) => void;
  refreshDisplayDecision: () => Promise<DisplayAdDecision | null>;
  emitDisplayImpression: (ctx: Record<string, unknown>) => Promise<EmitResult>;
  emitDisplayClick: (clickUrl: string, ctx?: Record<string, unknown>) => Promise<{ ok: boolean; status: number; bodyText: string }>;
  emitVideoMilestone: (milestone: string, ctx: Record<string, unknown>) => Promise<EmitResult>;
};

function makeFreshCorrelationId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `cor_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

const PanoramaAdContext = createContext<PanoramaAdContextValue | null>(null);

async function deniedReceipt(): Promise<RiscZeroSimulatedReceipt> {
  return buildSimulatedRiscZeroReceipt({
    canonicalEvent: "consent:denied",
    surface: "display",
    guestTag: "VIEWABILITY_V1",
    mode: "sim",
  });
}

export function PanoramaAdProvider({
  children,
  config,
}: {
  children: React.ReactNode;
  config: PanoramaAdProviderConfig;
}) {
  const [lastEmit, setLastEmit] = useState<EmitResult | null>(null);
  const [lastReceipt, setLastReceipt] = useState<RiscZeroSimulatedReceipt | null>(null);
  const [lastError, setLastError] = useState<string | null>(null);
  const useAdDecision = config.useAdDecision !== false;
  const [displayDecision, setDisplayDecision] = useState<DisplayAdDecision | null>(null);
  const [displayDecisionLoading, setDisplayDecisionLoading] = useState(
    () => Boolean(useAdDecision && config.apiUrl && config.placementDisplay)
  );
  const [displayDecisionError, setDisplayDecisionError] = useState<string | null>(null);
  const [activeCorrelationId, setActiveCorrelationId] = useState<string>(() => config.correlationId || "");
  const activeCorrelationIdRef = useRef<string>(config.correlationId || "");
  const displayDecisionRef = useRef<DisplayAdDecision | null>(null);
  const displayDecisionConsumedRef = useRef<boolean>(false);
  const displayDecisionInFlightRef = useRef<Promise<DisplayAdDecision | null> | null>(null);
  const videoDecisionRef = useRef<DisplayAdDecision | null>(null);
  const videoDecisionInFlightRef = useRef<Promise<DisplayAdDecision | null> | null>(null);

  useEffect(() => {
    if (config.correlationId) {
      activeCorrelationIdRef.current = config.correlationId;
      setActiveCorrelationId(config.correlationId);
    }
  }, [config.correlationId]);

  const rotateCorrelationId = useCallback((): string => {
    const next = makeFreshCorrelationId();
    activeCorrelationIdRef.current = next;
    setActiveCorrelationId(next);
    return next;
  }, []);

  const recordEmit = useCallback((result: EmitResult) => {
    setLastEmit(result);
    setLastReceipt(result.receipt);
    setLastError(result.ok ? null : result.bodyText || `HTTP ${result.status}`);
  }, []);

  const fetchDisplayDecision = useCallback(async (signal?: AbortSignal): Promise<DisplayAdDecision | null> => {
    const safeApi = sanitizeExternalUrl(config.apiUrl);
    if (!useAdDecision || !safeApi || !config.placementDisplay) {
      return null;
    }
    const url = `${safeApi.replace(/\/$/, "")}/v1/display/ads?${new URLSearchParams({
      placementId: config.placementDisplay,
      publisherId: config.publisherId || "",
    }).toString()}`;
    const res = await fetch(url, { signal });
    if (res.status === 204) return null;
    if (!res.ok) {
      throw new Error(`ads decision HTTP ${res.status}`);
    }
    const json = (await res.json()) as { data?: DisplayAdDecision };
    if (json?.data?.campaignId && json.data.creative?.assetUrl) {
      return json.data;
    }
    return null;
  }, [useAdDecision, config.apiUrl, config.placementDisplay, config.publisherId]);

  const fetchVideoDecision = useCallback(async (signal?: AbortSignal): Promise<DisplayAdDecision | null> => {
    const safeApi = sanitizeExternalUrl(config.apiUrl);
    if (!useAdDecision || !safeApi || !config.placementVideo) {
      return null;
    }
    const url = `${safeApi.replace(/\/$/, "")}/v1/display/ads?${new URLSearchParams({
      placementId: config.placementVideo,
      publisherId: config.publisherId || "",
      adType: "video",
    }).toString()}`;
    const res = await fetch(url, { signal });
    if (res.status === 204) return null;
    if (!res.ok) {
      throw new Error(`video ads decision HTTP ${res.status}`);
    }
    const json = (await res.json()) as { data?: DisplayAdDecision };
    if (json?.data?.campaignId && (json.data.decisionToken || json.data.decisionId)) {
      return json.data;
    }
    return null;
  }, [useAdDecision, config.apiUrl, config.placementVideo, config.publisherId]);

  useEffect(() => {
    const safeApi = sanitizeExternalUrl(config.apiUrl);
    if (!useAdDecision || !safeApi || !config.placementVideo) {
      videoDecisionRef.current = null;
      return;
    }
    let cancelled = false;
    const controller = new AbortController();
    const req = fetchVideoDecision(controller.signal)
      .then((next) => {
        if (!cancelled) {
          videoDecisionRef.current = next;
        }
        return next;
      })
      .catch(() => null);
    videoDecisionInFlightRef.current = req;
    return () => {
      cancelled = true;
      controller.abort();
      if (videoDecisionInFlightRef.current === req) {
        videoDecisionInFlightRef.current = null;
      }
    };
  }, [useAdDecision, config.apiUrl, config.placementVideo, config.publisherId, fetchVideoDecision]);

  useEffect(() => {
    const safeApi = sanitizeExternalUrl(config.apiUrl);
    if (!useAdDecision || !safeApi || !config.placementDisplay) {
      displayDecisionRef.current = null;
      setDisplayDecision(null);
      setDisplayDecisionLoading(false);
      setDisplayDecisionError(null);
      return;
    }
    let cancelled = false;
    const controller = new AbortController();
    setDisplayDecisionLoading(true);
    setDisplayDecisionError(null);

    void (async () => {
      try {
        const next = await fetchDisplayDecision(controller.signal);
        if (cancelled) return;
        displayDecisionRef.current = next;
        displayDecisionConsumedRef.current = false;
        setDisplayDecision(next);
      } catch (e) {
        if (!cancelled) {
          displayDecisionRef.current = null;
          displayDecisionConsumedRef.current = false;
          setDisplayDecisionError(e instanceof Error ? e.message : String(e));
          setDisplayDecision(null);
        }
      } finally {
        if (!cancelled) setDisplayDecisionLoading(false);
      }
    })();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [useAdDecision, config.apiUrl, config.placementDisplay, config.publisherId, fetchDisplayDecision]);

  const refreshDisplayDecision = useCallback(async (): Promise<DisplayAdDecision | null> => {
    const safeApi = sanitizeExternalUrl(config.apiUrl);
    if (!useAdDecision || !safeApi || !config.placementDisplay) {
      rotateCorrelationId();
      displayDecisionConsumedRef.current = false;
      return null;
    }
    if (displayDecisionInFlightRef.current) {
      return displayDecisionInFlightRef.current;
    }
    rotateCorrelationId();
    const req = fetchDisplayDecision()
      .then((next) => {
        if (next) {
          displayDecisionRef.current = next;
          displayDecisionConsumedRef.current = false;
          setDisplayDecision(next);
        }
        return next;
      })
      .catch(() => null)
      .finally(() => {
        if (displayDecisionInFlightRef.current === req) {
          displayDecisionInFlightRef.current = null;
        }
      });
    displayDecisionInFlightRef.current = req;
    return req;
  }, [config.apiUrl, config.placementDisplay, fetchDisplayDecision, rotateCorrelationId, useAdDecision]);

  const effectiveConfig = useMemo((): PanoramaAdProviderConfig => {
    const corr = activeCorrelationId || config.correlationId;
    if (displayDecision?.campaignId) {
      return { ...config, correlationId: corr, campaignId: displayDecision.campaignId };
    }
    return { ...config, correlationId: corr };
  }, [activeCorrelationId, config, displayDecision]);

  const emitDisplayImpression = useCallback(
    async (ctx: Record<string, unknown>) => {
      if (!effectiveConfig.consentGranted) {
        const msg = "Consent not granted — impression not emitted.";
        const receipt = await deniedReceipt();
        const r: EmitResult = { ok: false, status: 0, bodyText: msg, receipt };
        recordEmit(r);
        return r;
      }
      let activeDecision = displayDecisionRef.current || displayDecision;
      const wasConsumed = displayDecisionConsumedRef.current;
      if (!wasConsumed && activeDecision) {
        // Synchronously claim the single-use decisionToken before awaiting so a concurrent click cannot reuse it.
        displayDecisionConsumedRef.current = true;
      }
      if (useAdDecision && (wasConsumed || !activeDecision)) {
        const refreshed = await refreshDisplayDecision();
        if (refreshed) {
          activeDecision = refreshed;
          displayDecisionConsumedRef.current = true;
        } else if (wasConsumed) {
          // Do not resend an already-consumed decisionToken when refreshDisplayDecision() returns null.
          activeDecision = activeDecision
            ? { ...activeDecision, decisionToken: undefined, decisionId: undefined }
            : null;
        }
      } else if (wasConsumed) {
        rotateCorrelationId();
      }
      const sendOnce = async (decision: DisplayAdDecision | null) => {
        const eventId = newEventId("evt_display");
        const corr = activeCorrelationIdRef.current || effectiveConfig.correlationId || rotateCorrelationId();
        const body = {
          eventId,
          placementId: effectiveConfig.placementDisplay,
          campaignId: decision?.campaignId || effectiveConfig.campaignId,
          ...(decision?.decisionId ? { decisionId: decision.decisionId } : {}),
          ...(decision?.decisionToken ? { decisionToken: decision.decisionToken } : {}),
          ...(decision?.creativeId ? { creativeId: decision.creativeId } : {}),
        };
        displayDecisionConsumedRef.current = true;
        return emitSignedImpression({
          apiUrl: effectiveConfig.apiUrl,
          body,
          telemetry: {
            correlationId: corr,
            publisherId: effectiveConfig.publisherId,
            surface: "display",
            context: ctx,
          },
          riscZeroMode: effectiveConfig.riscZeroMode,
        });
      };

      let result = await sendOnce(activeDecision);
      // If a single-use decisionToken or correlationId raced and returned 409 Conflict, mint fresh credentials once and retry cleanly.
      if (!result.ok && result.status === 409 && useAdDecision) {
        const freshDecision = await refreshDisplayDecision();
        if (freshDecision) {
          displayDecisionConsumedRef.current = true;
          result = await sendOnce(freshDecision);
        }
      }
      recordEmit(result);
      return result;
    },
    [effectiveConfig, displayDecision, useAdDecision, refreshDisplayDecision, rotateCorrelationId, recordEmit]
  );

  const emitDisplayClick = useCallback(
    async (clickUrl: string, ctx: Record<string, unknown> = {}) => {
      if (!effectiveConfig.consentGranted) {
        return { ok: false, status: 0, bodyText: "Consent not granted — click not emitted." };
      }
      let activeDecision = displayDecisionRef.current || displayDecision;
      const wasConsumed = displayDecisionConsumedRef.current;
      if (!wasConsumed && activeDecision) {
        // Synchronously consume the current single-use token so concurrent impressions/clicks do not collide.
        displayDecisionConsumedRef.current = true;
      }
      if (useAdDecision && (wasConsumed || !activeDecision)) {
        const refreshed = await refreshDisplayDecision();
        if (refreshed) {
          activeDecision = refreshed;
          displayDecisionConsumedRef.current = true;
        } else if (wasConsumed) {
          // Do not resend an already-consumed decisionToken when refreshDisplayDecision() returns null.
          activeDecision = activeDecision
            ? { ...activeDecision, decisionToken: undefined, decisionId: undefined }
            : null;
        }
      } else if (wasConsumed) {
        rotateCorrelationId();
      }

      const sendClickOnce = async (decision: DisplayAdDecision | null) => {
        const eventId = newEventId("evt_click");
        const corr = activeCorrelationIdRef.current || effectiveConfig.correlationId || rotateCorrelationId();
        const body = {
          eventId,
          placementId: effectiveConfig.placementDisplay,
          campaignId: decision?.campaignId || effectiveConfig.campaignId,
          clickUrl,
          ...(decision?.decisionId ? { decisionId: decision.decisionId } : {}),
          ...(decision?.decisionToken ? { decisionToken: decision.decisionToken } : {}),
          ...(decision?.creativeId ? { creativeId: decision.creativeId } : {}),
        };
        displayDecisionConsumedRef.current = true;
        return emitSignedClick({
          apiUrl: effectiveConfig.apiUrl,
          body,
          telemetry: {
            correlationId: corr,
            publisherId: effectiveConfig.publisherId,
            surface: "display",
            context: ctx,
          },
        });
      };

      let result = await sendClickOnce(activeDecision);
      // Single 409 Conflict retry with a freshly minted decisionToken & correlationId.
      if (!result.ok && result.status === 409 && useAdDecision) {
        const freshDecision = await refreshDisplayDecision();
        if (freshDecision) {
          displayDecisionConsumedRef.current = true;
          result = await sendClickOnce(freshDecision);
        }
      }
      // Rotate via refreshDisplayDecision in the background (deduplicated via displayDecisionInFlightRef
      // and resetting displayDecisionConsumedRef.current = false once the fresh token arrives).
      if (useAdDecision) {
        void refreshDisplayDecision().catch(() => {});
      }
      return result;
    },
    [effectiveConfig, displayDecision, useAdDecision, refreshDisplayDecision, rotateCorrelationId]
  );

  const emitVideoMilestone = useCallback(
    async (milestone: string, ctx: Record<string, unknown>) => {
      if (!effectiveConfig.consentGranted) {
        const msg = "Consent not granted — video telemetry not emitted.";
        const receipt = await buildSimulatedRiscZeroReceipt({
          canonicalEvent: `consent:denied:video:${milestone}`,
          surface: "video",
          guestTag: "PLAYBACK_QUARTILES_V1",
          mode: "sim",
        });
        const r: EmitResult = { ok: false, status: 0, bodyText: msg, receipt };
        recordEmit(r);
        return r;
      }
      let activeVideoDecision = videoDecisionRef.current;
      if (!activeVideoDecision && useAdDecision) {
        try {
          if (videoDecisionInFlightRef.current) {
            activeVideoDecision = await videoDecisionInFlightRef.current;
          } else {
            activeVideoDecision = await fetchVideoDecision();
          }
          if (activeVideoDecision) {
            videoDecisionRef.current = activeVideoDecision;
          }
        } catch {
          activeVideoDecision = null;
        }
      }
      const eventId = newEventId("evt_video");
      const body = {
        eventId,
        placementId: effectiveConfig.placementVideo,
        campaignId: activeVideoDecision?.campaignId || effectiveConfig.campaignId,
        adType: "video" as const,
        quartile: milestone,
        ...(activeVideoDecision?.decisionId ? { decisionId: activeVideoDecision.decisionId } : {}),
        ...(activeVideoDecision?.decisionToken ? { decisionToken: activeVideoDecision.decisionToken } : {}),
        ...(activeVideoDecision?.creativeId ? { creativeId: activeVideoDecision.creativeId } : {}),
      };
      const result = await emitSignedImpression({
        apiUrl: effectiveConfig.apiUrl,
        body,
        telemetry: {
          correlationId: effectiveConfig.correlationId,
          publisherId: effectiveConfig.publisherId,
          adType: "video",
          surface: "video",
          context: { ...ctx, milestone, quartile: milestone },
        },
        riscZeroMode: effectiveConfig.riscZeroMode,
      });
      recordEmit(result);
      return result;
    },
    [effectiveConfig, useAdDecision, fetchVideoDecision, recordEmit]
  );

  const value = useMemo(
    () => ({
      config,
      effectiveConfig,
      displayDecision,
      displayDecisionLoading,
      displayDecisionError,
      resolvePublisherAssetUrl,
      lastEmit,
      lastReceipt,
      lastError,
      recordEmit,
      refreshDisplayDecision,
      emitDisplayImpression,
      emitDisplayClick,
      emitVideoMilestone,
    }),
    [
      config,
      effectiveConfig,
      displayDecision,
      displayDecisionLoading,
      displayDecisionError,
      lastEmit,
      lastReceipt,
      lastError,
      recordEmit,
      refreshDisplayDecision,
      emitDisplayImpression,
      emitDisplayClick,
      emitVideoMilestone,
    ]
  );

  return <PanoramaAdContext.Provider value={value}>{children}</PanoramaAdContext.Provider>;
}

export function usePanoramaAd(): PanoramaAdContextValue {
  const v = useContext(PanoramaAdContext);
  if (!v) throw new Error("usePanoramaAd must be used within PanoramaAdProvider");
  return v;
}
