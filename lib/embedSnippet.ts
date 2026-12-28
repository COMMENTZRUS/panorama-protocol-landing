import { resolveCdnAssetBaseUrl, resolveEmbedLoaderUrl } from "@/lib/cdnAssets";

export const DEFAULT_EMBED_ASSET_ORIGIN = "https://panoramaprotocol.com";
export const DEFAULT_EMBED_LOADER_URL = "https://panoramaprotocol.com/embed/panorama-display-loader.js";
export const DEFAULT_EMBED_LOADER_MIN_URL = "https://panoramaprotocol.com/embed/panorama-display-loader.min.js";
export const DEFAULT_FTDP_UNION_ID = "ftdp-panorama-behavioral-ad-union";

export type FilmReelStyle = "horizontal" | "vertical" | "none";

export const FILM_REEL_OPTIONS: ReadonlyArray<{
  value: FilmReelStyle;
  label: string;
  shortLabel: string;
  description: string;
}> = [
  {
    value: "none",
    label: "No Film Reel (Clean)",
    shortLabel: "No Reel",
    description: "Clean rounded ad frame with no film sprockets.",
  },
  {
    value: "horizontal",
    label: "Horizontal Film Reel",
    shortLabel: "Horizontal Reel",
    description: "Top & bottom 35mm cinema sprocket rails (ideal for banners & leaderboards).",
  },
  {
    value: "vertical",
    label: "Vertical Film Reel",
    shortLabel: "Vertical Reel",
    description: "Left & right 35mm cinema sprocket rails (ideal for sidebars & skyscrapers).",
  },
];

export function normalizeFilmReelStyle(raw: unknown, fallback: FilmReelStyle = "none"): FilmReelStyle {
  const s = String(raw || "").trim().toLowerCase();
  if (s === "horizontal" || s === "vertical" || s === "none") return s;
  return fallback;
}

export interface EmbedSnippetOptions {
  publisherId: string;
  placementId: string;
  apiUrl: string;
  width?: number;
  height?: number;
  filmReel?: FilmReelStyle;
  assetOrigin?: string;
  loaderUrl?: string;
  minifiedLoader?: boolean;
  includeDimensions?: boolean;
  commentLabel?: string;
  ftdpUnionId?: string;
  ftdpCategory?: string;
  ftdpEnabled?: boolean;
}

/**
 * Sanitize publisher/placement identifiers for safe HTML attribute and JS string interpolation.
 */
export function sanitizeEmbedId(raw: string, fallback: string, lowercase = false): string {
  const normalized = lowercase
    ? String(raw || "")
        .toLowerCase()
        .replace(/[^a-z0-9-_]/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 64)
    : String(raw || "")
        .replace(/[^a-zA-Z0-9_-]/g, "")
        .slice(0, 64);
  return normalized || fallback;
}

function escapeJsString(value: string): string {
  return String(value || "")
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .replace(/[\r\n]/g, "")
    .replace(/</g, "\\u003c");
}

function escapeHtmlAttr(value: string): string {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/[\r\n]/g, "");
}

function escapeHtmlComment(value: string): string {
  return String(value || "")
    .replace(/--!?>/g, "- - >")
    .replace(/<!--/g, "< ! - -")
    .replace(/[\r\n]/g, " ")
    .trim();
}

/**
 * Build the 1-line Panorama Verified Ad Space HTML embed snippet.
 * Shared across SaaS Publisher Dashboard and marketing/self-serve embed builders.
 */
export function buildEmbedSnippet(options: EmbedSnippetOptions): string {
  const safePub = sanitizeEmbedId(options.publisherId, "pub_panorama");
  const safePl = sanitizeEmbedId(options.placementId, "slot-1");
  const mountId = `panorama-slot-${safePl}`;
  const includeDimensions = options.includeDimensions !== false;
  const safeW = Math.min(1200, Math.max(100, Math.round(Number(options.width ?? 300) || 300)));
  const safeH = Math.min(1200, Math.max(50, Math.round(Number(options.height ?? 250) || 250)));
  const safeFilmReel = normalizeFilmReelStyle(options.filmReel, "none");
  const safeApiUrl = escapeJsString(options.apiUrl);
  const cdnAssetBase = resolveCdnAssetBaseUrl();
  const safeAssetOrigin = escapeJsString(
    options.assetOrigin || cdnAssetBase || DEFAULT_EMBED_ASSET_ORIGIN
  );
  const defaultLoaderUrl = resolveEmbedLoaderUrl({
    minified: options.minifiedLoader !== false,
    cdnBase: cdnAssetBase || undefined,
    fallbackOrigin: DEFAULT_EMBED_ASSET_ORIGIN,
  });
  const safeLoaderUrl = escapeHtmlAttr(options.loaderUrl || defaultLoaderUrl);
  const reelSuffix = safeFilmReel === "none" ? "" : ` · ${safeFilmReel} reel`;
  const rawComment =
    options.commentLabel ||
    (includeDimensions
      ? `Panorama Verified Ad Space (${safeW}x${safeH}${reelSuffix})`
      : `Panorama Protocol Verified Ad Slot (${safePub}${reelSuffix})`);
  const comment = escapeHtmlComment(rawComment);

  const configLines = [
    `    apiUrl: "${safeApiUrl}",`,
    `    assetOrigin: "${safeAssetOrigin}",`,
    `    publisherId: "${safePub}",`,
    `    placementId: "${safePl}",`,
    `    mountId: "${mountId}",`,
  ];

  if (includeDimensions) {
    configLines.push(`    width: ${safeW},`, `    height: ${safeH},`);
  }
  const safeFtdpUnion = sanitizeEmbedId(options.ftdpUnionId || DEFAULT_FTDP_UNION_ID, DEFAULT_FTDP_UNION_ID);
  const safeFtdpCategory = sanitizeEmbedId(options.ftdpCategory || "web3", "web3", true);
  configLines.push(`    filmReel: "${safeFilmReel}",`);
  if (options.ftdpEnabled === true) {
    configLines.push(
      `    // GDPR/FTDP explicit opt-in: consentGranted defaults to false for FTDP signals; pass consentGranted: true or set window.__FTDP_CONSENT__ = true only after visitor consent.`,
      `    ftdpEnabled: true,`
    );
  } else {
    configLines.push(`    ftdpEnabled: false,`);
  }
  configLines.push(
    `    ftdpUnionId: "${safeFtdpUnion}",`,
    `    ftdpCategory: "${safeFtdpCategory}"`
  );

  return [
    `<!-- ${comment} -->`,
    `<div id="${mountId}"></div>`,
    `<script>`,
    `  window.__PANORAMA_AD__ = {`,
    ...configLines,
    `  };`,
    `</script>`,
    `<script async src="${safeLoaderUrl}"></script>`,
  ].join("\n");
}
