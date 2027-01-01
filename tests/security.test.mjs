import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");
const require = createRequire(import.meta.url);
const ts = require("typescript");

function loadTsModule(relPath, cache = new Map()) {
  const absPath = path.resolve(repoRoot, relPath);
  if (cache.has(absPath)) return cache.get(absPath).exports;
  const src = fs.readFileSync(absPath, "utf8");
  const { outputText } = ts.transpileModule(src, {
    fileName: absPath,
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      jsx: ts.JsxEmit.React,
      esModuleInterop: true,
    },
  });
  const mod = { exports: {} };
  cache.set(absPath, mod);
  const localRequire = (spec) => {
    if (spec.startsWith("@/")) {
      const base = path.resolve(repoRoot, spec.slice(2));
      for (const candidate of [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")]) {
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
          return loadTsModule(path.relative(repoRoot, candidate), cache);
        }
      }
    }
    if (spec.startsWith(".")) {
      const base = path.resolve(path.dirname(absPath), spec);
      for (const candidate of [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")]) {
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
          return loadTsModule(path.relative(repoRoot, candidate), cache);
        }
      }
    }
    return require(spec);
  };
  const fn = vm.runInThisContext(
    `(function(exports, require, module, __filename, __dirname) { ${outputText}\n})`,
    { filename: absPath }
  );
  fn(mod.exports, localRequire, mod, absPath, path.dirname(absPath));
  return mod.exports;
}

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
  assert.ok(envExample.includes("SOLANA_RPC_URL=https://api.devnet.solana.com"));
  assert.ok(envExample.includes("NEVER place API keys in NEXT_PUBLIC_SOLANA_RPC_URL"));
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
  const nextCfgBanned = /\b(wagmi|viem|siwe|gnosis|xdai|gnosisscan)\b|from\s+["']ethers["']/i;
  assert.equal(nextCfgBanned.test(nextCfgSrc), false, "next.config.mjs must not reference legacy EVM/Gnosis domains");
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
  // FE-07: loopback HTTP is rejected outside localhost page context
  assert.equal(loader.sanitizeHttpUrl("http://localhost:4010/v1/display/ads"), "");
  const prevLocation = globalThis.location;
  try {
    globalThis.location = { hostname: "localhost" };
    assert.equal(
      loader.sanitizeHttpUrl("http://localhost:4010/v1/display/ads"),
      "http://localhost:4010/v1/display/ads"
    );
  } finally {
    if (prevLocation === undefined) delete globalThis.location;
    else globalThis.location = prevLocation;
  }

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

  const prevNodeEnv = process.env.NODE_ENV;
  try {
    process.env.NODE_ENV = "production";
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
  } finally {
    if (prevNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = prevNodeEnv;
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

test("FE-01: cluster-aware Mainnet-Beta vs Devnet Program ID defaults and Mainnet Devnet-ID guard", () => {
  const cfg = loadTsModule("web3/config.ts");
  const splitter = loadTsModule("lib/onchain/panoramaSplitter.ts");

  assert.equal(
    cfg.resolvePanoramaMarketProgramId("mainnet-beta", ""),
    "ANaRsxFPsw6CSfsHw9iAb9qa85fCswDwy2gntK5qEpzA"
  );
  assert.equal(
    cfg.resolvePanoramaMarketProgramId("devnet", ""),
    "6NSU4y7nZggS6xSj9k6ChFgyU2DyTBZpVCq74wjg2hKY"
  );
  assert.equal(
    cfg.resolvePanoramaMarketProgramId("testnet", ""),
    "6NSU4y7nZggS6xSj9k6ChFgyU2DyTBZpVCq74wjg2hKY"
  );

  assert.equal(
    splitter.getPanoramaSplitterProgramId("mainnet-beta", "").toBase58(),
    "BraVN2Vj4poPhZubdhdfdh9WykVZKuwXz4pHFboAjkXZ"
  );
  assert.equal(
    splitter.getPanoramaSplitterProgramId("devnet", "").toBase58(),
    "E9q52F6RRPGMb4yatWW1AzyNEiMuB9FhMpDcWvwrQuJf"
  );
  assert.equal(
    splitter.getPanoramaSplitterProgramId("testnet", "").toBase58(),
    "E9q52F6RRPGMb4yatWW1AzyNEiMuB9FhMpDcWvwrQuJf"
  );

  // Mainnet-Beta must reject known Devnet program IDs
  assert.throws(
    () => cfg.resolvePanoramaMarketProgramId("mainnet-beta", "6NSU4y7nZggS6xSj9k6ChFgyU2DyTBZpVCq74wjg2hKY"),
    /Devnet program ID/i
  );
  assert.throws(
    () => cfg.resolvePanoramaMarketProgramId("mainnet-beta", "E9q52F6RRPGMb4yatWW1AzyNEiMuB9FhMpDcWvwrQuJf"),
    /Devnet program ID/i
  );
  assert.throws(
    () => splitter.getPanoramaSplitterProgramId("mainnet-beta", "E9q52F6RRPGMb4yatWW1AzyNEiMuB9FhMpDcWvwrQuJf"),
    /Devnet program ID/i
  );
  assert.throws(
    () => splitter.getPanoramaSplitterProgramId("mainnet-beta", "6NSU4y7nZggS6xSj9k6ChFgyU2DyTBZpVCq74wjg2hKY"),
    /Devnet program ID/i
  );
});

test("FE-02 & FE-04: SolanaProvider confirmation err + cluster guard, strict prod genesis hash, and market_config/owner/discriminator checks", async () => {
  const solanaProviderSrc = fs.readFileSync(path.join(repoRoot, "providers", "SolanaProvider.tsx"), "utf8");
  assert.ok(solanaProviderSrc.includes("assertSolanaCluster(connection, solanaCluster)"));
  assert.ok(solanaProviderSrc.includes("confirmation?.value?.err"));
  assert.ok(solanaProviderSrc.includes("Transaction failed on-chain:"));

  const market = loadTsModule("lib/onchain/panoramaMarket.ts");
  const { PublicKey, SystemProgram } = require("@solana/web3.js");

  // FE-02: assertSolanaCluster rejects unrecognized genesis hash in production even on devnet/testnet
  const prevNodeEnv = process.env.NODE_ENV;
  try {
    process.env.NODE_ENV = "production";
    await assert.rejects(
      () => market.assertSolanaCluster({ getGenesisHash: async () => "UnknownGenesisHash111111111111111111111111" }, "devnet"),
      /genesis hash does not match/i
    );
    await assert.doesNotReject(() =>
      market.assertSolanaCluster({ getGenesisHash: async () => "EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG" }, "devnet")
    );
  } finally {
    if (prevNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = prevNodeEnv;
  }

  // FE-04: fetchMarketConfig asserts owner and Anchor account:MarketConfig discriminator
  const programId = market.getPanoramaMarketProgramId();
  const fakeData = new Uint8Array(156);
  await assert.rejects(
    () =>
      market.fetchMarketConfig({
        getAccountInfo: async () => ({ owner: SystemProgram.programId, data: fakeData }),
      }),
    /not owned by the configured panorama-market program/i
  );
  await assert.rejects(
    () =>
      market.fetchMarketConfig({
        getAccountInfo: async () => ({ owner: programId, data: fakeData }),
      }),
    /Invalid MarketConfig Anchor account discriminator/i
  );

  // FE-04: fetchAllOffers includes offset-8 marketConfig memcmp filter and rejects non-SOL paymentMint
  const marketConfigPda = await market.getDefaultMarketConfigPda();
  let capturedFilters = null;
  const offerDisc = await market.anchorDiscriminator("account", "Offer");
  const buildOfferBuf = (paymentMint) => {
    const buf = new Uint8Array(250);
    buf.set(offerDisc, 0);
    buf.set(marketConfigPda.toBytes(), 8);
    buf.set(paymentMint.toBytes(), 144);
    buf[232] = 1; // active
    return buf;
  };
  const fakeOffersConn = {
    getProgramAccounts: async (_pid, opts) => {
      capturedFilters = opts.filters;
      return [
        { pubkey: PublicKey.unique(), account: { data: buildOfferBuf(PublicKey.default) } },
        { pubkey: PublicKey.unique(), account: { data: buildOfferBuf(PublicKey.unique()) } },
      ];
    },
  };
  const offers = await market.fetchAllOffers(fakeOffersConn);
  assert.ok(
    capturedFilters.some((f) => f.memcmp?.offset === 8 && f.memcmp?.bytes === marketConfigPda.toBase58()),
    "fetchAllOffers must filter by market_config at offset 8"
  );
  assert.equal(offers.length, 1, "fetchAllOffers must filter out non-SOL paymentMint offers");
  assert.equal(offers[0].paymentMint, PublicKey.default.toBase58());

  const marketSrc = fs.readFileSync(path.join(repoRoot, "lib", "onchain", "panoramaMarket.ts"), "utf8");
  const offset8Matches = marketSrc.match(/offset:\s*8,\s*bytes:\s*marketConfigPda\.toBase58\(\)/g) || [];
  assert.equal(offset8Matches.length, 3, "fetchDeploymentsForOwner, fetchAllOffers, fetchAccessGrantsForGrantee must all filter offset 8");
});

test("FE-03: U64_MAX upper bound enforced in writeU64LE, parseLamportsFromSol, isValidPositiveSolAmount, isValidNonNegativeInt", async () => {
  const sec = await import(pathToFileURL(path.join(repoRoot, "lib", "security.ts")).href);
  const market = loadTsModule("lib/onchain/panoramaMarket.ts");
  const U64_MAX = BigInt("18446744073709551615");

  assert.equal(sec.U64_MAX, U64_MAX);
  assert.equal(sec.parseLamportsFromSol("18446744073.709551615"), U64_MAX);
  assert.equal(sec.isValidPositiveSolAmount("18446744073.709551615"), true);
  assert.throws(() => sec.parseLamportsFromSol("18446744073.709551616"), /u64/i);
  assert.equal(sec.isValidPositiveSolAmount("18446744073.709551616"), false);
  assert.equal(sec.isValidPositiveSolAmount("18446744073.709551617"), false);

  assert.equal(sec.isValidNonNegativeInt("18446744073709551615"), true);
  assert.equal(sec.isValidNonNegativeInt("18446744073709551616"), false);
  assert.equal(sec.isValidNonNegativeInt("99999999999999999999999"), false);

  const buf = new Uint8Array(8);
  assert.doesNotThrow(() => market.writeU64LE(buf, 0, U64_MAX));
  assert.throws(() => market.writeU64LE(buf, 0, U64_MAX + BigInt(1)), /u64/i);
  assert.throws(() => market.writeU64LE(buf, 0, BigInt(-1)), /u64/i);
});

test("FE-05: sanitizeNavHref and sanitizeMediaUrl reject backslash and control-char open redirects", async () => {
  const sec = await import(pathToFileURL(path.join(repoRoot, "lib", "security.ts")).href);

  for (const payload of [
    "/\\evil.example",
    "/\\evil.example/path",
    "/\t/evil.example",
    "/\n/evil.example",
    "/\r/evil.example",
    "/safe\\path",
    "/\x00/evil.example",
    "/\x7f/evil.example",
    "//evil.example",
  ]) {
    assert.equal(sec.sanitizeNavHref(payload), null, `sanitizeNavHref must reject ${JSON.stringify(payload)}`);
    assert.equal(sec.sanitizeMediaUrl(payload), null, `sanitizeMediaUrl must reject ${JSON.stringify(payload)}`);
  }

  assert.equal(sec.sanitizeNavHref("/marketplace?placement=demo#top"), "/marketplace?placement=demo#top");
  assert.equal(sec.sanitizeMediaUrl("/demo/adexample.png?v=1"), "/demo/adexample.png?v=1");
});

test("FE-06: static stars embed serves script-src 'none' CSP and integration guide iframe has sandbox attribute", async () => {
  const mod = await import(pathToFileURL(path.join(repoRoot, "next.config.mjs")).href);
  const headerRules = await mod.default.headers();
  const embedIdx = headerRules.findIndex((r) => r.source === "/embed/:path*");
  const staticIdx = headerRules.findIndex((r) => r.source === "/embed/commentprotocol-stars-panorama.html");
  assert.ok(embedIdx >= 0 && staticIdx > embedIdx, "static embed CSP rule must appear after /embed/:path*");

  const cspHeader = headerRules[staticIdx].headers.find((h) => h.key === "Content-Security-Policy");
  assert.ok(cspHeader, "static embed rule must set Content-Security-Policy");
  assert.ok(cspHeader.value.includes("script-src 'none'"), "static embed CSP must set script-src 'none'");
  assert.equal(/script-src[^;]*'unsafe-inline'/.test(cspHeader.value), false);

  const integrationPage = fs.readFileSync(
    path.join(repoRoot, "app", "(marketing)", "integrations", "comment-protocol", "page.js"),
    "utf8"
  );
  assert.ok(
    integrationPage.includes('sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"'),
    "comment-protocol integration guide iframe snippet must include sandbox attribute"
  );
});

test("FE-07: embed loader gates loopback HTTP on local context, pins creative asset origins, and sets no-referrer on ad images", () => {
  const loaderPath = path.join(repoRoot, "public", "embed", "panorama-display-loader.js");
  const loader = require(loaderPath);

  const prevLocation = globalThis.location;
  try {
    // Production publisher origin must reject loopback HTTP
    globalThis.location = { hostname: "publisher.example" };
    assert.equal(loader.isSafeHttpUrl("http://localhost:4010/ad.png"), false);
    assert.equal(loader.isSafeHttpUrl("http://127.0.0.1:8080/internal"), false);
    assert.equal(loader.isSafeHttpUrl("http://[::1]:3000/secret"), false);
    assert.equal(loader.isSafeHttpUrl("https://panoramaprotocol.com/ad.png"), true);

    // Localhost page context allows loopback HTTP
    globalThis.location = { hostname: "localhost" };
    assert.equal(loader.isSafeHttpUrl("http://localhost:4010/v1/display/ads"), true);

    // Pin absolute assetUrl origins to assetOrigin or apiOrigin
    globalThis.location = { hostname: "publisher.example" };
    assert.equal(
      loader.resolveAssetUrl("https://evil.example/tracker.png", "https://panoramaprotocol.com", "https://api.panorama.example"),
      ""
    );
    assert.equal(
      loader.resolveAssetUrl("https://panoramaprotocol.com/creatives/1.png", "https://panoramaprotocol.com", "https://api.panorama.example"),
      "https://panoramaprotocol.com/creatives/1.png"
    );
    assert.equal(
      loader.resolveAssetUrl("https://api.panorama.example/creatives/2.png", "https://panoramaprotocol.com", "https://api.panorama.example"),
      "https://api.panorama.example/creatives/2.png"
    );
    assert.equal(
      loader.resolveAssetUrl("/\\evil.example/a.png", "https://panoramaprotocol.com"),
      ""
    );
  } finally {
    if (prevLocation === undefined) delete globalThis.location;
    else globalThis.location = prevLocation;
  }

  const loaderSrc = fs.readFileSync(loaderPath, "utf8");
  assert.ok(loaderSrc.includes('img.setAttribute("referrerpolicy", "no-referrer")'));

  const displayAdSrc = fs.readFileSync(
    path.join(repoRoot, "components", "ad-network", "PanoramaDisplayAd.tsx"),
    "utf8"
  );
  assert.equal((displayAdSrc.match(/referrerPolicy="no-referrer"/g) || []).length, 2);

  const dynamicAdSrc = fs.readFileSync(
    path.join(repoRoot, "components", "ad-network", "PanoramaDynamicAd.tsx"),
    "utf8"
  );
  assert.ok(dynamicAdSrc.includes('referrerPolicy="no-referrer"'));
});

test("FE-08: EpochClaimReceipt PDA pre-funding griefing rejected by owner, length >= 89, and Anchor discriminator checks", () => {
  const splitter = loadTsModule("lib/onchain/panoramaSplitter.ts");
  const { SystemProgram } = require("@solana/web3.js");
  const programId = splitter.getPanoramaSplitterProgramId("devnet", "");

  const expectedDisc = crypto
    .createHash("sha256")
    .update("account:EpochClaimReceipt")
    .digest()
    .subarray(0, 8);
  assert.deepEqual(Array.from(splitter.EPOCH_CLAIM_RECEIPT_ACCOUNT_DISCRIMINATOR), Array.from(expectedDisc));

  // 0-byte SystemProgram pre-funded account (griefing attack) must NOT count as claimed
  assert.equal(
    splitter.isValidEpochClaimReceiptAccount({ owner: SystemProgram.programId, data: new Uint8Array(0) }, programId),
    false
  );
  // Program-owned but too short (< 89 bytes) must NOT count
  const shortData = new Uint8Array(88);
  shortData.set(expectedDisc, 0);
  assert.equal(
    splitter.isValidEpochClaimReceiptAccount({ owner: programId, data: shortData }, programId),
    false
  );
  // Program-owned >= 89 bytes but wrong discriminator must NOT count
  const wrongDiscData = new Uint8Array(89);
  assert.equal(
    splitter.isValidEpochClaimReceiptAccount({ owner: programId, data: wrongDiscData }, programId),
    false
  );
  // Valid 89-byte program-owned EpochClaimReceipt MUST count as claimed
  const validData = new Uint8Array(89);
  validData.set(expectedDisc, 0);
  assert.equal(
    splitter.isValidEpochClaimReceiptAccount({ owner: programId, data: validData }, programId),
    true
  );

  const portalSrc = fs.readFileSync(
    path.join(repoRoot, "components", "marketplace", "SplitterWalletPortal.tsx"),
    "utf8"
  );
  assert.ok(portalSrc.includes("isValidEpochClaimReceiptAccount(receiptInfo, programId)"));
  assert.equal(portalSrc.includes("alreadyClaimedOnChain: Boolean(receiptInfo)"), false);
});

test("FE-09: package.json overrides pins nested axios to direct dependency (^1.16.1)", () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(repoRoot, "package.json"), "utf8"));
  assert.equal(pkg.overrides?.axios, "$axios");
});

test("P0-3 & P0-6: public repo hygiene (LICENSE present, SITE_TEXT_EXPORT.txt removed) and L2 domains in embed CSP frame-ancestors", async () => {
  assert.equal(fs.existsSync(path.join(repoRoot, "SITE_TEXT_EXPORT.txt")), false, "stale SITE_TEXT_EXPORT.txt must be deleted");
  assert.equal(fs.existsSync(path.join(repoRoot, "LICENSE")), true, "root LICENSE file must exist");

  const mod = await import(pathToFileURL(path.join(repoRoot, "next.config.mjs")).href);
  const rules = await mod.default.headers();
  const embedRule = rules.find((r) => r.source === "/embed/:path*");
  const staticRule = rules.find((r) => r.source === "/embed/commentprotocol-stars-panorama.html");
  assert.ok(embedRule && staticRule);

  const requiredOrigins = [
    "https://commentprotocol.com",
    "https://topnews.network",
    "https://panoramaprotocol.com",
    "https://streamytv.xyz",
    "https://www.streamytv.xyz",
    "https://streamy.rocks",
    "https://streamy-rocks-react.vercel.app",
    "https://ratemy.video",
    "https://www.ratemy.video",
    "https://ratemyvideo.xyz",
  ];
  for (const rule of [embedRule, staticRule]) {
    const csp = rule.headers.find((h) => h.key === "Content-Security-Policy")?.value || "";
    const fa = csp.split(";").find((d) => d.trim().startsWith("frame-ancestors")) || "";
    for (const origin of requiredOrigins) {
      assert.ok(fa.includes(origin), `${rule.source} frame-ancestors must allow ${origin}`);
    }
  }
});

test("Audit remediation: ClickBountiesPanel URL sanitization, auth gating, and solo-only split guards", () => {
  const src = fs.readFileSync(
    path.join(repoRoot, "components", "saas", "ClickBountiesPanel.tsx"),
    "utf8"
  );
  assert.ok(src.includes("sanitizeExternalUrl(b.targetUrl)"), "ClickBountiesPanel must sanitize b.targetUrl");
  assert.equal(src.includes("href={b.targetUrl}"), false, "ClickBountiesPanel must not render unsanitized href={b.targetUrl}");
  assert.ok(src.includes("href={safeTargetUrl}"), "ClickBountiesPanel must render sanitized href={safeTargetUrl}");
  assert.ok(src.includes("ctx.openLogin()"), "ClickBountiesPanel must invoke ctx.openLogin() when signed out");
  assert.ok(src.includes("Claim Solo Link"), "ClickBountiesPanel must show Claim Solo Link when allowTeamSplits is false");
  assert.ok(src.includes('step="0.01"'), "ClickBountiesPanel USDC input must support fractional cents (step=0.01)");
});

test("Audit remediation: PanoramaAgentSponsor response parsing and event/citation contract", () => {
  const mod = loadTsModule("components/v2/PanoramaAgentSponsor.tsx");
  assert.equal(typeof mod.parseAgentSponsorDecision, "function");

  // Standard market-api envelope: { data: { creativeId, campaignId, decisionId, decisionToken, headline, description, clickUrl } }
  const fromData = mod.parseAgentSponsorDecision({
    data: {
      creativeId: "cr_live_1",
      campaignId: "cmp_live_1",
      decisionId: "dec_live_1",
      decisionToken: "tok_live_1",
      headline: "Live Sponsor Headline",
      description: "Live sponsor description text",
      clickUrl: "https://example.com/live",
    },
  });
  assert.equal(fromData.creativeId, "cr_live_1");
  assert.equal(fromData.campaignId, "cmp_live_1");
  assert.equal(fromData.decisionId, "dec_live_1");
  assert.equal(fromData.decisionToken, "tok_live_1");
  assert.equal(fromData.headline, "Live Sponsor Headline");
  assert.equal(fromData.description, "Live sponsor description text");

  // Legacy { ad: { title, summary } } envelope
  const fromAd = mod.parseAgentSponsorDecision({
    ad: {
      adId: "ad_legacy_1",
      title: "Legacy Title",
      summary: "Legacy summary",
    },
  });
  assert.equal(fromAd.creativeId, "ad_legacy_1");
  assert.equal(fromAd.headline, "Legacy Title");
  assert.equal(fromAd.description, "Legacy summary");

  // Null/empty fallback
  const fallback = mod.parseAgentSponsorDecision(null);
  assert.equal(fallback.creativeId, "pan_demo_agent_slot");
  assert.ok(fallback.headline && fallback.description);

  const src = fs.readFileSync(
    path.join(repoRoot, "components", "v2", "PanoramaAgentSponsor.tsx"),
    "utf8"
  );
  assert.ok(src.includes("/v1/agent-ads/events"), "PanoramaAgentSponsor must report /v1/agent-ads/events");
  assert.ok(src.includes("/v1/agent-ads/citation-proof"), "PanoramaAgentSponsor must report /v1/agent-ads/citation-proof");
  assert.ok(src.includes("decisionToken"), "PanoramaAgentSponsor must forward decisionToken");
});

test("Audit remediation: next.config.mjs CORP cross-origin header on /embed/:path*, Privy CSP, www origins, and loader/snippet hardening", async () => {
  const mod = await import(pathToFileURL(path.join(repoRoot, "next.config.mjs")).href);
  const rules = await mod.default.headers();
  const embedRule = rules.find((r) => r.source === "/embed/:path*");
  const appRule = rules.find((r) => r.source.startsWith("/((?!embed/"));
  assert.ok(embedRule && appRule);

  const corp = embedRule.headers.find((h) => h.key === "Cross-Origin-Resource-Policy");
  assert.equal(corp?.value, "cross-origin", "/embed/:path* must send Cross-Origin-Resource-Policy: cross-origin");

  const embedCsp = embedRule.headers.find((h) => h.key === "Content-Security-Policy")?.value || "";
  for (const origin of [
    "https://www.panoramaprotocol.com",
    "https://www.topnews.network",
    "https://www.streamy.rocks",
    "https://www.commentprotocol.com",
  ]) {
    assert.ok(embedCsp.includes(origin), `embed frame-ancestors must include ${origin}`);
  }

  const appCsp = appRule.headers.find((h) => h.key === "Content-Security-Policy")?.value || "";
  assert.ok(appCsp.includes("https://*.privy.io"), "frame-src/connect-src must include https://*.privy.io");
  assert.ok(appCsp.includes("https://*.rpc.privy.systems"), "connect-src must include https://*.rpc.privy.systems");
  assert.equal(appCsp.includes("panorama-market-api.vercel.app"), false, "legacy vercel API URL must be removed");
  assert.equal(appCsp.includes("api.market.commentprotocol.com"), false, "legacy commentprotocol API URL must be removed");

  // Embed snippet escaping for loaderUrl and commentLabel
  const embedSnippet = loadTsModule("lib/embedSnippet.ts");
  const built = embedSnippet.buildEmbedSnippet({
    publisherId: "pub_test",
    placementId: "slot_1",
    apiUrl: "https://panorama-market-api-production.up.railway.app",
    loaderUrl: 'https://panoramaprotocol.com/embed/loader.js" onload="alert(1)',
    commentLabel: "Hello --> <script>alert(1)</script>",
  });
  assert.equal(built.includes('onload="alert(1)"'), false, "loaderUrl quotes must be escaped");
  assert.equal(built.includes("Hello -->"), false, "commentLabel --> must be escaped");

  // Embed loader FTDP hardening
  const loaderSrc = fs.readFileSync(path.join(repoRoot, "public", "embed", "panorama-display-loader.js"), "utf8");
  assert.ok(loaderSrc.includes('referrerPolicy: "no-referrer"'), "FTDP signal fetch must set referrerPolicy: no-referrer");
  assert.ok(loaderSrc.includes("resp && resp.ok"), "FTDP signal must require resp.ok on /ingest/impression");

  // Unused default SVG assets removed
  assert.equal(fs.existsSync(path.join(repoRoot, "public", "next.svg")), false);
  assert.equal(fs.existsSync(path.join(repoRoot, "public", "vercel.svg")), false);
});

test("v2 audit: sanitizeArweaveUrl, sanitizeSolscanTxUrl, sanitizeSolanaCluster, and isSafeReceiptId", async () => {
  const sec = await import(pathToFileURL(path.join(repoRoot, "lib", "security.ts")).href);
  const validTxId = "A".repeat(43);
  const validSig = "1".repeat(64); // 64 zero bytes in Base58

  // Arweave URL sanitizer
  assert.equal(sec.sanitizeArweaveUrl(`https://arweave.net/${validTxId}`), `https://arweave.net/${validTxId}`);
  assert.equal(
    sec.sanitizeArweaveUrl(`https://arweave.net/${validTxId}/receipt.json`),
    `https://arweave.net/${validTxId}/receipt.json`
  );
  assert.equal(sec.sanitizeArweaveUrl("https://arweave.net/too-short"), null);
  assert.equal(sec.sanitizeArweaveUrl(`https://arweave.net/${validTxId}/../escape`), null);
  assert.equal(sec.sanitizeArweaveUrl(`https://arweave.net/${validTxId}?foo=bar`), null);
  assert.equal(sec.sanitizeArweaveUrl(`https://arweave.net/${validTxId}#frag`), null);
  assert.equal(sec.sanitizeArweaveUrl(`https://evil.example/${validTxId}`), null);
  assert.equal(sec.sanitizeArweaveUrl("javascript:alert(1)"), null);

  // Solscan TX URL sanitizer (64-byte Base58 sig + allowlisted cluster)
  assert.equal(sec.sanitizeSolscanTxUrl(`https://solscan.io/tx/${validSig}`), `https://solscan.io/tx/${validSig}`);
  assert.equal(
    sec.sanitizeSolscanTxUrl(`https://solscan.io/tx/${validSig}?cluster=devnet`),
    `https://solscan.io/tx/${validSig}?cluster=devnet`
  );
  assert.equal(
    sec.sanitizeSolscanTxUrl(`https://solscan.io/tx/${validSig}?cluster=testnet`),
    `https://solscan.io/tx/${validSig}?cluster=testnet`
  );
  assert.equal(
    sec.sanitizeSolscanTxUrl(`https://solscan.io/tx/${validSig}?cluster=mainnet-beta`),
    `https://solscan.io/tx/${validSig}?cluster=mainnet-beta`
  );
  assert.equal(sec.sanitizeSolscanTxUrl(`https://solscan.io/tx/${validSig}?cluster=custom`), null);
  assert.equal(sec.sanitizeSolscanTxUrl(`https://solscan.io/tx/${validSig}?cluster=devnet&x=1`), null);
  assert.equal(sec.sanitizeSolscanTxUrl(`https://solscan.io/tx/${"2".repeat(64)}`), null);
  assert.equal(sec.sanitizeSolscanTxUrl(`https://solscan.io/tx/${"z".repeat(88)}`), null);
  assert.equal(sec.sanitizeSolscanTxUrl(`https://solscan.io/tx/${"0OIl".repeat(16)}`), null);
  assert.equal(sec.sanitizeSolscanTxUrl(`https://evil.example/tx/${validSig}`), null);

  // Cluster allowlist
  assert.equal(sec.sanitizeSolanaCluster("mainnet-beta"), "mainnet-beta");
  assert.equal(sec.sanitizeSolanaCluster("devnet"), "devnet");
  assert.equal(sec.sanitizeSolanaCluster("testnet"), "testnet");
  assert.equal(sec.sanitizeSolanaCluster("custom --rpc evil"), null);

  // Receipt ID validation
  assert.equal(sec.isSafeReceiptId("rcpt_2026-12-22_abc123"), true);
  assert.equal(sec.isSafeReceiptId("a".repeat(96)), true);
  assert.equal(sec.isSafeReceiptId("a".repeat(97)), false);
  assert.equal(sec.isSafeReceiptId("../etc/passwd"), false);
  assert.equal(sec.isSafeReceiptId("rcpt;rm -rf /"), false);
  assert.equal(sec.isSafeReceiptId("rcpt with space"), false);
  assert.equal(sec.isSafeReceiptId(""), false);
});

test("v2 audit: buildOwnerQuery omits email and saasFetchJson forwards x-privy-id-token without overriding custom agent keys", async () => {
  const saasApi = loadTsModule("lib/saasApi.ts");

  assert.equal(
    saasApi.buildOwnerQuery("owner_123", "6NSU4y7nZggS6xSj9k6ChFgyU2DyTBZpVCq74wjg2hKY", "user@example.com"),
    "?ownerKey=owner_123&wallet=6NSU4y7nZggS6xSj9k6ChFgyU2DyTBZpVCq74wjg2hKY"
  );
  assert.equal(
    saasApi.buildOwnerQuery("owner_123", undefined, "user@example.com").includes("email="),
    false
  );

  // Verify CreatorDashboard does not append email to query params
  const creatorSrc = fs.readFileSync(
    path.join(repoRoot, "components", "saas", "CreatorDashboard.tsx"),
    "utf8"
  );
  assert.equal(creatorSrc.includes('creatorSubParams.set("email"'), false);

  // Verify saasFetchJson attaches both Authorization and x-privy-id-token when providers are set
  const captured = [];
  const prevFetch = globalThis.fetch;
  try {
    globalThis.fetch = async (url, init) => {
      captured.push({ url, headers: new Headers(init?.headers) });
      return {
        ok: true,
        status: 200,
        json: async () => ({ ok: true }),
      };
    };
    saasApi.setSaasAuthTokenProvider(async () => "access_tok_123");
    saasApi.setSaasIdentityTokenProvider(async () => "id_tok_456");

    await saasApi.saasFetchJson("https://panorama-market-api-production.up.railway.app/v1/publishers/spaces");
    assert.equal(captured[0].headers.get("Authorization"), "Bearer access_tok_123");
    assert.equal(captured[0].headers.get("x-privy-id-token"), "id_tok_456");

    // Must not attach Privy identity token onto explicit scoped agent key auth
    await saasApi.saasFetchJson("https://panorama-market-api-production.up.railway.app/v1/agents/tools/telemetry", {
      headers: { Authorization: "Bearer pan_agt_secret" },
    });
    assert.equal(captured[1].headers.get("Authorization"), "Bearer pan_agt_secret");
    assert.equal(captured[1].headers.get("x-privy-id-token"), null);
  } finally {
    saasApi.setSaasAuthTokenProvider(null);
    saasApi.setSaasIdentityTokenProvider(null);
    globalThis.fetch = prevFetch;
  }

  // PrivyProvider registers auth bridge synchronously before children mount
  const privySrc = fs.readFileSync(path.join(repoRoot, "providers", "PrivyProvider.tsx"), "utf8");
  assert.ok(privySrc.includes("PrivyAuthBridge"));
  assert.ok(privySrc.includes("setSaasAuthTokenProvider(authProvider)"));
  assert.ok(privySrc.includes("setSaasIdentityTokenProvider(identityProvider)"));
  const workspaceSrc = fs.readFileSync(
    path.join(repoRoot, "components", "saas", "WorkspaceShell.tsx"),
    "utf8"
  );
  assert.equal(workspaceSrc.includes("setSaasAuthTokenProvider(() => getAccessToken())"), false);
});

test("v2 audit: opt-in FTDP defaults in embedSnippet & loader, CSP M22 headers, and agent.json commentProtocol", async () => {
  const embedSnippet = loadTsModule("lib/embedSnippet.ts");
  const defaultBuilt = embedSnippet.buildEmbedSnippet({
    publisherId: "pub_test",
    placementId: "slot_1",
    apiUrl: "https://panorama-market-api-production.up.railway.app",
  });
  assert.ok(defaultBuilt.includes("ftdpEnabled: false"), "buildEmbedSnippet must default ftdpEnabled to false");

  const optInBuilt = embedSnippet.buildEmbedSnippet({
    publisherId: "pub_test",
    placementId: "slot_1",
    apiUrl: "https://panorama-market-api-production.up.railway.app",
    ftdpEnabled: true,
  });
  assert.ok(optInBuilt.includes("ftdpEnabled: true"), "buildEmbedSnippet must emit ftdpEnabled: true when explicitly opted in");

  const loaderPath = path.join(repoRoot, "public", "embed", "panorama-display-loader.js");
  const loader = require(loaderPath);
  assert.equal(
    loader.isFtdpSignalAllowed({ impressionOk: true, consent: true, cfgFtdpEnabled: undefined, cfgConsentGranted: true }),
    false
  );
  assert.equal(
    loader.isFtdpSignalAllowed({ impressionOk: true, consent: true, cfgFtdpEnabled: true, cfgConsentGranted: undefined, windowFtdpConsent: undefined }),
    false
  );
  assert.equal(
    loader.isFtdpSignalAllowed({ impressionOk: true, consent: true, cfgFtdpEnabled: true, cfgConsentGranted: true }),
    true
  );
  assert.equal(
    loader.isFtdpSignalAllowed({ impressionOk: true, consent: true, cfgFtdpEnabled: true, windowFtdpConsent: true }),
    true
  );
  assert.equal(
    loader.isFtdpSignalAllowed({ impressionOk: true, consent: true, cfgFtdpEnabled: true, cfgConsentGranted: true, windowFtdpConsent: false }),
    false
  );
  assert.equal(
    loader.isFtdpSignalAllowed({ impressionOk: true, consent: true, cfgFtdpEnabled: true, cfgConsentGranted: true, placementFtdpEnabled: false }),
    false
  );

  const loaderSrc = fs.readFileSync(loaderPath, "utf8");
  assert.ok(loaderSrc.includes('credentials: "omit"'));
  assert.ok(loaderSrc.includes('document.visibilityState === "visible"'));
  assert.ok(loaderSrc.includes("clickToken = \"\""));
  assert.equal(loaderSrc.includes("campaignId = nd.campaignId || campaignId"), false);

  // M22 headers
  const mod = await import(pathToFileURL(path.join(repoRoot, "next.config.mjs")).href);
  const rules = await mod.default.headers();
  const appRule = rules.find((r) => r.source.startsWith("/((?!embed/"));
  const appCsp = appRule.headers.find((h) => h.key === "Content-Security-Policy")?.value || "";
  assert.ok(appCsp.includes("wss://api.testnet.solana.com"));
  assert.ok(appCsp.includes("worker-src 'self' blob:"));
  const coop = appRule.headers.find((h) => h.key === "Cross-Origin-Opener-Policy");
  assert.equal(coop?.value, "same-origin-allow-popups");

  // agent.json commentProtocol
  const agentCard = JSON.parse(fs.readFileSync(path.join(repoRoot, "public", ".well-known", "agent.json"), "utf8"));
  assert.equal(agentCard.solana.programs.commentProtocol, "3ft8KQ6hA98SdfH3j8RDVpfpFCHpzoZn4zsVRUzVaPdY");

  // PanoramaAgentSponsor avoids Math.random and checks status === "verified"
  const sponsorSrc = fs.readFileSync(
    path.join(repoRoot, "components", "v2", "PanoramaAgentSponsor.tsx"),
    "utf8"
  );
  assert.equal(sponsorSrc.includes("Math.random"), false);
  assert.ok(sponsorSrc.includes("crypto.getRandomValues"));
  assert.ok(sponsorSrc.includes('receipt?.status === "verified"'));

  // PublisherDashboard defaults ftdpEnabled to false
  const pubSrc = fs.readFileSync(
    path.join(repoRoot, "components", "saas", "PublisherDashboard.tsx"),
    "utf8"
  );
  assert.equal(pubSrc.includes("p.ftdpEnabled ?? true"), false);
  assert.ok(pubSrc.includes("const createdFtdpEnabled = created.ftdpEnabled === true;"));
  assert.ok(pubSrc.includes("ftdpEnabled: editingSlot.ftdpEnabled"));
});

test("Wave C audit: CSV formula injection, prod http rejection, Privy WSS CSP, Header nonce split, and loader FTDP badge", async () => {
  const csv = loadTsModule("lib/csvExport.ts");
  assert.equal(csv.escapeCell("=CMD|' /C calc'!A0"), "'=CMD|' /C calc'!A0");
  assert.equal(csv.escapeCell("|calc"), "'|calc");
  assert.equal(csv.escapeCell("\t=SUM(A1)"), "'\t=SUM(A1)");
  assert.equal(csv.escapeCell("\r=1+1"), "\"'\r=1+1\"");
  assert.equal(csv.escapeCell("\n=1+1"), "\"'\n=1+1\"");
  assert.equal(csv.escapeCell("  |evil"), "'  |evil");
  assert.equal(csv.escapeCell("safe text"), "safe text");

  const sec = loadTsModule("lib/security.ts");
  assert.equal(sec.MAX_CREATOR_VIDEO_BYTES, 3 * 1024 * 1024);
  const prevEnv = process.env.NODE_ENV;
  try {
    process.env.NODE_ENV = "production";
    assert.equal(sec.sanitizeUrl("http://insecure.example/a.png"), null);
    assert.equal(sec.sanitizeUrl("https://secure.example/a.png"), "https://secure.example/a.png");
    assert.equal(sec.resolveSafePreviewUrl("http://insecure.example/a.png", "https://api.example"), "");
  } finally {
    if (prevEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = prevEnv;
  }

  // CSP includes wss://*.rpc.privy.systems and only @solana-program/memo is aliased to false among Solana pkgs
  const mod = await import(pathToFileURL(path.join(repoRoot, "next.config.mjs")).href);
  const rules = await mod.default.headers();
  const appRule = rules.find((r) => r.source.startsWith("/((?!embed/"));
  const appCsp = appRule.headers.find((h) => h.key === "Content-Security-Policy")?.value || "";
  assert.ok(appCsp.includes("wss://*.rpc.privy.systems"));
  const wpCfg = mod.default.webpack({ resolve: { alias: {} } });
  assert.equal(wpCfg.resolve.alias["@solana-program/memo"], false);
  assert.equal(wpCfg.resolve.alias["@solana/kit"], undefined);
  assert.equal(wpCfg.resolve.alias["@solana-program/system"], undefined);
  assert.equal(wpCfg.resolve.alias["@solana-program/token"], undefined);

  // Header includes /marketplace/publisher-analytics and separates nonce effect from pathname guard
  const headerSrc = fs.readFileSync(path.join(repoRoot, "components", "Header", "index.tsx"), "utf8");
  assert.ok(headerSrc.includes('"/marketplace/publisher-analytics"'));
  assert.ok(headerSrc.includes("onUnauthorizedSession"));
  assert.ok(headerSrc.includes("}, [address, dispatch]);"));
  assert.ok(headerSrc.includes("}, [address, pathname, router]);"));

  // PrivyProvider uses layout effect instead of render-body mutation
  const privySrc = fs.readFileSync(path.join(repoRoot, "providers", "PrivyProvider.tsx"), "utf8");
  assert.ok(privySrc.includes("useIsomorphicLayoutEffect"));

  // Loader gates + FTDP footer text on ftdpActive
  const loaderSrc = fs.readFileSync(path.join(repoRoot, "public", "embed", "panorama-display-loader.js"), "utf8");
  assert.ok(loaderSrc.includes('consent && ftdpActive ? "PoI + FTDP" : "PoI-ready"'));
  assert.ok(loaderSrc.includes("var ftdpActive = effectiveCfgFtdpEnabled === true && isFtdpSignalAllowed("));
});

test("HUMAN_TRAFFIC_V1: zero fingerprinting APIs, fail-closed humanSignals, sanitized audit card, and /human-traffic route", () => {
  const loaderPath = path.join(repoRoot, "public", "embed", "panorama-display-loader.js");
  const loaderSrc = fs.readFileSync(loaderPath, "utf8");
  for (const bannedApi of ["toDataURL", "AudioContext", "WebGL", "mousemove", "keydown", "getImageData"]) {
    assert.equal(loaderSrc.includes(bannedApi), false, `Loader must not contain ${bannedApi}`);
  }

  const loader = require(loaderPath);
  const valid = loader.buildSafeHumanSignals({
    activeReadBucket: "15-44s",
    scrollDepthBucket: "50-74%",
    cadenceClass: "human-organic",
    visibleRatioBucket: "90%+",
    piiFields: 0,
    extraUntrusted: "should_be_stripped",
  });
  assert.deepEqual(valid, {
    activeReadBucket: "15-44s",
    scrollDepthBucket: "50-74%",
    cadenceClass: "human-organic",
    visibleRatioBucket: "90%+",
    piiFields: 0,
  });
  assert.equal(
    loader.buildSafeHumanSignals({
      activeReadBucket: "15-44s",
      scrollDepthBucket: "50-74%",
      cadenceClass: "human-organic",
      visibleRatioBucket: "90%+",
      piiFields: 1,
    }),
    null
  );
  assert.equal(
    loader.buildSafeHumanSignals({
      activeReadBucket: "bogus",
      scrollDepthBucket: "50-74%",
      cadenceClass: "human-organic",
      visibleRatioBucket: "90%+",
      piiFields: 0,
    }),
    null
  );
  assert.equal(loader.classifyScrollCadence([500, 500, 500, 500]), "mechanical");
  assert.equal(loader.classifyScrollCadence([420, 980, 1410, 610]), "human-organic");

  const cardSrc = fs.readFileSync(
    path.join(repoRoot, "components", "saas", "HumanTrafficAuditCard.tsx"),
    "utf8"
  );
  assert.ok(cardSrc.includes("sanitizeArweaveUrl"));
  assert.ok(cardSrc.includes("sanitizeSolscanTxUrl"));
  assert.ok(cardSrc.includes("https://fairtradedata.org/#data-attacks"));

  assert.equal(fs.existsSync(path.join(repoRoot, "app", "(marketing)", "human-traffic", "page.tsx")), true);
  const sitemapSrc = fs.readFileSync(path.join(repoRoot, "app", "sitemap.ts"), "utf8");
  assert.ok(sitemapSrc.includes('"/human-traffic"'));
  const shellSrc = fs.readFileSync(path.join(repoRoot, "components", "v2", "V2Shell.tsx"), "utf8");
  assert.ok(shellSrc.includes('href: "/human-traffic"'));
});

test("CREATOR_ATTRIBUTION_V1: browser-side salted SHA-256 hasher keeps 0 raw emails and UI enforces sanitizers", async () => {
  const hasher = loadTsModule("lib/creatorAttributionHash.ts");
  const salt = "a1b2c3d4e5f60718293a4b5c6d7e8f90";
  const built = await hasher.buildHashedCohortRows({
    rawText: "email,name\n  Alice@Example.com ,Alice\nbob@example.com,Bob\nalice@example.com,Alice Dup\n",
    hashingSalt: salt,
    segment: "podcast_listeners",
    topic: "web3",
    exposed: true,
    converted: false,
  });
  assert.equal(built.uniqueHashedCount, 2);
  assert.equal(built.piiFields, 0);
  assert.equal(built.rawEmailsRetained, 0);
  const expectedAlice = crypto.createHash("sha256").update(`${salt}:alice@example.com`).digest("hex");
  assert.equal(built.rows[0].keyHash, expectedAlice);
  const serialized = JSON.stringify(built);
  assert.equal(serialized.toLowerCase().includes("alice@example.com"), false);
  assert.equal(serialized.toLowerCase().includes("bob@example.com"), false);
  assert.equal(serialized.includes("Alice"), false);

  await assert.rejects(
    () => hasher.hashEmailWithSalt("alice@example.com", "short"),
    /hashingSalt/
  );

  const panelSrc = fs.readFileSync(
    path.join(repoRoot, "components", "saas", "CreatorAttributionPanel.tsx"),
    "utf8"
  );
  assert.equal(panelSrc.includes("dangerouslySetInnerHTML"), false);
  assert.equal(panelSrc.includes(".innerHTML"), false);
  assert.ok(panelSrc.includes("sanitizeExternalUrl"));
  assert.ok(panelSrc.includes("sanitizeArweaveUrl"));
  assert.ok(panelSrc.includes("sanitizeSolscanTxUrl"));
  assert.ok(panelSrc.includes("FtdpZeroPiiBadge"));
  assert.ok(panelSrc.includes("buildHashedCohortRows"));

  const creatorDashSrc = fs.readFileSync(
    path.join(repoRoot, "components", "saas", "CreatorDashboard.tsx"),
    "utf8"
  );
  assert.ok(creatorDashSrc.includes("CreatorAttributionPanel"));
  assert.ok(creatorDashSrc.includes('requested === "attribution"'));
  assert.ok(creatorDashSrc.includes("Attributed ROAS Earned (USDC)"));

  const advDashSrc = fs.readFileSync(
    path.join(repoRoot, "components", "saas", "AdvertiserDashboard.tsx"),
    "utf8"
  );
  assert.ok(advDashSrc.includes("CreatorAttributionPanel"));
  assert.ok(advDashSrc.includes("Launch Creator Attribution Clean Room"));

  const forCreatorsSrc = fs.readFileSync(
    path.join(repoRoot, "app", "(marketing)", "for-creators", "page.tsx"),
    "utf8"
  );
  assert.ok(forCreatorsSrc.includes("/saas/creator?tab=attribution"));
});

test("v4 Phase 4 audit: saasFetchJson origin guard, attribution clean-room resets, loader privacy/consent/cleanup, headers, llms.txt & P3 UI", async () => {
  // 1. P2-19c: saasFetchJson enforces allowed API origin before attaching Bearer/Privy headers
  const saasApi = loadTsModule("lib/saasApi.ts");
  const captured = [];
  const prevFetch = globalThis.fetch;
  const prevWindow = globalThis.window;
  try {
    globalThis.window = { location: { origin: "https://panoramaprotocol.com" } };
    globalThis.fetch = async (url, init) => {
      captured.push({ url, headers: new Headers(init?.headers) });
      return { ok: true, status: 200, json: async () => ({ ok: true }) };
    };
    saasApi.setSaasAuthTokenProvider(async () => "privy_access_tok");
    saasApi.setSaasIdentityTokenProvider(async () => "privy_id_tok");

    // Allowed Panorama API origin attaches both headers
    await saasApi.saasFetchJson("https://panorama-market-api-production.up.railway.app/v1/publishers/spaces");
    assert.equal(captured[0].headers.get("Authorization"), "Bearer privy_access_tok");
    assert.equal(captured[0].headers.get("x-privy-id-token"), "privy_id_tok");

    // Cross-origin attacker URL must NOT receive Authorization or x-privy-id-token (even if passed in headers)
    await saasApi.saasFetchJson("https://evil.example/steal", {
      headers: { Authorization: "Bearer leaked", "x-privy-id-token": "leaked_id" },
    });
    assert.equal(captured[1].headers.get("Authorization"), null);
    assert.equal(captured[1].headers.get("x-privy-id-token"), null);

    // Relative non-API URL resolves to window.location.origin (not API origin) and must NOT receive tokens
    await saasApi.saasFetchJson("/api/local-other");
    assert.equal(captured[2].headers.get("Authorization"), null);
    assert.equal(captured[2].headers.get("x-privy-id-token"), null);
  } finally {
    saasApi.setSaasAuthTokenProvider(null);
    saasApi.setSaasIdentityTokenProvider(null);
    globalThis.fetch = prevFetch;
    if (prevWindow === undefined) delete globalThis.window;
    else globalThis.window = prevWindow;
  }

  // 2. P1-13 & P2-19b: creatorAttributionHash truncatedCount + 5MB constant, panel salt reset & simulator viewSource
  const hasher = loadTsModule("lib/creatorAttributionHash.ts");
  assert.equal(hasher.MAX_COHORT_CSV_BYTES, 5 * 1024 * 1024);
  const truncRes = await hasher.buildHashedCohortRows({
    rawText: "a@example.com\nb@example.com\nc@example.com\nd@example.com\ne@example.com\n",
    hashingSalt: "0123456789abcdef0123456789abcdef",
    maxRows: 3,
  });
  assert.equal(truncRes.rows.length, 3);
  assert.equal(truncRes.uniqueHashedCount, 3);
  assert.equal(truncRes.truncatedCount, 2);

  const panelSrc = fs.readFileSync(
    path.join(repoRoot, "components", "saas", "CreatorAttributionPanel.tsx"),
    "utf8"
  );
  assert.ok(panelSrc.includes("activeCampaignId"), "CreatorAttributionPanel must reset buffer on activeCampaignId change");
  assert.ok(panelSrc.includes("existsInRoom"), "CreatorAttributionPanel must re-sync cohortCreatorId when absent from activeCampaign.creators");
  assert.ok(panelSrc.includes('useState<"campaign" | "simulator">'), "CreatorAttributionPanel must track explicit viewSource");
  assert.ok(panelSrc.includes("MAX_COHORT_CSV_BYTES"), "CreatorAttributionPanel must enforce 5MB CSV size cap");
  assert.ok(panelSrc.includes('e.target.value = ""'), "CreatorAttributionPanel must reset file input value");
  assert.ok(panelSrc.includes("truncatedCount"), "CreatorAttributionPanel must surface truncatedCount warning");
  assert.ok(panelSrc.includes("isNonZeroSolanaAddress"), "CreatorAttributionPanel must validate creator wallets");
  assert.equal(panelSrc.includes("if (!ctx.solanaWallet || a.wallet === ctx.solanaWallet)"), false);

  const creatorDashSrc = fs.readFileSync(
    path.join(repoRoot, "components", "saas", "CreatorDashboard.tsx"),
    "utf8"
  );
  assert.equal(creatorDashSrc.includes("if (!ctx.solanaWallet || a.wallet === ctx.solanaWallet)"), false);

  // 3. P2-19a & P3-10: Embed loader consent badge alignment, privacy fetch flags, listener cleanup & snippet comment
  const loaderPath = path.join(repoRoot, "public", "embed", "panorama-display-loader.js");
  const loaderSrc = fs.readFileSync(loaderPath, "utf8");
  assert.ok(loaderSrc.includes("var ftdpActive = effectiveCfgFtdpEnabled === true && isFtdpSignalAllowed("));
  assert.ok(loaderSrc.includes('default "ftdp-panorama-behavioral-ad-union"'));
  assert.ok((loaderSrc.match(/credentials:\s*"omit"/g) || []).length >= 4, "all loader fetches must set credentials: omit");
  assert.ok((loaderSrc.match(/referrerPolicy:\s*"no-referrer"/g) || []).length >= 4, "all loader fetches must set referrerPolicy: no-referrer");
  assert.ok(loaderSrc.includes('"pagehide"'), "loader must clean up listeners on pagehide");
  assert.ok(loaderSrc.includes("MutationObserver"), "loader must clean up listeners on container removal");

  const embedSnippet = loadTsModule("lib/embedSnippet.ts");
  const ftdpSnippet = embedSnippet.buildEmbedSnippet({
    publisherId: "pub_1",
    placementId: "slot_1",
    apiUrl: "https://panorama-market-api-production.up.railway.app",
    ftdpEnabled: true,
  });
  assert.ok(ftdpSnippet.includes("consentGranted: true") && ftdpSnippet.includes("window.__FTDP_CONSENT__ = true"));

  const docsSrc = fs.readFileSync(path.join(repoRoot, "components", "v2", "V2DocsPortal.tsx"), "utf8");
  assert.equal(docsSrc.includes("x-panorama-email"), false, "V2DocsPortal must not document x-panorama-email");
  assert.equal(docsSrc.includes("x-panorama-wallet"), false, "V2DocsPortal must not document x-panorama-wallet");
  assert.ok(docsSrc.includes("x-privy-id-token"), "V2DocsPortal must document x-privy-id-token");
  assert.ok(docsSrc.includes("/v1/creator-attribution/campaigns"), "V2DocsPortal must document creator-attribution routes");
  assert.ok(docsSrc.includes("CREATOR_ATTRIBUTION_V1") && docsSrc.includes("HUMAN_TRAFFIC_V1"));

  // 4. P2-19d: next.config.mjs CORP same-origin, scoped ACAO, loader Cache-Control, SEO & sitemap
  const nextMod = await import(pathToFileURL(path.join(repoRoot, "next.config.mjs")).href);
  const rules = await nextMod.default.headers();
  const appRule = rules.find((r) => r.source.startsWith("/((?!embed/"));
  assert.equal(
    appRule.headers.find((h) => h.key === "Cross-Origin-Resource-Policy")?.value,
    "same-origin",
    "appHeaders must set Cross-Origin-Resource-Policy: same-origin"
  );
  assert.equal(
    appRule.headers.find((h) => h.key === "Access-Control-Allow-Origin"),
    undefined,
    "appHeaders must not set Access-Control-Allow-Origin"
  );
  for (const corsSource of ["/embed/:path*", "/.well-known/:path*", "/llms.txt"]) {
    const r = rules.find((rule) => rule.source === corsSource);
    assert.ok(r, `expected header rule for ${corsSource}`);
    assert.equal(r.headers.find((h) => h.key === "Access-Control-Allow-Origin")?.value, "*");
  }
  const loaderCacheRule = rules.find((r) => r.source === "/embed/panorama-display-loader.js");
  assert.equal(
    loaderCacheRule?.headers.find((h) => h.key === "Cache-Control")?.value,
    "public, max-age=60, s-maxage=300, stale-while-revalidate=3600"
  );

  const rootLayoutSrc = fs.readFileSync(path.join(repoRoot, "app", "layout.js"), "utf8");
  assert.ok(rootLayoutSrc.includes('canonical: "./"'));
  assert.equal(rootLayoutSrc.includes('url: "https://panoramaprotocol.com"'), false);

  const sitemapSrc = fs.readFileSync(path.join(repoRoot, "app", "sitemap.ts"), "utf8");
  for (const r of ['"/stablecoin-flows"', '"/saas"', '"/marketplace/offers"', '"/marketplace/protocol-status"']) {
    assert.ok(sitemapSrc.includes(r), `sitemap.ts must include ${r}`);
  }

  // 5. P1-14 & P3-13: llms.txt pricing/endpoints, agent.json schema, stablecoin-flows-deck.html
  const llmsTxt = fs.readFileSync(path.join(repoRoot, "public", "llms.txt"), "utf8");
  for (const expected of [
    "$0.25 USDC/query",
    "24h $20 / 30d $225 / 1y $2,250",
    "$0.50 USDC/query",
    "24h $40 / 30d $450 / 1y $4,500",
    "$0.15 USDC/query",
    "24h $12 / 30d $135 / 1y $1,350",
    "$0.20 USDC/query",
    "24h $16 / 30d $180 / 1y $1,800",
    "$0.15–$0.50 USDC/query",
    "/v1/x402/ftdp/access-issuer",
    "/v1/x402/ftdp/solana-grant/:unionId/:buyerPubkey",
    "x-ftdp-capability",
    "x-ftdp-subscription-pass",
  ]) {
    assert.ok(llmsTxt.includes(expected), `llms.txt missing ${expected}`);
  }
  for (const stale of ["$0.01", "$0.015", "$0.02", "$0.05"]) {
    assert.equal(llmsTxt.includes(stale), false, `llms.txt must not contain stale ${stale}`);
  }

  const agentCard = JSON.parse(fs.readFileSync(path.join(repoRoot, "public", ".well-known", "agent.json"), "utf8"));
  assert.equal(agentCard.mcp.tools.length, 16);
  assert.equal(agentCard.capabilities.proofOfImpression.guests.length, 7);
  assert.ok(agentCard.capabilities.proofOfImpression.guests.includes("EPOCH_MERKLE_BATCH_V1"));
  assert.ok(agentCard.endpoints?.ftdpAccessIssuerEndpoint?.includes("/v1/x402/ftdp/access-issuer"));
  assert.ok(agentCard.endpoints?.ftdpSolanaGrantEndpoint?.includes("/v1/x402/ftdp/solana-grant/{unionId}/{buyerPubkey}"));
  assert.equal(
    agentCard.capabilities.solanaPrograms?.panoramaMarketMainnet,
    "ANaRsxFPsw6CSfsHw9iAb9qa85fCswDwy2gntK5qEpzA"
  );

  const deckSrc = fs.readFileSync(path.join(repoRoot, "public", "media", "stablecoin-flows-deck.html"), "utf8");
  assert.equal(deckSrc.includes("dotsWrap.innerHTML"), false, "deck must not use dotsWrap.innerHTML");
  assert.ok(deckSrc.includes("dotsWrap.replaceChildren()"), "deck must use dotsWrap.replaceChildren()");
  assert.equal(deckSrc.includes("$0.01"), false, "deck must not contain stale $0.01 pricing");
  assert.equal(deckSrc.includes("15 MCP Tools"), false);
  assert.equal(deckSrc.includes("15 Tools"), false);

  // 6. P3 UI/Dashboard fixes
  const offerItemSrc = fs.readFileSync(path.join(repoRoot, "components", "OfferItem", "index.tsx"), "utf8");
  assert.ok(offerItemSrc.includes('offer.id.startsWith("demo-")'));
  const offersContentSrc = fs.readFileSync(
    path.join(repoRoot, "app", "marketplace", "offers", "components", "OffersContent.tsx"),
    "utf8"
  );
  assert.ok(offersContentSrc.includes('offerId.startsWith("demo-")'));

  const boardsSrc = fs.readFileSync(
    path.join(repoRoot, "components", "marketplace", "LiveMarketplaceBoards.tsx"),
    "utf8"
  );
  assert.ok(boardsSrc.includes("formatBountyUsdc"));
  assert.equal(boardsSrc.includes("Number(b.totalBountyUsdc || 0).toFixed(0)"), false);

  const htCardSrc = fs.readFileSync(
    path.join(repoRoot, "components", "saas", "HumanTrafficAuditCard.tsx"),
    "utf8"
  );
  assert.ok(htCardSrc.includes("saasFetchJson<"));
  assert.equal(/\bfetch\(/.test(htCardSrc), false);

  const pubDashSrc = fs.readFileSync(
    path.join(repoRoot, "components", "saas", "PublisherDashboard.tsx"),
    "utf8"
  );
  assert.ok(pubDashSrc.includes("sanitizeExternalUrl(rawWebsite)"));
  assert.ok(pubDashSrc.includes("isNonZeroSolanaAddress(rawWallet)"));
});

test("FTDP Post-SSL manifest, v1.7.0 snippet upgrade, regional legal wording & isolated compliance epoch safety", () => {
  const manifestPath = path.join(repoRoot, "public", ".well-known", "ftdp-consent.json");
  assert.ok(fs.existsSync(manifestPath), "public/.well-known/ftdp-consent.json must exist");
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));

  assert.equal(manifest.schema, "ftdp-consent-manifest.v1");
  assert.equal(manifest.domain, "panoramaprotocol.com");
  assert.ok(typeof manifest.deploymentId === "string" && manifest.deploymentId.length > 0);
  assert.equal(manifest.policyVersion, "2026-04-v1");
  assert.match(manifest.policyHash, /^0x[a-f0-9]{64}$/);
  assert.deepEqual(manifest.jurisdictions, ["GDPR", "CCPA", "TCPA", "EU_AI_ACT", "GLOBAL"]);
  assert.deepEqual(manifest.headers, ["X-FTDP-Consent-Proof", "X-FTDP-Receipt", "X-FTDP-Manifest"]);
  assert.equal(manifest.zeroPiiPublicProofs, true);
  assert.equal(manifest.revocationSlaSeconds, 60);
  assert.ok(Array.isArray(manifest.subProcessors) && manifest.subProcessors.length >= 3);
  for (const sp of manifest.subProcessors) {
    assert.equal(sp.supportsSignedAck, true, `subProcessor ${sp.id} must have supportsSignedAck: true`);
  }
  assert.equal(manifest.endpoints.ftdpNode, "https://ftdp-node-production.up.railway.app");
  assert.equal(
    manifest.endpoints.verifyProof,
    "https://ftdp-node-production.up.railway.app/v1/compliance/proofs/{consentProofHash}/verify"
  );
  assert.equal(
    manifest.endpoints.verifyRevocationCert,
    "https://ftdp-node-production.up.railway.app/v1/compliance/revocations/{revocationProofHash}/certificate"
  );
  assert.equal(
    manifest.endpoints.forceRevokePrepare,
    "https://ftdp-node-production.up.railway.app/v1/consent/force-revoke/prepare"
  );
  assert.equal(manifest.endpoints.legalText, "https://ftdp-node-production.up.railway.app/v1/compliance/legal-text");
  assert.equal(manifest.endpoints.tiers, "https://ftdp-node-production.up.railway.app/v1/compliance/tiers");

  // Confirm agent.json and llms.txt reference v1.7.0 and /.well-known/ftdp-consent.json
  const agentCard = JSON.parse(fs.readFileSync(path.join(repoRoot, "public", ".well-known", "agent.json"), "utf8"));
  assert.equal(agentCard.capabilities.ftdpInteroperability.ftdpSnippetVersion, "1.7.0");
  assert.equal(agentCard.capabilities.ftdpInteroperability.ftdpLegalTextVersion, "2026-04-v1");
  assert.equal(
    agentCard.capabilities.ftdpInteroperability.ftdpConsentManifestUrl,
    "https://panoramaprotocol.com/.well-known/ftdp-consent.json"
  );

  // Zero stale ftdp-snippet.js v1.4.0 references across public/components/app
  for (const rel of [
    "app/(marketing)/privacy/page.js",
    "app/(marketing)/data-unions/page.js",
    "app/(marketing)/for-data-unions/page.tsx",
    "components/v2/FtdpExplainer.tsx",
    "components/v2/V2DocsPortal.tsx",
    "public/.well-known/agent.json",
    "public/llms.txt",
  ]) {
    const src = fs.readFileSync(path.join(repoRoot, rel), "utf8");
    assert.equal(src.includes("v1.4.0"), false, `${rel} must not contain stale ftdp-snippet v1.4.0`);
    assert.equal(src.includes('"1.4.0"'), false, `${rel} must not contain stale 1.4.0`);
  }

  // FtdpLegalConsentBox safety & dynamic legal-text integration
  const legalBoxSrc = fs.readFileSync(
    path.join(repoRoot, "components", "saas", "FtdpLegalConsentBox.tsx"),
    "utf8"
  );
  assert.equal(legalBoxSrc.includes("dangerouslySetInnerHTML"), false);
  assert.equal(legalBoxSrc.includes(".innerHTML"), false);
  assert.ok(legalBoxSrc.includes("/v1/x402/ftdp/legal-text"));
  assert.ok(legalBoxSrc.includes("/.well-known/ftdp-consent.json"));

  // FtdpZeroPiiBadge handles isolated compliance epoch nullable anchors gracefully
  const badgeSrc = fs.readFileSync(
    path.join(repoRoot, "components", "saas", "FtdpZeroPiiBadge.tsx"),
    "utf8"
  );
  assert.ok(badgeSrc.includes('anchorStatus === "unconfigured" ? null'));
  assert.ok(badgeSrc.includes("defraSyncStatus"));
  assert.ok(badgeSrc.includes("/.well-known/ftdp-consent.json"));
});

test("FTDP Zero-Cookie Retargeting & Context-Slot loader helpers, Advertiser UI safety & manifests", async () => {
  const loader = require(path.join(repoRoot, "public", "embed", "panorama-display-loader.js"));

  // Blind suppression hash validation rejects raw emails & accepts only 0x<64hex>
  const validHash = `0x${"a".repeat(64)}`;
  assert.equal(loader.isValidHex64Hash(validHash), true);
  assert.equal(loader.isValidHex64Hash("buyer@example.com"), false);
  assert.equal(loader.isNullifierSuppressed(validHash, [validHash.toUpperCase()]), true);
  assert.equal(loader.isNullifierSuppressed(`0x${"b".repeat(64)}`, [validHash]), false);

  // Cohort pass & attention tier multipliers
  assert.equal(loader.isValidCohortPass("crypto:comparison:2026-W52"), true);
  assert.equal(loader.isValidCohortPass("https://evil.example/page"), false);
  assert.equal(loader.resolveAttentionTierLocal(90, 80, 3).attentionMultiplier, 1.85);
  assert.equal(loader.resolveAttentionTierLocal(25, 35, 0).attentionMultiplier, 1.35);
  assert.equal(loader.resolveAttentionTierLocal(10, 15, 0).attentionMultiplier, 1.0);
  assert.equal(loader.resolveAttentionTierLocal(1, 2, 0).attentionMultiplier, 0.5);

  // Uses window.FTDP.getContextSlot when ftdp-snippet.js is present on host page
  let calledWith = null;
  const prevWindow = globalThis.window;
  try {
    globalThis.window = {
      FTDP: {
        getContextSlot: async (args) => {
          calledWith = args;
          return { attentionTier: "deep", attentionMultiplier: 1.85, publisherSplitBps: 9650, protocolFeeBps: 350, cookieUsed: false, zeroPii: true };
        },
      },
    };
    const slot = await loader.resolveContextSlotForLoader({
      topic: "crypto",
      cohortPass: "crypto:comparison:2026-W52",
      dwellSeconds: 75,
      scrollPct: 70,
      interactions: 3,
    });
    assert.equal(calledWith.topic, "crypto");
    assert.equal(slot.attentionMultiplier, 1.85);
    assert.equal(slot.publisherSplitBps, 9650);
  } finally {
    if (prevWindow === undefined) delete globalThis.window;
    else globalThis.window = prevWindow;
  }

  // ZeroCookieRetargetingPanel UI safety & browser-side SHA-256 hashing
  const panelSrc = fs.readFileSync(
    path.join(repoRoot, "components", "saas", "ZeroCookieRetargetingPanel.tsx"),
    "utf8"
  );
  assert.equal(panelSrc.includes("dangerouslySetInnerHTML"), false);
  assert.equal(panelSrc.includes(".innerHTML"), false);
  assert.ok(panelSrc.includes("window.crypto.subtle.digest"));
  assert.ok(panelSrc.includes("sanitizeExternalUrl"));
  assert.ok(panelSrc.includes("/v1/x402/ftdp/retargeting/config"));
  assert.ok(panelSrc.includes("/v1/x402/ftdp/retargeting/context-slot"));

  // agent.json & llms.txt include retargeting capabilities & endpoints
  const agentCard = JSON.parse(fs.readFileSync(path.join(repoRoot, "public", ".well-known", "agent.json"), "utf8"));
  assert.equal(agentCard.capabilities.ftdpInteroperability.retargeting.cohortKThreshold, 20);
  assert.equal(agentCard.capabilities.ftdpInteroperability.retargeting.publisherSplitBps, 9650);
  assert.equal(agentCard.capabilities.ftdpInteroperability.retargeting.protocolFeeBps, 350);
  assert.equal(agentCard.capabilities.ftdpInteroperability.retargeting.signingAlgorithm, "Ed25519");
});

test("Ads Manager Parity Suite: XSS-free panels, CSV formula guard, URL sanitization & 4-group Advertiser Studio wiring", () => {
  const panels = [
    "AdsManagerGridPanel.tsx",
    "AdsManagerProDrawer.tsx",
    "CatalogExperimentsPanel.tsx",
    "SavedAudiencesPanel.tsx",
    "CreativeLibraryBanditPanel.tsx",
    "EventsCpaDealRoomPanel.tsx",
    "AutomatedRulesPanel.tsx",
    "TeamsBillingPanel.tsx",
    "AdvertiserDashboard.tsx",
  ];
  for (const file of panels) {
    const src = fs.readFileSync(path.join(repoRoot, "components", "saas", file), "utf8");
    assert.equal(src.includes("dangerouslySetInnerHTML"), false, `${file} must not use dangerouslySetInnerHTML`);
    assert.equal(src.includes(".innerHTML"), false, `${file} must not assign .innerHTML`);
  }

  const gridSrc = fs.readFileSync(path.join(repoRoot, "components", "saas", "AdsManagerGridPanel.tsx"), "utf8");
  assert.ok(
    gridSrc.includes('from "@/lib/csvExport"') && gridSrc.includes("downloadCsv"),
    "AdsManagerGridPanel must guard CSV exports via shared lib/csvExport"
  );
  assert.ok(gridSrc.includes("/v1/advertiser/hierarchy"));
  assert.ok(gridSrc.includes("/v1/advertiser/campaigns/structured"));
  assert.ok(gridSrc.includes("/v1/advertiser/bulk"));
  assert.ok(gridSrc.includes("sanitizeMediaUrl"));

  const eventsSrc = fs.readFileSync(path.join(repoRoot, "components", "saas", "EventsCpaDealRoomPanel.tsx"), "utf8");
  assert.ok(eventsSrc.includes("/v1/cpa/campaigns"));
  assert.ok(eventsSrc.includes("/v1/a2a/rfps"));
  assert.ok(eventsSrc.includes("/v1/agent-ads/decision"));
  assert.ok(eventsSrc.includes("sanitizeExternalUrl"));

  const billingSrc = fs.readFileSync(path.join(repoRoot, "components", "saas", "TeamsBillingPanel.tsx"), "utf8");
  assert.ok(billingSrc.includes("/v1/advertiser/billing/summary"));
  assert.ok(billingSrc.includes("/v1/advertiser/billing/onramp-session"));
  assert.ok(billingSrc.includes("/v1/advertiser/accounts"));
  assert.ok(billingSrc.includes("/v1/advertiser/history"));
  assert.ok(billingSrc.includes("sanitizeExternalUrl"));

  const drawerSrc = fs.readFileSync(path.join(repoRoot, "components", "saas", "AdsManagerProDrawer.tsx"), "utf8");
  assert.ok(drawerSrc.includes("/v1/advertiser/manager/campaigns/"));
  assert.ok(drawerSrc.includes("/v1/advertiser/manager/adsets/"));
  assert.ok(drawerSrc.includes("/v1/advertiser/reports/views"));
  assert.ok(drawerSrc.includes("/v1/advertiser/reports/schedules"));

  const catExpSrc = fs.readFileSync(path.join(repoRoot, "components", "saas", "CatalogExperimentsPanel.tsx"), "utf8");
  assert.ok(catExpSrc.includes("/v1/advertiser/catalogs"));
  assert.ok(catExpSrc.includes("/v1/advertiser/experiments"));
  assert.ok(catExpSrc.includes("sanitizeMediaUrl"));

  const advSrc = fs.readFileSync(path.join(repoRoot, "components", "saas", "AdvertiserDashboard.tsx"), "utf8");
  for (const comp of [
    "AdsManagerGridPanel",
    "SavedAudiencesPanel",
    "CreativeLibraryBanditPanel",
    "EventsCpaDealRoomPanel",
    "AutomatedRulesPanel",
    "TeamsBillingPanel",
  ]) {
    assert.ok(advSrc.includes(comp), `AdvertiserDashboard must wire ${comp}`);
  }
});

test("Helius upgrade: server-side /api/solana/rpc proxy enforces same-origin, 32 KB cap, 16-method allowlist, rate limit, and key redaction", async () => {
  const proxy = loadTsModule("lib/server/solanaRpcProxy.ts");
  const web3Cfg = loadTsModule("web3/config.ts");

  // Browser RPC config defaults to /api/solana/rpc and rejects embedded ?api-key= URLs in NEXT_PUBLIC_SOLANA_RPC_URL
  assert.equal(web3Cfg.resolveSolanaRpcUrl("mainnet-beta", ""), "/api/solana/rpc");
  assert.equal(
    web3Cfg.resolveSolanaRpcUrl("mainnet-beta", "https://mainnet.helius-rpc.com/?api-key=LEAKED_KEY"),
    "/api/solana/rpc"
  );
  assert.equal(
    web3Cfg.resolveSolanaRpcUrl("mainnet-beta", "https://api.mainnet-beta.solana.com"),
    "https://api.mainnet-beta.solana.com"
  );

  // Server upstream prefers SOLANA_RPC_URL over public cluster fallback
  assert.equal(
    proxy.resolveUpstreamSolanaRpcUrl("mainnet-beta", "https://mainnet.helius-rpc.com/?api-key=SERVER_SECRET"),
    "https://mainnet.helius-rpc.com/?api-key=SERVER_SECRET"
  );
  assert.equal(
    proxy.resolveUpstreamSolanaRpcUrl("mainnet-beta", ""),
    "https://api.mainnet-beta.solana.com"
  );

  // Method allowlist has exact 16 required methods and blocks getProgramAccounts from browsers
  assert.equal(proxy.ALLOWED_SOLANA_RPC_METHODS.size, 16);
  assert.equal(proxy.ALLOWED_SOLANA_RPC_METHODS.has("getProgramAccounts"), false);
  assert.equal(proxy.ALLOWED_SOLANA_RPC_METHODS.has("getSignatureStatuses"), true);
  assert.equal(proxy.ALLOWED_SOLANA_RPC_METHODS.has("sendTransaction"), true);

  proxy.resetSolanaRpcProxyRateLimits();

  // 1. Cross-origin request rejected (403)
  const crossOriginReq = new Request("https://panoramaprotocol.com/api/solana/rpc", {
    method: "POST",
    headers: {
      host: "panoramaprotocol.com",
      origin: "https://evil.example",
      "content-type": "application/json",
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getSlot", params: [] }),
  });
  const crossRes = await proxy.handleSolanaRpcProxyRequest(crossOriginReq, {
    fetchImpl: async () => { throw new Error("must not call upstream"); },
  });
  assert.equal(crossRes.status, 403);

  // 2. Disallowed JSON-RPC method (getProgramAccounts) rejected (403)
  const disallowedReq = new Request("https://panoramaprotocol.com/api/solana/rpc", {
    method: "POST",
    headers: {
      host: "panoramaprotocol.com",
      origin: "https://panoramaprotocol.com",
      "x-forwarded-for": "198.51.100.10",
      "content-type": "application/json",
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: 7, method: "getProgramAccounts", params: [] }),
  });
  const disallowedRes = await proxy.handleSolanaRpcProxyRequest(disallowedReq, {
    fetchImpl: async () => { throw new Error("must not call upstream"); },
  });
  assert.equal(disallowedRes.status, 403);
  const disallowedJson = await disallowedRes.json();
  assert.equal(disallowedJson.error.code, -32601);

  // 3. Body > 32 KB rejected (413)
  const bigReq = new Request("https://panoramaprotocol.com/api/solana/rpc", {
    method: "POST",
    headers: {
      host: "panoramaprotocol.com",
      origin: "https://panoramaprotocol.com",
      "x-forwarded-for": "198.51.100.11",
      "content-type": "application/json",
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "getSlot", params: ["x".repeat(33 * 1024)] }),
  });
  const bigRes = await proxy.handleSolanaRpcProxyRequest(bigReq, {
    fetchImpl: async () => { throw new Error("must not call upstream"); },
  });
  assert.equal(bigRes.status, 413);

  // 4. Allowed method proxies cleanly & redacts Helius API key from upstream error messages
  const secretKey = "HELIUS_CANARY_API_KEY_999";
  const okReq = new Request("https://panoramaprotocol.com/api/solana/rpc", {
    method: "POST",
    headers: {
      host: "panoramaprotocol.com",
      origin: "https://panoramaprotocol.com",
      "x-forwarded-for": "198.51.100.12",
      "content-type": "application/json",
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: 42, method: "getSlot", params: [] }),
  });
  const okRes = await proxy.handleSolanaRpcProxyRequest(okReq, {
    upstreamUrl: `https://mainnet.helius-rpc.com/?api-key=${secretKey}`,
    fetchImpl: async (url) => {
      assert.equal(url, `https://mainnet.helius-rpc.com/?api-key=${secretKey}`);
      return new Response(JSON.stringify({ jsonrpc: "2.0", id: 42, result: 321456789 }), { status: 200 });
    },
  });
  assert.equal(okRes.status, 200);
  assert.equal((await okRes.json()).result, 321456789);

  const errReq = new Request("https://panoramaprotocol.com/api/solana/rpc", {
    method: "POST",
    headers: {
      host: "panoramaprotocol.com",
      origin: "https://panoramaprotocol.com",
      "x-forwarded-for": "198.51.100.13",
      "content-type": "application/json",
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: 43, method: "getLatestBlockhash", params: [] }),
  });
  const errRes = await proxy.handleSolanaRpcProxyRequest(errReq, {
    upstreamUrl: `https://mainnet.helius-rpc.com/?api-key=${secretKey}`,
    fetchImpl: async () => {
      throw new Error(`fetch failed https://mainnet.helius-rpc.com/?api-key=${secretKey}`);
    },
  });
  assert.equal(errRes.status, 502);
  const errText = await errRes.text();
  assert.equal(errText.includes(secretKey), false, "Proxy must NEVER echo Helius API key in errors");
  assert.equal(errText.includes("helius-rpc.com"), false, "Proxy must redact upstream URL from errors");

  // 5. Per-IP rate limit triggers 429
  const rlReq = () =>
    new Request("https://panoramaprotocol.com/api/solana/rpc", {
      method: "POST",
      headers: {
        host: "panoramaprotocol.com",
        origin: "https://panoramaprotocol.com",
        "x-forwarded-for": "198.51.100.99",
        "content-type": "application/json",
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getSlot", params: [] }),
    });
  const r1 = await proxy.handleSolanaRpcProxyRequest(rlReq(), {
    rateLimitMax: 1,
    fetchImpl: async () => new Response(JSON.stringify({ jsonrpc: "2.0", id: 1, result: 1 }), { status: 200 }),
  });
  const r2 = await proxy.handleSolanaRpcProxyRequest(rlReq(), {
    rateLimitMax: 1,
    fetchImpl: async () => new Response(JSON.stringify({ jsonrpc: "2.0", id: 1, result: 2 }), { status: 200 }),
  });
  assert.equal(r1.status, 200);
  assert.equal(r2.status, 429);
});

