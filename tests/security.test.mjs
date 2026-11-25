import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");
const require = createRequire(import.meta.url);

test("PL-05/07/12 runtime: lib/security.ts URL sanitizers, Solana Base58 validation, lamports math, and prod bypass guard", async () => {
  const sec = await import(pathToFileURL(path.join(repoRoot, "lib", "security.ts")).href);

  // URL sanitization blocks XSS/unsafe schemes
  assert.equal(sec.sanitizeExternalUrl("javascript:alert(1)"), null);
  assert.equal(sec.sanitizeExternalUrl("JAVASCRIPT:alert(1)"), null);
  assert.equal(sec.sanitizeExternalUrl("data:text/html,<script>alert(1)</script>"), null);
  assert.equal(sec.sanitizeExternalUrl("vbscript:msgbox(1)"), null);
  assert.equal(sec.sanitizeExternalUrl("http://attacker.example/phish"), null);
  assert.equal(sec.sanitizeExternalUrl("https://topnews.network/crypto"), "https://topnews.network/crypto");

  // Relative vs protocol-relative nav hrefs
  assert.equal(sec.sanitizeNavHref("/marketplace?placement=demo"), "/marketplace?placement=demo");
  assert.equal(sec.sanitizeNavHref("//evil.example/redirect"), null);
  assert.equal(sec.sanitizeNavHref("javascript:void(0)"), null);

  // Offer ID path traversal rejection
  assert.equal(sec.isValidOfferIdPathSegment("../admin/reset"), false);
  assert.equal(sec.isValidOfferIdPathSegment("offer/123"), false);
  assert.equal(sec.isValidOfferIdPathSegment("0xabc123_demo-1"), true);

  // Solana Base58 address & signature validation
  const canonicalProgramId = "6NSU4y7nZggS6xSj9k6ChFgyU2DyTBZpVCq74wjg2hKY";
  assert.equal(sec.isValidSolanaAddress(canonicalProgramId), true);
  assert.equal(sec.isNonZeroSolanaAddress(canonicalProgramId), true);
  assert.equal(sec.isValidSolanaAddress("11111111111111111111111111111111"), true);
  assert.equal(sec.isNonZeroSolanaAddress("11111111111111111111111111111111"), false);
  assert.equal(sec.isValidSolanaAddress("0x381CFAfe120c0c2fFB35Fdbb06791c4BfD61eEAb"), false);
  assert.equal(sec.isValidSolanaAddress("not-a-valid-key"), false);
  assert.equal(sec.isValidSolanaAddress("0OIl" + "1".repeat(36)), false);

  // Solana 64-byte signature check (64 zero bytes encodes to 64 '1' chars in Base58)
  assert.equal(sec.isValidSolanaSignature("1".repeat(64)), true);
  assert.equal(sec.isValidSolanaSignature("0x" + "a".repeat(128)), false);
  assert.equal(sec.isValidSolanaSignature("short"), false);

  // Exact lamports <-> SOL conversions
  assert.equal(sec.isValidPositiveSolAmount("0"), false);
  assert.equal(sec.isValidPositiveSolAmount("-1"), false);
  assert.equal(sec.isValidPositiveSolAmount("0.0000000001"), false);
  assert.equal(sec.isValidPositiveSolAmount("1.25"), true);
  assert.equal(sec.parseLamportsFromSol("1.25"), BigInt(1_250_000_000));
  assert.equal(sec.formatSolFromLamports(BigInt(1_250_000_000)), "1.25");
  assert.equal(sec.formatSolFromLamports(BigInt(5_000_000_000)), "5");

  // Numeric & bytes32 validators
  assert.equal(sec.isValidPositiveDecimal("0"), false);
  assert.equal(sec.isValidPositiveDecimal("-5"), false);
  assert.equal(sec.isValidPositiveDecimal("12.5"), true);
  assert.equal(sec.isValidNonNegativeInt("0"), true);
  assert.equal(sec.isValidNonNegativeInt("-1"), false);
  assert.equal(sec.isValidBytes32("0x" + "a".repeat(64)), true);
  assert.equal(sec.isValidBytes32("0x1234"), false);

  // Dev bypass strictly disabled in production
  const prevNodeEnv = process.env.NODE_ENV;
  const prevBypass = process.env.NEXT_PUBLIC_DEV_BYPASS_AUTH;
  try {
    process.env.NODE_ENV = "production";
    process.env.NEXT_PUBLIC_DEV_BYPASS_AUTH = "true";
    assert.equal(sec.isDevBypassAuthEnabled(), false);
    assert.equal(sec.getApiBaseUrl(), "");
  } finally {
    if (prevNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = prevNodeEnv;
    if (prevBypass === undefined) delete process.env.NEXT_PUBLIC_DEV_BYPASS_AUTH;
    else process.env.NEXT_PUBLIC_DEV_BYPASS_AUTH = prevBypass;
  }
});

test("Solana migration: zero Gnosis/wagmi/ethers/viem/siwe/web3modal/WalletConnect refs, legacy ABIs removed, Privy Solana enabled", () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(repoRoot, "package.json"), "utf8"));
  for (const removed of ["wagmi", "viem", "@web3modal/wagmi", "ethers", "siwe"]) {
    assert.equal(pkg.dependencies?.[removed], undefined, `Legacy EVM dep ${removed} must be removed`);
  }
  assert.ok(pkg.dependencies?.["@solana/web3.js"], "@solana/web3.js must be in dependencies");
  assert.ok(pkg.dependencies?.["bs58"], "bs58 must be in dependencies");

  // Legacy EVM ABI files & WagmiProvider removed
  assert.equal(fs.existsSync(path.join(repoRoot, "abi", "Market.json")), false);
  assert.equal(fs.existsSync(path.join(repoRoot, "abi", "AccessPermissions.json")), false);
  assert.equal(fs.existsSync(path.join(repoRoot, "abi", "ClientConfigManager.json")), false);
  assert.equal(fs.existsSync(path.join(repoRoot, "providers", "WagmiProvider.tsx")), false);
  assert.equal(fs.existsSync(path.join(repoRoot, "providers", "SolanaProvider.tsx")), true);
  assert.equal(fs.existsSync(path.join(repoRoot, "lib", "onchain", "panoramaMarket.ts")), true);

  // Canonical constants & Privy Solana embedded wallet config
  const web3Cfg = fs.readFileSync(path.join(repoRoot, "web3", "config.ts"), "utf8");
  assert.ok(web3Cfg.includes("6NSU4y7nZggS6xSj9k6ChFgyU2DyTBZpVCq74wjg2hKY"));
  assert.ok(web3Cfg.includes("https://api.devnet.solana.com"));
  assert.ok(web3Cfg.includes("https://explorer.solana.com"));

  const privyProvider = fs.readFileSync(path.join(repoRoot, "providers", "PrivyProvider.tsx"), "utf8");
  assert.ok(privyProvider.includes("solana:"));
  assert.equal(privyProvider.includes("ethereum:"), false);

  const envExample = fs.readFileSync(path.join(repoRoot, ".env.example"), "utf8");
  assert.ok(envExample.includes("NEXT_PUBLIC_SOLANA_CLUSTER=devnet"));
  assert.ok(envExample.includes("NEXT_PUBLIC_SOLANA_RPC_URL=https://api.devnet.solana.com"));
  assert.ok(envExample.includes("NEXT_PUBLIC_PANORAMA_MARKET_PROGRAM_ID=6NSU4y7nZggS6xSj9k6ChFgyU2DyTBZpVCq74wjg2hKY"));

  // Scan source tree for zero legacy EVM/Gnosis/WalletConnect references
  const banned = /\b(wagmi|viem|siwe|web3modal|gnosis|xdai|gnosisscan|walletconnect)\b|from\s+["']ethers["']/i;
  const dirsToScan = ["app", "components", "hooks", "lib", "network", "providers", "store", "types", "utils", "web3"];
  const scanDir = (dir) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) scanDir(full);
      else if (/\.(ts|tsx|js|jsx|mjs)$/.test(ent.name)) {
        const txt = fs.readFileSync(full, "utf8");
        assert.equal(banned.test(txt), false, `Found banned legacy EVM/Gnosis ref in ${path.relative(repoRoot, full)}`);
      }
    }
  };
  for (const d of dirsToScan) {
    const abs = path.join(repoRoot, d);
    if (fs.existsSync(abs)) scanDir(abs);
  }
  const nextCfgSrc = fs.readFileSync(path.join(repoRoot, "next.config.mjs"), "utf8");
  assert.equal(banned.test(nextCfgSrc), false, "next.config.mjs must not reference WalletConnect/Gnosis");
  assert.ok(nextCfgSrc.includes("https://api.devnet.solana.com"));
});

