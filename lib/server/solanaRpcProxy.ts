import { isDevelopmentRuntime } from "@/lib/security";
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
const MAX_RATE_BUCKET_ENTRIES = 10_000;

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

const LOCAL_DEV_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

type RateBucket = { count: number; resetAt: number };
const ipRateBuckets = new Map<string, RateBucket>();

export function resetSolanaRpcProxyRateLimits(): void {
  ipRateBuckets.clear();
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
  const xff = headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first.slice(0, 128);
  }
  const realIp = headers.get("x-real-ip") || headers.get("cf-connecting-ip");
  if (realIp && realIp.trim()) return realIp.trim().slice(0, 128);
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

function normalizeHost(raw: string | null): string {
  if (!raw) return "";
  return raw.split(",")[0].trim().toLowerCase();
}

export function isSameOriginRequest(req: { url?: string; headers: Headers }): boolean {
  const originHeader = (req.headers.get("origin") || "").trim();
  const refererHeader = (req.headers.get("referer") || "").trim();
  const secFetchSite = (req.headers.get("sec-fetch-site") || "").trim().toLowerCase();

  if (secFetchSite && secFetchSite !== "same-origin" && secFetchSite !== "none") {
    return false;
  }

  const candidateOriginRaw = originHeader || refererHeader;
  if (!candidateOriginRaw) {
    return false;
  }

  let candidateUrl: URL;
  try {
    candidateUrl = new URL(candidateOriginRaw);
  } catch {
    return false;
  }

  const allowedHosts = new Set<string>();
  const forwardedHost = normalizeHost(req.headers.get("x-forwarded-host"));
  const hostHeader = normalizeHost(req.headers.get("host"));
  if (forwardedHost) allowedHosts.add(forwardedHost);
  if (hostHeader) allowedHosts.add(hostHeader);

  if (req.url) {
    try {
      const reqUrl = new URL(req.url);
      if (reqUrl.host) allowedHosts.add(reqUrl.host.toLowerCase());
    } catch {
      // ignore relative req.url
    }
  }

  const vercelUrl = (process.env.VERCEL_URL || "").trim().toLowerCase();
  if (vercelUrl) {
    allowedHosts.add(vercelUrl.replace(/^https?:\/\//, ""));
  }

  const candidateHost = candidateUrl.host.toLowerCase();
  const isHttps = candidateUrl.protocol === "https:";
  const isLocalHttp =
    candidateUrl.protocol === "http:" &&
    (isDevelopmentRuntime() || LOCAL_DEV_HOSTS.has(candidateUrl.hostname.toLowerCase())) &&
    LOCAL_DEV_HOSTS.has(candidateUrl.hostname.toLowerCase());

  if (!isHttps && !isLocalHttp) {
    return false;
  }

  if (allowedHosts.size > 0) {
    return allowedHosts.has(candidateHost);
  }

  return (
    candidateHost === "panoramaprotocol.com" ||
    candidateHost === "www.panoramaprotocol.com" ||
    isLocalHttp
  );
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
    const reader = req.body.getReader();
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

  const text = await req.text();
  if (new TextEncoder().encode(text).byteLength > maxBytes) {
    return { ok: false, status: 413, error: "Request body exceeds 32 KB limit." };
  }
  return { ok: true, text };
}

export interface ProxyHandlerOptions {
  fetchImpl?: typeof fetch;
  upstreamUrl?: string;
  rateLimitMax?: number;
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

  const ip = extractClientIp(req.headers);
  const rl = checkProxyRateLimit(ip, options.nowMs ?? Date.now(), options.rateLimitMax);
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

  const upstreamUrl = options.upstreamUrl ?? resolveUpstreamSolanaRpcUrl();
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

    return new Response(
      JSON.stringify({
        jsonrpc: "2.0",
        id: rpcId,
        result: upstreamJson?.result ?? null,
      }),
      { status: 200, headers: baseHeaders }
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
