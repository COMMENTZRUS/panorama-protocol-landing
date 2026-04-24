import type { EmitResult, IngestImpressionBody, ImpressionTelemetry, RiscZeroSimulatedReceipt } from "./types";
import { mockSignatureHex } from "./crypto";
import { buildSimulatedRiscZeroReceipt } from "./riscZero";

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
  const payload: Record<string, unknown> = {
    ...args.body,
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

  const signature = await mockSignatureHex(canonical);

  const url = `${args.apiUrl.replace(/\/$/, "")}/ingest/impression`;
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
