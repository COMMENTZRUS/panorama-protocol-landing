import { U64_MAX } from "@/lib/security";

/**
 * Parse a non-negative decimal token amount string into exact u64 base units.
 * Returns null if the string is malformed, has too many decimal places, or exceeds u64.
 */
export function parseBaseUnits(amountStr: string, decimals: number): bigint | null {
  const safeDec = Math.max(0, Math.min(18, Math.trunc(decimals)));
  const clean = String(amountStr ?? "").trim();
  const re = safeDec > 0 ? new RegExp(`^\\d+(\\.\\d{1,${safeDec}})?$`) : /^\d+$/;
  if (!re.test(clean)) return null;
  const [whole, frac = ""] = clean.split(".");
  const scale = BigInt(10) ** BigInt(safeDec);
  const val = BigInt(whole) * scale + (safeDec > 0 ? BigInt((frac + "0".repeat(safeDec)).slice(0, safeDec)) : BigInt(0));
  if (val > U64_MAX) return null;
  return val;
}

/**
 * Format exact base units (e.g. lamports or micro-USDC) as a fixed-precision decimal string.
 */
export function formatBaseUnits(units: bigint, decimals = 9, showDecimals = 4): string {
  const safeDec = Math.max(0, Math.min(18, Math.trunc(decimals)));
  const neg = units < BigInt(0);
  const abs = neg ? -units : units;
  const scale = BigInt(10) ** BigInt(safeDec);
  const whole = abs / scale;
  const displayFracDigits = Math.min(safeDec, Math.max(0, Math.trunc(showDecimals)));
  if (displayFracDigits === 0) {
    return `${neg ? "-" : ""}${whole.toString()}`;
  }
  const frac = (abs % scale).toString().padStart(safeDec, "0").slice(0, displayFracDigits);
  return `${neg ? "-" : ""}${whole.toString()}.${frac}`;
}

/**
 * Shorten a Solana Base58 address or PDA for compact display (e.g. `6NSU4y…2hKY`).
 */
export function shortenSolanaAddress(address: string | null | undefined, head = 6, tail = 4): string {
  const clean = String(address ?? "").trim();
  if (!clean) return "";
  if (clean.length <= head + tail + 1) return clean;
  return `${clean.slice(0, head)}…${clean.slice(-tail)}`;
}
