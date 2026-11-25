const LOCAL_DEV_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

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
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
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

export function isValidNonNegativeInt(val: string | null | undefined): boolean {
  return typeof val === "string" && /^\d+$/.test(val.trim());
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
