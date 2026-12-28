import {
  isDevelopmentRuntime,
  isValidSolanaAddress,
  isValidSolanaSignature,
} from "@/lib/security";
import {
  getJson as upstashGetJson,
  incrWindow as upstashIncrWindow,
  setJson as upstashSetJson,
} from "@/lib/server/upstashRedis";
import {
  CLUSTER_DEFAULT_RPCS,
  DEFAULT_SOLANA_RPC_URL,
  SolanaCluster,
  resolveSolanaCluster,
} from "@/web3/config";

export const SOLANA_RPC_PROXY_MAX_BODY_BYTES = 32 * 1024; // 32 KB
export const SOLANA_RPC_PROXY_TIMEOUT_MS = 15_000;
export const SOLANA_RPC_PROXY_RATE_WINDOW_MS = 60_000;
export const SOLANA_RPC_PROXY_DEFAULT_RATE_MAX = 120;
export const SOLANA_RPC_PROXY_DEFAULT_WRITE_RATE_MAX = 20;
export const SOLANA_RPC_MAX_MULTIPLE_ACCOUNTS = 25;
export const SOLANA_RPC_MAX_SIGNATURE_STATUSES = 25;
export const SOLANA_RPC_MAX_TX_BASE64_CHARS = 4096;
export const SOLANA_RPC_MAX_TX_DECODED_BYTES = 2048;
export const RPC_CACHE_TTL_GENESIS_HASH_SEC = 86_400; // 24h
export const RPC_CACHE_TTL_RENT_EXEMPTION_SEC = 3_600; // 1h
export const RPC_CACHE_TTL_ACCOUNT_INFO_SEC = 10; // 10s
const MAX_RATE_BUCKET_ENTRIES = 10_000;
const MAX_RPC_CACHE_ENTRIES = 2_000;

export const ALLOWED_SOLANA_RPC_METHODS = new Set<string>([
  "getLatestBlockhash",
  "getAccountInfo",
  "getMultipleAccounts",
  "getBalance",
  "getTokenAccountsByOwner",
  "getTokenAccountBalance",
  "getSignatureStatuses",
  "getTransaction",
  "sendTransaction",
  "simulateTransaction",
  "getFeeForMessage",
  "getMinimumBalanceForRentExemption",
  "getSlot",
  "getBlockHeight",
  "getEpochInfo",
  "getGenesisHash",
]);

export const WRITE_SOLANA_RPC_METHODS = new Set<string>([
  "sendTransaction",
  "simulateTransaction",
]);

const LOCAL_DEV_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);
const CANONICAL_ALLOWED_ORIGINS = new Set<string>([
  "https://panoramaprotocol.com",
  "https://www.panoramaprotocol.com",
]);
const STRICT_BASE64_RE = /^[A-Za-z0-9+/]+={0,2}$/;

type RateBucket = { count: number; resetAt: number };
const ipRateBuckets = new Map<string, RateBucket>();

type RpcCacheEntry = { result: unknown; expiresAt: number };
const rpcResponseCache = new Map<string, RpcCacheEntry>();

export function resetSolanaRpcProxyRateLimits(): void {
  ipRateBuckets.clear();
}

export function resetSolanaRpcProxyCache(): void {
  rpcResponseCache.clear();
}

/**
 * Strips any URLs, query API keys, bearer tokens, or credentials from upstream error text
 * so server-only Helius keys can never leak to browser clients.
 */
