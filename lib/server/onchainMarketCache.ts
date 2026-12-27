import crypto from "node:crypto";
import bs58 from "bs58";
import { PublicKey } from "@solana/web3.js";
import { formatSolFromLamports, isValidSolanaAddress } from "@/lib/security";
import {
  marketConfigIdLabel,
  resolvePanoramaMarketProgramId,
} from "@/web3/config";
import {
  resolveServerSolanaCluster,
  resolveUpstreamSolanaRpcUrl,
  sanitizeRpcErrorMessage,
} from "@/lib/server/solanaRpcProxy";

export const ONCHAIN_MARKET_CACHE_TTL_MS = 20_000;
const FULL_REFRESH_INTERVAL_MS = 300_000; // Full refresh every 5 minutes to evict closed accounts
const MAX_GPA_V2_PAGES = 20;
const MAX_CACHE_ENTRIES = 200;
const RPC_TIMEOUT_MS = 15_000;

export interface SerializedOffer {
  address: string;
  marketConfig: string;
  offerId: string;
  deploymentId: string;
  beneficiary: string;
  priceLamports: string;
  priceSol: string;
  paymentMint: string;
  requiredFlags: string;
  readRoles: string;
  termSeconds: string;
  dataIdsHash: string;
  active: boolean;
}

export interface SerializedDeployment {
  address: string;
  marketConfig: string;
  deploymentId: string;
  owner: string;
  active: boolean;
  createdAt: string;
}

export interface SerializedAccessGrant {
  address: string;
  marketConfig: string;
  offerId: string;
  deploymentId: string;
  grantee: string;
  readRoles: string;
  amountPaidLamports: string;
  feePaidLamports: string;
  grantedAt: string;
  expiresAt: string;
  active: boolean;
}

type RawProgramAccount = {
  pubkey: string;
  data: Uint8Array;
};

type CacheBucket = {
  accountsByPubkey: Map<string, Uint8Array>;
  cachedAt: number;
  lastFullRefreshAt: number;
  lastSlot: number | null;
  source: "getProgramAccountsV2" | "getProgramAccounts";
};

const programAccountsCache = new Map<string, CacheBucket>();

export function clearOnchainMarketCache(): void {
  programAccountsCache.clear();
}

function sha256(input: string): Uint8Array {
  return new Uint8Array(crypto.createHash("sha256").update(input, "utf8").digest());
}

function anchorAccountDiscriminator(name: string): Uint8Array {
  return sha256(`account:${name}`).slice(0, 8);
}

function hexOrLabelToBytes32Sync(value: string): Uint8Array {
  const trimmed = value.trim();
  if (/^0x[0-9a-fA-F]{64}$/.test(trimmed)) {
    return new Uint8Array(Buffer.from(trimmed.slice(2), "hex"));
  }
  return sha256(trimmed);
}

function getServerMarketProgramId(): PublicKey {
  const cluster = resolveServerSolanaCluster();
  return new PublicKey(resolvePanoramaMarketProgramId(cluster));
}

function getServerMarketConfigPda(programId: PublicKey): PublicKey {
  const configId = hexOrLabelToBytes32Sync(marketConfigIdLabel);
  const [pda] = PublicKey.findProgramAddressSync(
    [Buffer.from("market_config", "utf8"), Buffer.from(configId)],
    programId
  );
  return pda;
}

function bytesToHex32(bytes: Uint8Array): string {
  return "0x" + Buffer.from(bytes).toString("hex");
}

function readU64LE(buf: Uint8Array, offset: number): bigint {
  let result = BigInt(0);
  for (let i = 7; i >= 0; i -= 1) {
    result = (result << BigInt(8)) | BigInt(buf[offset + i]);
  }
  return result;
}

function readI64LE(buf: Uint8Array, offset: number): bigint {
  const unsigned = readU64LE(buf, offset);
  const maxSigned = (BigInt(1) << BigInt(63)) - BigInt(1);
  if (unsigned > maxSigned) {
    return unsigned - (BigInt(1) << BigInt(64));
  }
  return unsigned;
}