test("Helius upgrade: /api/onchain/market uses getProgramAccountsV2 pagination + changedSinceSlot delta + fallback, and UI hooks stop browser getProgramAccounts", async () => {
  const cacheMod = loadTsModule("lib/server/onchainMarketCache.ts");
  const solanaProviderMod = loadTsModule("providers/SolanaProvider.tsx");
  const { PublicKey } = require("@solana/web3.js");
  cacheMod.clearOnchainMarketCache();

  const programId = "6NSU4y7nZggS6xSj9k6ChFgyU2DyTBZpVCq74wjg2hKY";
  const disc = crypto.createHash("sha256").update("account:Offer").digest().subarray(0, 8);
  const configHash = crypto.createHash("sha256").update("panorama-market-v1").digest();
  const [marketConfigPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("market_config"), configHash],
    new PublicKey(programId)
  );
  const makeOfferBase64 = (priceLamports) => {
    const buf = Buffer.alloc(250);
    disc.copy(buf, 0);
    marketConfigPda.toBuffer().copy(buf, 8);
    buf.writeBigUInt64LE(BigInt(priceLamports), 136);
    PublicKey.default.toBuffer().copy(buf, 144); // native SOL
    buf[232] = 1; // active
    return buf.toString("base64");
  };

  // 1. Paginated getProgramAccountsV2 (2 pages) + TTL cache hit + changedSinceSlot delta refresh
  const calls = [];
  const pubA = PublicKey.unique().toBase58();
  const pubB = PublicKey.unique().toBase58();
  const pubC = PublicKey.unique().toBase58();
  const mockV2Fetch = async (_url, init) => {
    const body = JSON.parse(init.body);
    calls.push(body);
    assert.equal(body.method, "getProgramAccountsV2");
    const cfg = body.params[1];
    if (cfg.changedSinceSlot) {
      return new Response(
        JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          result: {
            context: { slot: 5005 },
            accounts: [{ pubkey: pubC, account: { data: [makeOfferBase64(3_000_000_000), "base64"] } }],
            paginationKey: null,
          },
        }),
        { status: 200 }
      );
    }
    if (!cfg.paginationKey) {
      return new Response(
        JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          result: {
            context: { slot: 5000 },
            accounts: [{ pubkey: pubA, account: { data: [makeOfferBase64(1_000_000_000), "base64"] } }],
            paginationKey: "cursor_page_2",
          },
        }),
        { status: 200 }
      );
    }
    return new Response(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        result: {
          context: { slot: 5000 },
          accounts: [{ pubkey: pubB, account: { data: [makeOfferBase64(2_000_000_000), "base64"] } }],
          paginationKey: null,
        },
      }),
      { status: 200 }
    );
  };

  const first = await cacheMod.fetchCachedOffersServer({
    rpcUrl: "https://mainnet.helius-rpc.com/?api-key=test",
    fetchImpl: mockV2Fetch,
    ttlMs: 15_000,
    nowMs: 100_000,
  });
  assert.equal(first.source, "getProgramAccountsV2");
  assert.equal(first.cached, false);
  assert.equal(first.data.length, 2);
  assert.equal(calls.length, 2);
  assert.equal(calls[1].params[1].paginationKey, "cursor_page_2");

  // Cache hit within TTL triggers 0 RPC calls
  const hit = await cacheMod.fetchCachedOffersServer({
    rpcUrl: "https://mainnet.helius-rpc.com/?api-key=test",
    fetchImpl: mockV2Fetch,
    ttlMs: 15_000,
    nowMs: 105_000,
  });
  assert.equal(hit.cached, true);
  assert.equal(hit.data.length, 2);
  assert.equal(calls.length, 2);

  // After TTL expires, sends changedSinceSlot delta refresh and merges new account C!
  const delta = await cacheMod.fetchCachedOffersServer({
    rpcUrl: "https://mainnet.helius-rpc.com/?api-key=test",
    fetchImpl: mockV2Fetch,
    ttlMs: 15_000,
    nowMs: 120_000,
  });
  assert.equal(delta.deltaApplied, true);
  assert.equal(delta.data.length, 3);
  assert.equal(calls[2].params[1].changedSinceSlot, 5000);

  // 2. Fallback to standard getProgramAccounts on -32601 Method not found
  cacheMod.clearOnchainMarketCache();
  const fallbackMethods = [];
  const fb = await cacheMod.fetchCachedOffersServer({
    rpcUrl: "https://api.devnet.solana.com",
    fetchImpl: async (_url, init) => {
      const body = JSON.parse(init.body);
      fallbackMethods.push(body.method);
      if (body.method === "getProgramAccountsV2") {
        return new Response(
          JSON.stringify({ jsonrpc: "2.0", id: 1, error: { code: -32601, message: "Method not found" } }),
          { status: 200 }
        );
      }
      return new Response(
        JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          result: [{ pubkey: pubA, account: { data: [makeOfferBase64(500_000_000), "base64"] } }],
        }),
        { status: 200 }
      );
    },
  });
  assert.deepEqual(fallbackMethods, ["getProgramAccountsV2", "getProgramAccounts"]);
  assert.equal(fb.source, "getProgramAccounts");
  assert.equal(fb.data.length, 1);

  // 3. confirmSignatureViaPolling uses HTTP getSignatureStatuses (zero browser WebSockets)
  let pollCount = 0;
  const pollRes = await solanaProviderMod.confirmSignatureViaPolling(
    {
      getSignatureStatuses: async () => {
        pollCount += 1;
        return {
          value: [
            pollCount === 1
              ? { confirmationStatus: "processed", err: null }
              : { confirmationStatus: "confirmed", err: null },
          ],
        };
      },
      getBlockHeight: async () => 100,
    },
    { signature: "1".repeat(64), lastValidBlockHeight: 200 },
    "confirmed",
    { pollIntervalMs: 50, timeoutMs: 2000 }
  );
  assert.equal(pollCount, 2);
  assert.equal(pollRes.value.err, null);

  // 4. UI hooks & pages route through cached /api/onchain/market instead of direct browser getProgramAccounts
  const contractHooksSrc = fs.readFileSync(path.join(repoRoot, "hooks", "contract.hooks.ts"), "utf8");
  assert.ok(contractHooksSrc.includes("fetchAllOffersViaApi"));
  assert.equal(contractHooksSrc.includes("fetchAllOffers("), false);
  const headerSrc = fs.readFileSync(path.join(repoRoot, "components", "Header", "index.tsx"), "utf8");
  assert.ok(headerSrc.includes("fetchDeploymentsForOwnerViaApi"));
  const purchasesSrc = fs.readFileSync(
    path.join(repoRoot, "app", "marketplace", "purchases", "components", "PurchasesContent.tsx"),
    "utf8"
  );
  assert.ok(purchasesSrc.includes("fetchAccessGrantsForGranteeViaApi"));
});


