import { isDevelopmentRuntime } from "@/lib/security";

const UPSTASH_TIMEOUT_MS = 2_500;
export const UPSTASH_CIRCUIT_BREAKER_FAILURES = 3;
export const UPSTASH_CIRCUIT_BREAKER_COOLDOWN_MS = 15_000;
const LOCAL_DEV_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

export interface UpstashRateWindowResult {
  count: number;
  ttlSec: number;
}

export interface UpstashRedisClient {
  getJson<T = unknown>(key: string): Promise<T | null>;
  setJson(key: string, value: unknown, ttlSec: number): Promise<boolean>;
  incrWindow(key: string, windowSec: number): Promise<UpstashRateWindowResult | null>;
  delKey?(key: string): Promise<boolean>;
}

let testClientOverride: UpstashRedisClient | null = null;
let cachedEnvKey = "";
let cachedHttpClient: UpstashRedisClient | null = null;

function resolveUpstashRestConfig(): { url: string; token: string } | null {
  const rawUrl = (process.env.UPSTASH_REDIS_REST_URL || "").trim();
  const token = (process.env.UPSTASH_REDIS_REST_TOKEN || "").trim();
  if (!rawUrl || !token) return null;

  try {
    const parsed = new URL(rawUrl);
    const isHttps = parsed.protocol === "https:";
    const isLocalHttp =
      parsed.protocol === "http:" &&
      isDevelopmentRuntime() &&
      LOCAL_DEV_HOSTS.has(parsed.hostname.toLowerCase());
    if (!isHttps && !isLocalHttp) return null;
    const cleanPath = parsed.pathname.replace(/\/+$/, "");
    return { url: `${parsed.origin}${cleanPath}`, token };
  } catch {
    return null;
  }
}

export function createUpstashRestClient(
  url: string,
  token: string,
  fetchImpl: typeof fetch = globalThis.fetch,
  nowProvider: () => number = () => Date.now()
): UpstashRedisClient {
  const baseUrl = url.replace(/\/+$/, "");
  let consecutiveFailures = 0;
  let circuitOpenUntil = 0;

  function isCircuitOpen(): boolean {
    if (circuitOpenUntil <= 0) return false;
    if (nowProvider() < circuitOpenUntil) {
      return true;
    }
    circuitOpenUntil = 0;
    return false;
  }

  function recordSuccess(): void {
    consecutiveFailures = 0;
    circuitOpenUntil = 0;
  }

  function recordFailure(): void {
    consecutiveFailures += 1;
    if (consecutiveFailures >= UPSTASH_CIRCUIT_BREAKER_FAILURES) {
      circuitOpenUntil = nowProvider() + UPSTASH_CIRCUIT_BREAKER_COOLDOWN_MS;
    }
  }

  async function execCommand(command: Array<string | number>): Promise<unknown> {
    if (isCircuitOpen()) return null;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), UPSTASH_TIMEOUT_MS);
    try {
      const res = await fetchImpl(baseUrl, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(command),
        cache: "no-store",
        redirect: "error",
        signal: controller.signal,
      });
      if (!res.ok) {
        recordFailure();
        return null;
      }
      const json = (await res.json()) as { result?: unknown; error?: string };
      if (!json || typeof json !== "object" || json.error) {
        recordFailure();
        return null;
      }
      recordSuccess();
      return json.result ?? null;
    } catch {
      recordFailure();
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  async function execPipeline(
    commands: Array<Array<string | number>>
  ): Promise<Array<{ result?: unknown; error?: string }> | null> {
    if (isCircuitOpen()) return null;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), UPSTASH_TIMEOUT_MS);
    try {
      const res = await fetchImpl(`${baseUrl}/pipeline`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(commands),
        cache: "no-store",
        redirect: "error",
        signal: controller.signal,
      });
      if (!res.ok) {
        recordFailure();
        return null;
      }
      const json = await res.json();
      if (!Array.isArray(json) || json.length !== commands.length) {
        recordFailure();
        return null;
      }
      const items = json as Array<{ result?: unknown; error?: string }>;
      if (items.some((entry) => !entry || typeof entry !== "object" || Boolean(entry.error))) {
        recordFailure();
        return null;
      }
      recordSuccess();
      return items;
    } catch {
      recordFailure();
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    async getJson<T = unknown>(key: string): Promise<T | null> {
      const raw = await execCommand(["GET", key]);
      if (typeof raw !== "string" || !raw) return null;
      try {
        return JSON.parse(raw) as T;
      } catch {
        return null;
      }
    },

    async setJson(key: string, value: unknown, ttlSec: number): Promise<boolean> {
      const safeTtl = Math.max(1, Math.floor(ttlSec));
      let serialized: string;
      try {
        serialized = JSON.stringify(value);
      } catch {
        return false;
      }
      const res = await execCommand(["SET", key, serialized, "EX", safeTtl]);
      return res === "OK" || res === true;
    },

    async delKey(key: string): Promise<boolean> {
      const res = await execCommand(["DEL", key]);
      return typeof res === "number" ? res >= 0 : Boolean(res);
    },

    async incrWindow(key: string, windowSec: number): Promise<UpstashRateWindowResult | null> {
      const safeWindow = Math.max(1, Math.floor(windowSec));
      // Atomic 1-RTT pipeline: EXPIRE NX sets TTL on first increment without risking leaked TTL=-1 keys.
      const pipeline = await execPipeline([
        ["INCR", key],
        ["EXPIRE", key, safeWindow, "NX"],
        ["TTL", key],
      ]);
      if (!pipeline || pipeline.length < 3) return null;
      if (pipeline.some((entry) => !entry || Boolean(entry.error))) return null;
      const count = Number(pipeline[0]?.result);
      const ttl = Number(pipeline[2]?.result);
      if (!Number.isFinite(count) || count < 1) return null;

      const ttlSec = Number.isFinite(ttl) && ttl > 0 ? Math.max(1, Math.ceil(ttl)) : safeWindow;
      return { count, ttlSec };
    },
  };
}