function decodeBase64AccountData(rawData: unknown): Uint8Array | null {
  if (Array.isArray(rawData) && typeof rawData[0] === "string") {
    return new Uint8Array(Buffer.from(rawData[0], "base64"));
  }
  if (typeof rawData === "string") {
    return new Uint8Array(Buffer.from(rawData, "base64"));
  }
  return null;
}

async function postSolanaJsonRpc(
  rpcUrl: string,
  method: string,
  params: unknown[],
  fetchImpl: typeof fetch = globalThis.fetch
): Promise<any> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), RPC_TIMEOUT_MS);
  try {
    const res = await fetchImpl(rpcUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
      cache: "no-store",
      redirect: "error",
      signal: controller.signal,
    });
    if (!res.ok) {
      const err: any = new Error(`Upstream RPC HTTP ${res.status}`);
      err.httpStatus = res.status;
      throw err;
    }
    const json = await res.json();
    if (json?.error) {
      const err: any = new Error(sanitizeRpcErrorMessage(json.error.message, "RPC error"));
      err.rpcCode = json.error.code;
      throw err;
    }
    return json?.result;
  } finally {
    clearTimeout(timer);
  }
}

function isUnsupportedV2Error(err: any): boolean {
  const code = Number(err?.rpcCode);
  if (code === -32601 || code === -32602) return true;
  const msg = String(err?.message || "").toLowerCase();
  return (
    msg.includes("method not found") ||
    msg.includes("getprogramaccountsv2") ||
    msg.includes("unsupported") ||
    msg.includes("invalid param")
  );
}

export interface FetchProgramAccountsV2Options {
  rpcUrl?: string;
  fetchImpl?: typeof fetch;
  changedSinceSlot?: number | null;
  limitPerPage?: number;
  maxPages?: number;
}

/**
 * Fetches program accounts using Helius `getProgramAccountsV2` with `paginationKey`
 * and optional `changedSinceSlot` delta support, falling back transparently to
 * standard `getProgramAccounts` on non-Helius RPCs.
 */