export function sanitizeRpcErrorMessage(
  raw: unknown,
  fallback = "Upstream Solana RPC error"
): string {
  const text = typeof raw === "string" ? raw : String((raw as any)?.message ?? "");
  if (!text) return fallback;
  const cleaned = text
    .replace(/https?:\/\/[^\s"'<>]+/gi, "[redacted-url]")
    .replace(/([?&])(api[-_]?key|apikey|key|token|secret)=[^&\s"'<>]+/gi, "$1$2=[redacted]")
    .replace(/\b(api[-_]?key|apikey|authorization|bearer)\s*[:=]\s*[^\s"',;]+/gi, "$1=[redacted]")
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .trim();
  if (!cleaned) return fallback;
  return cleaned.slice(0, 240);
}

export function resolveServerSolanaCluster(): SolanaCluster {
  const raw = (
    process.env.SOLANA_CLUSTER ||
    process.env.NEXT_PUBLIC_SOLANA_CLUSTER ||
    ""
  )
    .trim()
    .toLowerCase();
  if (raw === "mainnet-beta" || raw === "devnet" || raw === "testnet") {
    return raw;
  }
  return resolveSolanaCluster();
}

/**
 * Server-only upstream Solana RPC resolution:
 * 1. `process.env.SOLANA_RPC_URL` (server-only Helius URL — never exposed to browser bundles)
 * 2. Safe public cluster fallback (`mainnet-beta` / `devnet` / `testnet`)
 */
export function resolveUpstreamSolanaRpcUrl(
  cluster: SolanaCluster = resolveServerSolanaCluster(),
  configuredOverride?: string
): string {
  const configured = (configuredOverride ?? process.env.SOLANA_RPC_URL ?? "").trim();
  if (configured) {
    try {
      const parsed = new URL(configured);
      const isHttps = parsed.protocol === "https:";
      const isLocalHttp =
        parsed.protocol === "http:" &&
        isDevelopmentRuntime() &&
        LOCAL_DEV_HOSTS.has(parsed.hostname.toLowerCase());
      if (isHttps || isLocalHttp) {
        return parsed.toString();
      }
    } catch {
      // fall back to public cluster endpoint
    }
  }
  return CLUSTER_DEFAULT_RPCS[cluster] || DEFAULT_SOLANA_RPC_URL;
}

export function extractClientIp(headers: Headers): string {
  const vercelIp = headers.get("x-vercel-forwarded-for");
  if (vercelIp) {
    const hops = vercelIp
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const chosen = hops[hops.length - 1];
    if (chosen) return chosen.slice(0, 128);
  }
  const cfIp = headers.get("cf-connecting-ip");
  if (cfIp && cfIp.trim()) {
    return cfIp.trim().slice(0, 128);
  }
  const realIp = headers.get("x-real-ip");
  if (realIp && realIp.trim()) {
    return realIp.trim().slice(0, 128);
  }
  const xff = headers.get("x-forwarded-for");
  if (xff) {
    const hops = xff
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const rightmost = hops[hops.length - 1];
    if (rightmost) return rightmost.slice(0, 128);
  }
  return "unknown";
}

export function checkProxyRateLimit(
  ip: string,
  nowMs = Date.now(),
  maxPerWindow?: number
): { allowed: boolean; remaining: number; retryAfterSec: number } {
  const limitRaw =
    maxPerWindow ?? Number(process.env.SOLANA_RPC_PROXY_RATE_MAX || SOLANA_RPC_PROXY_DEFAULT_RATE_MAX);
  const limit = Number.isFinite(limitRaw) && limitRaw > 0 ? Math.floor(limitRaw) : SOLANA_RPC_PROXY_DEFAULT_RATE_MAX;

  if (ipRateBuckets.size >= MAX_RATE_BUCKET_ENTRIES) {
    for (const [key, bucket] of ipRateBuckets.entries()) {
      if (bucket.resetAt <= nowMs) {
        ipRateBuckets.delete(key);
      }
    }
    if (ipRateBuckets.size >= MAX_RATE_BUCKET_ENTRIES) {
      const oldestKey = ipRateBuckets.keys().next().value;
      if (oldestKey !== undefined) ipRateBuckets.delete(oldestKey);
    }
  }

  const existing = ipRateBuckets.get(ip);
  if (!existing || existing.resetAt <= nowMs) {
    ipRateBuckets.set(ip, { count: 1, resetAt: nowMs + SOLANA_RPC_PROXY_RATE_WINDOW_MS });
    return { allowed: true, remaining: Math.max(0, limit - 1), retryAfterSec: 0 };
  }
  if (existing.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - nowMs) / 1000)),
    };
  }
  existing.count += 1;
  return { allowed: true, remaining: Math.max(0, limit - existing.count), retryAfterSec: 0 };
}

/**
 * Distributed per-IP rate limiter backed by Upstash Redis (`incrWindow`) across Vercel instances,
 * falling back cleanly to the local in-memory map when Upstash is unconfigured or unreachable.
 */
export async function checkProxyRateLimitDistributed(
  ip: string,
  nowMs = Date.now(),
  maxPerWindow?: number
): Promise<{
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
  backend: "upstash" | "memory";
}> {
  const limitRaw =
    maxPerWindow ??
    Number(process.env.SOLANA_RPC_PROXY_RATE_MAX || SOLANA_RPC_PROXY_DEFAULT_RATE_MAX);
  const limit =
    Number.isFinite(limitRaw) && limitRaw > 0
      ? Math.floor(limitRaw)
      : SOLANA_RPC_PROXY_DEFAULT_RATE_MAX;
  const windowSec = Math.max(1, Math.ceil(SOLANA_RPC_PROXY_RATE_WINDOW_MS / 1000));
  const windowBucket = Math.floor(nowMs / SOLANA_RPC_PROXY_RATE_WINDOW_MS);
  const redisKey = `panorama:rpc:rl:${ip}:${windowBucket}`;

  const remote = await upstashIncrWindow(redisKey, windowSec);
  if (remote) {
    if (remote.count > limit) {
      return {
        allowed: false,
        remaining: 0,
        retryAfterSec: Math.max(1, remote.ttlSec),
        backend: "upstash",
      };
    }
    return {
      allowed: true,
      remaining: Math.max(0, limit - remote.count),
      retryAfterSec: 0,
      backend: "upstash",
    };
  }

  const local = checkProxyRateLimit(ip, nowMs, limit);
  return { ...local, backend: "memory" };
}

function resolveRpcCacheScope(upstreamUrl: string): string {
  const cluster = resolveServerSolanaCluster();
  try {
    const host = new URL(upstreamUrl).host.toLowerCase();
    return `${cluster}:${host}`;
  } catch {
    return cluster;
  }
}

export function buildRpcReadCacheSpec(
  method: string,
  params: unknown,
  upstreamUrl: string
): { key: string; ttlSec: number } | null {
  const list = Array.isArray(params) ? params : [];
  const scope = resolveRpcCacheScope(upstreamUrl);

  if (method === "getGenesisHash") {
    return {
      key: `panorama:rpc:v1:${scope}:getGenesisHash`,
      ttlSec: RPC_CACHE_TTL_GENESIS_HASH_SEC,
    };
  }

  if (method === "getMinimumBalanceForRentExemption") {
    const byteLen = Number(list[0]);
    if (!Number.isInteger(byteLen) || byteLen < 0) return null;
    const cfg = isPlainObject(list[1]) ? list[1] : {};
    const commitment = typeof cfg.commitment === "string" ? cfg.commitment : "default";
    return {
      key: `panorama:rpc:v1:${scope}:getMinimumBalanceForRentExemption:${byteLen}:${commitment}`,
      ttlSec: RPC_CACHE_TTL_RENT_EXEMPTION_SEC,
    };
  }

  if (method === "getAccountInfo") {
    const pubkey = typeof list[0] === "string" ? list[0].trim() : "";
    if (!pubkey) return null;
    const cfg = isPlainObject(list[1]) ? list[1] : {};
    const encoding = typeof cfg.encoding === "string" ? cfg.encoding : "default";
    const commitment = typeof cfg.commitment === "string" ? cfg.commitment : "default";
    const dataSlice = isPlainObject(cfg.dataSlice)
      ? `${Number(cfg.dataSlice.offset ?? 0)}:${Number(cfg.dataSlice.length ?? 0)}`
      : "full";
    const minContextSlot =
      typeof cfg.minContextSlot === "number" ? String(cfg.minContextSlot) : "none";
    return {
      key: `panorama:rpc:v1:${scope}:getAccountInfo:${pubkey}:${encoding}:${commitment}:${dataSlice}:${minContextSlot}`,
      ttlSec: RPC_CACHE_TTL_ACCOUNT_INFO_SEC,
    };
  }

  return null;
}

function setL1RpcCache(key: string, result: unknown, expiresAt: number, nowMs: number): void {
  if (rpcResponseCache.size >= MAX_RPC_CACHE_ENTRIES) {
    for (const [k, entry] of rpcResponseCache.entries()) {
      if (entry.expiresAt <= nowMs) {
        rpcResponseCache.delete(k);
      }
    }
    if (rpcResponseCache.size >= MAX_RPC_CACHE_ENTRIES) {
      const oldestKey = rpcResponseCache.keys().next().value;
      if (oldestKey !== undefined) rpcResponseCache.delete(oldestKey);
    }
  }
  rpcResponseCache.set(key, { result, expiresAt });
}

function normalizeAllowedOriginEntry(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withScheme);
    const hostname = parsed.hostname.toLowerCase();
    const isHttps = parsed.protocol === "https:";
    const isLocalHttp =
      parsed.protocol === "http:" &&
      isDevelopmentRuntime() &&
      LOCAL_DEV_HOSTS.has(hostname);
    if (!isHttps && !isLocalHttp) return null;
    if (LOCAL_DEV_HOSTS.has(hostname) && !isDevelopmentRuntime()) return null;
    return parsed.origin.toLowerCase();
  } catch {
    return null;
  }
}

