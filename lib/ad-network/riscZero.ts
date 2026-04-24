import type { AdSurface, RiscZeroSimulatedReceipt } from "./types";
import { sha256Hex } from "./crypto";

const DEFAULT_IMAGE_ID =
  process.env.NEXT_PUBLIC_RISC0_VIEWABILITY_IMAGE_ID || "RISC0_IMAGE_ID_NOT_CONFIGURED";

/**
 * Binds a canonical event string to a journal digest — the same commitment
 * risc0-prover would anchor before verifier-api checks the receipt lane.
 * Browser builds `sim` only; `exec` is documented for production services.
 */
export async function buildSimulatedRiscZeroReceipt(args: {
  canonicalEvent: string;
  surface: AdSurface;
  guestTag: RiscZeroSimulatedReceipt["guestTag"];
  mode: "sim" | "exec";
}): Promise<RiscZeroSimulatedReceipt> {
  const digest = await sha256Hex(
    `risc0:journal:v1|guest=${args.guestTag}|surface=${args.surface}|${args.canonicalEvent}`
  );
  return {
    guestTag: args.guestTag,
    journalDigest: `0x${digest}` as `0x${string}`,
    imageId: DEFAULT_IMAGE_ID,
    mode: args.mode,
    note:
      args.mode === "sim"
        ? "Simulated journal digest in-browser. Production: guest executes in risc0-prover; verifier-api validates receipt + policy."
        : "Exec mode is reserved for risc0-prover (RISC0_PROVER_CMD) — not run in this bundle.",
  };
}
