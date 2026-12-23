const LOCAL_DEV_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);
const BASE58_ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const BASE58_MAP: Record<string, number> = Object.create(null);
for (let i = 0; i < BASE58_ALPHABET.length; i += 1) {
  BASE58_MAP[BASE58_ALPHABET[i]] = i;
}

export const SOLANA_SYSTEM_PROGRAM_ID = "11111111111111111111111111111111";
export const LAMPORTS_PER_SOL_BIGINT = BigInt(1_000_000_000);
export const U64_MAX = BigInt("18446744073709551615");
const RELATIVE_HREF_FORBIDDEN_RE = /[\u0000-\u001f\u007f\\]/;
const ARWEAVE_URL_RE = /^https:\/\/arweave\.net\/([A-Za-z0-9_-]{32,64})(\/[A-Za-z0-9._-]+)*$/;
const SOLSCAN_TX_URL_RE =
  /^https:\/\/solscan\.io\/tx\/([1-9A-HJ-NP-Za-km-z]{64,90})(?:\?cluster=(devnet|testnet|mainnet-beta))?$/;
const SAFE_RECEIPT_ID_RE = /^[A-Za-z0-9_-]{1,96}$/;
const ALLOWED_SOLANA_CLUSTERS = new Set(["devnet", "testnet", "mainnet-beta"] as const);
export type AllowedSolanaCluster = "devnet" | "testnet" | "mainnet-beta";

export function isDevelopmentRuntime(): boolean {
  return process.env.NODE_ENV === "development";
}

/**
 * Dev auth bypass is strictly disabled in production builds regardless of env configuration.
 */
export function isDevBypassAuthEnabled(): boolean {
  return isDevelopmentRuntime() && process.env.NEXT_PUBLIC_DEV_BYPASS_AUTH === "true";
}

/**
 * Resolve the market-api base URL safely.
 * - Requires HTTPS in non-development builds (or explicit localhost in development).
 * - Never falls back to plaintext http://localhost:4010 in production builds.
 */
export function getApiBaseUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_API_URL || "").trim();
  if (raw) {
    try {
      const parsed = new URL(raw);
      const isHttps = parsed.protocol === "https:";
      const isLocalHttp =
        parsed.protocol === "http:" &&
        isDevelopmentRuntime() &&
        LOCAL_DEV_HOSTS.has(parsed.hostname.toLowerCase());
      if (isHttps || isLocalHttp) {
        return parsed.origin + parsed.pathname.replace(/\/$/, "");
      }
    } catch {
      // Invalid URL — fall through to safe fallback
    }
  }
  return isDevelopmentRuntime() ? "http://localhost:4010" : "";
}

/**
 * Strict sanitizer for external navigation URLs rendered in <a href>.
 * Allows https: (and http://localhost in development); blocks javascript:, data:, vbscript:, etc.
 */
export function sanitizeExternalUrl(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:") {
      return parsed.toString();
    }
    if (
      parsed.protocol === "http:" &&
      isDevelopmentRuntime() &&
      LOCAL_DEV_HOSTS.has(parsed.hostname.toLowerCase())
    ) {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Sanitizer for links that may be either safe internal relative paths (/...) or external HTTPS URLs.
 */
export function sanitizeNavHref(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/")) {
    if (trimmed.startsWith("//") || RELATIVE_HREF_FORBIDDEN_RE.test(trimmed)) {
      return null;
    }
    try {
      const parsed = new URL(trimmed, "https://panorama.invalid");
      if (parsed.origin !== "https://panorama.invalid") {
        return null;
      }
      return parsed.pathname + parsed.search + parsed.hash;
    } catch {
      return null;
    }
  }
  return sanitizeExternalUrl(trimmed);
}

/**
 * Sanitizer for media/asset URLs (images, video sources, posters).
 * Permits relative paths (/...) or HTTPS URLs (plus localhost HTTP in dev).
 */
export function sanitizeMediaUrl(raw: string | null | undefined): string | null {
  return sanitizeNavHref(raw);
}

/**
 * Pure Base58 decoder (Bitcoin/Solana alphabet) for offline/browser validation without extra runtime deps.
 */