export function getAllowedRpcOrigins(): Set<string> {
  const allowed = new Set<string>(CANONICAL_ALLOWED_ORIGINS);
  const envOrigins = (process.env.SOLANA_RPC_ALLOWED_ORIGINS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  for (const entry of envOrigins) {
    const normalized = normalizeAllowedOriginEntry(entry);
    if (normalized) allowed.add(normalized);
  }
  for (const vercelHost of [
    process.env.VERCEL_URL,
    process.env.VERCEL_BRANCH_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
  ]) {
    if (vercelHost && vercelHost.trim()) {
      const normalized = normalizeAllowedOriginEntry(vercelHost);
      if (normalized) allowed.add(normalized);
    }
  }
  return allowed;
}

export function isSameOriginRequest(
  req: { url?: string; headers: Headers },
  options: { allowSameOriginGetWithoutOriginHeader?: boolean } = {}
): boolean {
  const originHeader = (req.headers.get("origin") || "").trim();
  const refererHeader = (req.headers.get("referer") || "").trim();
  const secFetchSite = (req.headers.get("sec-fetch-site") || "").trim().toLowerCase();

  if (secFetchSite && secFetchSite !== "same-origin" && secFetchSite !== "none") {
    return false;
  }

  const candidateOriginRaw = originHeader || refererHeader;
  if (!candidateOriginRaw) {
    if (options.allowSameOriginGetWithoutOriginHeader) {
      return !secFetchSite || secFetchSite === "same-origin" || secFetchSite === "none";
    }
    return false;
  }

  let candidateUrl: URL;
  try {
    candidateUrl = new URL(candidateOriginRaw);
  } catch {
    return false;
  }

  const candidateHostname = candidateUrl.hostname.toLowerCase();
  const isLocalHttp =
    candidateUrl.protocol === "http:" &&
    isDevelopmentRuntime() &&
    LOCAL_DEV_HOSTS.has(candidateHostname);
  const isLocalHttps =
    candidateUrl.protocol === "https:" &&
    isDevelopmentRuntime() &&
    LOCAL_DEV_HOSTS.has(candidateHostname);

  if (isLocalHttp || isLocalHttps) {
    return true;
  }

  if (candidateUrl.protocol !== "https:") {
    return false;
  }

  const allowedOrigins = getAllowedRpcOrigins();
  return allowedOrigins.has(candidateUrl.origin.toLowerCase());
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isValidBase64Payload(raw: unknown, maxChars: number, maxDecodedBytes: number): boolean {
  if (typeof raw !== "string") return false;
  const trimmed = raw.trim();
  if (trimmed.length < 16 || trimmed.length > maxChars) return false;
  if (!STRICT_BASE64_RE.test(trimmed)) return false;
  const decoded = Buffer.from(trimmed, "base64");
  return decoded.byteLength >= 1 && decoded.byteLength <= maxDecodedBytes;
}

export function validateRpcMethodParams(
  method: string,
  params: unknown
): { ok: true } | { ok: false; error: string } {
  const list = params === undefined ? [] : params;
  if (!Array.isArray(list)) {
    return { ok: false, error: "JSON-RPC params must be an array" };
  }

  switch (method) {
    case "getMultipleAccounts": {
      if (list.length < 1 || list.length > 2) {
        return { ok: false, error: "getMultipleAccounts requires 1-2 parameters" };
      }
      const pubkeys = list[0];
      if (!Array.isArray(pubkeys) || pubkeys.length === 0 || pubkeys.length > SOLANA_RPC_MAX_MULTIPLE_ACCOUNTS) {
        return {
          ok: false,
          error: `getMultipleAccounts requires 1-${SOLANA_RPC_MAX_MULTIPLE_ACCOUNTS} Solana public keys`,
        };
      }
      for (const pk of pubkeys) {
        if (typeof pk !== "string" || !isValidSolanaAddress(pk)) {
          return { ok: false, error: "getMultipleAccounts contains an invalid Solana public key" };
        }
      }
      if (list[1] !== undefined && !isPlainObject(list[1])) {
        return { ok: false, error: "getMultipleAccounts config must be an object" };
      }
      return { ok: true };
    }
    case "sendTransaction":
    case "simulateTransaction": {
      if (list.length < 1 || list.length > 2) {
        return { ok: false, error: `${method} requires 1-2 parameters` };
      }
      if (
        !isValidBase64Payload(
          list[0],
          SOLANA_RPC_MAX_TX_BASE64_CHARS,
          SOLANA_RPC_MAX_TX_DECODED_BYTES
        )
      ) {
        return {
          ok: false,
          error: `${method} requires a valid base64-encoded transaction within the byte cap`,
        };
      }
      if (list[1] !== undefined) {
        if (!isPlainObject(list[1])) {
          return { ok: false, error: `${method} config must be an object` };
        }
        if (list[1].encoding !== undefined && list[1].encoding !== "base64") {
          return { ok: false, error: `${method} only supports base64 encoding` };
        }
      }
      return { ok: true };
    }
    case "getAccountInfo":
    case "getBalance":
    case "getTokenAccountBalance": {
      if (list.length < 1 || list.length > 2) {
        return { ok: false, error: `${method} requires 1-2 parameters` };
      }
      if (typeof list[0] !== "string" || !isValidSolanaAddress(list[0])) {
        return { ok: false, error: `${method} requires a valid Solana public key` };
      }
      if (list[1] !== undefined && !isPlainObject(list[1])) {
        return { ok: false, error: `${method} config must be an object` };
      }
      return { ok: true };
    }
    case "getTokenAccountsByOwner": {
      if (list.length < 2 || list.length > 3) {
        return { ok: false, error: "getTokenAccountsByOwner requires 2-3 parameters" };
      }
      if (typeof list[0] !== "string" || !isValidSolanaAddress(list[0])) {
        return { ok: false, error: "getTokenAccountsByOwner requires a valid owner Solana public key" };
      }
      if (!isPlainObject(list[1])) {
        return { ok: false, error: "getTokenAccountsByOwner filter must be an object" };
      }
      const mint = list[1].mint;
      const programId = list[1].programId;
      const validMint = typeof mint === "string" && isValidSolanaAddress(mint);
      const validProgram = typeof programId === "string" && isValidSolanaAddress(programId);
      if (!validMint && !validProgram) {
        return { ok: false, error: "getTokenAccountsByOwner filter requires a valid mint or programId" };
      }
      if (list[2] !== undefined && !isPlainObject(list[2])) {
        return { ok: false, error: "getTokenAccountsByOwner config must be an object" };
      }
      return { ok: true };
    }
    case "getSignatureStatuses": {
      if (list.length < 1 || list.length > 2) {
        return { ok: false, error: "getSignatureStatuses requires 1-2 parameters" };
      }
      const sigs = list[0];
      if (!Array.isArray(sigs) || sigs.length === 0 || sigs.length > SOLANA_RPC_MAX_SIGNATURE_STATUSES) {
        return {
          ok: false,
          error: `getSignatureStatuses requires 1-${SOLANA_RPC_MAX_SIGNATURE_STATUSES} Solana signatures`,
        };
      }
      for (const sig of sigs) {
        if (typeof sig !== "string" || !isValidSolanaSignature(sig)) {
          return { ok: false, error: "getSignatureStatuses contains an invalid Solana signature" };
        }
      }
      if (list[1] !== undefined && !isPlainObject(list[1])) {
        return { ok: false, error: "getSignatureStatuses config must be an object" };
      }
      return { ok: true };
    }
    case "getTransaction": {
      if (list.length < 1 || list.length > 2) {
        return { ok: false, error: "getTransaction requires 1-2 parameters" };
      }
      if (typeof list[0] !== "string" || !isValidSolanaSignature(list[0])) {
        return { ok: false, error: "getTransaction requires a valid Solana signature" };
      }
      if (list[1] !== undefined && !isPlainObject(list[1])) {
        return { ok: false, error: "getTransaction config must be an object" };
      }
      return { ok: true };
    }
    case "getFeeForMessage": {
      if (list.length < 1 || list.length > 2) {
        return { ok: false, error: "getFeeForMessage requires 1-2 parameters" };
      }
      if (!isValidBase64Payload(list[0], SOLANA_RPC_MAX_TX_BASE64_CHARS, SOLANA_RPC_MAX_TX_DECODED_BYTES)) {
        return { ok: false, error: "getFeeForMessage requires a valid base64 message" };
      }
      if (list[1] !== undefined && !isPlainObject(list[1])) {
        return { ok: false, error: "getFeeForMessage config must be an object" };
      }
      return { ok: true };
    }
    case "getMinimumBalanceForRentExemption": {
      if (list.length < 1 || list.length > 2) {
        return { ok: false, error: "getMinimumBalanceForRentExemption requires 1-2 parameters" };
      }
      if (
        typeof list[0] !== "number" ||
        !Number.isInteger(list[0]) ||
        list[0] < 0 ||
        list[0] > 10_485_760
      ) {
        return { ok: false, error: "getMinimumBalanceForRentExemption requires a valid byte length" };
      }
      if (list[1] !== undefined && !isPlainObject(list[1])) {
        return { ok: false, error: "getMinimumBalanceForRentExemption config must be an object" };
      }
      return { ok: true };
    }
    default: {
      if (list.length > 1) {
        return { ok: false, error: `${method} accepts at most 1 config parameter` };
      }
      if (list[0] !== undefined && !isPlainObject(list[0])) {
        return { ok: false, error: `${method} config parameter must be an object` };
      }
      return { ok: true };
    }
  }
}

async function readBodyWithByteCap(
  req: Request,
  maxBytes: number
): Promise<{ ok: true; text: string } | { ok: false; status: number; error: string }> {
  const contentLengthHeader = req.headers.get("content-length");
  if (contentLengthHeader) {
    const declared = Number(contentLengthHeader);
    if (Number.isFinite(declared) && declared > maxBytes) {
      return { ok: false, status: 413, error: "Request body exceeds 32 KB limit." };
    }
  }

  if (req.body && typeof req.body.getReader === "function") {
    let reader: ReadableStreamDefaultReader<Uint8Array>;
    try {
      reader = req.body.getReader();
    } catch {
      return { ok: false, status: 400, error: "Malformed or aborted request body" };
    }
    const chunks: Uint8Array[] = [];
    let total = 0;
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          total += value.byteLength;
          if (total > maxBytes) {
            await reader.cancel().catch(() => {});
            return { ok: false, status: 413, error: "Request body exceeds 32 KB limit." };
          }
          chunks.push(value);
        }
      }
    } catch {
      await reader.cancel().catch(() => {});
      return { ok: false, status: 400, error: "Malformed or aborted request body" };
    } finally {
      try {
        reader.releaseLock();
      } catch {
        // ignore
      }
    }
    const merged = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      merged.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return { ok: true, text: new TextDecoder("utf-8").decode(merged) };
  }

  try {
    const text = await req.text();
    if (new TextEncoder().encode(text).byteLength > maxBytes) {
      return { ok: false, status: 413, error: "Request body exceeds 32 KB limit." };
    }
    return { ok: true, text };
  } catch {
    return { ok: false, status: 400, error: "Malformed or aborted request body" };
  }
}