/**
 * Injects a mock/in-memory Upstash Redis client for unit tests, or clears it with `null`.
 */
export function setUpstashClientForTests(client: UpstashRedisClient | null): void {
  testClientOverride = client;
}

export function getUpstashClient(): UpstashRedisClient | null {
  if (testClientOverride) return testClientOverride;
  const cfg = resolveUpstashRestConfig();
  if (!cfg) return null;
  const envKey = `${cfg.url}|${cfg.token}`;
  if (cachedHttpClient && cachedEnvKey === envKey) {
    return cachedHttpClient;
  }
  cachedEnvKey = envKey;
  cachedHttpClient = createUpstashRestClient(cfg.url, cfg.token);
  return cachedHttpClient;
}

export function isUpstashConfigured(): boolean {
  return getUpstashClient() !== null;
}

export async function getJson<T = unknown>(key: string): Promise<T | null> {
  const client = getUpstashClient();
  if (!client) return null;
  try {
    return await client.getJson<T>(key);
  } catch {
    return null;
  }
}

export async function setJson(
  key: string,
  value: unknown,
  ttlSec: number
): Promise<boolean> {
  const client = getUpstashClient();
  if (!client) return false;
  try {
    return await client.setJson(key, value, ttlSec);
  } catch {
    return false;
  }
}

export async function delKey(key: string): Promise<boolean> {
  const client = getUpstashClient();
  if (!client || typeof client.delKey !== "function") return false;
  try {
    return await client.delKey(key);
  } catch {
    return false;
  }
}

export async function incrWindow(
  key: string,
  windowSec: number
): Promise<UpstashRateWindowResult | null> {
  const client = getUpstashClient();
  if (!client) return null;
  try {
    return await client.incrWindow(key, windowSec);
  } catch {
    return null;
  }
}