test("v5 audit H25 & L5: hardened RPC proxy origin allowlist, IP extraction, param caps, write rate bucket, and stream error handling", async () => {
  const proxy = loadTsModule("lib/server/solanaRpcProxy.ts");
  const { PublicKey } = require("@solana/web3.js");
  proxy.resetSolanaRpcProxyRateLimits();

  const prevEnv = {
    NODE_ENV: process.env.NODE_ENV,
    SOLANA_RPC_ALLOWED_ORIGINS: process.env.SOLANA_RPC_ALLOWED_ORIGINS,
    VERCEL_URL: process.env.VERCEL_URL,
  };

  try {
    process.env.NODE_ENV = "production";
    delete process.env.SOLANA_RPC_ALLOWED_ORIGINS;
    process.env.VERCEL_URL = "preview-panorama.vercel.app";

    // 1. Spoofed Host / X-Forwarded-Host must NOT grant origin bypass
    assert.equal(
      proxy.isSameOriginRequest({
        url: "https://evil.example/api/solana/rpc",
        headers: new Headers({
          host: "evil.example",
          "x-forwarded-host": "evil.example",
          origin: "https://evil.example",
        }),
      }),
      false
    );

    // 2. http://localhost MUST be rejected in production (fixed boolean tautology)
    assert.equal(
      proxy.isSameOriginRequest({
        url: "http://localhost:3000/api/solana/rpc",
        headers: new Headers({
          host: "localhost:3000",
          origin: "http://localhost:3000",
        }),
      }),
      false
    );

    // 3. Canonical & VERCEL_URL & SOLANA_RPC_ALLOWED_ORIGINS allowed over HTTPS
    assert.equal(
      proxy.isSameOriginRequest({
        headers: new Headers({ origin: "https://panoramaprotocol.com" }),
      }),
      true
    );
    assert.equal(
      proxy.isSameOriginRequest({
        headers: new Headers({ origin: "https://preview-panorama.vercel.app" }),
      }),
      true
    );
    process.env.SOLANA_RPC_ALLOWED_ORIGINS = "https://staging.panoramaprotocol.com";
    assert.equal(
      proxy.isSameOriginRequest({
        headers: new Headers({ origin: "https://staging.panoramaprotocol.com" }),
      }),
      true
    );

    // 4. Missing Origin/Referer with Sec-Fetch-Site: cross-site rejected even for GET
    assert.equal(
      proxy.isSameOriginRequest(
        { headers: new Headers({ "sec-fetch-site": "cross-site" }) },
        { allowSameOriginGetWithoutOriginHeader: true }
      ),
      false
    );

    // 5. http://localhost allowed ONLY in development
    process.env.NODE_ENV = "development";
    assert.equal(
      proxy.isSameOriginRequest({
        headers: new Headers({ origin: "http://localhost:3000" }),
      }),
      true
    );
    process.env.NODE_ENV = "production";

    // 6. extractClientIp trusts platform-verified headers (VERCEL=1 for x-vercel-forwarded-for, TRUST_CLOUDFLARE_HEADERS=1 for cf-connecting-ip) and rightmost valid XFF hop
    const prevVercelFlag = process.env.VERCEL;
    const prevCfFlag = process.env.TRUST_CLOUDFLARE_HEADERS;
    try {
      process.env.VERCEL = "1";
      assert.equal(
        proxy.extractClientIp(
          new Headers({
            "x-forwarded-for": "1.1.1.1, 2.2.2.2",
            "x-vercel-forwarded-for": "203.0.113.7",
            "cf-connecting-ip": "203.0.113.8",
          })
        ),
        "203.0.113.7"
      );
      delete process.env.VERCEL;
      delete process.env.TRUST_CLOUDFLARE_HEADERS;
      // Without TRUST_CLOUDFLARE_HEADERS=1, client-spoofed cf-connecting-ip is ignored (falls back to rightmost XFF)
      assert.equal(
        proxy.extractClientIp(
          new Headers({
            "x-forwarded-for": "1.1.1.1, 2.2.2.2",
            "x-vercel-forwarded-for": "203.0.113.7",
            "cf-connecting-ip": "203.0.113.8",
          })
        ),
        "2.2.2.2"
      );
      process.env.TRUST_CLOUDFLARE_HEADERS = "1";
      assert.equal(
        proxy.extractClientIp(
          new Headers({
            "x-forwarded-for": "1.1.1.1, 2.2.2.2",
            "cf-connecting-ip": "203.0.113.8",
          })
        ),
        "203.0.113.8"
      );
    } finally {
      if (prevVercelFlag === undefined) delete process.env.VERCEL;
      else process.env.VERCEL = prevVercelFlag;
      if (prevCfFlag === undefined) delete process.env.TRUST_CLOUDFLARE_HEADERS;
      else process.env.TRUST_CLOUDFLARE_HEADERS = prevCfFlag;
    }
    assert.equal(
      proxy.extractClientIp(new Headers({ "x-forwarded-for": "198.51.100.1, 203.0.113.99" })),
      "203.0.113.99"
    );

    // 7. Per-method param caps: getMultipleAccounts > 25 pubkeys rejected (400 -32602)
    const twentySixKeys = Array.from({ length: 26 }, () => PublicKey.unique().toBase58());
    const overCapReq = new Request("https://panoramaprotocol.com/api/solana/rpc", {
      method: "POST",
      headers: {
        origin: "https://panoramaprotocol.com",
        "x-vercel-forwarded-for": "203.0.113.50",
        "content-type": "application/json",
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: 10, method: "getMultipleAccounts", params: [twentySixKeys] }),
    });
    const overCapRes = await proxy.handleSolanaRpcProxyRequest(overCapReq, {
      fetchImpl: async () => { throw new Error("must not call upstream"); },
    });
    assert.equal(overCapRes.status, 400);
    assert.equal((await overCapRes.json()).error.code, -32602);

    // 8. sendTransaction requires valid base64 within cap & enforces dedicated write rate tier
    const badTxReq = new Request("https://panoramaprotocol.com/api/solana/rpc", {
      method: "POST",
      headers: {
        origin: "https://panoramaprotocol.com",
        "x-vercel-forwarded-for": "203.0.113.51",
        "content-type": "application/json",
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: 11, method: "sendTransaction", params: ["not-base64!!!"] }),
    });
    const badTxRes = await proxy.handleSolanaRpcProxyRequest(badTxReq, {
      fetchImpl: async () => { throw new Error("must not call upstream"); },
    });
    assert.equal(badTxRes.status, 400);

    const validTxBase64 = Buffer.alloc(128, 7).toString("base64");
    const mkWriteReq = () =>
      new Request("https://panoramaprotocol.com/api/solana/rpc", {
        method: "POST",
        headers: {
          origin: "https://panoramaprotocol.com",
          "x-vercel-forwarded-for": "203.0.113.52",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 12,
          method: "sendTransaction",
          params: [validTxBase64, { encoding: "base64" }],
        }),
      });
    const w1 = await proxy.handleSolanaRpcProxyRequest(mkWriteReq(), {
      rateLimitMax: 100,
      writeRateLimitMax: 1,
      fetchImpl: async () => new Response(JSON.stringify({ jsonrpc: "2.0", id: 12, result: "1".repeat(64) }), { status: 200 }),
    });
    const w2 = await proxy.handleSolanaRpcProxyRequest(mkWriteReq(), {
      rateLimitMax: 100,
      writeRateLimitMax: 1,
      fetchImpl: async () => new Response(JSON.stringify({ jsonrpc: "2.0", id: 12, result: "1".repeat(64) }), { status: 200 }),
    });
    assert.equal(w1.status, 200);
    assert.equal(w2.status, 429);

    // 9. L5: aborted/errored request stream returns clean HTTP 400 JSON-RPC error instead of throwing 500
    const brokenStream = new ReadableStream({
      pull() {
        return Promise.reject(new Error("client aborted stream"));
      },
    });
    const brokenReq = {
      url: "https://panoramaprotocol.com/api/solana/rpc",
      headers: new Headers({
        origin: "https://panoramaprotocol.com",
        "x-vercel-forwarded-for": "203.0.113.53",
      }),
      body: brokenStream,
      text: async () => {
        throw new Error("aborted");
      },
    };
    const brokenRes = await proxy.handleSolanaRpcProxyRequest(brokenReq, {
      fetchImpl: async () => { throw new Error("must not call upstream"); },
    });
    assert.equal(brokenRes.status, 400);
    const brokenJson = await brokenRes.json();
    assert.match(brokenJson.error.message, /Malformed or aborted request body/i);
  } finally {
    for (const [k, v] of Object.entries(prevEnv)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
});