export interface ProxyHandlerOptions {
  fetchImpl?: typeof fetch;
  upstreamUrl?: string;
  rateLimitMax?: number;
  writeRateLimitMax?: number;
  nowMs?: number;
  timeoutMs?: number;
}

export async function handleSolanaRpcProxyRequest(
  req: Request,
  options: ProxyHandlerOptions = {}
): Promise<Response> {
  const baseHeaders: Record<string, string> = {
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
  };

  if (!isSameOriginRequest(req)) {
    return new Response(
      JSON.stringify({
        jsonrpc: "2.0",
        id: null,
        error: { code: -32003, message: "Cross-origin Solana RPC proxy request rejected" },
      }),
      { status: 403, headers: baseHeaders }
    );
  }

  const nowMs = options.nowMs ?? Date.now();
  const ip = extractClientIp(req.headers);
  const rl = await checkProxyRateLimitDistributed(ip, nowMs, options.rateLimitMax);
  if (!rl.allowed) {
    return new Response(
      JSON.stringify({
        jsonrpc: "2.0",
        id: null,
        error: { code: -32005, message: "Solana RPC proxy rate limit exceeded" },
      }),
      {
        status: 429,
        headers: {
          ...baseHeaders,
          "Retry-After": String(rl.retryAfterSec),
        },
      }
    );
  }

  const bodyResult = await readBodyWithByteCap(req, SOLANA_RPC_PROXY_MAX_BODY_BYTES);
  if (bodyResult.ok === false) {
    const failedBody = bodyResult as { ok: false; status: number; error: string };
    return new Response(
      JSON.stringify({
        jsonrpc: "2.0",
        id: null,
        error: { code: -32600, message: failedBody.error },
      }),
      { status: failedBody.status, headers: baseHeaders }
    );
  }

  let parsed: any;
  try {
    parsed = JSON.parse(bodyResult.text);
  } catch {
    return new Response(
      JSON.stringify({
        jsonrpc: "2.0",
        id: null,
        error: { code: -32700, message: "Invalid JSON-RPC payload" },
      }),
      { status: 400, headers: baseHeaders }
    );
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return new Response(
      JSON.stringify({
        jsonrpc: "2.0",
        id: null,
        error: { code: -32600, message: "JSON-RPC payload must be a single request object" },
      }),
      { status: 400, headers: baseHeaders }
    );
  }

  const rpcId =
    typeof parsed.id === "string" || typeof parsed.id === "number" || parsed.id === null
      ? parsed.id
      : null;

  if (parsed.jsonrpc !== "2.0" || typeof parsed.method !== "string") {
    return new Response(
      JSON.stringify({
        jsonrpc: "2.0",
        id: rpcId,
        error: { code: -32600, message: "Invalid JSON-RPC 2.0 request fields" },
      }),
      { status: 400, headers: baseHeaders }
    );
  }

  if (!ALLOWED_SOLANA_RPC_METHODS.has(parsed.method)) {
    return new Response(
      JSON.stringify({
        jsonrpc: "2.0",
        id: rpcId,
        error: {
          code: -32601,
          message: `JSON-RPC method '${parsed.method.slice(0, 64)}' is not allowed by the RPC proxy`,
        },
      }),
      { status: 403, headers: baseHeaders }
    );
  }

  const paramCheck = validateRpcMethodParams(parsed.method, parsed.params);
  if (paramCheck.ok === false) {
    const failedParam = paramCheck as { ok: false; error: string };
    return new Response(
      JSON.stringify({
        jsonrpc: "2.0",
        id: rpcId,
        error: {
          code: -32602,
          message: failedParam.error,
        },
      }),
      { status: 400, headers: baseHeaders }
    );
  }

  if (WRITE_SOLANA_RPC_METHODS.has(parsed.method)) {
    const writeMaxRaw =
      options.writeRateLimitMax ??
      Number(process.env.SOLANA_RPC_PROXY_WRITE_RATE_MAX || SOLANA_RPC_PROXY_DEFAULT_WRITE_RATE_MAX);
    const writeMax =
      Number.isFinite(writeMaxRaw) && writeMaxRaw > 0
        ? Math.floor(writeMaxRaw)
        : SOLANA_RPC_PROXY_DEFAULT_WRITE_RATE_MAX;
    const writeRl = await checkProxyRateLimitDistributed(`write:${ip}`, nowMs, writeMax);
    if (!writeRl.allowed) {
      return new Response(
        JSON.stringify({
          jsonrpc: "2.0",
          id: rpcId,
          error: { code: -32005, message: "Solana RPC write rate limit exceeded" },
        }),
        {
          status: 429,
          headers: {
            ...baseHeaders,
            "Retry-After": String(writeRl.retryAfterSec),
          },
        }
      );
    }
  }

  const upstreamUrl = options.upstreamUrl ?? resolveUpstreamSolanaRpcUrl();
  const cacheSpec = buildRpcReadCacheSpec(parsed.method, parsed.params, upstreamUrl);

  if (cacheSpec) {
    const l1 = rpcResponseCache.get(cacheSpec.key);
    if (l1 && l1.expiresAt > nowMs) {
      return new Response(
        JSON.stringify({
          jsonrpc: "2.0",
          id: rpcId,
          result: l1.result,
        }),
        {
          status: 200,
          headers: {
            ...baseHeaders,
            "X-Panorama-Rpc-Cache": "HIT",
          },
        }
      );
    }

    const l2 = await upstashGetJson<{ result?: unknown }>(cacheSpec.key);
    if (l2 && typeof l2 === "object" && "result" in l2) {
      setL1RpcCache(cacheSpec.key, l2.result ?? null, nowMs + cacheSpec.ttlSec * 1000, nowMs);
      return new Response(
        JSON.stringify({
          jsonrpc: "2.0",
          id: rpcId,
          result: l2.result ?? null,
        }),
        {
          status: 200,
          headers: {
            ...baseHeaders,
            "X-Panorama-Rpc-Cache": "HIT",
          },
        }
      );
    }
  }

  const doFetch = options.fetchImpl ?? globalThis.fetch;
  const controller = new AbortController();
  const timer = setTimeout(
    () => controller.abort(),
    options.timeoutMs ?? SOLANA_RPC_PROXY_TIMEOUT_MS
  );

  try {
    const upstreamPayload = JSON.stringify({
      jsonrpc: "2.0",
      id: rpcId ?? 1,
      method: parsed.method,
      ...(parsed.params !== undefined ? { params: parsed.params } : {}),
    });
    const upstreamRes = await doFetch(upstreamUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: upstreamPayload,
      cache: "no-store",
      redirect: "error",
      signal: controller.signal,
    });

    if (!upstreamRes.ok) {
      return new Response(
        JSON.stringify({
          jsonrpc: "2.0",
          id: rpcId,
          error: {
            code: -32000,
            message: `Upstream Solana RPC returned HTTP ${upstreamRes.status}`,
          },
        }),
        { status: upstreamRes.status === 429 ? 429 : 502, headers: baseHeaders }
      );
    }

    const upstreamJson = await upstreamRes.json();
    if (upstreamJson && typeof upstreamJson === "object" && upstreamJson.error) {
      const code = Number.isInteger(upstreamJson.error.code) ? upstreamJson.error.code : -32000;
      const safeMsg = sanitizeRpcErrorMessage(upstreamJson.error.message, "Solana RPC error");
      return new Response(
        JSON.stringify({
          jsonrpc: "2.0",
          id: rpcId,
          error: {
            code,
            message: safeMsg,
          },
        }),
        { status: 200, headers: baseHeaders }
      );
    }

    const rpcResult = upstreamJson?.result ?? null;
    if (cacheSpec) {
      setL1RpcCache(cacheSpec.key, rpcResult, nowMs + cacheSpec.ttlSec * 1000, nowMs);
      await upstashSetJson(
        cacheSpec.key,
        { result: rpcResult, cachedAt: nowMs },
        cacheSpec.ttlSec
      ).catch(() => false);
    }

    return new Response(
      JSON.stringify({
        jsonrpc: "2.0",
        id: rpcId,
        result: rpcResult,
      }),
      {
        status: 200,
        headers: {
          ...baseHeaders,
          "X-Panorama-Rpc-Cache": "MISS",
        },
      }
    );
  } catch (err: any) {
    const isTimeout = err?.name === "AbortError";
    return new Response(
      JSON.stringify({
        jsonrpc: "2.0",
        id: rpcId,
        error: {
          code: -32000,
          message: isTimeout
            ? "Upstream Solana RPC request timed out"
            : sanitizeRpcErrorMessage(err, "Upstream Solana RPC request failed"),
        },
      }),
      { status: isTimeout ? 504 : 502, headers: baseHeaders }
    );
  } finally {
    clearTimeout(timer);
  }
}
