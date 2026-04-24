"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type {
  DisplayAdDecision,
  EmitResult,
  PanoramaAdProviderConfig,
  RiscZeroSimulatedReceipt,
} from "@/lib/ad-network/types";
import { emitSignedImpression } from "@/lib/ad-network/ingest";
import { newEventId } from "@/lib/ad-network/ids";
import { buildSimulatedRiscZeroReceipt } from "@/lib/ad-network/riscZero";

function assetOriginBase(): string {
  if (typeof process === "undefined" || !process.env.NEXT_PUBLIC_PANORAMA_ASSET_ORIGIN) return "";
  return String(process.env.NEXT_PUBLIC_PANORAMA_ASSET_ORIGIN).replace(/\/$/, "");
}

/** Resolve catalog `assetUrl` to a browser-loadable absolute URL. */
export function resolvePublisherAssetUrl(assetUrl: string): string {
  if (!assetUrl) return "";
  if (/^https?:\/\//i.test(assetUrl)) return assetUrl;
  const path = assetUrl.startsWith("/") ? assetUrl : `/${assetUrl}`;
  const envBase = assetOriginBase();
  if (envBase) return `${envBase}${path}`;
  if (typeof window === "undefined") return path;
  return `${window.location.origin}${path}`;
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
  emitDisplayImpression: (ctx: Record<string, unknown>) => Promise<EmitResult>;
  emitVideoMilestone: (milestone: string, ctx: Record<string, unknown>) => Promise<EmitResult>;
};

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

  useEffect(() => {
    if (!useAdDecision || !config.apiUrl || !config.placementDisplay) {
      setDisplayDecision(null);
      setDisplayDecisionLoading(false);
      setDisplayDecisionError(null);
      return;
    }
    let cancelled = false;
    setDisplayDecisionLoading(true);
    setDisplayDecisionError(null);
    const url = `${config.apiUrl.replace(/\/$/, "")}/v1/display/ads?${new URLSearchParams({
      placementId: config.placementDisplay,
      publisherId: config.publisherId || "",
    }).toString()}`;

    void (async () => {
      try {
        const res = await fetch(url);
        if (cancelled) return;
        if (res.status === 204) {
          setDisplayDecision(null);
          return;
        }
        if (!res.ok) {
          setDisplayDecisionError(`ads decision HTTP ${res.status}`);
          setDisplayDecision(null);
          return;
        }
        const json = (await res.json()) as { data?: DisplayAdDecision };
        if (json?.data?.campaignId && json.data.creative?.assetUrl) {
          setDisplayDecision(json.data);
        } else {
          setDisplayDecision(null);
        }
      } catch (e) {
        if (!cancelled) {
          setDisplayDecisionError(e instanceof Error ? e.message : String(e));
          setDisplayDecision(null);
        }
      } finally {
        if (!cancelled) setDisplayDecisionLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [useAdDecision, config.apiUrl, config.placementDisplay, config.publisherId]);

  const effectiveConfig = useMemo((): PanoramaAdProviderConfig => {
    if (displayDecision?.campaignId) {
      return { ...config, campaignId: displayDecision.campaignId };
    }
    return config;
  }, [config, displayDecision]);

  const emitDisplayImpression = useCallback(
    async (ctx: Record<string, unknown>) => {
      if (!effectiveConfig.consentGranted) {
        const msg = "Consent not granted — impression not emitted.";
        const receipt = await deniedReceipt();
        const r: EmitResult = { ok: false, status: 0, bodyText: msg, receipt };
        setLastEmit(r);
        setLastReceipt(receipt);
        setLastError(msg);
        return r;
      }
      const eventId = newEventId("evt_display");
      const body = {
        eventId,
        placementId: effectiveConfig.placementDisplay,
        campaignId: effectiveConfig.campaignId,
        ...(displayDecision?.decisionId ? { decisionId: displayDecision.decisionId } : {}),
        ...(displayDecision?.creativeId ? { creativeId: displayDecision.creativeId } : {}),
      };
      const result = await emitSignedImpression({
        apiUrl: effectiveConfig.apiUrl,
        body,
        telemetry: {
          correlationId: effectiveConfig.correlationId,
          publisherId: effectiveConfig.publisherId,
          surface: "display",
          context: ctx,
        },
        riscZeroMode: effectiveConfig.riscZeroMode,
      });
      setLastEmit(result);
      setLastReceipt(result.receipt);
      setLastError(result.ok ? null : result.bodyText || `HTTP ${result.status}`);
      return result;
    },
    [effectiveConfig, displayDecision]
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
        setLastEmit(r);
        setLastReceipt(receipt);
        setLastError(msg);
        return r;
      }
      const eventId = newEventId("evt_video");
      const body = {
        eventId,
        placementId: effectiveConfig.placementVideo,
        campaignId: effectiveConfig.campaignId,
      };
      const result = await emitSignedImpression({
        apiUrl: effectiveConfig.apiUrl,
        body,
        telemetry: {
          correlationId: effectiveConfig.correlationId,
          publisherId: effectiveConfig.publisherId,
          surface: "video",
          context: { ...ctx, milestone },
        },
        riscZeroMode: effectiveConfig.riscZeroMode,
      });
      setLastEmit(result);
      setLastReceipt(result.receipt);
      setLastError(result.ok ? null : result.bodyText || `HTTP ${result.status}`);
      return result;
    },
    [effectiveConfig]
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
      emitDisplayImpression,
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
      emitDisplayImpression,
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
