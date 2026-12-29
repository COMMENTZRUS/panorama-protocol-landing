#!/usr/bin/env node
/**
 * Zero-dependency Cloudflare R2 static asset uploader using AWS Signature Version 4.
 *
 * Uploads optimized WebP/MP4 assets and minified embed loader with immutable cache headers:
 *   - public/demo/*.webp
 *   - public/media/*.{webp,mp4}
 *   - public/embed/panorama-display-loader.min.js
 *
 * Required environment variables (unless --dry-run is passed):
 *   R2_ACCOUNT_ID          Cloudflare account ID (or set R2_ENDPOINT directly)
 *   R2_BUCKET              Target R2 bucket name
 *   R2_ACCESS_KEY_ID       R2 S3 API Access Key ID
 *   R2_SECRET_ACCESS_KEY   R2 S3 API Secret Access Key
 *
 * Optional:
 *   R2_ENDPOINT            Override S3 endpoint (default https://<R2_ACCOUNT_ID>.r2.cloudflarestorage.com)
 *   R2_PREFIX              Optional key prefix (default "")
 *
 * Usage:
 *   node scripts/upload-static-to-r2.mjs --dry-run
 *   node scripts/upload-static-to-r2.mjs
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");

export const R2_IMMUTABLE_CACHE_CONTROL = "public, max-age=31536000, immutable";
export const R2_LOADER_CACHE_CONTROL =
  "public, max-age=60, s-maxage=300, stale-while-revalidate=3600";
export const R2_UPLOAD_TIMEOUT_MS = 30_000;

const CONTENT_TYPES = {
  ".webp": "image/webp",
  ".mp4": "video/mp4",
  ".js": "application/javascript; charset=utf-8",
};

function sha256Hex(data) {
  return crypto.createHash("sha256").update(data).digest("hex");
}

function hmacSha256(key, data) {
  return crypto.createHmac("sha256", key).update(data, "utf8").digest();
}

function encodeRfc3986(segment) {
  return encodeURIComponent(segment).replace(
    /[!'()*]/g,
    (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`
  );
}

function encodeObjectPath(objectPath) {
  return objectPath
    .split("/")
    .filter((s) => s.length > 0)
    .map(encodeRfc3986)
    .join("/");
}

/**
 * Collects all static CDN upload targets from `public/`:
 * - `public/demo/*.webp` (immutable 1y cache)
 * - `public/media/*.{webp,mp4}` (immutable 1y cache)
 * - `public/embed/panorama-display-loader.js` & `.min.js` (short revalidating cache, never immutable)
 */
export function collectUploadTargets(repoRoot = REPO_ROOT, prefix = "") {
  const cleanPrefix = String(prefix || "").replace(/^\/+|\/+$/g, "");
  const targets = [];

  const pushFile = (absPath, relFromPublic, cacheControl = R2_IMMUTABLE_CACHE_CONTROL) => {
    if (!fs.existsSync(absPath) || !fs.statSync(absPath).isFile()) return;
    const ext = path.extname(absPath).toLowerCase();
    const contentType = CONTENT_TYPES[ext] || "application/octet-stream";
    const normalizedRel = relFromPublic.replace(/\\/g, "/").replace(/^\/+/, "");
    const objectKey = cleanPrefix ? `${cleanPrefix}/${normalizedRel}` : normalizedRel;
    targets.push({
      absPath,
      relativePath: `/${normalizedRel}`,
      objectKey,
      contentType,
      bytes: fs.statSync(absPath).size,
      cacheControl,
    });
  };

  const demoDir = path.join(repoRoot, "public", "demo");
  if (fs.existsSync(demoDir)) {
    for (const ent of fs.readdirSync(demoDir, { withFileTypes: true })) {
      if (ent.isFile() && ent.name.toLowerCase().endsWith(".webp")) {
        pushFile(path.join(demoDir, ent.name), `demo/${ent.name}`, R2_IMMUTABLE_CACHE_CONTROL);
      }
    }
  }

  const mediaDir = path.join(repoRoot, "public", "media");
  if (fs.existsSync(mediaDir)) {
    for (const ent of fs.readdirSync(mediaDir, { withFileTypes: true })) {
      const lower = ent.name.toLowerCase();
      if (ent.isFile() && (lower.endsWith(".webp") || lower.endsWith(".mp4"))) {
        pushFile(path.join(mediaDir, ent.name), `media/${ent.name}`, R2_IMMUTABLE_CACHE_CONTROL);
      }
    }
  }

  pushFile(
    path.join(repoRoot, "public", "embed", "panorama-display-loader.js"),
    "embed/panorama-display-loader.js",
    R2_LOADER_CACHE_CONTROL
  );
  pushFile(
    path.join(repoRoot, "public", "embed", "panorama-display-loader.min.js"),
    "embed/panorama-display-loader.min.js",
    R2_LOADER_CACHE_CONTROL
  );

  return targets.sort((a, b) => a.objectKey.localeCompare(b.objectKey));
}