export function decodeBase58(input: string): Uint8Array | null {
  if (typeof input !== "string" || input.length === 0) return null;
  const bytes: number[] = [0];
  for (let i = 0; i < input.length; i += 1) {
    const value = BASE58_MAP[input[i]];
    if (value === undefined) return null;
    let carry = value;
    for (let j = 0; j < bytes.length; j += 1) {
      carry += bytes[j] * 58;
      bytes[j] = carry & 0xff;
      carry >>= 8;
    }
    while (carry > 0) {
      bytes.push(carry & 0xff);
      carry >>= 8;
    }
  }
  let leadingZeros = 0;
  while (leadingZeros < input.length && input[leadingZeros] === "1") {
    leadingZeros += 1;
  }
  const out = new Uint8Array(leadingZeros + bytes.length - (bytes.length === 1 && bytes[0] === 0 ? 1 : 0));
  let offset = leadingZeros;
  for (let i = bytes.length - 1; i >= 0; i -= 1) {
    if (i === bytes.length - 1 && bytes.length === 1 && bytes[0] === 0) continue;
    out[offset] = bytes[i];
    offset += 1;
  }
  return out;
}

/**
 * Strict Solana Base58 public key validation (32 decoded bytes, exact Base58 charset).
 */
export function isValidSolanaAddress(val: string | null | undefined): boolean {
  if (typeof val !== "string") return false;
  const trimmed = val.trim();
  if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(trimmed)) return false;
  const decoded = decodeBase58(trimmed);
  return decoded !== null && decoded.length === 32;
}

/**
 * Validates a Solana Base58 public key and rejects the all-zero System Program address.
 */
export function isNonZeroSolanaAddress(val: string | null | undefined): boolean {
  if (!isValidSolanaAddress(val)) return false;
  return (val as string).trim() !== SOLANA_SYSTEM_PROGRAM_ID;
}

/**
 * Strict Solana Ed25519 signature validation (Base58 decoding to exactly 64 bytes).
 */
export function isValidSolanaSignature(val: string | null | undefined): boolean {
  if (typeof val !== "string") return false;
  const trimmed = val.trim();
  if (!/^[1-9A-HJ-NP-Za-km-z]{64,90}$/.test(trimmed)) return false;
  const decoded = decodeBase58(trimmed);
  return decoded !== null && decoded.length === 64;
}

export function isValidBytes32(val: string | null | undefined): boolean {
  return typeof val === "string" && /^0x[0-9a-fA-F]{64}$/.test(val.trim());
}

export function isValidPositiveDecimal(val: string | null | undefined): boolean {
  if (typeof val !== "string") return false;
  const trimmed = val.trim();
  if (!/^\d+(\.\d{1,18})?$/.test(trimmed)) return false;
  const num = Number(trimmed);
  return Number.isFinite(num) && num > 0;
}

/**
 * Validates a positive SOL amount with at most 9 decimal places (lamport precision).
 */
export function isValidPositiveSolAmount(val: string | null | undefined): boolean {
  if (typeof val !== "string") return false;
  const trimmed = val.trim();
  if (!/^\d+(\.\d{1,9})?$/.test(trimmed)) return false;
  try {
    return parseLamportsFromSol(trimmed) > BigInt(0);
  } catch {
    return false;
  }
}

/**
 * Exact decimal SOL -> lamports (BigInt) conversion without floating-point precision loss.
 */
export function parseLamportsFromSol(val: string): bigint {
  if (typeof val !== "string") {
    throw new Error("SOL amount must be a string");
  }
  const trimmed = val.trim();
  if (!/^\d+(\.\d{1,9})?$/.test(trimmed)) {
    throw new Error("Invalid SOL amount (expected positive decimal with up to 9 decimal places)");
  }
  const [wholePart, fracPart = ""] = trimmed.split(".");
  const paddedFrac = (fracPart + "000000000").slice(0, 9);
  const lamports = BigInt(wholePart) * LAMPORTS_PER_SOL_BIGINT + BigInt(paddedFrac);
  if (lamports <= BigInt(0)) {
    throw new Error("SOL amount must be greater than zero");
  }
  if (lamports > U64_MAX) {
    throw new Error("SOL amount exceeds u64 lamport maximum");
  }
  return lamports;
}

/**
 * Exact lamports -> SOL decimal string conversion.
 */
export function formatSolFromLamports(lamports: bigint | number | string): string {
  const value = typeof lamports === "bigint" ? lamports : BigInt(lamports);
  if (value < BigInt(0)) {
    throw new Error("Lamports cannot be negative");
  }
  const whole = value / LAMPORTS_PER_SOL_BIGINT;
  const frac = value % LAMPORTS_PER_SOL_BIGINT;
  if (frac === BigInt(0)) {
    return whole.toString();
  }
  const fracStr = frac.toString().padStart(9, "0").replace(/0+$/, "");
  return `${whole.toString()}.${fracStr}`;
}

export function isValidNonNegativeInt(val: string | null | undefined): boolean {
  if (typeof val !== "string") return false;
  const trimmed = val.trim();
  if (!/^\d+$/.test(trimmed)) return false;
  try {
    const parsed = BigInt(trimmed);
    return parsed >= BigInt(0) && parsed <= U64_MAX;
  } catch {
    return false;
  }
}