test("v5 audit H25 & M8 & M9: market cache empty-page pagination, min-slot, truncation safety, isolated offers LRU, coalescing & cluster parity", async () => {
  const cacheMod = loadTsModule("lib/server/onchainMarketCache.ts");
  const routeMod = loadTsModule("app/api/onchain/market/route.ts");
  const { PublicKey } = require("@solana/web3.js");
  cacheMod.clearOnchainMarketCache();

  // M8: FULL_REFRESH_INTERVAL_MS lowered to 60_000 ms
  assert.equal(cacheMod.ONCHAIN_MARKET_FULL_REFRESH_INTERVAL_MS, 60_000);

  const programId = "6NSU4y7nZggS6xSj9k6ChFgyU2DyTBZpVCq74wjg2hKY";
  const disc = crypto.createHash("sha256").update("account:Offer").digest().subarray(0, 8);
  const depDisc = crypto.createHash("sha256").update("account:Deployment").digest().subarray(0, 8);
  const configHash = crypto.createHash("sha256").update("panorama-market-v1").digest();
  const [marketConfigPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("market_config"), configHash],
    new PublicKey(programId)
  );
  const makeOfferB64 = (lamports) => {
    const buf = Buffer.alloc(250);
    disc.copy(buf, 0);
    marketConfigPda.toBuffer().copy(buf, 8);
    buf.writeBigUInt64LE(BigInt(lamports), 136);
    PublicKey.default.toBuffer().copy(buf, 144);
    buf[232] = 1;
    return buf.toString("base64");
  };
  const makeDepB64 = (ownerPk) => {
    const buf = Buffer.alloc(114);
    depDisc.copy(buf, 0);
    marketConfigPda.toBuffer().copy(buf, 8);
    ownerPk.toBuffer().copy(buf, 72);
    buf[104] = 1;
    return buf.toString("base64");
  };

  // 1. Empty intermediate page with non-null paginationKey must NOT break early, and min slot is recorded
  const pub1 = PublicKey.unique().toBase58();
  const pub3 = PublicKey.unique().toBase58();
  const pageCalls = [];
  const emptyMidFetch = async (_url, init) => {
    const body = JSON.parse(init.body);
    pageCalls.push(body.params[1].paginationKey ?? null);
    const cursor = body.params[1].paginationKey;
    if (!cursor) {
      return new Response(
        JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          result: {
            context: { slot: 8000 },
            accounts: [{ pubkey: pub1, account: { data: [makeOfferB64(1_000_000_000), "base64"] } }],
            paginationKey: "page_2_empty",
          },
        }),
        { status: 200 }
      );
    }
    if (cursor === "page_2_empty") {
      return new Response(
        JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          result: {
            context: { slot: 8004 },
            accounts: [],
            paginationKey: "page_3_final",
          },
        }),
        { status: 200 }
      );
    }
    return new Response(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        result: {
          context: { slot: 8009 },
          accounts: [{ pubkey: pub3, account: { data: [makeOfferB64(2_000_000_000), "base64"] } }],
          paginationKey: null,
        },
      }),
      { status: 200 }
    );
  };

  const multiRes = await cacheMod.fetchCachedOffersServer({
    rpcUrl: "https://devnet.helius-rpc.com/?api-key=test",
    fetchImpl: emptyMidFetch,
    ttlMs: 30_000,
    nowMs: 100_000,
  });
  assert.deepEqual(pageCalls, [null, "page_2_empty", "page_3_final"]);
  assert.equal(multiRes.data.length, 2, "must collect accounts past an empty intermediate page");
  assert.equal(multiRes.slot, 8000, "must record minimum scan-start slot across pages");

  // 2. Global offers cache is isolated from 210 per-wallet cache entries (never evicted!)
  let walletCalls = 0;
  for (let i = 0; i < 210; i += 1) {
    const ownerPk = PublicKey.unique();
    await cacheMod.fetchCachedDeploymentsServer(ownerPk.toBase58(), {
      rpcUrl: "https://devnet.helius-rpc.com/?api-key=test",
      nowMs: 105_000,
      ttlMs: 30_000,
      fetchImpl: async () => {
        walletCalls += 1;
        return new Response(
          JSON.stringify({
            jsonrpc: "2.0",
            id: 1,
            result: {
              context: { slot: 8010 },
              accounts: [{ pubkey: PublicKey.unique().toBase58(), account: { data: [makeDepB64(ownerPk), "base64"] } }],
              paginationKey: null,
            },
          }),
          { status: 200 }
        );
      },
    });
  }
  assert.equal(walletCalls, 210);
  const offersStillCached = await cacheMod.fetchCachedOffersServer({
    rpcUrl: "https://devnet.helius-rpc.com/?api-key=test",
    nowMs: 110_000,
    ttlMs: 30_000,
    fetchImpl: async () => {
      throw new Error("global offers cache must NOT be evicted by wallet queries");
    },
  });
  assert.equal(offersStillCached.cached, true);
  assert.equal(offersStillCached.data.length, 2);

  // 3. Truncated scan at maxPages does NOT poison cache or advance lastSlot
  cacheMod.clearOnchainMarketCache();
  let truncCalls = 0;
  const truncRes = await cacheMod.fetchCachedOffersServer({
    rpcUrl: "https://devnet.helius-rpc.com/?api-key=test",
    maxPages: 1,
    nowMs: 200_000,
    ttlMs: 60_000,
    fetchImpl: async () => {
      truncCalls += 1;
      return new Response(
        JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          result: {
            context: { slot: 9999 },
            accounts: [{ pubkey: pub1, account: { data: [makeOfferB64(1_000_000_000), "base64"] } }],
            paginationKey: "still_more_pages",
          },
        }),
        { status: 200 }
      );
    },
  });
  assert.equal(truncRes.truncated, true);
  assert.equal(truncRes.slot, null);
  // Immediately requesting again must NOT hit a poisoned cache
  await cacheMod.fetchCachedOffersServer({
    rpcUrl: "https://devnet.helius-rpc.com/?api-key=test",
    maxPages: 1,
    nowMs: 201_000,
    ttlMs: 60_000,
    fetchImpl: async () => {
      truncCalls += 1;
      return new Response(
        JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          result: {
            context: { slot: 9999 },
            accounts: [],
            paginationKey: null,
          },
        }),
        { status: 200 }
      );
    },
  });
  assert.equal(truncCalls, 2, "truncated result must not be cached");

  // 4. In-flight promise coalescing collapses concurrent cache misses into 1 upstream fetch
  cacheMod.clearOnchainMarketCache();
  let concurrentUpstream = 0;
  const slowFetch = async () => {
    concurrentUpstream += 1;
    await new Promise((r) => setTimeout(r, 30));
    return new Response(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        result: {
          context: { slot: 9100 },
          accounts: [{ pubkey: pub1, account: { data: [makeOfferB64(1_000_000_000), "base64"] } }],
          paginationKey: null,
        },
      }),
      { status: 200 }
    );
  };
  const [c1, c2, c3, c4] = await Promise.all([
    cacheMod.fetchCachedOffersServer({ rpcUrl: "https://devnet.helius-rpc.com/?api-key=test", fetchImpl: slowFetch, nowMs: 300_000 }),
    cacheMod.fetchCachedOffersServer({ rpcUrl: "https://devnet.helius-rpc.com/?api-key=test", fetchImpl: slowFetch, nowMs: 300_000 }),
    cacheMod.fetchCachedOffersServer({ rpcUrl: "https://devnet.helius-rpc.com/?api-key=test", fetchImpl: slowFetch, nowMs: 300_000 }),
    cacheMod.fetchCachedOffersServer({ rpcUrl: "https://devnet.helius-rpc.com/?api-key=test", fetchImpl: slowFetch, nowMs: 300_000 }),
  ]);
  assert.equal(concurrentUpstream, 1, "concurrent misses must coalesce into a single RPC fetch");
  assert.equal(c1.data.length, 1);
  assert.equal(c4.data.length, 1);

  // 5. /api/onchain/market rejects cross-origin requests (403)
  const crossMarketRes = await routeMod.GET(
    new Request("https://panoramaprotocol.com/api/onchain/market?kind=offers", {
      headers: { origin: "https://evil.example", "sec-fetch-site": "cross-site" },
    })
  );
  assert.equal(crossMarketRes.status, 403);

  // 6. M9: Server-only PANORAMA_MARKET_PROGRAM_ID & cluster skew safety (no 502 crash)
  const prevEnv = {
    SOLANA_CLUSTER: process.env.SOLANA_CLUSTER,
    NEXT_PUBLIC_SOLANA_CLUSTER: process.env.NEXT_PUBLIC_SOLANA_CLUSTER,
    NEXT_PUBLIC_PANORAMA_MARKET_PROGRAM_ID: process.env.NEXT_PUBLIC_PANORAMA_MARKET_PROGRAM_ID,
    PANORAMA_MARKET_PROGRAM_ID: process.env.PANORAMA_MARKET_PROGRAM_ID,
  };
  try {
    process.env.SOLANA_CLUSTER = "mainnet-beta";
    process.env.NEXT_PUBLIC_SOLANA_CLUSTER = "devnet";
    process.env.NEXT_PUBLIC_PANORAMA_MARKET_PROGRAM_ID = "6NSU4y7nZggS6xSj9k6ChFgyU2DyTBZpVCq74wjg2hKY";
    delete process.env.PANORAMA_MARKET_PROGRAM_ID;
    assert.equal(
      cacheMod.getServerMarketProgramId().toBase58(),
      "ANaRsxFPsw6CSfsHw9iAb9qa85fCswDwy2gntK5qEpzA"
    );

    const customServerPid = PublicKey.unique().toBase58();
    process.env.PANORAMA_MARKET_PROGRAM_ID = customServerPid;
    assert.equal(cacheMod.getServerMarketProgramId().toBase58(), customServerPid);
  } finally {
    for (const [k, v] of Object.entries(prevEnv)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
});