test("PL-01: panorama-display-loader.js eliminates innerHTML and sanitizes URLs & dimensions", () => {
  const loaderPath = path.join(repoRoot, "public", "embed", "panorama-display-loader.js");
  const src = fs.readFileSync(loaderPath, "utf8");
  assert.equal(/\binnerHTML\b/.test(src), false, "embed loader must not use innerHTML");

  const loader = require(loaderPath);
  assert.equal(loader.sanitizeHttpUrl("javascript:alert(1)"), "");
  assert.equal(loader.sanitizeHttpUrl("data:text/html,<svg/onload=alert(1)>"), "");
  assert.equal(loader.sanitizeHttpUrl("http://evil.example/ad"), "");
  assert.equal(loader.sanitizeHttpUrl("https://topnews.network/crypto"), "https://topnews.network/crypto");
  assert.equal(loader.sanitizeHttpUrl("http://localhost:4010/v1/display/ads"), "http://localhost:4010/v1/display/ads");

  assert.equal(loader.sanitizeDimension('300" onerror="alert(1)', 300), 300);
  assert.equal(loader.sanitizeDimension(-50, 250), 250);
  assert.equal(loader.sanitizeDimension(99999, 250), 250);
  assert.equal(loader.sanitizeDimension(600, 300), 600);

  assert.equal(loader.resolveAssetUrl("javascript:alert(1)", "https://panoramaprotocol.com"), "");
  assert.equal(loader.resolveAssetUrl("//evil.example/x.png", "https://panoramaprotocol.com"), "");
  assert.equal(
    loader.resolveAssetUrl("/demo/adexample.png", "https://panoramaprotocol.com"),
    "https://panoramaprotocol.com/demo/adexample.png"
  );
});