export async function fetchProgramAccountsPaginated(
  programIdBase58: string,
  filters: Array<{ memcmp: { offset: number; bytes: string } }>,
  options: FetchProgramAccountsV2Options = {}
): Promise<{
  accounts: RawProgramAccount[];
  slot: number | null;
  source: "getProgramAccountsV2" | "getProgramAccounts";
  isDelta: boolean;
}> {
  const rpcUrl = options.rpcUrl ?? resolveUpstreamSolanaRpcUrl();
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const limitPerPage = Math.max(1, Math.min(10_000, Math.floor(options.limitPerPage ?? 1000)));
  const maxPages = Math.max(1, Math.min(50, Math.floor(options.maxPages ?? MAX_GPA_V2_PAGES)));
  const useChangedSinceSlot =
    typeof options.changedSinceSlot === "number" &&
    Number.isInteger(options.changedSinceSlot) &&
    options.changedSinceSlot > 0;

  try {
    const collected: RawProgramAccount[] = [];
    let paginationKey: string | null = null;
    let observedSlot: number | null = null;

    for (let page = 0; page < maxPages; page += 1) {
      const cfg: Record<string, unknown> = {
        encoding: "base64",
        commitment: "confirmed",
        withContext: true,
        limit: limitPerPage,
        filters,
      };
      if (paginationKey) {
        cfg.paginationKey = paginationKey;
      }
      if (useChangedSinceSlot) {
        cfg.changedSinceSlot = options.changedSinceSlot;
      }

      const result = await postSolanaJsonRpc(
        rpcUrl,
        "getProgramAccountsV2",
        [programIdBase58, cfg],
        fetchImpl
      );

      // Helius getProgramAccountsV2 returns `{ accounts: [...], paginationKey?: string | null, context?: { slot } }`
      // or `{ context: { slot }, value: { accounts: [...], paginationKey?: string | null } }`.
      const container = result?.value && typeof result.value === "object" ? result.value : result;
      const slotCandidate =
        result?.context?.slot ?? container?.context?.slot ?? result?.slot ?? null;
      if (typeof slotCandidate === "number" && Number.isFinite(slotCandidate)) {
        observedSlot = Math.max(observedSlot ?? 0, slotCandidate);
      }

      const rows = Array.isArray(container?.accounts)
        ? container.accounts
        : Array.isArray(container)
          ? container
          : null;
      if (!rows) {
        throw Object.assign(new Error("Unsupported getProgramAccountsV2 response shape"), {
          rpcCode: -32601,
        });
      }

      for (const item of rows) {
        const pubkey = String(item?.pubkey || "").trim();
        const data = decodeBase64AccountData(item?.account?.data);
        if (pubkey && data) {
          collected.push({ pubkey, data });
        }
      }

      const nextKey =
        typeof container?.paginationKey === "string" && container.paginationKey.trim()
          ? container.paginationKey.trim()
          : null;
      if (!nextKey || rows.length === 0) {
        break;
      }
      paginationKey = nextKey;
    }

    if (observedSlot === null) {
      try {
        const slot = await postSolanaJsonRpc(
          rpcUrl,
          "getSlot",
          [{ commitment: "confirmed" }],
          fetchImpl
        );
        if (typeof slot === "number" && Number.isFinite(slot)) {
          observedSlot = slot;
        }
      } catch {
        // non-fatal; slot stays null
      }
    }

    return {
      accounts: collected,
      slot: observedSlot,
      source: "getProgramAccountsV2",
      isDelta: useChangedSinceSlot,
    };
  } catch (err) {
    if (!isUnsupportedV2Error(err)) {
      throw err;
    }
    const legacy = await postSolanaJsonRpc(
      rpcUrl,
      "getProgramAccounts",
      [
        programIdBase58,
        {
          encoding: "base64",
          commitment: "confirmed",
          filters,
        },
      ],
      fetchImpl
    );
    const rows = Array.isArray(legacy) ? legacy : Array.isArray(legacy?.value) ? legacy.value : [];
    const accounts: RawProgramAccount[] = [];
    for (const item of rows) {
      const pubkey = String(item?.pubkey || "").trim();
      const data = decodeBase64AccountData(item?.account?.data);
      if (pubkey && data) {
        accounts.push({ pubkey, data });
      }
    }
    return {
      accounts,
      slot: null,
      source: "getProgramAccounts",
      isDelta: false,
    };
  }
}

