import { isDevelopmentRuntime } from "@/lib/security";

const UPSTASH_TIMEOUT_MS = 2_500;
const LOCAL_DEV_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

export interface UpstashRateWindowResult {
  count: number;
  ttlSec: number;
}

export interface UpstashRedisClient {
  getJson<T = unknown>(key: string): Promise<T | null>;
  setJson(key: string, value: unknown, ttlSec: number): Promise<boolean>;
  incrWindow(key: string, windowSec: number): Promise<UpstashRateWindowResult | null>;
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
  fetchImpl: typeof fetch = globalThis.fetch
): UpstashRedisClient {
  const baseUrl = url.replace(/\/+$/, "");

  async function execCommand(command: Array<string | number>): Promise<unknown> {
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
      if (!res.ok) return null;
      const json = (await res.json()) as { result?: unknown; error?: string };
      if (json?.error) return null;
      return json?.result ?? null;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  async function execPipeline(
    commands: Array<Array<string | number>>
  ): Promise<Array<{ result?: unknown; error?: string }> | null> {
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
      if (!res.ok) return null;
      const json = await res.json();
      return Array.isArray(json)
        ? (json as Array<{ result?: unknown; error?: string }>)
        : null;
    } catch {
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

    async incrWindow(key: string, windowSec: number): Promise<UpstashRateWindowResult | null> {
      const safeWindow = Math.max(1, Math.floor(windowSec));
      const pipeline = await execPipeline([
        ["INCR", key],
        ["TTL", key],
      ]);
      if (!pipeline || pipeline.length < 2) return null;
      const count = Number(pipeline[0]?.result);
      const ttl = Number(pipeline[1]?.result);
      if (!Number.isFinite(count) || count < 1) return null;

      if (count === 1 || !Number.isFinite(ttl) || ttl < 0) {
        await execCommand(["EXPIRE", key, safeWindow]);
        return { count, ttlSec: safeWindow };
      }
      return { count, ttlSec: Math.max(1, Math.ceil(ttl)) };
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
