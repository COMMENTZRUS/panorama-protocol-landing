import type { EmitResult, IngestImpressionBody, ImpressionTelemetry, RiscZeroSimulatedReceipt } from "./types";
import { mockSignatureHex } from "./crypto";
import { buildSimulatedRiscZeroReceipt } from "./riscZero";
import { sanitizeExternalUrl } from "@/lib/security";

function stableStringify(obj: Record<string, unknown>): string {
  const keys = Object.keys(obj).sort();
  return JSON.stringify(keys.reduce<Record<string, unknown>>((acc, k) => ({ ...acc, [k]: obj[k] }), {}));
}

export async function emitSignedImpression(args: {
  apiUrl: string;
  body: IngestImpressionBody;
  telemetry: ImpressionTelemetry;
  riscZeroMode: "sim" | "exec";
}): Promise<EmitResult> {
  const { decisionToken, ...restBody } = args.body;
  const payload: Record<string, unknown> = {
    ...restBody,
    correlationId: args.telemetry.correlationId,
    publisherId: args.telemetry.publisherId,
    surface: args.telemetry.surface,
    ctx: args.telemetry.context,
  };
  const canonical = stableStringify(payload);

  const receipt: RiscZeroSimulatedReceipt = await buildSimulatedRiscZeroReceipt({
    canonicalEvent: canonical,
    surface: args.telemetry.surface,
    guestTag: args.telemetry.surface === "video" ? "PLAYBACK_QUARTILES_V1" : "VIEWABILITY_V1",
    mode: args.riscZeroMode === "exec" ? "exec" : "sim",
  });

  // Note: mockSignatureHex is a non-cryptographic demo stand-in; production ingestion
  // relies on server-issued `decisionToken` and/or server-side publisher signing.
  const signature = await mockSignatureHex(canonical);

  const safeBase = sanitizeExternalUrl(args.apiUrl);
  if (!safeBase) {
    return {
      ok: false,
      status: 0,
      bodyText: "API URL is not configured or uses an unsafe protocol.",
      receipt,
    };
  }

  const url = `${safeBase.replace(/\/$/, "")}/ingest/impression`;
  let status = 0;
  let bodyText = "";
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-ecosystem-correlation-id": args.telemetry.correlationId,
      },
      body: JSON.stringify({
        ...payload,
        signature,
        ...(decisionToken ? { decisionToken } : {}),
      }),
    });
    status = res.status;
    bodyText = await res.text();
    return { ok: res.ok, status, bodyText, receipt };
  } catch (e) {
    bodyText = e instanceof Error ? e.message : String(e);
    return { ok: false, status, bodyText, receipt };
  }
}

export async function emitSignedClick(args: {
  apiUrl: string;
  body: IngestImpressionBody & { clickUrl?: string };
  telemetry: ImpressionTelemetry;
}): Promise<{ ok: boolean; status: number; bodyText: string }> {
  const { decisionToken, clickUrl, ...restBody } = args.body;
  const payload: Record<string, unknown> = {
    ...restBody,
    correlationId: args.telemetry.correlationId,
    publisherId: args.telemetry.publisherId,
    surface: args.telemetry.surface,
    ...(clickUrl ? { clickUrl } : {}),
    ctx: args.telemetry.context,
  };
  const canonical = stableStringify(payload);
  const signature = await mockSignatureHex(canonical);

  const safeBase = sanitizeExternalUrl(args.apiUrl);
  if (!safeBase) {
    return {
      ok: false,
      status: 0,
      bodyText: "API URL is not configured or uses an unsafe protocol.",
    };
  }

  const url = `${safeBase.replace(/\/$/, "")}/ingest/click`;
  let status = 0;
  let bodyText = "";
  try {
    const res = await fetch(url, {
      method: "POST",
      keepalive: true,
      headers: {
        "Content-Type": "application/json",
        "x-ecosystem-correlation-id": args.telemetry.correlationId,
      },
      body: JSON.stringify({
        ...payload,
        signature,
        ...(decisionToken ? { decisionToken } : {}),
      }),
    });
    status = res.status;
    bodyText = await res.text();
    return { ok: res.ok, status, bodyText };
  } catch (e) {
    bodyText = e instanceof Error ? e.message : String(e);
    return { ok: false, status, bodyText };
  }
}