test("PL-02 & PL-03 & PL-17: no hardcoded secrets or provider API keys in client code", () => {
  const sdkDemo = fs.readFileSync(path.join(repoRoot, "app", "marketplace", "sdk-demo", "page.tsx"), "utf8");
  assert.equal(sdkDemo.includes("panorama-ingestion-secret"), false);
  assert.equal(sdkDemo.includes("SIGNING_SECRET"), false);

  const web3Cfg = fs.readFileSync(path.join(repoRoot, "web3", "config.ts"), "utf8");
  assert.equal(web3Cfg.includes("quiknode.pro"), false);
  assert.equal(web3Cfg.includes("464b20e08fa724cf922fc2197e9015bfb464c88a"), false);

  const solanaProvider = fs.readFileSync(path.join(repoRoot, "providers", "SolanaProvider.tsx"), "utf8");
  assert.equal(solanaProvider.includes("cd2a677835fce2fc1da920663432408d"), false);
  assert.equal(solanaProvider.includes("Eclipse PANORAMA Testnet"), false);

  const privyProvider = fs.readFileSync(path.join(repoRoot, "providers", "PrivyProvider.tsx"), "utf8");
  assert.equal(privyProvider.includes("cmocjp4rv00oy0cjs71pljebq"), false);

  const envExample = fs.readFileSync(path.join(repoRoot, ".env.example"), "utf8");
  assert.equal(envExample.includes("cmocjp4rv00oy0cjs71pljebq"), false);
});