export function isValidOfferIdPathSegment(id: string | null | undefined): boolean {
  if (typeof id !== "string") return false;
  const trimmed = id.trim();
  if (!trimmed || trimmed.length > 128) return false;
  if (trimmed.includes("/") || trimmed.includes("\\") || trimmed.includes("..")) {
    return false;
  }
  return /^[a-zA-Z0-9._:-]+$/.test(trimmed);
}

/**
 * Strict sanitizer for Arweave gateway receipt URLs (https://arweave.net/<txId>[/<safe-segment>]*).
 * Blocks arbitrary hosts, query/fragment injection, backslashes, control chars, and dot-dot traversal.
 */
export function sanitizeArweaveUrl(raw: string | null | undefined): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed || RELATIVE_HREF_FORBIDDEN_RE.test(trimmed)) return null;
  if (!ARWEAVE_URL_RE.test(trimmed)) return null;
  const rawPath = trimmed.slice("https://arweave.net/".length);
  if (rawPath.split("/").some((seg) => seg === "." || seg === "..")) {
    return null;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.origin !== "https://arweave.net" || parsed.search || parsed.hash) {
      return null;
    }
    const normalized = parsed.toString();
    return ARWEAVE_URL_RE.test(normalized) ? normalized : null;
  } catch {
    return null;
  }
}

/**
 * Strict allowlist validator for Solana cluster names.
 */
export function sanitizeSolanaCluster(raw: string | null | undefined): AllowedSolanaCluster | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim().toLowerCase();
  return ALLOWED_SOLANA_CLUSTERS.has(trimmed as AllowedSolanaCluster)
    ? (trimmed as AllowedSolanaCluster)
    : null;
}

/**
 * Strict sanitizer for Solscan transaction URLs with exact 64-byte Base58 signature
 * validation and allowlisted optional cluster query param (devnet | testnet | mainnet-beta).
 */
export function sanitizeSolscanTxUrl(raw: string | null | undefined): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed || RELATIVE_HREF_FORBIDDEN_RE.test(trimmed)) return null;
  const match = SOLSCAN_TX_URL_RE.exec(trimmed);
  if (!match) return null;
  const signature = match[1];
  if (!isValidSolanaSignature(signature)) return null;
  const cluster = match[2];
  return cluster
    ? `https://solscan.io/tx/${signature}?cluster=${cluster}`
    : `https://solscan.io/tx/${signature}`;
}

/**
 * Strict receipt identifier check safe for CLI interpolation, filenames, and URL path segments.
 */
export function isSafeReceiptId(val: string | null | undefined): boolean {
  if (typeof val !== "string") return false;
  return SAFE_RECEIPT_ID_RE.test(val);
}

// ─── Marketplace Analytics & Operator Upload Helpers (ported from PANORAMA-market-develop) ───

const PUBLISHER_ID_RE = /^[a-zA-Z0-9._-]{1,128}$/;

export const MAX_CREATIVE_IMAGE_BYTES = 2 * 1024 * 1024;
export const ALLOWED_CREATIVE_IMAGE_MIMES = [
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
] as const;

export const MAX_CREATOR_VIDEO_BYTES = 3 * 1024 * 1024;
export const ALLOWED_CREATOR_VIDEO_MIMES = [
  "video/mp4",
  "video/webm",
  "video/quicktime",
] as const;

export function resolveApiUrl(): string {
  return getApiBaseUrl();
}

export function sanitizeUrl(
  raw: string | null | undefined,
  options: { allowRelative?: boolean; allowHttp?: boolean } = {}
): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || /[\u0000-\u001F\u007F]/.test(trimmed)) return null;

  const { allowRelative = false, allowHttp = isDevelopmentRuntime() } = options;

  if (allowRelative && trimmed.startsWith("/")) {
    if (trimmed.startsWith("//") || trimmed.includes("\\")) return null;
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:") return parsed.toString();
    if (allowHttp && parsed.protocol === "http:") return parsed.toString();
    return null;
  } catch {
    return null;
  }
}

export function resolveSafePreviewUrl(
  assetUrl: string | null | undefined,
  apiBase: string
): string {
  if (!assetUrl) return "";
  const trimmed = assetUrl.trim();
  if (!trimmed || /[\u0000-\u001F\u007F\\]/.test(trimmed)) return "";

  if (/^https?:\/\//i.test(trimmed)) {
    return sanitizeUrl(trimmed, { allowHttp: isDevelopmentRuntime() }) ?? "";
  }

  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) || trimmed.startsWith("//")) {
    return "";
  }

  const normalizedPath = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  if (normalizedPath.startsWith("//") || normalizedPath.includes("..")) {
    return "";
  }

  const safeBase = sanitizeUrl(apiBase, { allowHttp: isDevelopmentRuntime() });
  if (!safeBase) return "";
  return `${safeBase.replace(/\/+$/, "")}${normalizedPath}`;
}