test("v5 audit M4: SolanaProvider polling transient retry, deferred history search, pre-expiry re-check & signTransaction priority", async () => {
  const solanaProviderMod = loadTsModule("providers/SolanaProvider.tsx");
  const providerSrc = fs.readFileSync(path.join(repoRoot, "providers", "SolanaProvider.tsx"), "utf8");

  // Prefer signTransaction + sendRawTransaction over signAndSendTransaction and stamp fresh blockhash
  const signTxIdx = providerSrc.indexOf('typeof activeWallet.provider.signTransaction === "function"');
  const signAndSendIdx = providerSrc.indexOf('typeof activeWallet.provider.signAndSendTransaction === "function"');
  assert.ok(signTxIdx > 0 && signAndSendIdx > signTxIdx, "must prefer signTransaction over signAndSendTransaction");
  assert.ok(providerSrc.includes("transaction.recentBlockhash = latest.blockhash;"));
  assert.ok(providerSrc.includes("transaction.lastValidBlockHeight = latest.lastValidBlockHeight;"));

  // 1. First 4 polls use searchTransactionHistory: false, poll 5 switches to true, survives transient 502 error
  const seenHistoryFlags = [];
  let attempt = 0;
  const res1 = await solanaProviderMod.confirmSignatureViaPolling(
    {
      getSignatureStatuses: async (_sigs, opts) => {
        attempt += 1;
        seenHistoryFlags.push(Boolean(opts?.searchTransactionHistory));
        if (attempt === 2) {
          throw new Error("HTTP 502 Bad Gateway");
        }
        if (attempt < 5) {
          return { value: [null] };
        }
        return { value: [{ confirmationStatus: "confirmed", err: null }] };
      },
      getBlockHeight: async () => 100,
    },
    { signature: "1".repeat(64), lastValidBlockHeight: 500 },
    "confirmed",
    { pollIntervalMs: 50, timeoutMs: 3000 }
  );
  assert.equal(res1.value.err, null);
  assert.deepEqual(seenHistoryFlags, [false, false, false, false, true]);

  // 2. Final archival re-check before declaring blockhash expiry succeeds if tx landed on last valid block
  let statusCalls = 0;
  const finalOpts = [];
  const res2 = await solanaProviderMod.confirmSignatureViaPolling(
    {
      getSignatureStatuses: async (_sigs, opts) => {
        statusCalls += 1;
        finalOpts.push(Boolean(opts?.searchTransactionHistory));
        if (statusCalls === 1) return { value: [null] };
        return { value: [{ confirmationStatus: "confirmed", err: null }] };
      },
      getBlockHeight: async () => 201, // already past lastValidBlockHeight=200
    },
    { signature: "1".repeat(64), lastValidBlockHeight: 200 },
    "confirmed",
    { pollIntervalMs: 50, timeoutMs: 2000 }
  );
  assert.equal(res2.value.err, null);
  assert.deepEqual(finalOpts, [false, true], "must run final searchTransactionHistory: true check before expiry");
});

test("v5 audit H27: getPrivySolanaAddress strictly rejects EVM 0x... wallets", () => {
  const roles = loadTsModule("lib/saasRoles.ts");
  const validSol = "6NSU4y7nZggS6xSj9k6ChFgyU2DyTBZpVCq74wjg2hKY";
  const evmAddr = "0x381CFAfe120c0c2fFB35Fdbb06791c4BfD61eEAb";

  // EVM primary wallet without linked Solana wallet must return "" (and ownerKey must not leak 0x...)
  const evmOnlyUser = {
    id: "did:privy:evm123",
    wallet: { address: evmAddr, chainType: "ethereum" },
    linkedAccounts: [{ type: "wallet", chainType: "ethereum", address: evmAddr }],
  };
  assert.equal(roles.getPrivySolanaAddress(evmOnlyUser), "");
  assert.equal(roles.getPrivyOwnerKey(evmOnlyUser), "privy:did:privy:evm123");

  // Unspecified chainType with 0x address must also return ""
  assert.equal(roles.getPrivySolanaAddress({ wallet: { address: evmAddr } }), "");

  // Valid Solana wallet returns cleanly
  assert.equal(
    roles.getPrivySolanaAddress({ wallet: { address: validSol, chainType: "solana" } }),
    validSol
  );
  assert.equal(
    roles.getPrivySolanaAddress({
      wallet: { address: evmAddr, chainType: "ethereum" },
      linkedAccounts: [{ type: "wallet", chainType: "solana", address: validSol }],
    }),
    validSol
  );
});

test("v5 audit H26 & M18 & L20: blind suppression privacy, loader visibility timer, cadence, headers, SPA cleanup & defaults", () => {
  // 1. ZeroCookieRetargetingPanel removes static salt, adds random salt + caps + clears state in finally + sanitizes ctaUrl
  const retargetSrc = fs.readFileSync(
    path.join(repoRoot, "components", "saas", "ZeroCookieRetargetingPanel.tsx"),
    "utf8"
  );
  assert.equal(retargetSrc.includes("ftdp-already-bought-v1"), false, "must remove static default salt");
  assert.ok(retargetSrc.includes("window.crypto?.getRandomValues"), "must generate random cryptographic salt");
  assert.ok(retargetSrc.includes("MIN_SUPPRESSION_SALT_LEN = 16"));
  assert.ok(retargetSrc.includes("MAX_SUPPRESSION_ROWS = 5_000"));
  assert.ok(retargetSrc.includes("MAX_SUPPRESSION_BYTES = 512 * 1024"));
  assert.ok(retargetSrc.includes("sanitizeExternalUrl(ctaUrl.trim())"));
  assert.ok(retargetSrc.includes("finally {\n      setSupRawInput(\"\")") || retargetSrc.includes('finally {\r\n      setSupRawInput("")'));

  // 2. panorama-display-loader.js sends suppressionHash & cohortPass in custom headers, NOT GET query string
  const loaderPath = path.join(repoRoot, "public", "embed", "panorama-display-loader.js");
  const loaderSrc = fs.readFileSync(loaderPath, "utf8");
  assert.equal(loaderSrc.includes("&suppressionHash="), false, "must NOT send suppressionHash in GET query string");
  assert.equal(loaderSrc.includes('"&cohortPass=" + encodeURIComponent(safeCohortPass)'), false);
  assert.ok(loaderSrc.includes('"X-Panorama-Suppression-Hash"'));
  assert.ok(loaderSrc.includes('"X-Panorama-Cohort-Pass"'));
  assert.ok(loaderSrc.includes("hasExplicitTelemetryConsent"));
  assert.ok(loaderSrc.includes("cfg.ftdpRetargeting === true"));
  assert.ok(loaderSrc.includes("isNullifierSuppressed(safeSuppressionHash"));
  assert.ok(loaderSrc.includes("resolveContextSlotForLoader({"));
  assert.ok(loaderSrc.includes("resolveAttentionTierLocal("));
  assert.ok(loaderSrc.includes("!document.contains(mount)"));
  assert.ok(loaderSrc.includes("subtree: true"));

  // 3. M18 runtime test: scroll cadence < 3 -> "no-scroll" and visibility timer credits ONLY visible time
  const loader = require(loaderPath);
  assert.equal(loader.classifyScrollCadence([]), "no-scroll");
  assert.equal(loader.classifyScrollCadence([400, 850]), "no-scroll");
  assert.equal(
    loader.buildSafeHumanSignals({
      activeReadBucket: "5-14s",
      scrollDepthBucket: "0-14%",
      cadenceClass: "no-scroll",
      visibleRatioBucket: "50-74%",
      piiFields: 0,
    })?.cadenceClass,
    "no-scroll"
  );

  // Runtime test of createCoarseReadingObserver: 1s visible -> 10s hidden -> 1s visible => ~2s visible ("0-4s"), NOT 11s ("5-14s")!
  const prevDoc = globalThis.document;
  const prevWin = globalThis.window;
  const prevNow = Date.now;
  try {
    let fakeNow = 1_000_000;
    Date.now = () => fakeNow;
    const listeners = {};
    globalThis.document = {
      visibilityState: "visible",
      addEventListener: (ev, fn) => {
        listeners[ev] = fn;
      },
      removeEventListener: (ev) => {
        delete listeners[ev];
      },
    };
    globalThis.window = {
      addEventListener: () => {},
      removeEventListener: () => {},
    };
    const obs = loader.createCoarseReadingObserver();
    // 2s visible -> transitions to hidden
    fakeNow += 2_000;
    globalThis.document.visibilityState = "hidden";
    listeners.visibilitychange();
    // 10s hidden -> transitions back to visible (must NOT credit 10s hidden time!)
    fakeNow += 10_000;
    globalThis.document.visibilityState = "visible";
    listeners.visibilitychange();
    // 1s visible -> snapshot (total visible = 3s / 13s = 23% -> "0-4s" and "0-49%")
    fakeNow += 1_000;
    const sigs = obs.snapshotAndClear();
    assert.equal(sigs.activeReadBucket, "0-4s", "hidden time must NOT be credited to activeReadBucket");
    assert.equal(sigs.visibleRatioBucket, "0-49%", "visible ratio must reflect 3s/13s (~23%), not 11s/13s");
    assert.equal(sigs.cadenceClass, "no-scroll");
  } finally {
    Date.now = prevNow;
    if (prevDoc === undefined) delete globalThis.document;
    else globalThis.document = prevDoc;
    if (prevWin === undefined) delete globalThis.window;
    else globalThis.window = prevWin;
  }

  // 4. L20: embedSnippet default union & ftdp-consent.json policyVersion alignment
  const embedSnippet = loadTsModule("lib/embedSnippet.ts");
  assert.equal(embedSnippet.DEFAULT_FTDP_UNION_ID, "ftdp-panorama-behavioral-ad-union");
  const defaultSnippet = embedSnippet.buildEmbedSnippet({
    publisherId: "pub_x",
    placementId: "slot_x",
    apiUrl: "https://panorama-market-api-production.up.railway.app",
  });
  assert.ok(defaultSnippet.includes('ftdpUnionId: "ftdp-panorama-behavioral-ad-union"'));
  const consentManifest = JSON.parse(
    fs.readFileSync(path.join(repoRoot, "public", ".well-known", "ftdp-consent.json"), "utf8")
  );
  assert.equal(consentManifest.policyVersion, "2026-04-v1");
});

test("v5 audit H28: /marketplace/protocol-status maps live data.totals & video ads forward decisionToken + quartile", () => {
  const analytics = loadTsModule("lib/marketAnalytics.ts");
  const norm = analytics.normalizeProtocolStatusSummary({
    updatedAt: "2026-12-27T00:00:00Z",
    totals: {
      eventsTotal: 142,
      proofsPending: 4,
      proofsVerified: 138,
      settlementIntentsPending: 2,
      settlementIntentsSettled: 136,
      campaignsActive: 9,
      placementsActive: 15,
    },
  });
  assert.equal(norm.hasLiveData, true);
  assert.equal(norm.events, 142);
  assert.equal(norm.verifiedProofs, 138);
  assert.equal(norm.proofsPending, 4);
  assert.equal(norm.settledIntents, 136);
  assert.equal(norm.pendingIntents, 2);
  assert.equal(norm.campaignsActive, 9);
  assert.equal(norm.placementsActive, 15);

  const statusPageSrc = fs.readFileSync(
    path.join(repoRoot, "app", "marketplace", "protocol-status", "page.tsx"),
    "utf8"
  );
  assert.ok(statusPageSrc.includes("normalizeProtocolStatusSummary"));
  assert.ok(statusPageSrc.includes("resolveSaasApiUrl()"));

  const videoPlayerSrc = fs.readFileSync(
    path.join(repoRoot, "components", "ad-network", "PanoramaCreatorVideoPlayer.tsx"),
    "utf8"
  );
  assert.ok(videoPlayerSrc.includes("slot.decisionToken"));
  assert.ok(videoPlayerSrc.includes("slot.decisionId"));
  assert.ok(videoPlayerSrc.includes("quartile: milestone"));

  const adCtxSrc = fs.readFileSync(
    path.join(repoRoot, "components", "ad-network", "PanoramaAdContext.tsx"),
    "utf8"
  );
  assert.ok(adCtxSrc.includes('adType: "video"'));
  assert.ok(adCtxSrc.includes("fetchVideoDecision"));
  assert.ok(adCtxSrc.includes("activeVideoDecision?.decisionToken"));
  assert.ok(adCtxSrc.includes("quartile: milestone"));
});

test("v5 audit M12-M15 & L16: hardened SaaS Studio panels, payoutWallet checks, logout token cleanup & ref stability", () => {
  const gridSrc = fs.readFileSync(path.join(repoRoot, "components", "saas", "AdsManagerGridPanel.tsx"), "utf8");
  assert.equal(gridSrc.includes("function csvSafeCell"), false);
  assert.ok(gridSrc.includes("disabled={Boolean(as.synthetic)}"));
  assert.ok(gridSrc.includes("CTA Button Label"));
  assert.ok(gridSrc.includes("Could not discard staged draft"));

  const drawerSrc = fs.readFileSync(path.join(repoRoot, "components", "saas", "AdsManagerProDrawer.tsx"), "utf8");
  assert.ok(drawerSrc.includes("setDaypartDays"));
  assert.ok(drawerSrc.includes("resolveScheduleIso"));
  assert.ok(drawerSrc.includes("sanitizeMediaUrl"));
  assert.ok(drawerSrc.includes("sanitizeExternalUrl"));
  assert.ok(drawerSrc.includes("handleDeleteSchedule"));

  const attrSrc = fs.readFileSync(path.join(repoRoot, "components", "saas", "CreatorAttributionPanel.tsx"), "utf8");
  assert.ok(attrSrc.includes("[cohortRole, cohortChannel, cohortTopic, cohortRevenue, cohortCreatorId]"));
  assert.ok(attrSrc.includes("reader.onerror"));
  assert.equal(attrSrc.includes("setRawEmailText(txt)"), false);

  const creativeSrc = fs.readFileSync(
    path.join(repoRoot, "components", "saas", "CreativeLibraryBanditPanel.tsx"),
    "utf8"
  );
  assert.ok(creativeSrc.includes("ALLOWED_CREATIVE_IMAGE_MIMES"));
  assert.ok(creativeSrc.includes("ALLOWED_CREATOR_VIDEO_MIMES"));
  assert.ok(creativeSrc.includes("sanitizeMediaUrl(varUrl.trim())"));

  const billingSrc = fs.readFileSync(path.join(repoRoot, "components", "saas", "TeamsBillingPanel.tsx"), "utf8");
  assert.ok(billingSrc.includes("sanitizeArweaveUrl"));
  assert.ok(billingSrc.includes("sanitizeSolscanTxUrl"));
  assert.equal(billingSrc.includes('|| "#"'), false, "must never render href='#' with target='_blank'");
  assert.ok(billingSrc.includes("/v1/advertiser/accounts/invites/accept"));
  assert.ok(billingSrc.includes("body: { token: pendingInviteToken }"));
  assert.ok(billingSrc.includes("window.location.hash"));
  assert.ok(billingSrc.includes("setInviteAcctId((prev) => prev || list[0].id)"));

  const creatorDashSrc = fs.readFileSync(path.join(repoRoot, "components", "saas", "CreatorDashboard.tsx"), "utf8");
  assert.ok(creatorDashSrc.includes("isNonZeroSolanaAddress(resolvedPayoutWallet)"));
  assert.ok(creatorDashSrc.includes("isNonZeroSolanaAddress(rawWallet)"));

  const pubDashSrc = fs.readFileSync(path.join(repoRoot, "components", "saas", "PublisherDashboard.tsx"), "utf8");
  assert.ok(pubDashSrc.includes("isNonZeroSolanaAddress(resolvedPayoutWallet)"));

  const saasHeaderSrc = fs.readFileSync(path.join(repoRoot, "components", "saas", "Header.tsx"), "utf8");
  assert.ok(saasHeaderSrc.includes("setSaasAuthTokenProvider(null)"));
  assert.ok(saasHeaderSrc.includes("setSaasIdentityTokenProvider(null)"));

  const authFormSrc = fs.readFileSync(path.join(repoRoot, "components", "saas", "AuthForm.tsx"), "utf8");
  assert.ok(authFormSrc.includes("setSaasAuthTokenProvider(null)"));
  assert.ok(authFormSrc.includes("setSaasIdentityTokenProvider(null)"));

  const eventsSrc = fs.readFileSync(path.join(repoRoot, "components", "saas", "EventsCpaDealRoomPanel.tsx"), "utf8");
  assert.ok(eventsSrc.includes("if (loadErrors.length > 0)"));

  const consentBoxSrc = fs.readFileSync(path.join(repoRoot, "components", "saas", "FtdpLegalConsentBox.tsx"), "utf8");
  assert.ok(consentBoxSrc.includes("onJurisdictionChangeRef"));
  assert.equal(consentBoxSrc.includes("purposes, onJurisdictionChange]"), false);
});