test("PL-04 & PL-07: scoped API auth client, no global axios auth mutation, dev bypass gated by NODE_ENV", () => {
  const authHooks = fs.readFileSync(path.join(repoRoot, "hooks", "auth.hooks.ts"), "utf8");
  const header = fs.readFileSync(path.join(repoRoot, "components", "Header", "index.tsx"), "utf8");
  const securityTs = fs.readFileSync(path.join(repoRoot, "lib", "security.ts"), "utf8");

  assert.equal(authHooks.includes("axios.defaults.headers.common"), false);
  assert.equal(authHooks.includes("localStorage.setItem"), false);
  assert.equal(header.includes("axios.defaults.headers.common"), false);
  assert.equal(header.includes("clearApiAuthSession()"), true);
  assert.equal(securityTs.includes('process.env.NODE_ENV === "development"'), true);
});

test("PL-08 & PL-13: next.config.mjs sets security headers, disables X-Powered-By, and keeps build checks enabled", async () => {
  const mod = await import(pathToFileURL(path.join(repoRoot, "next.config.mjs")).href);
  const cfg = mod.default;
  assert.equal(cfg.poweredByHeader, false);
  assert.equal(cfg.typescript?.ignoreBuildErrors, undefined);
  assert.equal(cfg.eslint?.ignoreDuringBuilds, undefined);

  const headerRules = await cfg.headers();
  assert.ok(Array.isArray(headerRules) && headerRules.length >= 2);
  const appRule = headerRules.find((r) => r.source.includes("embed") === false || r.source.includes("?!embed"));
  assert.ok(appRule, "expected main app header rule");
  const keys = new Set(appRule.headers.map((h) => h.key));
  for (const required of [
    "Content-Security-Policy",
    "Strict-Transport-Security",
    "X-Frame-Options",
    "X-Content-Type-Options",
    "Referrer-Policy",
    "Permissions-Policy",
  ]) {
    assert.ok(keys.has(required), `missing header ${required}`);
  }
});

test("PL-09 & PL-10: no public env URL dump on /saas and no /debug/state polling on /marketplace/protocol-status", () => {
  const saasPage = fs.readFileSync(path.join(repoRoot, "app", "saas", "page.tsx"), "utf8");
  assert.equal(saasPage.includes("NEXT_PUBLIC_ACCESS_SERVER_URL"), false);
  assert.equal(saasPage.includes("NEXT_PUBLIC_MIDDLEWARE_API_URL"), false);

  const statusPage = fs.readFileSync(
    path.join(repoRoot, "app", "marketplace", "protocol-status", "page.tsx"),
    "utf8"
  );
  assert.equal(statusPage.includes("/debug/state"), false);
  assert.equal(statusPage.includes("/v1/status/summary"), true);
});

test("PL-13: missing PanoramaDynamicAd component exists and PanoramaDisplayAd hooks precede conditional return", () => {
  assert.ok(fs.existsSync(path.join(repoRoot, "components", "ad-network", "PanoramaDynamicAd.tsx")));
  const displayAd = fs.readFileSync(
    path.join(repoRoot, "components", "ad-network", "PanoramaDisplayAd.tsx"),
    "utf8"
  );
  const returnIdx = displayAd.indexOf("if (!config.consentGranted)");
  const brokenStateIdx = displayAd.indexOf("setServerImgBroken");
  assert.ok(returnIdx > 0 && brokenStateIdx > 0 && brokenStateIdx < returnIdx);
});

test("PL-14: security workflow exists, is valid, SHA-pinned, and blocks on HIGH/CRITICAL vulns", () => {
  const wf = fs.readFileSync(path.join(repoRoot, ".github", "workflows", "security.yml"), "utf8");
  assert.equal((wf.match(/^name:/gm) || []).length, 1);
  assert.equal((wf.match(/^jobs:/gm) || []).length, 1);
  assert.ok(wf.includes("fetch-depth: 0"));
  assert.ok(wf.includes('exit-code: "1"'));

  const usesLines = wf.match(/uses:\s+[^\s]+/g) || [];
  assert.ok(usesLines.length >= 5);
  for (const line of usesLines) {
    assert.match(line, /uses:\s+[^@]+@[0-9a-f]{40}$/, `Action must be pinned to 40-char SHA: ${line}`);
  }
});
