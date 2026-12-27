"use client";

import bs58 from "bs58";
import {
  Connection,
  PublicKey,
  SystemProgram,
  Transaction,
  TransactionInstruction,
} from "@solana/web3.js";
import {
  U64_MAX,
  formatSolFromLamports,
  isNonZeroSolanaAddress,
  isValidBytes32,
  parseLamportsFromSol,
} from "@/lib/security";
import {
  SolanaCluster,
  marketConfigIdLabel,
  panoramaMarketProgramId,
  solanaCluster,
} from "@/web3/config";

const SEED_MARKET_CONFIG = new TextEncoder().encode("market_config");
const SEED_DEPLOYMENT = new TextEncoder().encode("deployment");
const SEED_OFFER = new TextEncoder().encode("offer");
const SEED_ACCESS_GRANT = new TextEncoder().encode("grant");
const SEED_ACCESS_RECORD = new TextEncoder().encode("access_record");

const CLUSTER_GENESIS_HASHES: Record<SolanaCluster, string> = {
  "mainnet-beta": "5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d",
  devnet: "EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG",
  testnet: "4uhcVJyU9pJkvQyS88uRDiswHXSCkY3zQawwpjk2NsNY",
};

const GENESIS_TO_CLUSTER: Record<string, SolanaCluster> = {
  "5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d": "mainnet-beta",
  EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG: "devnet",
  "4uhcVJyU9pJkvQyS88uRDiswHXSCkY3zQawwpjk2NsNY": "testnet",
};

export interface DecodedMarketConfig {
  address: PublicKey;
  configId: Uint8Array;
  admin: PublicKey;
  treasury: PublicKey;
  settlementAuthority: PublicKey;
  feeBps: number;
  paused: boolean;
  createdAt: bigint;
  updatedAt: bigint;
  bump: number;
}

export interface DecodedDeployment {
  address: PublicKey;
  marketConfig: PublicKey;
  deploymentId: string;
  owner: PublicKey;
  active: boolean;
  createdAt: bigint;
}

export interface DecodedOffer {
  address: PublicKey;
  marketConfig: PublicKey;
  offerId: string;
  deploymentId: string;
  beneficiary: string;
  priceLamports: bigint;
  priceSol: string;
  paymentMint: string;
  requiredFlags: string;
  readRoles: string;
  termSeconds: string;
  dataIdsHash: string;
  active: boolean;
}

export interface DecodedAccessGrant {
  address: PublicKey;
  marketConfig: PublicKey;
  offerId: string;
  deploymentId: string;
  grantee: string;
  readRoles: string;
  amountPaidLamports: bigint;
  feePaidLamports: bigint;
  grantedAt: bigint;
  expiresAt: bigint;
  active: boolean;
}

export function getPanoramaMarketProgramId(): PublicKey {
  if (!isNonZeroSolanaAddress(panoramaMarketProgramId)) {
    throw new Error("Invalid PANORAMA_MARKET_PROGRAM_ID configuration.");
  }
  return new PublicKey(panoramaMarketProgramId);
}

async function sha256Bytes(input: Uint8Array): Promise<Uint8Array> {
  if (typeof globalThis.crypto === "undefined" || !globalThis.crypto.subtle) {
    throw new Error("Web Crypto API (crypto.subtle) is unavailable in this environment.");
  }
  const digest = await globalThis.crypto.subtle.digest("SHA-256", input as unknown as BufferSource);
  return new Uint8Array(digest);
}

export async function anchorDiscriminator(
  namespace: "global" | "account",
  name: string
): Promise<Uint8Array> {
  const preimage = new TextEncoder().encode(`${namespace}:${name}`);
  const hash = await sha256Bytes(preimage);
  return hash.slice(0, 8);
}

export function bytesToHex32(bytes: Uint8Array): string {
  let out = "0x";
  for (let i = 0; i < bytes.length; i += 1) {
    out += bytes[i].toString(16).padStart(2, "0");
  }
  return out;
}

