/**
 * 100% Client-Side Salted SHA-256 Email Hasher (WebCrypto).
 * Raw subscriber / buyer emails NEVER leave the browser.
 * Produces `SHA-256(hashingSalt + ":" + email.trim().toLowerCase())` as 64-char lowercase hex.
 */

const EMAIL_EXTRACT_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const SAFE_SEGMENT_RE = /^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,63}$/;

export const MAX_COHORT_CSV_BYTES = 5 * 1024 * 1024;
export const MAX_COHORT_ROWS = 2000;

export interface HashedCohortRow {
  keyHash: string;
  segment?: string;
  topic?: string;
  exposed: boolean;
  converted: boolean;
  revenueUsdc?: number;
}

export interface HashedCohortBuildResult {
  rows: HashedCohortRow[];
  totalInputRows: number;
  uniqueHashedCount: number;
  truncatedCount: number;
  previewHashes: string[];
  piiFields: 0;
  rawEmailsRetained: 0;
}

function bytesToHex(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let hex = "";
  for (let i = 0; i < bytes.length; i += 1) {
    hex += bytes[i].toString(16).padStart(2, "0");
  }
  return hex;
}

export function extractEmailsFromCsvOrText(rawText: string): {
  emails: string[];
  totalInputRows: number;
} {
  const text = String(rawText || "");
  if (!text.trim()) {
    return { emails: [], totalInputRows: 0 };
  }
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const seen = new Set<string>();
  const matches = text.match(EMAIL_EXTRACT_RE) || [];
  for (const raw of matches) {
    const normalized = raw.trim().toLowerCase();
    if (normalized) seen.add(normalized);
  }
  return {
    emails: Array.from(seen),
    totalInputRows: lines.length,
  };
}

export async function hashEmailWithSalt(email: string, hashingSalt: string): Promise<string> {
  const cleanSalt = String(hashingSalt || "").trim();
  if (cleanSalt.length < 16) {
    throw new Error("A cryptographic hashingSalt (>= 16 chars) is required before hashing.");
  }
  const cleanEmail = String(email || "").trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes("@")) {
    throw new Error("Invalid email input for salted hashing.");
  }
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error("WebCrypto SHA-256 is unavailable in this browser environment.");
  }
  const encoded = new TextEncoder().encode(`${cleanSalt}:${cleanEmail}`);
  const digest = await subtle.digest("SHA-256", encoded);
  return bytesToHex(digest);
}

function cleanOptionalTag(raw: string | undefined, fallback: string): string | undefined {
  const trimmed = String(raw || fallback || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._:-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 48);
  if (!trimmed || trimmed.includes("@")) return undefined;
  return SAFE_SEGMENT_RE.test(trimmed) ? trimmed : undefined;
}

export async function buildHashedCohortRows(input: {
  rawText: string;
  hashingSalt: string;
  segment?: string;
  topic?: string;
  exposed?: boolean;
  converted?: boolean;
  revenueUsdc?: number;
  maxRows?: number;
}): Promise<HashedCohortBuildResult> {
  const maxRows = Math.min(MAX_COHORT_ROWS, Math.max(1, Number(input.maxRows ?? MAX_COHORT_ROWS)));
  const { emails, totalInputRows } = extractEmailsFromCsvOrText(input.rawText);
  const truncatedCount = Math.max(0, emails.length - maxRows);
  const cappedEmails = emails.slice(0, maxRows);
  const segment = cleanOptionalTag(input.segment, "creator_audience");
  const topic = cleanOptionalTag(input.topic, "web3");
  const exposed = input.exposed !== false;
  const converted = input.converted === true;
  const parsedRev = Number(input.revenueUsdc);
  const safeRev = Number.isFinite(parsedRev) && parsedRev >= 0 ? parsedRev : undefined;

  const uniqueHashes = new Set<string>();
  const rows: HashedCohortRow[] = [];
  for (const email of cappedEmails) {
    const keyHash = await hashEmailWithSalt(email, input.hashingSalt);
    if (uniqueHashes.has(keyHash)) continue;
    uniqueHashes.add(keyHash);
    const row: HashedCohortRow = {
      keyHash,
      exposed,
      converted,
      ...(segment ? { segment } : {}),
      ...(topic ? { topic } : {}),
      ...(converted && safeRev !== undefined ? { revenueUsdc: safeRev } : {}),
    };
    rows.push(row);
  }

  return {
    rows,
    totalInputRows,
    uniqueHashedCount: rows.length,
    truncatedCount,
    previewHashes: rows.slice(0, 5).map((r) => `${r.keyHash.slice(0, 10)}…${r.keyHash.slice(-6)}`),
    piiFields: 0,
    rawEmailsRetained: 0,
  };
}