test("v5 audit M9-M11 & M19 & L16-L17: next.config.mjs CSP/dev-HSTS/discovery isolation, Marketplace UX & API URL parity", async () => {
  // 1. M19: next.config.mjs removes Helius from connect-src, gates HSTS & upgrade-insecure-requests on prod, isolates /.well-known & /llms.txt
  const nextMod = await import(pathToFileURL(path.join(repoRoot, "next.config.mjs")).href);
  const prevNodeEnv = process.env.NODE_ENV;
  try {
    process.env.NODE_ENV = "development";
    const devRules = await nextMod.default.headers();
    const devAppRule = devRules.find((r) => r.source.startsWith("/((?!embed/"));
    const devCsp = devAppRule.headers.find((h) => h.key === "Content-Security-Policy")?.value || "";
    assert.equal(devCsp.includes("helius-rpc.com"), false, "Helius must NOT be in browser connect-src");
    assert.equal(devCsp.includes("upgrade-insecure-requests"), false, "dev CSP must omit upgrade-insecure-requests");
    assert.equal(
      devAppRule.headers.find((h) => h.key === "Strict-Transport-Security"),
      undefined,
      "dev headers must omit HSTS"
    );

    process.env.NODE_ENV = "production";
    const prodRules = await nextMod.default.headers();
    const prodAppRule = prodRules.find((r) => r.source.startsWith("/((?!embed/"));
    const prodCsp = prodAppRule.headers.find((h) => h.key === "Content-Security-Policy")?.value || "";
    assert.ok(prodCsp.includes("upgrade-insecure-requests"), "prod CSP must include upgrade-insecure-requests");
    assert.ok(
      prodAppRule.headers.find((h) => h.key === "Strict-Transport-Security"),
      "prod headers must include HSTS"
    );
    assert.ok(prodAppRule.source.includes(".well-known"), "app rule must exclude /.well-known/");
    assert.ok(prodAppRule.source.includes("llms"), "app rule must exclude /llms.txt");
    const wellKnownRule = prodRules.find((r) => r.source === "/.well-known/:path*");
    assert.equal(wellKnownRule.headers.find((h) => h.key === "X-Frame-Options"), undefined);
  } finally {
    if (prevNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = prevNodeEnv;
  }

  // 2. M9 (UX): PUBLIC_MARKETPLACE_PATHS includes onchain, purchases, offers
  const mktHeaderSrc = fs.readFileSync(path.join(repoRoot, "components", "Header", "index.tsx"), "utf8");
  for (const p of ['"/marketplace/onchain"', '"/marketplace/purchases"', '"/marketplace/offers"']) {
    assert.ok(mktHeaderSrc.includes(p), `PUBLIC_MARKETPLACE_PATHS must include ${p}`);
  }

  // 3. M10: SplitterWalletPortal resolves payment mint ticker dynamically
  const portalMod = loadTsModule("components/marketplace/SplitterWalletPortal.tsx");
  assert.equal(portalMod.resolvePaymentMintSymbol("11111111111111111111111111111111"), "SOL");
  assert.equal(portalMod.resolvePaymentMintSymbol("EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v"), "USDC");
  assert.equal(portalMod.resolvePaymentMintSymbol("4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU"), "USDC");
  assert.equal(portalMod.resolvePaymentMintSymbol("DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263"), "SPL");

  // 4. M11: OfferItem fetches fresh nonce via useAccountNonce when !nonce
  const offerItemSrc = fs.readFileSync(path.join(repoRoot, "components", "OfferItem", "index.tsx"), "utf8");
  assert.ok(offerItemSrc.includes("useAccountNonce(address)"));
  assert.ok(offerItemSrc.includes("await fetchNonceAsync()"));

  // 5. L16 & L17: Cluster-aware SplitterLiveVisualizer & SelfServePortal, plus resolveSaasApiUrl() parity
  const vizSrc = fs.readFileSync(
    path.join(repoRoot, "components", "marketplace", "SplitterLiveVisualizer.tsx"),
    "utf8"
  );
  assert.ok(vizSrc.includes("solanaCluster"));
  assert.ok(vizSrc.includes("3qGLYEk9...ZYAXE"));
  assert.ok(vizSrc.includes("24Yy2Xnf...AnoVw"));

  for (const rel of [
    "components/marketplace/SelfServePortal.tsx",
    "app/marketplace/protocol-status/page.tsx",
    "components/marketplace/RevenueSplitsConsole.tsx",
    "components/marketplace/SplitterWalletPortal.tsx",
  ]) {
    const src = fs.readFileSync(path.join(repoRoot, rel), "utf8");
    assert.ok(src.includes("resolveSaasApiUrl()"), `${rel} must use resolveSaasApiUrl()`);
  }
});

test("Scaling S4-1: consolidated analytics polling (<=2 req/min/tab) and document.hidden pause across live boards", async () => {
  const analytics = loadTsModule("lib/marketAnalytics.ts");

  // 1. Runtime test: fetchDashboardSummary hits single GET /v1/analytics/dashboard-summary endpoint
  const fetchedUrls = [];
  const summary = await analytics.fetchDashboardSummary(
    { placementId: "slot_1", granularity: "hour" },
    {
      apiUrlOverride: "https://panorama-market-api-production.up.railway.app",
      fetchImpl: async (url) => {
        fetchedUrls.push(String(url));
        return new Response(
          JSON.stringify({
            data: {
              display: {
                updatedAt: "2026-12-28T00:00:00Z",
                totals: { impressions: 420, clicks: 19, proofsPending: 1, proofsVerified: 419 },
                placements: [],
                recent: [],
                campaignRollup: [],
                creativeRollup: [],
              },
              slo: {
                timestamp: "2026-12-28T00:00:00Z",
                kpis: {
                  eventsTotal: 439,
                  proofsPending: 1,
                  proofsVerified: 419,
                  pendingSettlementIntents: 0,
                  avgProofLagSec: 4,
                },
                targets: { avgProofLagSecLt: 30, pendingSettlementIntentsLt: 50 },
              },
              campaigns: [{ id: "cmp_1", name: "Launch", budget: 100, spend: 10, targetCpa: 2, status: "active" }],
              optimizerActions: [],
              attribution: [],
              reconciliation: [],
              disputes: [],
            },
          }),
          { status: 200 }
        );
      },
    }
  );
  assert.equal(fetchedUrls.length, 1, "fetchDashboardSummary must perform exactly 1 HTTP request");
  assert.ok(
    fetchedUrls[0].includes("/v1/analytics/dashboard-summary?placementId=slot_1&granularity=hour"),
    "fetchDashboardSummary must query /v1/analytics/dashboard-summary with filter params"
  );
  assert.equal(summary.display.totals.impressions, 420);
  assert.equal(summary.campaigns.length, 1);
  assert.equal(summary.slo?.kpis.eventsTotal, 439);

  // Non-404 errors must NOT trigger 7-way fallback storm
  let errFetchCount = 0;
  await assert.rejects(
    () =>
      analytics.fetchDashboardSummary(
        {},
        {
          apiUrlOverride: "https://panorama-market-api-production.up.railway.app",
          fetchImpl: async () => {
            errFetchCount += 1;
            return new Response(JSON.stringify({ message: "rate limited" }), { status: 429 });
          },
        }
      ),
    /dashboard summary failed \(429\)/
  );
  assert.equal(errFetchCount, 1);

  // 2. AnalyticsContent.tsx uses single fetchDashboardSummary at 30_000ms (<=2 req/min/tab, <5 req/min/tab) & pauses when hidden
  const analyticsContentSrc = fs.readFileSync(
    path.join(repoRoot, "app", "marketplace", "analytics", "components", "AnalyticsContent.tsx"),
    "utf8"
  );
  assert.ok(analyticsContentSrc.includes("fetchDashboardSummary(analyticsQuery"));
  assert.equal(analyticsContentSrc.includes("Promise.allSettled(["), false, "must eliminate 7-way parallel polling storm");
  assert.ok(analyticsContentSrc.includes("30_000"), "AnalyticsContent POLL_MS must default to 30_000 ms");
  assert.ok(analyticsContentSrc.includes("document.hidden"), "AnalyticsContent must pause polling when document.hidden");
  assert.ok(analyticsContentSrc.includes('"visibilitychange"'), "AnalyticsContent must resume cleanly on visibilitychange");
  assert.ok(analyticsContentSrc.includes("VISIBILITY_REFRESH_MIN_GAP_MS"), "visibilitychange resume must be throttled");

  // 3. DisplayAdAnalyticsLive.tsx defaults pollMs to 30000 and pauses when document.hidden
  const liveAdSrc = fs.readFileSync(
    path.join(repoRoot, "components", "ad-network", "DisplayAdAnalyticsLive.tsx"),
    "utf8"
  );
  assert.ok(liveAdSrc.includes("pollMs = 30000"), "DisplayAdAnalyticsLive must default pollMs to 30000");
  assert.equal(liveAdSrc.includes("pollMs = 4000"), false);
  assert.ok(liveAdSrc.includes("document.hidden"));
  assert.ok(liveAdSrc.includes('"visibilitychange"'));

  // DemoLivePage must not override DisplayAdAnalyticsLive back down to 4000ms
  const demoLiveSrc = fs.readFileSync(
    path.join(repoRoot, "app", "(marketing)", "demo", "DemoLivePage.tsx"),
    "utf8"
  );
  assert.equal(demoLiveSrc.includes("pollMs={4000}"), false);
  assert.ok(demoLiveSrc.includes("pollMs={30000}"));

  // 4. protocol-status/page.tsx defaults RAW_POLL_MS to 30000 (min 10000) and pauses when document.hidden
  const statusSrc = fs.readFileSync(
    path.join(repoRoot, "app", "marketplace", "protocol-status", "page.tsx"),
    "utf8"
  );
  assert.ok(statusSrc.includes("NEXT_PUBLIC_PROTOCOL_STATUS_POLL_MS || 30000"));
  assert.ok(statusSrc.includes("RAW_POLL_MS >= 10000 ? RAW_POLL_MS : 30000"));
  assert.equal(statusSrc.includes("RAW_POLL_MS >= 3000"), false);
  assert.ok(statusSrc.includes("document.hidden"));
  assert.ok(statusSrc.includes('"visibilitychange"'));

  // 5. AdAnalyticsDashboard.tsx defaults to 30_000 and pauses when document.hidden
  const adAnalyticsSrc = fs.readFileSync(
    path.join(repoRoot, "app", "marketplace", "ad-analytics", "components", "AdAnalyticsDashboard.tsx"),
    "utf8"
  );
  assert.ok(adAnalyticsSrc.includes("30_000"));
  assert.ok(adAnalyticsSrc.includes("document.hidden"));
  assert.ok(adAnalyticsSrc.includes('"visibilitychange"'));
});

test("Scaling S4-2: <60 KB WebP assets, legacy PNG rewrites, minified embed loader, lib/cdnAssets.ts & R2 SigV4 uploader", async () => {
  // 1. Every converted WebP exists and is strictly < 60,000 bytes; multi-MB source PNGs removed
  const expectedWebps = [
    "public/demo/adexample.webp",
    "public/demo/crypto-display-ad-demo.webp",
    "public/demo/topnews-degen.webp",
    "public/demo/topnews-denizen.webp",
    "public/media/panorama-creator-deal-poster.webp",
    "public/media/panorama-master-flow-poster.webp",
  ];
  for (const rel of expectedWebps) {
    const abs = path.join(repoRoot, rel);
    assert.equal(fs.existsSync(abs), true, `Missing optimized WebP asset: ${rel}`);
    const bytes = fs.statSync(abs).size;
    assert.ok(bytes > 0 && bytes < 60_000, `${rel} must be strictly < 60 KB (actual: ${bytes} bytes)`);
    const legacyPng = abs.replace(/\.webp$/, ".png");
    assert.equal(fs.existsSync(legacyPng), false, `Multi-MB legacy PNG should be removed: ${rel.replace(/\.webp$/, ".png")}`);
  }

  // 2. next.config.mjs rewrites() maps all 6 legacy .png paths to .webp
  const nextMod = await import(pathToFileURL(path.join(repoRoot, "next.config.mjs")).href);
  const rewrites = await nextMod.default.rewrites();
  assert.ok(Array.isArray(rewrites) && rewrites.length >= 6);
  for (const rel of expectedWebps) {
    const webpRoute = "/" + rel.replace(/^public\//, "");
    const pngRoute = webpRoute.replace(/\.webp$/, ".png");
    const match = rewrites.find((r) => r.source === pngRoute && r.destination === webpRoute);
    assert.ok(match, `next.config.mjs rewrites() must map ${pngRoute} -> ${webpRoute}`);
  }

  // 3. Minified panorama-display-loader.min.js is smaller, syntax-clean, exports identical helpers & passes core checks
  const origLoaderPath = path.join(repoRoot, "public", "embed", "panorama-display-loader.js");
  const minLoaderPath = path.join(repoRoot, "public", "embed", "panorama-display-loader.min.js");
  assert.equal(fs.existsSync(minLoaderPath), true, "public/embed/panorama-display-loader.min.js must exist");
  const origBytes = fs.statSync(origLoaderPath).size;
  const minBytes = fs.statSync(minLoaderPath).size;
  assert.ok(minBytes > 1000 && minBytes < origBytes, `Minified loader (${minBytes}B) must be smaller than original (${origBytes}B)`);

  const minSrc = fs.readFileSync(minLoaderPath, "utf8");
  assert.equal(/\binnerHTML\b/.test(minSrc), false, "minified loader must not use innerHTML");
  const origLoader = require(origLoaderPath);
  const minLoader = require(minLoaderPath);
  assert.deepEqual(Object.keys(minLoader).sort(), Object.keys(origLoader).sort());
  assert.equal(minLoader.sanitizeHttpUrl("javascript:alert(1)"), "");
  assert.equal(minLoader.sanitizeHttpUrl("https://topnews.network/crypto"), "https://topnews.network/crypto");
  assert.equal(
    minLoader.resolveAssetUrl("/demo/adexample.webp", "https://cdn.panoramaprotocol.com"),
    "https://cdn.panoramaprotocol.com/demo/adexample.webp"
  );
  assert.equal(
    minLoader.isFtdpSignalAllowed({ impressionOk: true, consent: true, cfgFtdpEnabled: true, cfgConsentGranted: true }),
    true
  );

  // 4. lib/cdnAssets.ts safe CDN resolution & fallback
  const cdn = loadTsModule("lib/cdnAssets.ts");
  const prevCdn = process.env.NEXT_PUBLIC_CDN_BASE_URL;
  const prevR2 = process.env.NEXT_PUBLIC_R2_PUBLIC_BASE_URL;
  try {
    delete process.env.NEXT_PUBLIC_CDN_BASE_URL;
    delete process.env.NEXT_PUBLIC_R2_PUBLIC_BASE_URL;
    assert.equal(cdn.resolveCdnAssetUrl("/demo/adexample.webp"), "/demo/adexample.webp");
    assert.equal(cdn.resolveCdnAssetUrl("demo/adexample.webp"), "/demo/adexample.webp");
    assert.equal(cdn.resolveCdnAssetUrl("javascript:alert(1)"), "");
    assert.equal(cdn.resolveCdnAssetUrl("//evil.example/a.webp"), "");
    assert.equal(cdn.resolveCdnAssetUrl("/demo/../secret.webp"), "");

    process.env.NEXT_PUBLIC_CDN_BASE_URL = "https://cdn.panoramaprotocol.com/";
    assert.equal(
      cdn.resolveCdnAssetUrl("/demo/adexample.webp"),
      "https://cdn.panoramaprotocol.com/demo/adexample.webp"
    );

    // Reject insecure http:// CDN base and fall back cleanly to local path
    process.env.NEXT_PUBLIC_CDN_BASE_URL = "http://insecure.example";
    assert.equal(cdn.resolveCdnAssetUrl("/demo/adexample.webp"), "/demo/adexample.webp");

    // R2 fallback env var works when NEXT_PUBLIC_CDN_BASE_URL is unset
    delete process.env.NEXT_PUBLIC_CDN_BASE_URL;
    process.env.NEXT_PUBLIC_R2_PUBLIC_BASE_URL = "https://pub-r2.panoramaprotocol.com";
    assert.equal(
      cdn.resolveCdnAssetUrl("/media/panorama-master-flow-poster.webp"),
      "https://pub-r2.panoramaprotocol.com/media/panorama-master-flow-poster.webp"
    );
  } finally {
    if (prevCdn === undefined) delete process.env.NEXT_PUBLIC_CDN_BASE_URL;
    else process.env.NEXT_PUBLIC_CDN_BASE_URL = prevCdn;
    if (prevR2 === undefined) delete process.env.NEXT_PUBLIC_R2_PUBLIC_BASE_URL;
    else process.env.NEXT_PUBLIC_R2_PUBLIC_BASE_URL = prevR2;
  }

  // 5. Cloudflare R2 upload script collects targets & signs valid AWS SigV4 requests
  const r2Mod = await import(pathToFileURL(path.join(repoRoot, "scripts", "upload-static-to-r2.mjs")).href);
  const targets = r2Mod.collectUploadTargets(repoRoot);
  assert.ok(targets.some((t) => t.objectKey === "demo/adexample.webp" && t.contentType === "image/webp"));
  assert.ok(targets.some((t) => t.objectKey === "media/panorama-master-flow.mp4" && t.contentType === "video/mp4"));
  assert.ok(targets.some((t) => t.objectKey === "embed/panorama-display-loader.js"));
  assert.ok(targets.some((t) => t.objectKey === "embed/panorama-display-loader.min.js"));
  for (const t of targets) {
    if (t.objectKey.startsWith("embed/panorama-display-loader")) {
      assert.equal(
        t.cacheControl,
        "public, max-age=60, s-maxage=300, stale-while-revalidate=3600"
      );
    } else {
      assert.equal(t.cacheControl, "public, max-age=31536000, immutable");
    }
  }
  const signed = r2Mod.signAwsV4Request({
    endpoint: "https://acct123.r2.cloudflarestorage.com",
    bucket: "panorama-static",
    objectKey: "demo/adexample.webp",
    body: Buffer.from("webp-bytes"),
    contentType: "image/webp",
    accessKeyId: "AKIA_TEST",
    secretAccessKey: "SECRET_TEST",
    now: new Date("2026-12-28T00:00:00Z"),
  });
  assert.equal(signed.url, "https://acct123.r2.cloudflarestorage.com/panorama-static/demo/adexample.webp");
  assert.match(signed.headers.Authorization, /^AWS4-HMAC-SHA256 Credential=AKIA_TEST\/20261228\/auto\/s3\/aws4_request/);
  assert.equal(signed.headers["Cache-Control"], "public, max-age=31536000, immutable");
});

test("Scaling S4-3: RPC read-only L1+L2 cache, Upstash Redis rate limiting, maxDuration=30 & resumable market cache", async () => {
  // 1. Both API route handlers export maxDuration = 30
  const sharedCache = new Map();
  const upstash = loadTsModule("lib/server/upstashRedis.ts", sharedCache);
  const proxy = loadTsModule("lib/server/solanaRpcProxy.ts", sharedCache);
  const marketCache = loadTsModule("lib/server/onchainMarketCache.ts", sharedCache);
  const rpcRoute = loadTsModule("app/api/solana/rpc/route.ts", sharedCache);
  const marketRoute = loadTsModule("app/api/onchain/market/route.ts", sharedCache);
  const { PublicKey } = require("@solana/web3.js");

  assert.equal(rpcRoute.maxDuration, 30, "/api/solana/rpc must export maxDuration = 30");
  assert.equal(marketRoute.maxDuration, 30, "/api/onchain/market must export maxDuration = 30");
  assert.equal(proxy.RPC_CACHE_TTL_GENESIS_HASH_SEC, 86_400);
  assert.equal(proxy.RPC_CACHE_TTL_RENT_EXEMPTION_SEC, 3_600);
  assert.equal(proxy.RPC_CACHE_TTL_ACCOUNT_INFO_SEC, 10);

  // Build in-memory mock Upstash Redis client to verify L2 cache + distributed rate limits
  const kvStore = new Map();
  const rateStore = new Map();
  const mockRedisStats = { getCalls: 0, setCalls: 0, incrCalls: 0 };
  const mockUpstash = {
    async getJson(key) {
      mockRedisStats.getCalls += 1;
      return kvStore.has(key) ? JSON.parse(kvStore.get(key)) : null;
    },
    async setJson(key, value) {
      mockRedisStats.setCalls += 1;
      kvStore.set(key, JSON.stringify(value));
      return true;
    },
    async incrWindow(key, windowSec) {
      mockRedisStats.incrCalls += 1;
      const next = (rateStore.get(key) || 0) + 1;
      rateStore.set(key, next);
      return { count: next, ttlSec: windowSec };
    },
  };

  const prevVercelEnv = process.env.VERCEL;
  try {
    process.env.VERCEL = "1";
    upstash.setUpstashClientForTests(mockUpstash);
    proxy.resetSolanaRpcProxyRateLimits();
    proxy.resetSolanaRpcProxyCache();
    marketCache.clearOnchainMarketCache();

    const makeRpcReq = (id, method, params, ip = "198.51.100.77") =>
      new Request("https://panoramaprotocol.com/api/solana/rpc", {
        method: "POST",
        headers: {
          origin: "https://panoramaprotocol.com",
          "x-vercel-forwarded-for": ip,
          "content-type": "application/json",
        },
        body: JSON.stringify({ jsonrpc: "2.0", id, method, params }),
      });

    // 2a. getGenesisHash: 1 upstream call across L1 hit AND cold L1 -> L2 Upstash hit!
    let genesisUpstream = 0;
    const genesisFetch = async () => {
      genesisUpstream += 1;
      return new Response(
        JSON.stringify({ jsonrpc: "2.0", id: 1, result: "5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d" }),
        { status: 200 }
      );
    };
    const g1 = await proxy.handleSolanaRpcProxyRequest(makeRpcReq(1, "getGenesisHash", []), {
      upstreamUrl: "https://mainnet.helius-rpc.com/?api-key=secret",
      fetchImpl: genesisFetch,
      nowMs: 1_000_000,
    });
    const g2 = await proxy.handleSolanaRpcProxyRequest(makeRpcReq(2, "getGenesisHash", []), {
      upstreamUrl: "https://mainnet.helius-rpc.com/?api-key=secret",
      fetchImpl: genesisFetch,
      nowMs: 1_001_000,
    });
    assert.equal(g1.headers.get("X-Panorama-Rpc-Cache"), "MISS");
    assert.equal(g2.headers.get("X-Panorama-Rpc-Cache"), "HIT");
    assert.equal((await g2.json()).id, 2);
    assert.equal(genesisUpstream, 1, "getGenesisHash must only call upstream once across repeated hits");

    // Simulate cold Vercel instance (clear L1): must hit Upstash L2 with 0 new upstream calls!
    proxy.resetSolanaRpcProxyCache();
    const g3 = await proxy.handleSolanaRpcProxyRequest(makeRpcReq(3, "getGenesisHash", []), {
      upstreamUrl: "https://mainnet.helius-rpc.com/?api-key=secret",
      fetchImpl: genesisFetch,
      nowMs: 1_002_000,
    });
    assert.equal(g3.headers.get("X-Panorama-Rpc-Cache"), "HIT");
    assert.equal(genesisUpstream, 1, "cold L1 must hydrate getGenesisHash from Upstash L2");

    // 2b. getMinimumBalanceForRentExemption keyed by byte length
    let rentUpstream = 0;
    const rentFetch = async (_u, init) => {
      rentUpstream += 1;
      const body = JSON.parse(init.body);
      return new Response(
        JSON.stringify({ jsonrpc: "2.0", id: body.id, result: body.params[0] * 6960 }),
        { status: 200 }
      );
    };
    const r128a = await proxy.handleSolanaRpcProxyRequest(
      makeRpcReq(10, "getMinimumBalanceForRentExemption", [128]),
      { upstreamUrl: "https://mainnet.helius-rpc.com/?api-key=secret", fetchImpl: rentFetch, nowMs: 2_000_000 }
    );
    const r128b = await proxy.handleSolanaRpcProxyRequest(
      makeRpcReq(11, "getMinimumBalanceForRentExemption", [128]),
      { upstreamUrl: "https://mainnet.helius-rpc.com/?api-key=secret", fetchImpl: rentFetch, nowMs: 2_005_000 }
    );
    const r256 = await proxy.handleSolanaRpcProxyRequest(
      makeRpcReq(12, "getMinimumBalanceForRentExemption", [256]),
      { upstreamUrl: "https://mainnet.helius-rpc.com/?api-key=secret", fetchImpl: rentFetch, nowMs: 2_006_000 }
    );
    assert.equal(r128a.headers.get("X-Panorama-Rpc-Cache"), "MISS");
    assert.equal(r128b.headers.get("X-Panorama-Rpc-Cache"), "HIT");
    assert.equal(r256.headers.get("X-Panorama-Rpc-Cache"), "MISS");
    assert.equal(rentUpstream, 2, "same byteLen hits cache; different byteLen fetches cleanly");

    // 2c. getAccountInfo cached for 10s TTL and keyed by pubkey + encoding/commitment
    const acctPk = PublicKey.unique().toBase58();
    let acctUpstream = 0;
    const acctFetch = async () => {
      acctUpstream += 1;
      return new Response(
        JSON.stringify({ jsonrpc: "2.0", id: 1, result: { context: { slot: 100 + acctUpstream }, value: null } }),
        { status: 200 }
      );
    };
    const a1 = await proxy.handleSolanaRpcProxyRequest(
      makeRpcReq(20, "getAccountInfo", [acctPk, { encoding: "base64", commitment: "confirmed" }]),
      { upstreamUrl: "https://mainnet.helius-rpc.com/?api-key=secret", fetchImpl: acctFetch, nowMs: 3_000_000 }
    );
    const a2 = await proxy.handleSolanaRpcProxyRequest(
      makeRpcReq(21, "getAccountInfo", [acctPk, { encoding: "base64", commitment: "confirmed" }]),
      { upstreamUrl: "https://mainnet.helius-rpc.com/?api-key=secret", fetchImpl: acctFetch, nowMs: 3_005_000 }
    );
    assert.equal(a1.headers.get("X-Panorama-Rpc-Cache"), "MISS");
    assert.equal(a2.headers.get("X-Panorama-Rpc-Cache"), "HIT");
    assert.equal(acctUpstream, 1, "getAccountInfo within 10s TTL must hit cache");

    // After 10s TTL expires (and L2 TTL simulated expired), upstream is called again
    kvStore.clear();
    const a3 = await proxy.handleSolanaRpcProxyRequest(
      makeRpcReq(22, "getAccountInfo", [acctPk, { encoding: "base64", commitment: "confirmed" }]),
      { upstreamUrl: "https://mainnet.helius-rpc.com/?api-key=secret", fetchImpl: acctFetch, nowMs: 3_011_000 }
    );
    assert.equal(a3.headers.get("X-Panorama-Rpc-Cache"), "MISS");
    assert.equal(acctUpstream, 2);

    // 2d. Upstash Redis backs distributed per-IP rate limiting
    assert.ok(mockRedisStats.incrCalls > 0, "RPC proxy must use Upstash incrWindow for distributed rate limiting");
    const rl1 = await proxy.handleSolanaRpcProxyRequest(
      makeRpcReq(30, "getSlot", [], "198.51.100.201"),
      {
        rateLimitMax: 2,
        nowMs: 4_000_000,
        fetchImpl: async () => new Response(JSON.stringify({ jsonrpc: "2.0", id: 30, result: 1 }), { status: 200 }),
      }
    );
    const rl2 = await proxy.handleSolanaRpcProxyRequest(
      makeRpcReq(31, "getSlot", [], "198.51.100.201"),
      {
        rateLimitMax: 2,
        nowMs: 4_000_000,
        fetchImpl: async () => new Response(JSON.stringify({ jsonrpc: "2.0", id: 31, result: 2 }), { status: 200 }),
      }
    );
    const rl3 = await proxy.handleSolanaRpcProxyRequest(
      makeRpcReq(32, "getSlot", [], "198.51.100.201"),
      {
        rateLimitMax: 2,
        nowMs: 4_000_000,
        fetchImpl: async () => { throw new Error("must not call upstream when Upstash rate limit exceeded"); },
      }
    );
    assert.equal(rl1.status, 200);
    assert.equal(rl2.status, 200);
    assert.equal(rl3.status, 429);

    // 3. onchainMarketCache: default maxPages=100, ONCHAIN_MARKET_MAX_PAGES override, Upstash L2 & resumable large scan
    assert.equal(marketCache.DEFAULT_ONCHAIN_MARKET_MAX_PAGES, 100);
    const prevMaxPages = process.env.ONCHAIN_MARKET_MAX_PAGES;
    try {
      delete process.env.ONCHAIN_MARKET_MAX_PAGES;
      assert.equal(marketCache.resolveOnchainMarketMaxPages(), 100);
      process.env.ONCHAIN_MARKET_MAX_PAGES = "150";
      assert.equal(marketCache.resolveOnchainMarketMaxPages(), 150);
    } finally {
      if (prevMaxPages === undefined) delete process.env.ONCHAIN_MARKET_MAX_PAGES;
      else process.env.ONCHAIN_MARKET_MAX_PAGES = prevMaxPages;
    }

    kvStore.clear();
    marketCache.clearOnchainMarketCache();
    const programId = "6NSU4y7nZggS6xSj9k6ChFgyU2DyTBZpVCq74wjg2hKY";
    const disc = crypto.createHash("sha256").update("account:Offer").digest().subarray(0, 8);
    const configHash = crypto.createHash("sha256").update("panorama-market-v1").digest();
    const [marketConfigPda] = PublicKey.findProgramAddressSync(
      [Buffer.from("market_config"), configHash],
      new PublicKey(programId)
    );
    const makeOfferB64 = (lamports) => {
      const buf = Buffer.alloc(250);
      disc.copy(buf, 0);
      marketConfigPda.toBuffer().copy(buf, 8);
      buf.writeBigUInt64LE(BigInt(lamports), 136);
      PublicKey.default.toBuffer().copy(buf, 144);
      buf[232] = 1;
      return buf.toString("base64");
    };

    const pubP1 = PublicKey.unique().toBase58();
    const pubP2 = PublicKey.unique().toBase58();
    const seenCursors = [];
    const resumeFetch = async (_url, init) => {
      const body = JSON.parse(init.body);
      const cursor = body.params[1].paginationKey ?? null;
      seenCursors.push(cursor);
      if (!cursor) {
        return new Response(
          JSON.stringify({
            jsonrpc: "2.0",
            id: 1,
            result: {
              context: { slot: 12000 },
              accounts: [{ pubkey: pubP1, account: { data: [makeOfferB64(1_000_000_000), "base64"] } }],
              paginationKey: "resume_cursor_2",
            },
          }),
          { status: 200 }
        );
      }
      assert.equal(cursor, "resume_cursor_2");
      return new Response(
        JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          result: {
            context: { slot: 12001 },
            accounts: [{ pubkey: pubP2, account: { data: [makeOfferB64(2_000_000_000), "base64"] } }],
            paginationKey: null,
          },
        }),
        { status: 200 }
      );
    };

    // Request 1 hits maxPages=1 -> persists partial snapshot + nextPaginationKey without advancing lastSlot
    const step1 = await marketCache.fetchCachedOffersServer({
      rpcUrl: "https://devnet.helius-rpc.com/?api-key=test",
      maxPages: 1,
      nowMs: 5_000_000,
      ttlMs: 30_000,
      fetchImpl: resumeFetch,
    });
    assert.equal(step1.truncated, true);
    assert.equal(step1.slot, null);
    assert.equal(step1.nextPaginationKey, "resume_cursor_2");
    assert.equal(step1.data.length, 1);

    // Simulate cold Vercel instance (clear L1): Request 2 hydrates partial snapshot from Upstash L2 & resumes from cursor 2!
    marketCache.clearOnchainMarketCache();
    const step2 = await marketCache.fetchCachedOffersServer({
      rpcUrl: "https://devnet.helius-rpc.com/?api-key=test",
      maxPages: 1,
      nowMs: 5_001_000,
      ttlMs: 30_000,
      fetchImpl: resumeFetch,
    });
    assert.equal(step2.truncated, undefined);
    assert.equal(step2.data.length, 2, "resumed scan must merge persisted page 1 with page 2");
    assert.deepEqual(seenCursors, [null, "resume_cursor_2"]);

    // Request 3 on cold L1 hydrates completed snapshot from Upstash L2 with 0 upstream calls!
    marketCache.clearOnchainMarketCache();
    const step3 = await marketCache.fetchCachedOffersServer({
      rpcUrl: "https://devnet.helius-rpc.com/?api-key=test",
      maxPages: 1,
      nowMs: 5_005_000,
      ttlMs: 30_000,
      fetchImpl: async () => {
        throw new Error("completed snapshot in Upstash L2 must serve without RPC calls");
      },
    });
    assert.equal(step3.cached, true);
    assert.equal(step3.data.length, 2);
  } finally {
    if (prevVercelEnv === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = prevVercelEnv;
    upstash.setUpstashClientForTests(null);
    proxy.resetSolanaRpcProxyRateLimits();
    proxy.resetSolanaRpcProxyCache();
    marketCache.clearOnchainMarketCache();
  }
});

test("Scaling S4-4: AdvertiserDashboard & SavedAudiencesPanel lazy-load heavy tab panels via next/dynamic", () => {
  const advSrc = fs.readFileSync(
    path.join(repoRoot, "components", "saas", "AdvertiserDashboard.tsx"),
    "utf8"
  );
  assert.ok(advSrc.includes('import dynamic from "next/dynamic"'));
  assert.ok(advSrc.includes('import type { AdAccountRecord } from "@/components/saas/TeamsBillingPanel"'));
  assert.ok(advSrc.includes("function TabLoadingFallback()"));

  const lazyPanels = [
    "AdsManagerGridPanel",
    "AutomatedRulesPanel",
    "ClickBountiesPanel",
    "CreativeLibraryBanditPanel",
    "AuditReceiptsPanel",
    "CreatorAttributionPanel",
    "EventsCpaDealRoomPanel",
    "SavedAudiencesPanel",
    "TeamsBillingPanel",
    "HumanTrafficAuditCard",
  ];
  for (const panel of lazyPanels) {
    assert.ok(
      advSrc.includes(`const ${panel} = dynamic(`),
      `AdvertiserDashboard must lazy-load ${panel} via next/dynamic`
    );
    assert.equal(
      new RegExp(`import\\s*\\{[^}]*\\b${panel}\\b`).test(advSrc),
      false,
      `AdvertiserDashboard must not statically import ${panel}`
    );
  }

  const savedAudSrc = fs.readFileSync(
    path.join(repoRoot, "components", "saas", "SavedAudiencesPanel.tsx"),
    "utf8"
  );
  assert.ok(savedAudSrc.includes('import dynamic from "next/dynamic"'));
  assert.ok(savedAudSrc.includes("const ZeroCookieRetargetingPanel = dynamic("));
  assert.equal(
    /import\s*\{[^}]*\bZeroCookieRetargetingPanel\b/.test(savedAudSrc),
    false,
    "SavedAudiencesPanel must lazy-load ZeroCookieRetargetingPanel via next/dynamic"
  );
});

test("FTDP v1.7.0 Free Compliance Suite snippet in app/layout.js, CSP headers, and manifest deploymentId parity", async () => {
  const layoutSrc = fs.readFileSync(path.join(repoRoot, "app", "layout.js"), "utf8");
  assert.ok(layoutSrc.includes('import Script from "next/script"'));
  assert.ok(layoutSrc.includes('src="https://fairtradedata.org/sdk/ftdp-snippet.js"'));
  assert.ok(layoutSrc.includes('id="ftdp-init"'));
  assert.ok(layoutSrc.includes('strategy="afterInteractive"'));
  assert.ok(layoutSrc.includes("https://ftdp-node-production.up.railway.app"));
  assert.ok(layoutSrc.includes("0x2d3cfdb77981f7a74f6868c91bbe65ec4e5973dcca55fb25ea8212d7ee1fdd78"));
  assert.ok(layoutSrc.includes("dga7yi2pqYoMghGa21GrikdGiHNXZirx9gKSHfGRFmr"));
  assert.ok(layoutSrc.includes('namespace: "panoramaprotocol.com"'));
  assert.ok(layoutSrc.includes('consentFlags: "11"'));
  assert.ok(layoutSrc.includes('payoutRail: "solana-usdc"'));
  assert.ok(layoutSrc.includes('plan: "free-community"'));
  assert.ok(layoutSrc.includes('policyVersion: "2026-04-v1"'));
  assert.ok(layoutSrc.includes('jurisdiction: "AUTO"'));
  assert.ok(layoutSrc.includes('defaultListSlug: "default-contacts"'));
  assert.ok(layoutSrc.includes("window.FTDP.init("), "init script must wait for window.FTDP.init before invoking");
  assert.equal(layoutSrc.includes("REPLACE_WITH_SOLANA_WALLET"), false);

  const manifest = JSON.parse(
    fs.readFileSync(path.join(repoRoot, "public", ".well-known", "ftdp-consent.json"), "utf8")
  );
  assert.equal(
    manifest.deploymentId,
    "0x2d3cfdb77981f7a74f6868c91bbe65ec4e5973dcca55fb25ea8212d7ee1fdd78"
  );

  const nextMod = await import(pathToFileURL(path.join(repoRoot, "next.config.mjs")).href);
  const rules = await nextMod.default.headers();
  const appRule = rules.find((r) => r.source.includes("(?!embed/"));
  const appCsp = appRule.headers.find((h) => h.key === "Content-Security-Policy")?.value || "";
  assert.match(appCsp, /script-src[^;]*https:\/\/fairtradedata\.org/);
  assert.match(appCsp, /connect-src[^;]*https:\/\/ftdp-node-production\.up\.railway\.app/);

  const staticEmbedRule = rules.find((r) => r.source === "/embed/commentprotocol-stars-panorama.html");
  const staticCsp = staticEmbedRule.headers.find((h) => h.key === "Content-Security-Policy")?.value || "";
  assert.ok(staticCsp.includes("script-src 'none'"));
});

test("v6 Swarm Audit Remediation (F4): C9/M18 FTDP root hardening & CSP, H1/L8/L9 analytics & UI, H21/H22/L9 CDN/R2, H23/H24/M17 Redis/RPC/MarketCache & L10 parity", async () => {
  const vm = await import("node:vm");
  const { PublicKey } = require("@solana/web3.js");

  // -------------------------------------------------------------------------
  // 1. C9 & M18: Root app/layout.js FTDP hardening, data-ftdp-ignore & CSP
  // -------------------------------------------------------------------------
  const layoutSrc = fs.readFileSync(path.join(repoRoot, "app", "layout.js"), "utf8");
  assert.ok(layoutSrc.includes('src="https://fairtradedata.org/sdk/ftdp-snippet.js"'));
  assert.ok(layoutSrc.includes('crossOrigin="anonymous"'));
  assert.ok(layoutSrc.includes("integrity={FTDP_SNIPPET_INTEGRITY || undefined}"));
  assert.ok(layoutSrc.includes("NEXT_PUBLIC_FTDP_SNIPPET_INTEGRITY"));
  assert.ok(layoutSrc.includes('policyVersion: "2026-04-v1"'));
  assert.ok(layoutSrc.includes("isProtectedRoute"));
  assert.ok(layoutSrc.includes("globalPrivacyControl"));

  // Execute the actual FTDP_INIT_SCRIPT template across marketing, /saas/*, /marketplace/*, and GPC=true
  const cfgMatch = layoutSrc.match(/const FTDP_INIT_CONFIG = (\{[\s\S]*?\n\});/);
  assert.ok(cfgMatch, "FTDP_INIT_CONFIG must be present in app/layout.js");
  const scriptTplMatch = layoutSrc.match(/const FTDP_INIT_SCRIPT = `([\s\S]*?)`;/);
  assert.ok(scriptTplMatch, "FTDP_INIT_SCRIPT template must be present in app/layout.js");

  const runInitInSandbox = (pathname, gpc) => {
    const sampleCfg = {
      endpoint: "https://ftdp-node-production.up.railway.app",
      deploymentId: "0x2d3cfdb77981f7a74f6868c91bbe65ec4e5973dcca55fb25ea8212d7ee1fdd78",
      namespace: "panoramaprotocol.com",
      consentFlags: "11",
      payoutRail: "solana-usdc",
      contributorSolanaWallet: "dga7yi2pqYoMghGa21GrikdGiHNXZirx9gKSHfGRFmr",
      autoCapture: { pageViews: true, clicks: true, scrollDepth: true, forms: true, cookies: true },
      compliance: { plan: "free-community", policyVersion: "2026-04-v1", jurisdiction: "AUTO", defaultListSlug: "default-contacts" },
    };
    const rendered = vm.runInNewContext("`" + scriptTplMatch[1] + "`", {
      FTDP_INIT_CONFIG: sampleCfg,
    });
    let capturedCfg = null;
    const sandbox = {
      window: {
        location: { pathname },
        FTDP: {
          init(c) {
            capturedCfg = c;
          },
        },
      },
      navigator: { globalPrivacyControl: gpc },
      setTimeout,
    };
    vm.runInNewContext(rendered, sandbox);
    return capturedCfg;
  };

  const mktCfg = runInitInSandbox("/", false);
  assert.equal(mktCfg.consentFlags, "11");
  assert.equal(mktCfg.compliance.policyVersion, "2026-04-v1");
  assert.equal(mktCfg.autoCapture.forms, false, "v7 H12: autoCapture.forms must stay disabled globally across SPA navigation");
  assert.equal(mktCfg.autoCapture.cookies, false, "FTDP zero-PII firewall requires autoCapture.cookies === false");

  const saasCfg = runInitInSandbox("/saas/advertiser", false);
  assert.equal(saasCfg.autoCapture.forms, false, "/saas/* must disable autoCapture.forms");
  assert.equal(saasCfg.autoCapture.cookies, false, "/saas/* must disable autoCapture.cookies");

  const mpCfg = runInitInSandbox("/marketplace/analytics", false);
  assert.equal(mpCfg.autoCapture.forms, false, "/marketplace/* must disable autoCapture.forms");
  assert.equal(mpCfg.autoCapture.cookies, false, "/marketplace/* must disable autoCapture.cookies");

  const gpcCfg = runInitInSandbox("/", true);
  assert.equal(gpcCfg, null, "v7 M12: GPC must skip window.FTDP.init() completely");

  // Defense-in-depth data-ftdp-ignore attributes on SaaS secret inputs & displays
  const agentMgrSrc = fs.readFileSync(
    path.join(repoRoot, "components", "saas", "AgentManagerPanel.tsx"),
    "utf8"
  );
  assert.ok(
    (agentMgrSrc.match(/data-ftdp-ignore="true"/g) || []).length >= 6,
    "AgentManagerPanel must mark API key, MCP key, and webhook secret inputs/boxes with data-ftdp-ignore"
  );
  const teamsBillingSrc = fs.readFileSync(
    path.join(repoRoot, "components", "saas", "TeamsBillingPanel.tsx"),
    "utf8"
  );
  assert.ok(
    (teamsBillingSrc.match(/data-ftdp-ignore="true"/g) || []).length >= 3,
    "TeamsBillingPanel must mark sensitive wallet/tx/invite token inputs & boxes with data-ftdp-ignore"
  );

  // CSP connect-src appends NEXT_PUBLIC_API_URL origin & allows localhost in non-prod
  const prevApiUrl = process.env.NEXT_PUBLIC_API_URL;
  const prevNodeEnv = process.env.NODE_ENV;
  try {
    process.env.NEXT_PUBLIC_API_URL = "https://staging-api.panoramaprotocol.com/v1";
    process.env.NODE_ENV = "development";
    const nextMod = await import(
      `${pathToFileURL(path.join(repoRoot, "next.config.mjs")).href}?v6=${Date.now()}`
    );
    const rules = await nextMod.default.headers();
    const appRule = rules.find((r) => r.source.includes("(?!embed/"));
    const appCsp = appRule.headers.find((h) => h.key === "Content-Security-Policy")?.value || "";
    assert.match(appCsp, /connect-src[^;]*https:\/\/staging-api\.panoramaprotocol\.com/);
    assert.match(appCsp, /connect-src[^;]*http:\/\/localhost:\*/);
    assert.match(appCsp, /connect-src[^;]*http:\/\/127\.0\.0\.1:\*/);
  } finally {
    if (prevApiUrl === undefined) delete process.env.NEXT_PUBLIC_API_URL;
    else process.env.NEXT_PUBLIC_API_URL = prevApiUrl;
    if (prevNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = prevNodeEnv;
  }

  // -------------------------------------------------------------------------
  // 2. H1, L8, L9: AnalyticsContent abort/superseding, DisplayAdAnalyticsLive,
  //    fetchDashboardSummary 404 fallback forwarding & DynamicTabErrorBoundary
  // -------------------------------------------------------------------------
  const analyticsContentSrc = fs.readFileSync(
    path.join(repoRoot, "app", "marketplace", "analytics", "components", "AnalyticsContent.tsx"),
    "utf8"
  );
  assert.equal(analyticsContentSrc.includes("inFlightRef"), false, "AnalyticsContent must not drop filter updates with inFlightRef");
  assert.ok(analyticsContentSrc.includes("AbortController"));
  assert.ok(analyticsContentSrc.includes("requestIdRef"));
  assert.equal(
    (analyticsContentSrc.match(/\.reverse\(\)/g) || []).length,
    1,
    "AnalyticsContent must perform only a single .reverse() on optimizerActions"
  );

  const pipelineTabSrc = fs.readFileSync(
    path.join(repoRoot, "app", "marketplace", "analytics", "components", "PipelineTab.tsx"),
    "utf8"
  );
  assert.equal(
    (pipelineTabSrc.match(/\.reverse\(\)/g) || []).length,
    1,
    "PipelineTab must perform only a single .reverse() on attribution"
  );

  const liveAnalyticsSrc = fs.readFileSync(
    path.join(repoRoot, "components", "ad-network", "DisplayAdAnalyticsLive.tsx"),
    "utf8"
  );
  assert.ok(liveAnalyticsSrc.includes('cache: "no-store"'), "DisplayAdAnalyticsLive must pass cache: no-store");
  assert.equal(
    liveAnalyticsSrc.includes("setData(null)"),
    false,
    "DisplayAdAnalyticsLive must retain last-good data on transient poll failures"
  );

  // fetchDashboardSummary 404 fallback forwards apiUrlOverride, fetchImpl, and signal
  const marketAnalytics = loadTsModule("lib/marketAnalytics.ts");
  const seenFallbackUrls = [];
  let seenSignalOnFallback = false;
  const controller = new AbortController();
  const mockFallbackFetch = async (url, init) => {
    seenFallbackUrls.push(String(url));
    if (init?.signal === controller.signal) seenSignalOnFallback = true;
    if (String(url).includes("/v1/analytics/dashboard-summary")) {
      return new Response("Not Found", { status: 404 });
    }
    if (String(url).includes("/v1/display/analytics")) {
      return new Response(
        JSON.stringify({
          data: {
            schemaVersion: 1,
            updatedAt: "2026-12-29T00:00:00.000Z",
            totals: { impressions: 12, clicks: 2, proofsPending: 0, proofsVerified: 12 },
            placements: [],
            recent: [],
            campaignRollup: [],
            creativeRollup: [],
          },
        }),
        { status: 200 }
      );
    }
    return new Response(JSON.stringify({ data: [] }), { status: 200 });
  };
  const fallbackSummary = await marketAnalytics.fetchDashboardSummary(
    { placementId: "slot_a", granularity: "hour" },
    {
      apiUrlOverride: "https://custom-api.panorama.test",
      fetchImpl: mockFallbackFetch,
      signal: controller.signal,
    }
  );
  assert.equal(fallbackSummary.display.totals.impressions, 12);
  assert.equal(seenSignalOnFallback, true, "404 fallback must forward AbortSignal");
  assert.ok(
    seenFallbackUrls.length >= 8 &&
      seenFallbackUrls.every((u) => u.startsWith("https://custom-api.panorama.test/")),
    "404 fallback must forward apiUrlOverride and fetchImpl to all 7 legacy endpoints"
  );

  // AdvertiserDashboard ErrorBoundary + relative presetAssetPath (H21 + L9)
  const advDashSrc = fs.readFileSync(
    path.join(repoRoot, "components", "saas", "AdvertiserDashboard.tsx"),
    "utf8"
  );
  assert.ok(advDashSrc.includes("class DynamicTabErrorBoundary extends React.Component"));
  assert.ok(advDashSrc.includes("ChunkLoadError"));
  assert.ok(advDashSrc.includes("window.location.reload()"));
  assert.ok(advDashSrc.includes('path: "/demo/adexample.webp"'));
  assert.ok(advDashSrc.includes('path: "/demo/crypto-display-ad-demo.webp"'));
  assert.equal(advDashSrc.includes('resolveCdnAssetUrl("/demo/'), false);

  // -------------------------------------------------------------------------
  // 3. H21, H22, L9: Embed loader CDN/R2 origin allowlist + R2 uploader fixes
  // -------------------------------------------------------------------------
  const origLoader = require(path.join(repoRoot, "public", "embed", "panorama-display-loader.js"));
  const minLoader = require(path.join(repoRoot, "public", "embed", "panorama-display-loader.min.js"));
  for (const [label, mod] of [
    ["unminified", origLoader],
    ["minified", minLoader],
  ]) {
    // v7 M10: arbitrary third-party *.r2.dev buckets must be rejected unless explicitly pinned
    assert.equal(
      mod.resolveAssetUrl(
        "https://pub-abc123.r2.dev/demo/adexample.webp",
        "https://panoramaprotocol.com",
        "https://api.panorama.example"
      ),
      "",
      `${label} loader must reject unpinned third-party *.r2.dev asset URLs`
    );
    assert.equal(
      mod.resolveAssetUrl(
        "https://pub-abc123.r2.dev/demo/adexample.webp",
        "https://panoramaprotocol.com",
        "https://api.panorama.example",
        ["https://pub-abc123.r2.dev"]
      ),
      "https://pub-abc123.r2.dev/demo/adexample.webp",
      `${label} loader must allow explicitly pinned R2 bucket origin`
    );
    assert.equal(
      mod.resolveAssetUrl(
        "https://cdn.panoramaprotocol.com/demo/adexample.webp",
        "https://panoramaprotocol.com",
        "https://api.panorama.example"
      ),
      "https://cdn.panoramaprotocol.com/demo/adexample.webp",
      `${label} loader must allow cdn.panoramaprotocol.com asset URLs`
    );
    assert.equal(
      mod.resolveAssetUrl(
        "https://panoramaprotocol.com/demo/adexample.webp",
        "https://pub-abc123.r2.dev",
        "https://api.panorama.example"
      ),
      "https://panoramaprotocol.com/demo/adexample.webp",
      `${label} loader must always allow canonical panoramaprotocol.com assets`
    );
    assert.equal(
      mod.resolveAssetUrl(
        "https://custom-cdn.example.org/banner.webp",
        "https://panoramaprotocol.com",
        "https://api.panorama.example",
        ["https://custom-cdn.example.org"]
      ),
      "https://custom-cdn.example.org/banner.webp",
      `${label} loader must allow explicitly configured extraAllowedOrigins`
    );
    assert.equal(
      mod.resolveAssetUrl(
        "https://evil.r2.dev.attacker.com/tracker.webp",
        "https://panoramaprotocol.com",
        "https://api.panorama.example"
      ),
      "",
      `${label} loader must reject spoofed r2.dev subdomains`
    );
  }

  const r2Mod = await import(pathToFileURL(path.join(repoRoot, "scripts", "upload-static-to-r2.mjs")).href);
  assert.equal(
    r2Mod.R2_LOADER_CACHE_CONTROL,
    "public, max-age=60, s-maxage=300, stale-while-revalidate=3600"
  );
  assert.equal(r2Mod.R2_UPLOAD_TIMEOUT_MS, 30_000);
  const signedWithBasePath = r2Mod.signAwsV4Request({
    endpoint: "https://r2-proxy.example.com/v1/storage/",
    bucket: "panorama-static",
    objectKey: "embed/panorama-display-loader.min.js",
    body: Buffer.from("loader-bytes"),
    contentType: "application/javascript; charset=utf-8",
    cacheControl: r2Mod.R2_LOADER_CACHE_CONTROL,
    accessKeyId: "AKIA_TEST",
    secretAccessKey: "SECRET_TEST",
    now: new Date("2026-12-29T00:00:00Z"),
  });
  assert.equal(
    signedWithBasePath.url,
    "https://r2-proxy.example.com/v1/storage/panorama-static/embed/panorama-display-loader.min.js",
    "signAwsV4Request must preserve base path in R2_ENDPOINT"
  );
  const r2Src = fs.readFileSync(path.join(repoRoot, "scripts", "upload-static-to-r2.mjs"), "utf8");
  assert.ok(r2Src.includes('redirect: "error"'));
  assert.ok(r2Src.includes("AbortSignal.timeout(R2_UPLOAD_TIMEOUT_MS)"));

  // -------------------------------------------------------------------------
  // 4. H23, H24, M17: Upstash 1-RTT atomic pipeline + circuit breaker,
  //    RPC proxy null/error rejection, remaining-TTL L2->L1, fresh bypass,
  //    IP validation/hashing, and onchainMarketCache delta/zombie/no-store
  // -------------------------------------------------------------------------
  const sharedCache = new Map();
  const upstash = loadTsModule("lib/server/upstashRedis.ts", sharedCache);
  const proxy = loadTsModule("lib/server/solanaRpcProxy.ts", sharedCache);
  const marketCache = loadTsModule("lib/server/onchainMarketCache.ts", sharedCache);
  const marketRoute = loadTsModule("app/api/onchain/market/route.ts", sharedCache);

  // 4a. Upstash 1-RTT atomic pipeline [INCR, EXPIRE NX, TTL] & item error rejection
  let pipelineCalls = 0;
  let lastPipelineBody = null;
  const okClient = upstash.createUpstashRestClient(
    "https://redis.example.upstash.io",
    "tok",
    async (url, init) => {
      pipelineCalls += 1;
      assert.ok(String(url).endsWith("/pipeline"));
      lastPipelineBody = JSON.parse(init.body);
      return new Response(
        JSON.stringify([{ result: 3 }, { result: 0 }, { result: 42 }]),
        { status: 200 }
      );
    }
  );
  const winRes = await okClient.incrWindow("test:key", 60);
  assert.equal(pipelineCalls, 1, "incrWindow must execute in a single 1-RTT pipeline");
  assert.deepEqual(lastPipelineBody, [
    ["INCR", "test:key"],
    ["EXPIRE", "test:key", 60, "NX"],
    ["TTL", "test:key"],
  ]);
  assert.deepEqual(winRes, { count: 3, ttlSec: 42 });

  // Pipeline item error must fail closed (return null) & trip circuit breaker after 3 failures
  let fakeNow = 10_000;
  let failingFetchCount = 0;
  const breakerClient = upstash.createUpstashRestClient(
    "https://redis.example.upstash.io",
    "tok",
    async () => {
      failingFetchCount += 1;
      return new Response(
        JSON.stringify([{ result: 1 }, { error: "ERR syntax" }, { result: -1 }]),
        { status: 200 }
      );
    },
    () => fakeNow
  );
  assert.equal(await breakerClient.incrWindow("k", 60), null);
  assert.equal(await breakerClient.incrWindow("k", 60), null);
  assert.equal(await breakerClient.incrWindow("k", 60), null);
  assert.equal(failingFetchCount, 3);
  // 4th call within 15s cooldown must short-circuit with 0 network calls!
  assert.equal(await breakerClient.incrWindow("k", 60), null);
  assert.equal(failingFetchCount, 3, "Circuit breaker must skip Upstash calls during cooldown");
  // After cooldown elapses, probe resumes
  fakeNow += upstash.UPSTASH_CIRCUIT_BREAKER_COOLDOWN_MS + 1;
  assert.equal(await breakerClient.incrWindow("k", 60), null);
  assert.equal(failingFetchCount, 4);

  // 4b. IP validation & hashed rate-limit Redis key (no bucket collision)
  assert.equal(
    proxy.extractClientIp(new Headers({ "x-real-ip": "write:198.51.100.1", "x-forwarded-for": "198.51.100.2" })),
    "198.51.100.2",
    "extractClientIp must reject spoofed non-IP strings like write:198.51.100.1"
  );
  const rpcKey = proxy.buildRateLimitRedisKey("rpc", "198.51.100.5", 100);
  const writeKey = proxy.buildRateLimitRedisKey("write", "198.51.100.5", 100);
  assert.notEqual(rpcKey, writeKey);
  assert.equal(rpcKey.includes("198.51.100.5"), false, "Rate-limit Redis key must hash raw IP");
  assert.match(rpcKey, /^panorama:rpc:rl:rpc:[a-f0-9]{32}:100$/);

  // 4c. H23: Never cache null/error results, propagate remaining TTL on L2->L1, and bypass getAccountInfo cache on fresh header
  const kvStore = new Map();
  const mockUpstash = {
    async getJson(key) {
      return kvStore.has(key) ? JSON.parse(kvStore.get(key)) : null;
    },
    async setJson(key, value) {
      kvStore.set(key, JSON.stringify(value));
      return true;
    },
    async delKey(key) {
      return kvStore.delete(key);
    },
    async incrWindow(_key, windowSec) {
      return { count: 1, ttlSec: windowSec };
    },
  };

  try {
    upstash.setUpstashClientForTests(mockUpstash);
    proxy.resetSolanaRpcProxyRateLimits();
    proxy.resetSolanaRpcProxyCache();
    marketCache.clearOnchainMarketCache();

    const makeReq = (id, method, params, extraHeaders = {}) =>
      new Request("https://panoramaprotocol.com/api/solana/rpc", {
        method: "POST",
        headers: {
          origin: "https://panoramaprotocol.com",
          "x-forwarded-for": "198.51.100.88",
          "content-type": "application/json",
          ...extraHeaders,
        },
        body: JSON.stringify({ jsonrpc: "2.0", id, method, params }),
      });

    // Malformed getGenesisHash with null result must NOT be cached
    let nullGenesisCalls = 0;
    const nullGenesisFetch = async () => {
      nullGenesisCalls += 1;
      if (nullGenesisCalls === 1) {
        return new Response(JSON.stringify({ jsonrpc: "2.0", id: 1, result: null }), { status: 200 });
      }
      return new Response(
        JSON.stringify({ jsonrpc: "2.0", id: 2, result: "5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d" }),
        { status: 200 }
      );
    };
    await proxy.handleSolanaRpcProxyRequest(makeReq(1, "getGenesisHash", []), {
      upstreamUrl: "https://mainnet.helius-rpc.com/?api-key=secret",
      fetchImpl: nullGenesisFetch,
      nowMs: 100_000,
    });
    const gGood = await proxy.handleSolanaRpcProxyRequest(makeReq(2, "getGenesisHash", []), {
      upstreamUrl: "https://mainnet.helius-rpc.com/?api-key=secret",
      fetchImpl: nullGenesisFetch,
      nowMs: 101_000,
    });
    assert.equal(nullGenesisCalls, 2, "null getGenesisHash result must NOT be cached");
    assert.equal((await gGood.json()).result, "5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d");

    // L2 -> L1 promotion propagates remaining TTL (never doubles TTL)
    const pk = PublicKey.unique().toBase58();
    let acctCalls = 0;
    const acctFetch = async () => {
      acctCalls += 1;
      return new Response(
        JSON.stringify({ jsonrpc: "2.0", id: 1, result: { context: { slot: 500 + acctCalls }, value: { lamports: acctCalls * 100 } } }),
        { status: 200 }
      );
    };
    // Initial miss at t=200_000 (TTL 10s -> expiresAt=210_000)
    await proxy.handleSolanaRpcProxyRequest(makeReq(1, "getAccountInfo", [pk, { encoding: "base64" }]), {
      upstreamUrl: "https://mainnet.helius-rpc.com/?api-key=secret",
      fetchImpl: acctFetch,
      nowMs: 200_000,
    });
    // Cold instance promotes L2 -> L1 at t=208_000 (only 2s remaining!)
    proxy.resetSolanaRpcProxyCache();
    const promoted = await proxy.handleSolanaRpcProxyRequest(makeReq(2, "getAccountInfo", [pk, { encoding: "base64" }]), {
      upstreamUrl: "https://mainnet.helius-rpc.com/?api-key=secret",
      fetchImpl: acctFetch,
      nowMs: 208_000,
    });
    assert.equal(promoted.headers.get("X-Panorama-Rpc-Cache"), "HIT");
    assert.equal(acctCalls, 1);

    // At t=211_000 (past original 210_000 expiry), L1 must be expired even though promoted 3s ago!
    const afterOrigExpiry = await proxy.handleSolanaRpcProxyRequest(makeReq(3, "getAccountInfo", [pk, { encoding: "base64" }]), {
      upstreamUrl: "https://mainnet.helius-rpc.com/?api-key=secret",
      fetchImpl: acctFetch,
      nowMs: 211_000,
    });
    assert.equal(afterOrigExpiry.headers.get("X-Panorama-Rpc-Cache"), "MISS");
    assert.equal(acctCalls, 2, "L2->L1 promotion must propagate remaining TTL, never double TTL");

    // Fresh bypass header (Cache-Control: no-cache or x-panorama-rpc-fresh: 1) bypasses getAccountInfo cache
    const bypassed1 = await proxy.handleSolanaRpcProxyRequest(
      makeReq(4, "getAccountInfo", [pk, { encoding: "base64" }], { "Cache-Control": "no-cache" }),
      { upstreamUrl: "https://mainnet.helius-rpc.com/?api-key=secret", fetchImpl: acctFetch, nowMs: 212_000 }
    );
    assert.equal(bypassed1.headers.get("X-Panorama-Rpc-Cache"), "BYPASS");
    assert.equal(acctCalls, 3);
    const bypassed2 = await proxy.handleSolanaRpcProxyRequest(
      makeReq(5, "getAccountInfo", [pk, { encoding: "base64" }], { "x-panorama-rpc-fresh": "1" }),
      { upstreamUrl: "https://mainnet.helius-rpc.com/?api-key=secret", fetchImpl: acctFetch, nowMs: 212_500 }
    );
    assert.equal(bypassed2.headers.get("X-Panorama-Rpc-Cache"), "BYPASS");
    assert.equal(acctCalls, 4);

    // 4d. H24: onchainMarketCache truncated delta scan never advances lastSlot, periodic full reconciliation evicts zombies, and /api/onchain/market sets Cache-Control: no-store on partial responses
    kvStore.clear();
    marketCache.clearOnchainMarketCache();
    const programId = marketCache.getServerMarketProgramId().toBase58();
    const disc = crypto.createHash("sha256").update("account:Offer").digest().subarray(0, 8);
    const configHash = crypto.createHash("sha256").update("panorama-market-v1").digest();
    const [marketConfigPda] = PublicKey.findProgramAddressSync(
      [Buffer.from("market_config"), configHash],
      new PublicKey(programId)
    );
    const makeOfferB64 = (lamports) => {
      const buf = Buffer.alloc(250);
      disc.copy(buf, 0);
      marketConfigPda.toBuffer().copy(buf, 8);
      buf.writeBigUInt64LE(BigInt(lamports), 136);
      PublicKey.default.toBuffer().copy(buf, 144);
      buf[232] = 1;
      return buf.toString("base64");
    };
    const zombiePub = PublicKey.unique().toBase58();
    const livePub = PublicKey.unique().toBase58();

    // Seed full scan at t=1_000_000 with zombie + live offer
    let scanPhase = "initial";
    const reconFetch = async (_u, init) => {
      const body = JSON.parse(init.body);
      const isDeltaReq = Boolean(body.params[1]?.changedSinceSlot);
      if (scanPhase === "initial") {
        assert.equal(isDeltaReq, false);
        return new Response(
          JSON.stringify({
            jsonrpc: "2.0",
            id: 1,
            result: {
              context: { slot: 50_000 },
              accounts: [
                { pubkey: zombiePub, account: { data: [makeOfferB64(1_000_000_000), "base64"] } },
                { pubkey: livePub, account: { data: [makeOfferB64(2_000_000_000), "base64"] } },
              ],
              paginationKey: null,
            },
          }),
          { status: 200 }
        );
      }
      if (scanPhase === "delta_empty") {
        assert.equal(isDeltaReq, true);
        return new Response(
          JSON.stringify({
            jsonrpc: "2.0",
            id: 1,
            result: { context: { slot: 50_010 }, accounts: [], paginationKey: null },
          }),
          { status: 200 }
        );
      }
      if (scanPhase === "full_reconcile") {
        // After 10 delta cycles, must force a full scan (no changedSinceSlot) and evict zombiePub!
        assert.equal(isDeltaReq, false, "After 10 delta cycles, cache must run full reconciliation");
        return new Response(
          JSON.stringify({
            jsonrpc: "2.0",
            id: 1,
            result: {
              context: { slot: 50_100 },
              accounts: [
                { pubkey: livePub, account: { data: [makeOfferB64(2_000_000_000), "base64"] } },
              ],
              paginationKey: null,
            },
          }),
          { status: 200 }
        );
      }
      // Truncated delta scan: must discard paginationKey and keep slot null
      return new Response(
        JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          result: {
            context: { slot: 50_200 },
            accounts: [],
            paginationKey: "delta_page_2",
          },
        }),
        { status: 200 }
      );
    };

    const initScan = await marketCache.fetchCachedOffersServer({
      rpcUrl: "https://devnet.helius-rpc.com/?api-key=test",
      nowMs: 1_000_000,
      ttlMs: 1_000,
      fetchImpl: reconFetch,
    });
    assert.equal(initScan.data.length, 2);

    // Run 10 delta cycles within FULL_REFRESH_INTERVAL_MS (1s apart)
    scanPhase = "delta_empty";
    for (let i = 1; i <= marketCache.ONCHAIN_MARKET_MAX_DELTA_CYCLES; i += 1) {
      const d = await marketCache.fetchCachedOffersServer({
        rpcUrl: "https://devnet.helius-rpc.com/?api-key=test",
        nowMs: 1_000_000 + i * 2_000,
        ttlMs: 1_000,
        fetchImpl: reconFetch,
      });
      assert.equal(d.deltaApplied, true);
    }

    // 11th refresh must trigger full reconciliation and evict zombiePub
    scanPhase = "full_reconcile";
    const reconciled = await marketCache.fetchCachedOffersServer({
      rpcUrl: "https://devnet.helius-rpc.com/?api-key=test",
      nowMs: 1_000_000 + 25_000,
      ttlMs: 1_000,
      fetchImpl: reconFetch,
    });
    assert.equal(reconciled.deltaApplied, false);
    assert.equal(reconciled.data.length, 1, "Full reconciliation must evict closed zombie accounts");
    assert.equal(reconciled.data[0].address, livePub);

    // Truncated delta scan must NOT advance slot and must NOT persist delta paginationKey
    scanPhase = "delta_truncated";
    const truncDelta = await marketCache.fetchCachedOffersServer({
      rpcUrl: "https://devnet.helius-rpc.com/?api-key=test",
      nowMs: 1_000_000 + 30_000,
      ttlMs: 1_000,
      maxPages: 1,
      fetchImpl: reconFetch,
    });
    assert.equal(truncDelta.truncated, true);
    assert.equal(truncDelta.partial, true);
    assert.equal(truncDelta.slot, null);
    assert.equal(truncDelta.nextPaginationKey, undefined);

    // Market route returns Cache-Control: no-store whenever partial/truncated is true
    const marketRouteSrc = fs.readFileSync(
      path.join(repoRoot, "app", "api", "onchain", "market", "route.ts"),
      "utf8"
    );
    assert.ok(marketRouteSrc.includes("const isPartial = Boolean(result.partial || result.truncated);"));
    assert.ok(marketRouteSrc.includes('isPartial\n              ? "no-store"') || marketRouteSrc.includes('isPartial ? "no-store"'));
    assert.equal(typeof marketRoute.GET, "function");
  } finally {
    upstash.setUpstashClientForTests(null);
    proxy.resetSolanaRpcProxyRateLimits();
    proxy.resetSolanaRpcProxyCache();
    marketCache.clearOnchainMarketCache();
  }

  // -------------------------------------------------------------------------
  // 5. L10: agent.json & llms.txt include EPOCH_MERKLE_BATCH_V1 (7 guests)
  // -------------------------------------------------------------------------
  const agentJson = JSON.parse(
    fs.readFileSync(path.join(repoRoot, "public", ".well-known", "agent.json"), "utf8")
  );
  assert.equal(agentJson.capabilities.proofOfImpression.guests.length, 7);
  assert.ok(agentJson.capabilities.proofOfImpression.guests.includes("EPOCH_MERKLE_BATCH_V1"));
  assert.equal(
    agentJson.endpoints.dashboardSummary,
    "https://panorama-market-api-production.up.railway.app/v1/analytics/dashboard-summary"
  );
  const llmsSrc = fs.readFileSync(path.join(repoRoot, "public", "llms.txt"), "utf8");
  assert.ok(llmsSrc.includes("EPOCH_MERKLE_BATCH_V1"));
  assert.ok(llmsSrc.includes("/v1/analytics/dashboard-summary"));
});