export function hex32ToBytes(hex: string): Uint8Array {
  const trimmed = hex.trim();
  if (!isValidBytes32(trimmed)) {
    throw new Error("Expected a 32-byte 0x-prefixed hex value.");
  }
  const body = trimmed.slice(2);
  const out = new Uint8Array(32);
  for (let i = 0; i < 32; i += 1) {
    out[i] = parseInt(body.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export async function labelToBytes32(label: string): Promise<Uint8Array> {
  const trimmed = label.trim();
  if (!trimmed) {
    throw new Error("Identifier label must not be empty.");
  }
  return sha256Bytes(new TextEncoder().encode(trimmed));
}

export async function hexOrLabelToBytes32(value: string): Promise<Uint8Array> {
  const trimmed = value.trim();
  if (isValidBytes32(trimmed)) {
    return hex32ToBytes(trimmed);
  }
  return labelToBytes32(trimmed);
}

export function randomBytes32(): Uint8Array {
  const out = new Uint8Array(32);
  if (typeof globalThis.crypto !== "undefined" && typeof globalThis.crypto.getRandomValues === "function") {
    globalThis.crypto.getRandomValues(out);
  } else {
    throw new Error("Secure random generator unavailable.");
  }
  return out;
}

export function writeU64LE(buf: Uint8Array, offset: number, value: bigint): void {
  if (value < BigInt(0) || value > U64_MAX) {
    throw new Error("u64 value out of range (must be between 0 and 2^64 - 1).");
  }
  let v = value;
  const mask = BigInt(0xff);
  const shift = BigInt(8);
  for (let i = 0; i < 8; i += 1) {
    buf[offset + i] = Number(v & mask);
    v >>= shift;
  }
}

function readU16LE(buf: Uint8Array, offset: number): number {
  return buf[offset] | (buf[offset + 1] << 8);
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

function concatBytes(parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((acc, part) => acc + part.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

export function findMarketConfigPda(
  configId: Uint8Array,
  programId: PublicKey = getPanoramaMarketProgramId()
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync([SEED_MARKET_CONFIG, configId], programId);
}

export function findDeploymentPda(
  marketConfig: PublicKey,
  deploymentId: Uint8Array,
  programId: PublicKey = getPanoramaMarketProgramId()
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [SEED_DEPLOYMENT, marketConfig.toBytes(), deploymentId],
    programId
  );
}

export function findOfferPda(
  marketConfig: PublicKey,
  offerId: Uint8Array,
  programId: PublicKey = getPanoramaMarketProgramId()
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [SEED_OFFER, marketConfig.toBytes(), offerId],
    programId
  );
}

export function findAccessGrantPda(
  marketConfig: PublicKey,
  offerId: Uint8Array,
  grantee: PublicKey,
  programId: PublicKey = getPanoramaMarketProgramId()
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [SEED_ACCESS_GRANT, marketConfig.toBytes(), offerId, grantee.toBytes()],
    programId
  );
}

export function findAccessRecordPda(
  marketConfig: PublicKey,
  datasetId: Uint8Array,
  user: PublicKey,
  programId: PublicKey = getPanoramaMarketProgramId()
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [SEED_ACCESS_RECORD, marketConfig.toBytes(), datasetId, user.toBytes()],
    programId
  );
}

export async function getDefaultMarketConfigPda(): Promise<PublicKey> {
  const configId = await hexOrLabelToBytes32(marketConfigIdLabel);
  const [pda] = findMarketConfigPda(configId);
  return pda;
}

/**
 * Verify that the RPC cluster matches the expected Solana cluster before signing transactions.
 */
export async function assertSolanaCluster(
  connection: Connection,
  expectedCluster: SolanaCluster = solanaCluster
): Promise<void> {
  const genesisHash = await connection.getGenesisHash();
  const detectedCluster = GENESIS_TO_CLUSTER[genesisHash];
  const expectedGenesis = CLUSTER_GENESIS_HASHES[expectedCluster];
  if (detectedCluster && detectedCluster !== expectedCluster) {
    throw new Error(
      `Wrong Solana cluster connected (${detectedCluster}). Expected ${expectedCluster}.`
    );
  }
  if (process.env.NODE_ENV === "production" && genesisHash !== expectedGenesis) {
    throw new Error(
      `Connected RPC genesis hash does not match Solana ${expectedCluster}.`
    );
  }
  if (!detectedCluster && expectedCluster === "mainnet-beta" && genesisHash !== expectedGenesis) {
    throw new Error(
      "Connected RPC genesis hash does not match Solana mainnet-beta."
    );
  }
}

export async function fetchMarketConfig(
  connection: Connection,
  marketConfigAddress?: PublicKey
): Promise<DecodedMarketConfig | null> {
  const programId = getPanoramaMarketProgramId();
  const pda = marketConfigAddress ?? (await getDefaultMarketConfigPda());
  const info = await connection.getAccountInfo(pda, "confirmed");
  if (!info || info.data.length < 156) return null;
  if (!info.owner.equals(programId)) {
    throw new Error("MarketConfig account is not owned by the configured panorama-market program.");
  }
  const data = new Uint8Array(info.data);
  const expectedDisc = await anchorDiscriminator("account", "MarketConfig");
  for (let i = 0; i < 8; i += 1) {
    if (data[i] !== expectedDisc[i]) {
      throw new Error("Invalid MarketConfig Anchor account discriminator.");
    }
  }
  return {
    address: pda,
    configId: data.slice(8, 40),
    admin: new PublicKey(data.slice(40, 72)),
    treasury: new PublicKey(data.slice(72, 104)),
    settlementAuthority: new PublicKey(data.slice(104, 136)),
    feeBps: readU16LE(data, 136),
    paused: data[138] === 1,
    createdAt: readI64LE(data, 139),
    updatedAt: readI64LE(data, 147),
    bump: data[155],
  };
}

export async function fetchDeploymentsForOwner(
  connection: Connection,
  owner: PublicKey
): Promise<DecodedDeployment[]> {
  const disc = await anchorDiscriminator("account", "Deployment");
  const marketConfigPda = await getDefaultMarketConfigPda();
  const accounts = await connection.getProgramAccounts(getPanoramaMarketProgramId(), {
    commitment: "confirmed",
    filters: [
      { memcmp: { offset: 0, bytes: bs58.encode(disc) } },
      { memcmp: { offset: 8, bytes: marketConfigPda.toBase58() } },
      { memcmp: { offset: 72, bytes: owner.toBase58() } },
    ],
  });

  const results: DecodedDeployment[] = [];
  for (const { pubkey, account } of accounts) {
    if (account.data.length < 114) continue;
    const data = new Uint8Array(account.data);
    results.push({
      address: pubkey,
      marketConfig: new PublicKey(data.slice(8, 40)),
      deploymentId: bytesToHex32(data.slice(40, 72)),
      owner: new PublicKey(data.slice(72, 104)),
      active: data[104] === 1,
      createdAt: readI64LE(data, 105),
    });
  }
  return results;
}

export async function fetchAllOffers(connection: Connection): Promise<DecodedOffer[]> {
  const disc = await anchorDiscriminator("account", "Offer");
  const marketConfigPda = await getDefaultMarketConfigPda();
  const accounts = await connection.getProgramAccounts(getPanoramaMarketProgramId(), {
    commitment: "confirmed",
    filters: [
      { memcmp: { offset: 0, bytes: bs58.encode(disc) } },
      { memcmp: { offset: 8, bytes: marketConfigPda.toBase58() } },
    ],
  });

  const nativeSolMint = PublicKey.default.toBase58();
  const offers: DecodedOffer[] = [];
  for (const { pubkey, account } of accounts) {
    if (account.data.length < 250) continue;
    const data = new Uint8Array(account.data);
    const active = data[232] === 1;
    if (!active) continue;

    const paymentMint = new PublicKey(data.slice(144, 176)).toBase58();
    if (paymentMint !== nativeSolMint) continue;

    const priceLamports = readU64LE(data, 136);
    offers.push({
      address: pubkey,
      marketConfig: new PublicKey(data.slice(8, 40)),
      offerId: bytesToHex32(data.slice(40, 72)),
      deploymentId: bytesToHex32(data.slice(72, 104)),
      beneficiary: new PublicKey(data.slice(104, 136)).toBase58(),
      priceLamports,
      priceSol: formatSolFromLamports(priceLamports),
      paymentMint,
      requiredFlags: readU64LE(data, 176).toString(),
      readRoles: readU64LE(data, 184).toString(),
      termSeconds: readU64LE(data, 192).toString(),
      dataIdsHash: bytesToHex32(data.slice(200, 232)),
      active,
    });
  }
  return offers;
}

export async function fetchAccessGrantsForGrantee(
  connection: Connection,
  grantee: PublicKey
): Promise<DecodedAccessGrant[]> {
  const disc = await anchorDiscriminator("account", "AccessGrant");
  const marketConfigPda = await getDefaultMarketConfigPda();
  const accounts = await connection.getProgramAccounts(getPanoramaMarketProgramId(), {
    commitment: "confirmed",
    filters: [
      { memcmp: { offset: 0, bytes: bs58.encode(disc) } },
      { memcmp: { offset: 8, bytes: marketConfigPda.toBase58() } },
      { memcmp: { offset: 104, bytes: grantee.toBase58() } },
    ],
  });

  const grants: DecodedAccessGrant[] = [];
  for (const { pubkey, account } of accounts) {
    if (account.data.length < 178) continue;
    const data = new Uint8Array(account.data);
    grants.push({
      address: pubkey,
      marketConfig: new PublicKey(data.slice(8, 40)),
      offerId: bytesToHex32(data.slice(40, 72)),
      deploymentId: bytesToHex32(data.slice(72, 104)),
      grantee: new PublicKey(data.slice(104, 136)).toBase58(),
      readRoles: readU64LE(data, 136).toString(),
      amountPaidLamports: readU64LE(data, 144),
      feePaidLamports: readU64LE(data, 152),
      grantedAt: readI64LE(data, 160),
      expiresAt: readI64LE(data, 168),
      active: data[176] === 1,
    });
  }
  return grants;
}

/**
 * Fetches cached on-chain Offers via the server-side `/api/onchain/market` endpoint
 * (backed by Helius `getProgramAccountsV2` + TTL cache) so browser tabs never invoke
 * unpaginated `getProgramAccounts` directly.
 */
export async function fetchAllOffersViaApi(
  fetchImpl: typeof fetch = globalThis.fetch
): Promise<DecodedOffer[]> {
  const res = await fetchImpl("/api/onchain/market?kind=offers", {
    method: "GET",
    headers: { Accept: "application/json" },
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch on-chain offers (HTTP ${res.status})`);
  }
  const json = await res.json();
  const rows = Array.isArray(json?.data) ? json.data : [];
  return rows.map((row: any): DecodedOffer => ({
    address: new PublicKey(row.address),
    marketConfig: new PublicKey(row.marketConfig),
    offerId: String(row.offerId),
    deploymentId: String(row.deploymentId),
    beneficiary: String(row.beneficiary),
    priceLamports: BigInt(row.priceLamports),
    priceSol: String(row.priceSol),
    paymentMint: String(row.paymentMint),
    requiredFlags: String(row.requiredFlags),
    readRoles: String(row.readRoles),
    termSeconds: String(row.termSeconds),
    dataIdsHash: String(row.dataIdsHash),
    active: Boolean(row.active),
  }));
}

export async function fetchDeploymentsForOwnerViaApi(
  owner: PublicKey | string,
  fetchImpl: typeof fetch = globalThis.fetch
): Promise<DecodedDeployment[]> {
  const ownerBase58 = typeof owner === "string" ? owner.trim() : owner.toBase58();
  const res = await fetchImpl(
    `/api/onchain/market?kind=deployments&owner=${encodeURIComponent(ownerBase58)}`,
    {
      method: "GET",
      headers: { Accept: "application/json" },
    }
  );
  if (!res.ok) {
    throw new Error(`Failed to fetch on-chain deployments (HTTP ${res.status})`);
  }
  const json = await res.json();
  const rows = Array.isArray(json?.data) ? json.data : [];
  return rows.map((row: any): DecodedDeployment => ({
    address: new PublicKey(row.address),
    marketConfig: new PublicKey(row.marketConfig),
    deploymentId: String(row.deploymentId),
    owner: new PublicKey(row.owner),
    active: Boolean(row.active),
    createdAt: BigInt(row.createdAt),
  }));
}

export async function fetchAccessGrantsForGranteeViaApi(
  grantee: PublicKey | string,
  fetchImpl: typeof fetch = globalThis.fetch
): Promise<DecodedAccessGrant[]> {
  const granteeBase58 = typeof grantee === "string" ? grantee.trim() : grantee.toBase58();
  const res = await fetchImpl(
    `/api/onchain/market?kind=grants&grantee=${encodeURIComponent(granteeBase58)}`,
    {
      method: "GET",
      headers: { Accept: "application/json" },
    }
  );
  if (!res.ok) {
    throw new Error(`Failed to fetch on-chain access grants (HTTP ${res.status})`);
  }
  const json = await res.json();
  const rows = Array.isArray(json?.data) ? json.data : [];
  return rows.map((row: any): DecodedAccessGrant => ({
    address: new PublicKey(row.address),
    marketConfig: new PublicKey(row.marketConfig),
    offerId: String(row.offerId),
    deploymentId: String(row.deploymentId),
    grantee: String(row.grantee),
    readRoles: String(row.readRoles),
    amountPaidLamports: BigInt(row.amountPaidLamports),
    feePaidLamports: BigInt(row.feePaidLamports),
    grantedAt: BigInt(row.grantedAt),
    expiresAt: BigInt(row.expiresAt),
    active: Boolean(row.active),
  }));
}

export interface AddOfferParams {
  connection: Connection;
  beneficiary: PublicKey;
  deploymentId: string;
  priceSol: string;
  requiredFlags: string;
  readRoles: string;
  termSeconds: string;
  dataIdsLabel?: string;
  offerIdHex?: string;
  cluster?: SolanaCluster;
}

export async function buildAddOfferTransaction(params: AddOfferParams): Promise<{
  transaction: Transaction;
  offerIdHex: string;
  offerPda: PublicKey;
}> {
  await assertSolanaCluster(params.connection, params.cluster ?? solanaCluster);

  const programId = getPanoramaMarketProgramId();
  const marketConfig = await getDefaultMarketConfigPda();
  const offerIdBytes = params.offerIdHex
    ? hex32ToBytes(params.offerIdHex)
    : randomBytes32();
  const deploymentIdBytes = await hexOrLabelToBytes32(params.deploymentId);
  const dataIdsHashBytes = await hexOrLabelToBytes32(
    params.dataIdsLabel ||
      "0x35b7cedc9d1feae95b41395a8e7a5f133c908e302fa8807100284fefa684fc7b"
  );

  const priceLamports = parseLamportsFromSol(params.priceSol);
  const paymentMint = PublicKey.default;
  const requiredFlags = BigInt(params.requiredFlags.trim());
  const readRoles = BigInt(params.readRoles.trim());
  const rawTerm = BigInt(params.termSeconds.trim());
  const termSeconds = rawTerm > BigInt(0) ? rawTerm : BigInt(86400);

  const [deploymentPda] = findDeploymentPda(marketConfig, deploymentIdBytes, programId);
  const [offerPda] = findOfferPda(marketConfig, offerIdBytes, programId);

  const disc = await anchorDiscriminator("global", "add_offer");
  const u64Buf = new Uint8Array(8);
  const reqBuf = new Uint8Array(8);
  const rolesBuf = new Uint8Array(8);
  const termBuf = new Uint8Array(8);
  writeU64LE(u64Buf, 0, priceLamports);
  writeU64LE(reqBuf, 0, requiredFlags);
  writeU64LE(rolesBuf, 0, readRoles);
  writeU64LE(termBuf, 0, termSeconds);

  const data = concatBytes([
    disc,
    offerIdBytes,
    deploymentIdBytes,
    u64Buf,
    paymentMint.toBytes(),
    reqBuf,
    rolesBuf,
    termBuf,
    dataIdsHashBytes,
  ]);

  const instruction = new TransactionInstruction({
    programId,
    keys: [
      { pubkey: marketConfig, isSigner: false, isWritable: false },
      { pubkey: deploymentPda, isSigner: false, isWritable: false },
      { pubkey: params.beneficiary, isSigner: true, isWritable: true },
      { pubkey: offerPda, isSigner: false, isWritable: true },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data: Buffer.from(data),
  });

  const transaction = new Transaction().add(instruction);
  return {
    transaction,
    offerIdHex: bytesToHex32(offerIdBytes),
    offerPda,
  };
}

export interface RemoveOfferParams {
  connection: Connection;
  authority: PublicKey;
  offerId: string;
  cluster?: SolanaCluster;
}

export async function buildRemoveOfferTransaction(
  params: RemoveOfferParams
): Promise<Transaction> {
  await assertSolanaCluster(params.connection, params.cluster ?? solanaCluster);

  const programId = getPanoramaMarketProgramId();
  const marketConfig = await getDefaultMarketConfigPda();
  const offerIdBytes = await hexOrLabelToBytes32(params.offerId);
  const [offerPda] = findOfferPda(marketConfig, offerIdBytes, programId);

  const disc = await anchorDiscriminator("global", "remove_offer");
  const data = concatBytes([disc, offerIdBytes]);

  const instruction = new TransactionInstruction({
    programId,
    keys: [
      { pubkey: marketConfig, isSigner: false, isWritable: false },
      { pubkey: params.authority, isSigner: true, isWritable: false },
      { pubkey: offerPda, isSigner: false, isWritable: true },
    ],
    data: Buffer.from(data),
  });

  return new Transaction().add(instruction);
}

export interface PurchaseOfferParams {
  connection: Connection;
  grantee: PublicKey;
  offerId: string;
  beneficiary: string;
  durationSeconds: bigint;
  cluster?: SolanaCluster;
}

export async function buildPurchaseOfferTransaction(
  params: PurchaseOfferParams
): Promise<{ transaction: Transaction; accessGrantPda: PublicKey }> {
  await assertSolanaCluster(params.connection, params.cluster ?? solanaCluster);

  if (!isNonZeroSolanaAddress(params.beneficiary)) {
    throw new Error("Offer beneficiary is not a valid Solana address.");
  }
  if (params.durationSeconds <= BigInt(0)) {
    throw new Error("Purchase duration must be greater than zero seconds.");
  }

  const programId = getPanoramaMarketProgramId();
  const marketConfig = await getDefaultMarketConfigPda();
  const configAccount = await fetchMarketConfig(params.connection, marketConfig);
  if (!configAccount) {
    throw new Error(
      `MarketConfig PDA (${marketConfig.toBase58()}) is not initialized on ${params.cluster ?? solanaCluster}.`
    );
  }

  const offerIdBytes = await hexOrLabelToBytes32(params.offerId);
  const [offerPda] = findOfferPda(marketConfig, offerIdBytes, programId);
  const [accessGrantPda] = findAccessGrantPda(
    marketConfig,
    offerIdBytes,
    params.grantee,
    programId
  );

  const disc = await anchorDiscriminator("global", "purchase_offer");
  const durBuf = new Uint8Array(8);
  writeU64LE(durBuf, 0, params.durationSeconds);
  const data = concatBytes([disc, durBuf]);

  const instruction = new TransactionInstruction({
    programId,
    keys: [
      { pubkey: marketConfig, isSigner: false, isWritable: false },
      { pubkey: offerPda, isSigner: false, isWritable: false },
      { pubkey: params.grantee, isSigner: true, isWritable: true },
      { pubkey: new PublicKey(params.beneficiary), isSigner: false, isWritable: true },
      { pubkey: configAccount.treasury, isSigner: false, isWritable: true },
      { pubkey: accessGrantPda, isSigner: false, isWritable: true },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data: Buffer.from(data),
  });

  return {
    transaction: new Transaction().add(instruction),
    accessGrantPda,
  };
}

export interface RecordAccessParams {
  connection: Connection;
  user: PublicKey;
  datasetLabel: string;
  cluster?: SolanaCluster;
}

export async function buildRecordAccessTransaction(
  params: RecordAccessParams
): Promise<{
  transaction: Transaction;
  datasetIdHex: string;
  accessRecordPda: PublicKey;
}> {
  await assertSolanaCluster(params.connection, params.cluster ?? solanaCluster);

  const programId = getPanoramaMarketProgramId();
  const marketConfig = await getDefaultMarketConfigPda();
  const datasetIdBytes = await hexOrLabelToBytes32(params.datasetLabel);
  const [accessRecordPda] = findAccessRecordPda(
    marketConfig,
    datasetIdBytes,
    params.user,
    programId
  );

  const disc = await anchorDiscriminator("global", "record_access");
  const data = concatBytes([disc, datasetIdBytes]);

  const instruction = new TransactionInstruction({
    programId,
    keys: [
      { pubkey: marketConfig, isSigner: false, isWritable: false },
      { pubkey: params.user, isSigner: true, isWritable: true },
      { pubkey: accessRecordPda, isSigner: false, isWritable: true },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data: Buffer.from(data),
  });

  return {
    transaction: new Transaction().add(instruction),
    datasetIdHex: bytesToHex32(datasetIdBytes),
    accessRecordPda,
  };
}