/**
 * Signs an S3/R2 PUT request using AWS Signature Version 4 (`AWS4-HMAC-SHA256`).
 */
export function signAwsV4Request({
  method = "PUT",
  endpoint,
  bucket,
  objectKey,
  body,
  contentType,
  cacheControl = R2_IMMUTABLE_CACHE_CONTROL,
  accessKeyId,
  secretAccessKey,
  region = "auto",
  service = "s3",
  now = new Date(),
}) {
  const base = new URL(endpoint);
  if (base.protocol !== "https:") {
    throw new Error("R2 endpoint must use https://");
  }
  const basePathSegments = base.pathname
    .split("/")
    .filter((s) => s.length > 0)
    .map((s) => encodeRfc3986(decodeURIComponent(s)));
  const encodedBucket = encodeRfc3986(bucket);
  const encodedKey = encodeObjectPath(objectKey);
  const canonicalUri = `/${[...basePathSegments, encodedBucket, encodedKey].join("/")}`;
  const url = `${base.origin}${canonicalUri}`;

  const iso = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const amzDate = `${iso.slice(0, 8)}T${iso.slice(9, 15)}Z`;
  const dateStamp = iso.slice(0, 8);
  const payloadHash = sha256Hex(body);

  const headersToSign = {
    "cache-control": cacheControl,
    "content-type": contentType,
    host: base.host,
    "x-amz-content-sha256": payloadHash,
    "x-amz-date": amzDate,
  };

  const sortedNames = Object.keys(headersToSign).sort();
  const canonicalHeaders = sortedNames
    .map((k) => `${k}:${String(headersToSign[k]).trim()}\n`)
    .join("");
  const signedHeaders = sortedNames.join(";");

  const canonicalRequest = [
    method.toUpperCase(),
    canonicalUri,
    "",
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join("\n");

  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join("\n");

  const kDate = hmacSha256(`AWS4${secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, region);
  const kService = hmacSha256(kRegion, service);
  const kSigning = hmacSha256(kService, "aws4_request");
  const signature = crypto
    .createHmac("sha256", kSigning)
    .update(stringToSign, "utf8")
    .digest("hex");

  const authorization =
    `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${credentialScope}, ` +
    `SignedHeaders=${signedHeaders}, Signature=${signature}`;

  return {
    url,
    headers: {
      "Cache-Control": cacheControl,
      "Content-Type": contentType,
      "x-amz-content-sha256": payloadHash,
      "x-amz-date": amzDate,
      Authorization: authorization,
    },
  };
}

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const prefix = (process.env.R2_PREFIX || "").trim();
  const targets = collectUploadTargets(REPO_ROOT, prefix);

  if (targets.length === 0) {
    console.error("No static assets found to upload.");
    process.exit(1);
  }

  if (dryRun) {
    console.log(`[dry-run] Found ${targets.length} static assets for Cloudflare R2:`);
    let totalBytes = 0;
    for (const item of targets) {
      totalBytes += item.bytes;
      console.log(
        `  - ${item.objectKey} (${item.bytes.toLocaleString()} bytes, ${item.contentType}, Cache-Control: ${item.cacheControl})`
      );
    }
    console.log(`[dry-run] Total payload: ${totalBytes.toLocaleString()} bytes`);
    return;
  }

  const accountId = (process.env.R2_ACCOUNT_ID || "").trim();
  const endpoint = (
    process.env.R2_ENDPOINT ||
    (accountId ? `https://${accountId}.r2.cloudflarestorage.com` : "")
  ).trim();
  const bucket = (process.env.R2_BUCKET || "").trim();
  const accessKeyId = (process.env.R2_ACCESS_KEY_ID || "").trim();
  const secretAccessKey = (process.env.R2_SECRET_ACCESS_KEY || "").trim();

  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) {
    console.error(
      "Missing required env vars: R2_ACCOUNT_ID (or R2_ENDPOINT), R2_BUCKET, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY."
    );
    process.exit(1);
  }

  for (const item of targets) {
    const body = fs.readFileSync(item.absPath);
    const signed = signAwsV4Request({
      method: "PUT",
      endpoint,
      bucket,
      objectKey: item.objectKey,
      body,
      contentType: item.contentType,
      cacheControl: item.cacheControl,
      accessKeyId,
      secretAccessKey,
    });

    const res = await fetch(signed.url, {
      method: "PUT",
      headers: signed.headers,
      body,
      redirect: "error",
      signal: AbortSignal.timeout(R2_UPLOAD_TIMEOUT_MS),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      throw new Error(
        `R2 upload failed for ${item.objectKey}: HTTP ${res.status} ${errBody.slice(0, 200)}`
      );
    }

    console.log(`Uploaded ${item.objectKey} (${item.bytes.toLocaleString()} bytes, ${item.contentType})`);
  }

  console.log(`Successfully uploaded ${targets.length} static assets to R2 bucket "${bucket}".`);
}

const isCliEntry =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isCliEntry) {
  main().catch((err) => {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  });
}