test("FTDP Signal Bridge: first-party publishers default ftdpEnabled=true while strictly enforcing consentGranted & GPC in both full and minified display loaders", () => {
  const fullPath = path.join(repoRoot, "public", "embed", "panorama-display-loader.js");
  const minPath = path.join(repoRoot, "public", "embed", "panorama-display-loader.min.js");
  delete require.cache[require.resolve(fullPath)];
  delete require.cache[require.resolve(minPath)];
  const loaders = [
    ["full", require(fullPath), fs.readFileSync(fullPath, "utf8")],
    ["min", require(minPath), fs.readFileSync(minPath, "utf8")],
  ];

  const firstPartyHosts = [
    "topnews.network",
    "www.topnews.network",
    "ratemyvideo.xyz",
    "ratemy.music",
    "commentprotocol.com",
    "streamy.rocks",
  ];

  for (const [label, loader, src] of loaders) {
    assert.ok(src.includes("clicked"), `${label} loader must emit zero-PII clicked FTDP signals`);
    assert.ok(src.includes("globalPrivacyControl"), `${label} loader must respect GPC`);
    for (const host of firstPartyHosts) {
      assert.equal(loader.isFirstPartyFtdpHost(host), true, `${label}: ${host} must be first-party`);
    }
    assert.equal(loader.isFirstPartyFtdpHost("evil-topnews.network"), false);
    assert.equal(loader.isFirstPartyFtdpHost("third-party.example"), false);

    // Consented first-party host enables FTDP even when cfgFtdpEnabled is omitted
    assert.equal(
      loader.isFtdpSignalAllowed({
        impressionOk: true,
        consent: true,
        cfgConsentGranted: true,
        cfgFtdpEnabled: undefined,
        firstPartyHost: true,
        gpc: false,
      }),
      true,
      `${label}: consented first-party host should allow FTDP`
    );

    // GPC MUST block FTDP even on consented first-party host
    assert.equal(
      loader.isFtdpSignalAllowed({
        impressionOk: true,
        consent: true,
        cfgConsentGranted: true,
        cfgFtdpEnabled: true,
        firstPartyHost: true,
        gpc: true,
      }),
      false,
      `${label}: GPC must block FTDP signals`
    );

    // Missing consentGranted MUST still fail closed even on first-party host
    assert.equal(
      loader.isFtdpSignalAllowed({
        impressionOk: true,
        consent: true,
        cfgConsentGranted: undefined,
        windowFtdpConsent: undefined,
        cfgFtdpEnabled: true,
        firstPartyHost: true,
        gpc: false,
      }),
      false,
      `${label}: unconsented first-party host must fail closed`
    );

    // Explicit cfgFtdpEnabled: false or placementFtdpEnabled: false must override first-party default
    assert.equal(
      loader.isFtdpSignalAllowed({
        impressionOk: true,
        consent: true,
        cfgConsentGranted: true,
        cfgFtdpEnabled: false,
        firstPartyHost: true,
        gpc: false,
      }),
      false,
      `${label}: explicit cfgFtdpEnabled=false must disable FTDP`
    );
  }
});