async function getCachedProgramAccounts(
  cacheKey: string,
  programIdBase58: string,
  filters: Array<{ memcmp: { offset: number; bytes: string } }>,
  options: {
    rpcUrl?: string;
    fetchImpl?: typeof fetch;
    ttlMs?: number;
    nowMs?: number;
  } = {}
): Promise<{
  accounts: RawProgramAccount[];
  cached: boolean;
  source: "getProgramAccountsV2" | "getProgramAccounts";
  slot: number | null;
  deltaApplied: boolean;
}> {
  const nowMs = options.nowMs ?? Date.now();
  const ttlMs = options.ttlMs ?? ONCHAIN_MARKET_CACHE_TTL_MS;
  const existing = programAccountsCache.get(cacheKey);

  if (existing && nowMs - existing.cachedAt < ttlMs) {
    return {
      accounts: Array.from(existing.accountsByPubkey.entries()).map(([pubkey, data]) => ({
        pubkey,
        data,
      })),
      cached: true,
      source: existing.source,
      slot: existing.lastSlot,
      deltaApplied: false,
    };
  }

  const canDeltaRefresh =
    Boolean(existing) &&
    existing!.source === "getProgramAccountsV2" &&
    existing!.lastSlot !== null &&
    nowMs - existing!.lastFullRefreshAt < FULL_REFRESH_INTERVAL_MS;

  const fetched = await fetchProgramAccountsPaginated(programIdBase58, filters, {
    rpcUrl: options.rpcUrl,
    fetchImpl: options.fetchImpl,
    changedSinceSlot: canDeltaRefresh ? existing!.lastSlot : null,
  });

  let accountsByPubkey: Map<string, Uint8Array>;
  let lastFullRefreshAt = nowMs;
  if (fetched.isDelta && existing) {
    accountsByPubkey = new Map(existing.accountsByPubkey);
    for (const item of fetched.accounts) {
      accountsByPubkey.set(item.pubkey, item.data);
    }
    lastFullRefreshAt = existing.lastFullRefreshAt;
  } else {
    accountsByPubkey = new Map();
    for (const item of fetched.accounts) {
      accountsByPubkey.set(item.pubkey, item.data);
    }
  }

  if (programAccountsCache.size >= MAX_CACHE_ENTRIES && !programAccountsCache.has(cacheKey)) {
    const oldestKey = programAccountsCache.keys().next().value;
    if (oldestKey !== undefined) programAccountsCache.delete(oldestKey);
  }

  programAccountsCache.set(cacheKey, {
    accountsByPubkey,
    cachedAt: nowMs,
    lastFullRefreshAt,
    lastSlot: fetched.slot ?? existing?.lastSlot ?? null,
    source: fetched.source,
  });

  return {
    accounts: Array.from(accountsByPubkey.entries()).map(([pubkey, data]) => ({
      pubkey,
      data,
    })),
    cached: false,
    source: fetched.source,
    slot: fetched.slot ?? existing?.lastSlot ?? null,
    deltaApplied: fetched.isDelta,
  };
}

export async function fetchCachedOffersServer(
  options: { rpcUrl?: string; fetchImpl?: typeof fetch; ttlMs?: number; nowMs?: number } = {}
): Promise<{
  data: SerializedOffer[];
  cached: boolean;
  source: "getProgramAccountsV2" | "getProgramAccounts";
  slot: number | null;
  deltaApplied: boolean;
}> {
  const programId = getServerMarketProgramId();
  const marketConfigPda = getServerMarketConfigPda(programId);
  const disc = anchorAccountDiscriminator("Offer");
  const filters = [
    { memcmp: { offset: 0, bytes: bs58.encode(disc) } },
    { memcmp: { offset: 8, bytes: marketConfigPda.toBase58() } },
  ];

  const res = await getCachedProgramAccounts(
    `offers:${programId.toBase58()}:${marketConfigPda.toBase58()}`,
    programId.toBase58(),
    filters,
    options
  );

  const nativeSolMint = PublicKey.default.toBase58();
  const offers: SerializedOffer[] = [];
  for (const { pubkey, data } of res.accounts) {
    if (data.length < 250) continue;
    const active = data[232] === 1;
    if (!active) continue;
    const paymentMint = new PublicKey(data.slice(144, 176)).toBase58();
    if (paymentMint !== nativeSolMint) continue;
    const priceLamports = readU64LE(data, 136);
    offers.push({
      address: pubkey,
      marketConfig: new PublicKey(data.slice(8, 40)).toBase58(),
      offerId: bytesToHex32(data.slice(40, 72)),
      deploymentId: bytesToHex32(data.slice(72, 104)),
      beneficiary: new PublicKey(data.slice(104, 136)).toBase58(),
      priceLamports: priceLamports.toString(),
      priceSol: formatSolFromLamports(priceLamports),
      paymentMint,
      requiredFlags: readU64LE(data, 176).toString(),
      readRoles: readU64LE(data, 184).toString(),
      termSeconds: readU64LE(data, 192).toString(),
      dataIdsHash: bytesToHex32(data.slice(200, 232)),
      active,
    });
  }

  return {
    data: offers,
    cached: res.cached,
    source: res.source,
    slot: res.slot,
    deltaApplied: res.deltaApplied,
  };
}