export function parsePollIntervalMs(
  rawValue: string | number | undefined = process.env.NEXT_PUBLIC_PROTOCOL_STATUS_POLL_MS,
  fallbackMs = 5000,
  minMs = 1000,
  maxMs = 300000
): number {
  if (rawValue === undefined || rawValue === null || String(rawValue).trim() === "") {
    return fallbackMs;
  }
  const n = Number(rawValue);
  if (!Number.isFinite(n) || n < minMs) {
    return fallbackMs;
  }
  return Math.min(Math.floor(n), maxMs);
}

export function sanitizeErrorMessage(
  status: number,
  rawBody: string,
  operation: string
): string {
  const fallback = `${operation} failed (HTTP ${status})`;
  if (!rawBody || typeof rawBody !== "string") return fallback;
  const trimmed = rawBody.trim();
  if (!trimmed) return fallback;

  let extracted = trimmed;
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    try {
      const parsed = JSON.parse(trimmed) as {
        error?: string | { message?: string };
        message?: string;
      };
      if (typeof parsed?.message === "string" && parsed.message.trim()) {
        extracted = parsed.message.trim();
      } else if (typeof parsed?.error === "string" && parsed.error.trim()) {
        extracted = parsed.error.trim();
      } else if (
        parsed?.error &&
        typeof parsed.error === "object" &&
        typeof parsed.error.message === "string" &&
        parsed.error.message.trim()
      ) {
        extracted = parsed.error.message.trim();
      } else {
        return fallback;
      }
    } catch {
      return fallback;
    }
  }

  const clean = extracted
    .replace(/[\r\n\t]+/g, " ")
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .trim();
  if (!clean) return fallback;
  const truncated = clean.length > 180 ? `${clean.slice(0, 180)}...` : clean;
  return `${operation} failed (${status}): ${truncated}`;
}

export function validateUploadFile(
  file: { size: number; type: string; name: string },
  options: { maxBytes: number; allowedMimeTypes: readonly string[]; label: string }
): void {
  if (!file || typeof file.size !== "number" || file.size <= 0) {
    throw new Error(`${options.label} file is empty.`);
  }
  if (file.size > options.maxBytes) {
    const maxMb = Math.round((options.maxBytes / (1024 * 1024)) * 10) / 10;
    throw new Error(`${options.label} exceeds maximum size of ${maxMb}MB.`);
  }
  const mime = (file.type || "").toLowerCase().trim();
  if (!options.allowedMimeTypes.includes(mime)) {
    throw new Error(
      `Unsupported ${options.label.toLowerCase()} type "${mime || "unknown"}". Allowed: ${options.allowedMimeTypes.join(", ")}.`
    );
  }
}

export function parseCreatorBindingsDraft(draft: string): {
  bindings: Record<string, string>;
  errors: string[];
} {
  const bindings: Record<string, string> = {};
  const errors: string[] = [];
  const lines = draft.split(/\r?\n/);

  lines.forEach((rawLine, index) => {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith("#")) return;
    const parts = trimmed.split(":");
    if (parts.length !== 2) {
      errors.push(`Line ${index + 1}: expected "<SolanaWalletAddress>:publisher_id"`);
      return;
    }
    const wallet = parts[0].trim();
    const publisherId = parts[1].trim();
    if (!isNonZeroSolanaAddress(wallet)) {
      errors.push(`Line ${index + 1}: invalid Solana Base58 wallet address`);
      return;
    }
    if (!PUBLISHER_ID_RE.test(publisherId)) {
      errors.push(`Line ${index + 1}: invalid publisher id "${publisherId}"`);
      return;
    }
    bindings[wallet] = publisherId;
  });

  return { bindings, errors };
}

export function isJwtExpired(
  token: string,
  nowSec = Math.floor(Date.now() / 1000)
): boolean {
  if (!token) return true;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  try {
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const json =
      typeof atob === "function"
        ? atob(padded)
        : Buffer.from(padded, "base64").toString("utf8");
    const payload = JSON.parse(json) as { exp?: unknown };
    if (typeof payload.exp === "number" && Number.isFinite(payload.exp)) {
      return payload.exp <= nowSec;
    }
    return false;
  } catch {
    return true;
  }
}