test("Site Defect Regressions: hero replay token rotation, FTDP zero-cookie 400 fix, favicon.ico, WalletConnect CSP, /disputes, heading contrast & /demo + quickstart hygiene", async () => {
  // 1. Hero replay 409 fix: PanoramaAdContext rotates decisionToken + correlationId on replay and retries once on 409
  const adCtxSrc = fs.readFileSync(path.join(repoRoot, "components", "ad-network", "PanoramaAdContext.tsx"), "utf8");
  assert.ok(adCtxSrc.includes("refreshDisplayDecision"), "PanoramaAdContext must expose refreshDisplayDecision");
  assert.ok(adCtxSrc.includes("displayDecisionConsumedRef"), "PanoramaAdContext must track consumed single-use decision tokens");
  assert.ok(adCtxSrc.includes("result.status === 409"), "PanoramaAdContext must auto-rotate and retry once on 409");
  const displayAdSrc = fs.readFileSync(path.join(repoRoot, "components", "ad-network", "PanoramaDisplayAd.tsx"), "utf8");
  assert.ok(displayAdSrc.includes("void refreshDisplayDecision()"), "Replay view check must refresh decisionToken & correlationId");

  // 2. FTDP 400 pii_forbidden (anon.cookies) fix + public/favicon.ico exists
  const layoutSrc = fs.readFileSync(path.join(repoRoot, "app", "layout.js"), "utf8");
  assert.ok(layoutSrc.includes("cookieBridge: false"), "FTDP_INIT_CONFIG must disable cookieBridge to avoid anon.cookie* 400s");
  assert.ok(layoutSrc.includes("cookies: false"), "FTDP_INIT_CONFIG.autoCapture must set cookies: false to satisfy ftdp-node zero-PII firewall");
  const faviconPath = path.join(repoRoot, "public", "favicon.ico");
  assert.ok(fs.existsSync(faviconPath), "public/favicon.ico must exist");
  const faviconBytes = fs.readFileSync(faviconPath);
  assert.ok(faviconBytes.length > 64 && faviconBytes.readUInt16LE(2) === 1, "public/favicon.ico must be a valid ICO container");

  // 3. WalletConnect CSP allowlist
  const nextMod = await import(pathToFileURL(path.join(repoRoot, "next.config.mjs")).href);
  const rules = await nextMod.default.headers();
  const appRule = rules.find((r) => r.source.includes("(?!embed/"));
  const appCsp = appRule.headers.find((h) => h.key === "Content-Security-Policy")?.value || "";
  assert.match(appCsp, /connect-src[^;]*https:\/\/explorer-api\.walletconnect\.com/);
  assert.match(appCsp, /connect-src[^;]*https:\/\/\*\.walletconnect\.com/);
  assert.match(appCsp, /connect-src[^;]*https:\/\/\*\.walletconnect\.org/);

  // 4. /disputes route exists and is linked from /terms
  assert.ok(fs.existsSync(path.join(repoRoot, "app", "(marketing)", "disputes", "page.tsx")), "/disputes page must exist");
  const termsSrc = fs.readFileSync(path.join(repoRoot, "app", "(marketing)", "terms", "page.js"), "utf8");
  assert.ok(termsSrc.includes('href="/disputes"'), "/terms must link to /disputes");

  // 5. Subpage headings & legal pages never hidden at opacity: 0 or clipped transparent
  const motionSrc = fs.readFileSync(path.join(repoRoot, "components", "marketing", "MotionEnhancer.tsx"), "utf8");
  assert.equal(motionSrc.includes('classList.add("m3-reveal-pending")'), false, "MotionEnhancer must not hide sections with m3-reveal-pending");
  const globalsCss = fs.readFileSync(path.join(repoRoot, "app", "globals.css"), "utf8");
  assert.ok(globalsCss.includes(".m3-reveal-pending {\n  opacity: 1;") || globalsCss.includes(".m3-reveal-pending {\r\n  opacity: 1;"), "m3-reveal-pending must not hide content at opacity: 0");
  const v2Css = fs.readFileSync(path.join(repoRoot, "app", "v2", "v2.css"), "utf8");
  assert.ok(v2Css.includes(".v2-root .page .hero h1") && v2Css.includes("color: #f8f5ff"), "v2.css must guarantee bright visible hero h1 headings");

  // 6. /demo live viewability unit comes before BYOA upload; /docs playground uses demo slot; quickstart uses safe placeholders & commented consent
  const demoSrc = fs.readFileSync(path.join(repoRoot, "app", "(marketing)", "demo", "DemoLivePage.tsx"), "utf8");
  const liveIdx = demoSrc.indexOf("Live verifiable unit");
  const byoaIdx = demoSrc.indexOf("Test your own ad (runs 100% in your browser)");
  assert.ok(liveIdx > 0 && byoaIdx > liveIdx, "/demo must render Live verifiable unit + bot simulator BEFORE BYOA upload form");

  const docsSrc = fs.readFileSync(path.join(repoRoot, "components", "v2", "V2DocsPortal.tsx"), "utf8");
  assert.equal(docsSrc.includes("pub_topnews-network_102437"), false, "/docs playground must not target live TopNews PsyopAnime slot");
  assert.ok(docsSrc.includes("demo-page-crypto-display-ostium"), "/docs playground must use matching demo display slot");

  const quickstartSrc = fs.readFileSync(path.join(repoRoot, "components", "v2", "V2Interactive.tsx"), "utf8");
  assert.equal(quickstartSrc.includes("pub_topnews-network_102437"), false, "Homepage Quickstart must not hardcode live publisher ID");
  assert.ok(quickstartSrc.includes('publisherId: "pub_your-site"'), "Homepage Quickstart must use placeholder publisherId");
  assert.ok(quickstartSrc.includes("// consentGranted: true,"), "Homepage Quickstart must comment out consentGranted by default");
});

test("Trust, UX, Mobile & Accessibility Audit Fixes: honest audit/fee copy, unified contact, mobile comparison, deduped nav/footer, single <main> landmarks", () => {
  const homeSrc = fs.readFileSync(path.join(repoRoot, "app", "(marketing)", "page.js"), "utf8");
  assert.equal(homeSrc.includes("Post-Audit Verified"), false, "Must not claim Post-Audit Verified while Phase 4 external audit is upcoming");
  assert.equal(homeSrc.includes("External Audit Remediated"), false, "Must not claim External Audit Remediated before third-party audit");
  assert.equal(homeSrc.includes("Powering Real Media, Video"), false, "Must use grounded early-mainnet framing");
  assert.ok(homeSrc.includes("<caption className=\"sr-only\">"), "Protocol comparison table must include accessible <caption>");
  assert.ok(homeSrc.includes("v2-compare-mobile"), "Mobile comparison cards must show Panorama prominently at 390px");
  assert.ok(homeSrc.includes("10% (1,000 bps)"), "Homepage must disclose 10% on-chain hard cap consistent with /terms");
  assert.equal(homeSrc.includes("📚 Read Developer Docs"), false, "Hero CTAs must not double up SVG icons with emojis");

  const roadmapGraphic = fs.readFileSync(path.join(repoRoot, "components", "marketing", "RoadmapGraphic.tsx"), "utf8");
  assert.ok(roadmapGraphic.includes("Internal Security Reviews (3×)"), "Roadmap must label internal reviews accurately");

  const homeWidgets = fs.readFileSync(path.join(repoRoot, "components", "marketing", "HomeInteractiveWidgets.tsx"), "utf8");
  assert.equal(homeWidgets.includes("pm@commentprotocol.com"), false, "Pilot email must use unified hello@unstoppablecode.com");
  assert.ok(homeWidgets.includes("mailto:hello@unstoppablecode.com"), "Pilot email must route to hello@unstoppablecode.com");

  const docsSrc = fs.readFileSync(path.join(repoRoot, "components", "v2", "V2DocsPortal.tsx"), "utf8");
  assert.ok(docsSrc.includes("of 243 Paths"), "/docs header must reconcile highlighted endpoints vs total OpenAPI paths");
  assert.ok(docsSrc.includes("minmax(160px, 1fr)"), "/docs 3 intro cards must fit cleanly on one 3-column desktop row");

  const shellSrc = fs.readFileSync(path.join(repoRoot, "components", "v2", "V2Shell.tsx"), "utf8");
  assert.ok(shellSrc.includes('ABOUT_DROPDOWN.filter((item) => item.href !== "/demo")'), "Mobile drawer must not duplicate Live Demo");
  assert.ok(shellSrc.includes("FTDP Consent Manifest (JSON)"), "Footer manifest link must clarify it opens raw JSON");

  const selfServeSrc = fs.readFileSync(path.join(repoRoot, "app", "marketplace", "self-serve", "page.tsx"), "utf8");
  assert.ok(selfServeSrc.includes("<main"), "/marketplace/self-serve must include a <main> landmark");

  // Ensure NO (marketing) page nests <main> inside V2Shell's <main>
  const mktRoot = path.join(repoRoot, "app", "(marketing)");
  const walk = (dir) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(full);
      else if (/\.(js|jsx|ts|tsx)$/.test(ent.name)) {
        const src = fs.readFileSync(full, "utf8");
        assert.equal(/<main\b/.test(src), false, `${path.relative(repoRoot, full)} must not nest <main> inside V2Shell`);
      }
    }
  };
  walk(mktRoot);
});

test("v7 Swarm Audit Remediation (Phase 3 & 4): FTDP SPA/GPC, loader M10/M11, copy H13-H15, a11y M15-M21 & L7-L12", () => {
  // H12: data-ftdp-ignore on sensitive SaaS forms
  for (const rel of [
    "components/saas/CreatorGenStudioPanel.tsx",
    "components/saas/CreatorAttributionPanel.tsx",
    "components/saas/ZeroCookieRetargetingPanel.tsx",
    "components/saas/EventsCpaDealRoomPanel.tsx",
    "components/saas/AgenticCommerceHubPanel.tsx",
  ]) {
    const src = fs.readFileSync(path.join(repoRoot, rel), "utf8");
    assert.ok(src.includes('data-ftdp-ignore="true"'), `${rel} must include data-ftdp-ignore="true"`);
  }

  // H13: zero remaining "Post-Audit" or "One audited panorama_splitter" strings
  for (const rel of [
    "components/v2/V2DocsPortal.tsx",
    "components/v2/V2Interactive.tsx",
    "app/(marketing)/user-journey/page.js",
    "components/marketplace/RevenueSplitsConsole.tsx",
  ]) {
    const src = fs.readFileSync(path.join(repoRoot, rel), "utf8");
    assert.equal(/Post-Audit/i.test(src), false, `${rel} must not contain residual Post-Audit claim`);
  }

  // H15: DUMMY_ACCOUNT_OFFERS marked purchaseOnChain: false & OfferDataGraphic treats demo- as ILLUSTRATIVE DEMO
  const offersSrc = fs.readFileSync(path.join(repoRoot, "app/marketplace/offers/components/OffersContent.tsx"), "utf8");
  assert.ok((offersSrc.match(/purchaseOnChain:\s*false/g) || []).length >= 4, "All 4 dummy offers must set purchaseOnChain: false");
  const graphicSrc = fs.readFileSync(path.join(repoRoot, "components/OfferItem/OfferDataGraphic.tsx"), "utf8");
  assert.ok(graphicSrc.includes('startsWith("demo-")'), "OfferDataGraphic must treat demo- offers as ILLUSTRATIVE DEMO");

  // M20, M21, L9, L10, L11
  const deckSrc = fs.readFileSync(path.join(repoRoot, "public/media/stablecoin-flows-deck.html"), "utf8");
  assert.ok(deckSrc.includes("243 Paths · 290 Ops"), "stablecoin-flows-deck.html must match OpenAPI 243 Paths / 290 Ops");
  const adNetSrc = fs.readFileSync(path.join(repoRoot, "app/(marketing)/ad-network/page.js"), "utf8");
  assert.ok(adNetSrc.includes("Five ad formats") && adNetSrc.includes("Five formats"), "/ad-network copy must match 5 listed formats");
  const docsSrc = fs.readFileSync(path.join(repoRoot, "components/v2/V2DocsPortal.tsx"), "utf8");
  assert.ok(docsSrc.includes("pub_panorama_marketing_demo"), "/docs preset must use seeded pub_panorama_marketing_demo");
  assert.ok(docsSrc.includes(":revocationProofHash"), "/docs must use :revocationProofHash matching OpenAPI");
  const sitemapSrc = fs.readFileSync(path.join(repoRoot, "app/sitemap.ts"), "utf8");
  assert.ok(sitemapSrc.includes('"/disputes"'), "sitemap.ts must include /disputes");
  assert.ok(sitemapSrc.includes('"/ad-networks"'), "sitemap.ts must include /ad-networks");
});

test("Custom Ad Networks (Hybrid White-Label + Backfill): loader network scoping, Operator Studio, branded /join & /ad-networks safety", () => {
  const loader = require(path.join(repoRoot, "public/embed/panorama-display-loader.js"));
  const minLoader = require(path.join(repoRoot, "public/embed/panorama-display-loader.min.js"));
  assert.equal(loader.sanitizeNetworkId("net_abc123"), "net_abc123");
  assert.equal(loader.sanitizeNetworkId("indie-crypto-coop"), "indie-crypto-coop");
  assert.equal(loader.sanitizeNetworkId("<script>alert(1)</script>"), "");
  assert.equal(loader.sanitizeNetworkId("a"), "");
  assert.equal(minLoader.sanitizeNetworkId("net_abc123"), "net_abc123");
  assert.equal(minLoader.sanitizeNetworkId("bad/../../path"), "");

  const loaderSrc = fs.readFileSync(path.join(repoRoot, "public/embed/panorama-display-loader.js"), "utf8");
  assert.ok(loaderSrc.includes("data-network"), "loader must support data-network attribute");
  assert.ok(loaderSrc.includes('"&network="'), "loader must forward sanitized network query param");
  assert.equal(loaderSrc.includes("innerHTML"), false, "loader must remain 100% innerHTML-free");

  for (const rel of [
    "components/saas/NetworkOperatorDashboard.tsx",
    "app/(marketing)/join/[slug]/JoinNetworkClient.tsx",
    "app/(marketing)/ad-networks/page.tsx",
    "app/(marketing)/ad-networks/AdNetworkCalculator.tsx",
  ]) {
    const src = fs.readFileSync(path.join(repoRoot, rel), "utf8");
    assert.equal(src.includes("dangerouslySetInnerHTML"), false, `${rel} must not use dangerouslySetInnerHTML`);
  }
  const dashSrc = fs.readFileSync(path.join(repoRoot, "components/saas/NetworkOperatorDashboard.tsx"), "utf8");
  assert.ok(dashSrc.includes('data-ftdp-ignore="true"'), "NetworkOperatorDashboard forms must set data-ftdp-ignore");
  assert.ok(dashSrc.includes("isValidSolanaAddress"), "NetworkOperatorDashboard must validate Solana wallets");
  assert.ok(dashSrc.includes('<caption className="sr-only">'), "NetworkOperatorDashboard tables must include sr-only caption");

  const joinSrc = fs.readFileSync(path.join(repoRoot, "app/(marketing)/join/[slug]/JoinNetworkClient.tsx"), "utf8");
  assert.ok(joinSrc.includes("expectedOperatorFeeBps"), "JoinNetworkClient must pin expectedOperatorFeeBps against fee changes");
  assert.ok(joinSrc.includes("acceptedFeeDisclosure: true"), "JoinNetworkClient must require explicit fee disclosure consent");
});