export async function fetchCachedDeploymentsServer(
  ownerBase58: string,
  options: { rpcUrl?: string; fetchImpl?: typeof fetch; ttlMs?: number; nowMs?: number } = {}
): Promise<{
  data: SerializedDeployment[];
  cached: boolean;
  source: "getProgramAccountsV2" | "getProgramAccounts";
  slot: number | null;
  deltaApplied: boolean;
}> {
  if (!isValidSolanaAddress(ownerBase58)) {
    throw new Error("Invalid Solana owner public key");
  }
  const programId = getServerMarketProgramId();
  const marketConfigPda = getServerMarketConfigPda(programId);
  const disc = anchorAccountDiscriminator("Deployment");
  const filters = [
    { memcmp: { offset: 0, bytes: bs58.encode(disc) } },
    { memcmp: { offset: 8, bytes: marketConfigPda.toBase58() } },
    { memcmp: { offset: 72, bytes: ownerBase58 } },
  ];

  const res = await getCachedProgramAccounts(
    `deployments:${programId.toBase58()}:${marketConfigPda.toBase58()}:${ownerBase58}`,
    programId.toBase58(),
    filters,
    options
  );

  const deployments: SerializedDeployment[] = [];
  for (const { pubkey, data } of res.accounts) {
    if (data.length < 114) continue;
    deployments.push({
      address: pubkey,
      marketConfig: new PublicKey(data.slice(8, 40)).toBase58(),
      deploymentId: bytesToHex32(data.slice(40, 72)),
      owner: new PublicKey(data.slice(72, 104)).toBase58(),
      active: data[104] === 1,
      createdAt: readI64LE(data, 105).toString(),
    });
  }

  return {
    data: deployments,
    cached: res.cached,
    source: res.source,
    slot: res.slot,
    deltaApplied: res.deltaApplied,
  };
}

export async function fetchCachedAccessGrantsServer(
  granteeBase58: string,
  options: { rpcUrl?: string; fetchImpl?: typeof fetch; ttlMs?: number; nowMs?: number } = {}
): Promise<{
  data: SerializedAccessGrant[];
  cached: boolean;
  source: "getProgramAccountsV2" | "getProgramAccounts";
  slot: number | null;
  deltaApplied: boolean;
}> {
  if (!isValidSolanaAddress(granteeBase58)) {
    throw new Error("Invalid Solana grantee public key");
  }
  const programId = getServerMarketProgramId();
  const marketConfigPda = getServerMarketConfigPda(programId);
  const disc = anchorAccountDiscriminator("AccessGrant");
  const filters = [
    { memcmp: { offset: 0, bytes: bs58.encode(disc) } },
    { memcmp: { offset: 8, bytes: marketConfigPda.toBase58() } },
    { memcmp: { offset: 104, bytes: granteeBase58 } },
  ];

  const res = await getCachedProgramAccounts(
    `grants:${programId.toBase58()}:${marketConfigPda.toBase58()}:${granteeBase58}`,
    programId.toBase58(),
    filters,
    options
  );

  const grants: SerializedAccessGrant[] = [];
  for (const { pubkey, data } of res.accounts) {
    if (data.length < 178) continue;
    grants.push({
      address: pubkey,
      marketConfig: new PublicKey(data.slice(8, 40)).toBase58(),
      offerId: bytesToHex32(data.slice(40, 72)),
      deploymentId: bytesToHex32(data.slice(72, 104)),
      grantee: new PublicKey(data.slice(104, 136)).toBase58(),
      readRoles: readU64LE(data, 136).toString(),
      amountPaidLamports: readU64LE(data, 144).toString(),
      feePaidLamports: readU64LE(data, 152).toString(),
      grantedAt: readI64LE(data, 160).toString(),
      expiresAt: readI64LE(data, 168).toString(),
      active: data[176] === 1,
    });
  }

  return {
    data: grants,
    cached: res.cached,
    source: res.source,
    slot: res.slot,
    deltaApplied: res.deltaApplied,
  };
}
