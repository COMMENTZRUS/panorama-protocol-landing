const FORBIDDEN_PATH_RE = /[\u0000-\u001f\u007f\\]/;

/**
 * Resolves an optional HTTPS CDN / Cloudflare R2 public base URL from env:
 * `NEXT_PUBLIC_CDN_BASE_URL` or `NEXT_PUBLIC_R2_PUBLIC_BASE_URL`.
 * Strictly requires `https:` with no credentials, query, or hash; returns `""` if unset or invalid.
 */
export function resolveCdnAssetBaseUrl(overrideBase?: string): string {
  const raw = (
    overrideBase ??
    process.env.NEXT_PUBLIC_CDN_BASE_URL ??
    process.env.NEXT_PUBLIC_R2_PUBLIC_BASE_URL ??
    ""
  ).trim();
  if (!raw || FORBIDDEN_PATH_RE.test(raw)) return "";

  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:") return "";
    if (parsed.username || parsed.password || parsed.search || parsed.hash) return "";
    const pathname = parsed.pathname.replace(/\/+$/, "");
    return `${parsed.origin}${pathname}`;
  } catch {
    return "";
  }
}

/**
 * Resolves a static public asset path (e.g. `/demo/adexample.webp`, `/media/panorama-master-flow.mp4`,
 * `/embed/panorama-display-loader.min.js`) against the configured HTTPS CDN/R2 base URL, falling back
 * cleanly to the optimized local relative path when no CDN base is configured.
 */
export function resolveCdnAssetUrl(relativePath: string, overrideBase?: string): string {
  if (typeof relativePath !== "string") return "";
  const trimmed = relativePath.trim();
  if (!trimmed || FORBIDDEN_PATH_RE.test(trimmed)) return "";

  // Already an explicit HTTPS URL
  if (/^https:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === "https:" ? parsed.toString() : "";
    } catch {
      return "";
    }
  }

  // Reject arbitrary schemes (http:, javascript:, data:, etc.) and protocol-relative //
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) || trimmed.startsWith("//")) {
    return "";
  }

  const normalizedPath = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  if (
    normalizedPath.startsWith("//") ||
    normalizedPath.split("/").some((seg) => seg === "." || seg === "..")
  ) {
    return "";
  }

  const cdnBase = resolveCdnAssetBaseUrl(overrideBase);
  return cdnBase ? `${cdnBase}${normalizedPath}` : normalizedPath;
}

/**
 * Resolves the public embed loader script URL (CDN-backed when configured, otherwise canonical origin).
 */
export function resolveEmbedLoaderUrl(options: {
  minified?: boolean;
  cdnBase?: string;
  fallbackOrigin?: string;
} = {}): string {
  const filename =
    options.minified === false
      ? "/embed/panorama-display-loader.js"
      : "/embed/panorama-display-loader.min.js";
  const cdnBase = resolveCdnAssetBaseUrl(options.cdnBase);
  if (cdnBase) {
    return `${cdnBase}${filename}`;
  }
  const fallback = resolveCdnAssetBaseUrl(options.fallbackOrigin || "https://panoramaprotocol.com");
  return `${fallback || "https://panoramaprotocol.com"}${filename}`;
}
