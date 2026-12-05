/**
 * Typed Solana Anchor client for `panorama-splitter` (O(1) u128 fixed-point Revenue Splitter).
 * Supports native SOL & standard SPL/Token-2022 Publisher Syndicates + Zero-PII Data Union Merkle Epochs.
 */
import { AccountMeta, PublicKey, SystemProgram, TransactionInstruction } from "@solana/web3.js";
import { isValidSolanaAddress } from "@/lib/security";
import {
  DEVNET_PANORAMA_SPLITTER_PROGRAM_ID,
  KNOWN_DEVNET_PROGRAM_IDS,
  MAINNET_PANORAMA_SPLITTER_PROGRAM_ID,
  SolanaCluster,
  resolveSolanaCluster,
} from "@/web3/config";

export const DEFAULT_PANORAMA_SPLITTER_PROGRAM_ID = DEVNET_PANORAMA_SPLITTER_PROGRAM_ID;
export { MAINNET_PANORAMA_SPLITTER_PROGRAM_ID };

export const POOL_KIND_PUBLISHER_SYNDICATE = 0;
export const POOL_KIND_DATA_UNION = 1;
export const POOL_KIND_UGC_CREATIVE = 2;
export const POOL_KIND_COMMENT_THREAD = 3;
export const POOL_KIND_STREAMY_VIDEO = 4;
export const POOL_KIND_INFRA_PROVER = 5;
export const POOL_KIND_REFERRAL_BOUNTY = 6;
export type SplitPoolKind = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export const RPS_PRECISION = BigInt("1000000000000000000");

const U64_MAX = BigInt("18446744073709551615");
const I64_MIN = BigInt("-9223372036854775808");
const I64_MAX = BigInt("9223372036854775807");

export type SplVaultAccounts = {
  vaultTokenAccount: PublicKey;
  tokenProgramId: PublicKey;
};

export type SplInitAccounts = SplVaultAccounts & {
  mintAccount: PublicKey;
};

export type SplTransferAccounts = SplInitAccounts & {
  counterpartyTokenAccount: PublicKey;
};

export function getPanoramaSplitterProgramId(
  cluster: SolanaCluster = resolveSolanaCluster(),
  configuredOverride?: string
): PublicKey {
  const defaultId =
    cluster === "mainnet-beta"
      ? MAINNET_PANORAMA_SPLITTER_PROGRAM_ID
      : DEVNET_PANORAMA_SPLITTER_PROGRAM_ID;
  const configured = (
    configuredOverride ??
    process.env.NEXT_PUBLIC_PANORAMA_SPLITTER_PROGRAM_ID ??
    ""
  ).trim();
  const raw = configured || defaultId;
  if (!isValidSolanaAddress(raw)) {
    throw new Error("Invalid NEXT_PUBLIC_PANORAMA_SPLITTER_PROGRAM_ID");
  }
  if (cluster === "mainnet-beta" && KNOWN_DEVNET_PROGRAM_IDS.has(raw)) {
    throw new Error(
      `Refusing to use Devnet program ID (${raw}) on Solana mainnet-beta.`
    );
  }
  return new PublicKey(raw);
}

async function sha256Bytes(parts: Uint8Array[]): Promise<Uint8Array> {
  const totalLen = parts.reduce((acc, p) => acc + p.length, 0);
  const merged = new Uint8Array(totalLen);
  let offset = 0;
  for (const part of parts) {
    merged.set(part, offset);
    offset += part.length;
  }
  const digest = await crypto.subtle.digest("SHA-256", merged);
  return new Uint8Array(digest);
}

async function anchorDiscriminator(name: string): Promise<Uint8Array> {
  const hash = await sha256Bytes([new TextEncoder().encode(`global:${name}`)]);
  return hash.slice(0, 8);
}

function u64Le(value: bigint): Uint8Array {
  if (value < BigInt(0) || value > U64_MAX) {
    throw new Error("Value out of u64 range");
  }
  const buf = new ArrayBuffer(8);
  new DataView(buf).setBigUint64(0, value, true);
  return new Uint8Array(buf);
}

function i64Le(value: bigint): Uint8Array {
  if (value < I64_MIN || value > I64_MAX) {
    throw new Error("Value out of i64 range");
  }
  const buf = new ArrayBuffer(8);
  new DataView(buf).setBigInt64(0, value, true);
  return new Uint8Array(buf);
}

export async function labelToPoolIdBytes32(label: string): Promise<Uint8Array> {
  const trimmed = label.trim();
  if (!trimmed) throw new Error("Pool label cannot be empty");
  if (/^0x[0-9a-fA-F]{64}$/.test(trimmed)) {
    const out = new Uint8Array(32);
    for (let i = 0; i < 32; i += 1) {
      out[i] = parseInt(trimmed.slice(2 + i * 2, 4 + i * 2), 16);
    }
    return out;
  }
  return sha256Bytes([new TextEncoder().encode(trimmed)]);
}

/** Matches Rust `seeds = [b"split_pool", admin.key().as_ref(), pool_id.as_ref()]`. */
export function findSplitPoolPda(
  adminPubkey: PublicKey,
  poolIdBytes32: Uint8Array,
  programId: PublicKey = getPanoramaSplitterProgramId()
): [PublicKey, number] {
  if (poolIdBytes32.length !== 32) {
    throw new Error("poolIdBytes32 must be exactly 32 bytes");
  }
  return PublicKey.findProgramAddressSync(
    [new TextEncoder().encode("split_pool"), adminPubkey.toBytes(), poolIdBytes32],
    programId
  );
}

export function findSplitVaultPda(
  splitPoolPda: PublicKey,
  programId: PublicKey = getPanoramaSplitterProgramId()
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [new TextEncoder().encode("split_vault"), splitPoolPda.toBytes()],
    programId
  );
}

export function findMemberSharePda(
  splitPoolPda: PublicKey,
  memberPubkey: PublicKey,
  programId: PublicKey = getPanoramaSplitterProgramId()
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [new TextEncoder().encode("member_share"), splitPoolPda.toBytes(), memberPubkey.toBytes()],
    programId
  );
}

export function findMerkleEpochPda(
  splitPoolPda: PublicKey,
  epochIndex: bigint,
  programId: PublicKey = getPanoramaSplitterProgramId()
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [new TextEncoder().encode("merkle_epoch"), splitPoolPda.toBytes(), u64Le(epochIndex)],
    programId
  );
}

export function findEpochClaimReceiptPda(
  merkleEpochPda: PublicKey,
  claimantPubkey: PublicKey,
  programId: PublicKey = getPanoramaSplitterProgramId()
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [new TextEncoder().encode("epoch_claim"), merkleEpochPda.toBytes(), claimantPubkey.toBytes()],
    programId
  );
}

function splReadKeys(spl?: SplVaultAccounts): AccountMeta[] {
  if (!spl) return [];
  return [
    { pubkey: spl.vaultTokenAccount, isSigner: false, isWritable: false },
    { pubkey: spl.tokenProgramId, isSigner: false, isWritable: false },
  ];
}

function splTransferKeys(spl?: SplTransferAccounts): AccountMeta[] {
  if (!spl) return [];
  return [
    { pubkey: spl.vaultTokenAccount, isSigner: false, isWritable: true },
    { pubkey: spl.counterpartyTokenAccount, isSigner: false, isWritable: true },
    { pubkey: spl.mintAccount, isSigner: false, isWritable: false },
    { pubkey: spl.tokenProgramId, isSigner: false, isWritable: false },
  ];
}

export async function buildInitializeSplitPoolIx(params: {
  admin: PublicKey;
  poolIdBytes32: Uint8Array;
  poolKind: SplitPoolKind;
  paymentMint?: PublicKey;
  splInit?: SplInitAccounts;
  programId?: PublicKey;
}): Promise<{ ix: TransactionInstruction; splitPoolPda: PublicKey; splitVaultPda: PublicKey }> {
  if (params.poolIdBytes32.length !== 32) {
    throw new Error("poolIdBytes32 must be exactly 32 bytes");
  }
  const programId = params.programId ?? getPanoramaSplitterProgramId();
  const paymentMint = params.paymentMint ?? PublicKey.default;
  if (!paymentMint.equals(PublicKey.default) && !params.splInit) {
    throw new Error("splInit accounts are required for non-SOL SPL split pools");
  }
  const [splitPoolPda] = findSplitPoolPda(params.admin, params.poolIdBytes32, programId);
  const [splitVaultPda] = findSplitVaultPda(splitPoolPda, programId);
  const disc = await anchorDiscriminator("initialize_split_pool");
  const data = new Uint8Array(8 + 32 + 1 + 32);
  data.set(disc, 0);
  data.set(params.poolIdBytes32, 8);
  data[40] = params.poolKind;
  data.set(paymentMint.toBytes(), 41);

  const extraKeys: AccountMeta[] = params.splInit
    ? [
        { pubkey: params.splInit.vaultTokenAccount, isSigner: false, isWritable: false },
        { pubkey: params.splInit.mintAccount, isSigner: false, isWritable: false },
        { pubkey: params.splInit.tokenProgramId, isSigner: false, isWritable: false },
      ]
    : [];

  const ix = new TransactionInstruction({
    programId,
    keys: [
      { pubkey: params.admin, isSigner: true, isWritable: true },
      { pubkey: splitPoolPda, isSigner: false, isWritable: true },
      { pubkey: splitVaultPda, isSigner: false, isWritable: true },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
      ...extraKeys,
    ],
    data: Buffer.from(data),
  });
  return { ix, splitPoolPda, splitVaultPda };
}

export function findPoolUnallocatedPda(
  splitPoolPda: PublicKey,
  programId: PublicKey = getPanoramaSplitterProgramId()
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("pool_unallocated"), splitPoolPda.toBuffer()],
    programId
  );
}

export async function buildSetMemberSharesIx(params: {
  admin: PublicKey;
  splitPoolPda: PublicKey;
  member: PublicKey;
  newShares: bigint;
  expiresAtUnix?: bigint;
  splVault?: SplVaultAccounts;
  programId?: PublicKey;
}): Promise<TransactionInstruction> {
  const programId = params.programId ?? getPanoramaSplitterProgramId();
  const [splitVaultPda] = findSplitVaultPda(params.splitPoolPda, programId);
  const [memberSharePda] = findMemberSharePda(params.splitPoolPda, params.member, programId);
  const [poolUnallocatedPda] = findPoolUnallocatedPda(params.splitPoolPda, programId);
  const disc = await anchorDiscriminator("set_member_shares");
  const data = new Uint8Array(24);
  data.set(disc, 0);
  data.set(u64Le(params.newShares), 8);
  data.set(i64Le(params.expiresAtUnix ?? BigInt(0)), 16);

  return new TransactionInstruction({
    programId,
    keys: [
      { pubkey: params.admin, isSigner: true, isWritable: true },
      { pubkey: params.splitPoolPda, isSigner: false, isWritable: true },
      { pubkey: splitVaultPda, isSigner: false, isWritable: false },
      { pubkey: params.member, isSigner: false, isWritable: false },
      { pubkey: memberSharePda, isSigner: false, isWritable: true },
      { pubkey: poolUnallocatedPda, isSigner: false, isWritable: true },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
      ...splReadKeys(params.splVault),
    ],
    data: Buffer.from(data),
  });
}

export async function buildReleaseUnallocatedIx(params: {
  admin: PublicKey;
  splitPoolPda: PublicKey;
  splVault?: SplVaultAccounts;
  programId?: PublicKey;
}): Promise<TransactionInstruction> {
  const programId = params.programId ?? getPanoramaSplitterProgramId();
  const [splitVaultPda] = findSplitVaultPda(params.splitPoolPda, programId);
  const [poolUnallocatedPda] = findPoolUnallocatedPda(params.splitPoolPda, programId);
  const disc = await anchorDiscriminator("release_unallocated");

  return new TransactionInstruction({
    programId,
    keys: [
      { pubkey: params.admin, isSigner: true, isWritable: false },
      { pubkey: params.splitPoolPda, isSigner: false, isWritable: true },
      { pubkey: splitVaultPda, isSigner: false, isWritable: false },
      { pubkey: poolUnallocatedPda, isSigner: false, isWritable: true },
      ...splReadKeys(params.splVault),
    ],
    data: Buffer.from(disc),
  });
}

export async function buildExpireMemberShareIx(params: {
  splitPoolPda: PublicKey;
  member: PublicKey;
  splVault?: SplVaultAccounts;
  programId?: PublicKey;
}): Promise<TransactionInstruction> {
  const programId = params.programId ?? getPanoramaSplitterProgramId();
  const [splitVaultPda] = findSplitVaultPda(params.splitPoolPda, programId);
  const [memberSharePda] = findMemberSharePda(params.splitPoolPda, params.member, programId);
  const disc = await anchorDiscriminator("expire_member_share");

  return new TransactionInstruction({
    programId,
    keys: [
      { pubkey: params.splitPoolPda, isSigner: false, isWritable: true },
      { pubkey: splitVaultPda, isSigner: false, isWritable: false },
      { pubkey: memberSharePda, isSigner: false, isWritable: true },
      ...splReadKeys(params.splVault),
    ],
    data: Buffer.from(disc),
  });
}

export async function buildMigrateMemberShareIx(params: {
  payer: PublicKey;
  splitPoolPda: PublicKey;
  member: PublicKey;
  programId?: PublicKey;
}): Promise<TransactionInstruction> {
  const programId = params.programId ?? getPanoramaSplitterProgramId();
  const [memberSharePda] = findMemberSharePda(params.splitPoolPda, params.member, programId);
  const disc = await anchorDiscriminator("migrate_member_share");

  return new TransactionInstruction({
    programId,
    keys: [
      { pubkey: params.payer, isSigner: true, isWritable: true },
      { pubkey: params.splitPoolPda, isSigner: false, isWritable: false },
      { pubkey: memberSharePda, isSigner: false, isWritable: true },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data: Buffer.from(disc),
  });
}

export async function buildPushClaimToChildPoolIx(params: {
  parentPoolPda: PublicKey;
  childPoolPda: PublicKey;
  splTransfer?: SplTransferAccounts;
  programId?: PublicKey;
}): Promise<TransactionInstruction> {
  const programId = params.programId ?? getPanoramaSplitterProgramId();
  const [parentVaultPda] = findSplitVaultPda(params.parentPoolPda, programId);
  const [childVaultPda] = findSplitVaultPda(params.childPoolPda, programId);
  const [parentMemberSharePda] = findMemberSharePda(params.parentPoolPda, childVaultPda, programId);
  const disc = await anchorDiscriminator("push_claim_to_child_pool");

  return new TransactionInstruction({
    programId,
    keys: [
      { pubkey: params.parentPoolPda, isSigner: false, isWritable: true },
      { pubkey: parentVaultPda, isSigner: false, isWritable: true },
      { pubkey: params.childPoolPda, isSigner: false, isWritable: true },
      { pubkey: childVaultPda, isSigner: false, isWritable: true },
      { pubkey: parentMemberSharePda, isSigner: false, isWritable: true },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
      ...splTransferKeys(params.splTransfer),
    ],
    data: Buffer.from(disc),
  });
}

export async function buildClaimMemberShareIx(params: {
  member: PublicKey;
  splitPoolPda: PublicKey;
  amountLamports?: bigint;
  splTransfer?: SplTransferAccounts;
  programId?: PublicKey;
}): Promise<TransactionInstruction> {
  const programId = params.programId ?? getPanoramaSplitterProgramId();
  const [splitVaultPda] = findSplitVaultPda(params.splitPoolPda, programId);
  const [memberSharePda] = findMemberSharePda(params.splitPoolPda, params.member, programId);
  const disc = await anchorDiscriminator("claim_member_share");
  const data = new Uint8Array(16);
  data.set(disc, 0);
  data.set(u64Le(params.amountLamports ?? BigInt(0)), 8);

  return new TransactionInstruction({
    programId,
    keys: [
      { pubkey: params.member, isSigner: true, isWritable: true },
      { pubkey: params.splitPoolPda, isSigner: false, isWritable: true },
      { pubkey: splitVaultPda, isSigner: false, isWritable: true },
      { pubkey: memberSharePda, isSigner: false, isWritable: true },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
      ...splTransferKeys(params.splTransfer),
    ],
    data: Buffer.from(data),
  });
}

export async function buildClaimMerkleEpochIx(params: {
  claimant: PublicKey;
  splitPoolPda: PublicKey;
  epochIndex: bigint;
  amountLamports: bigint;
  proof: Uint8Array[];
  splTransfer?: SplTransferAccounts;
  programId?: PublicKey;
}): Promise<TransactionInstruction> {
  const programId = params.programId ?? getPanoramaSplitterProgramId();
  const [splitVaultPda] = findSplitVaultPda(params.splitPoolPda, programId);
  const [merkleEpochPda] = findMerkleEpochPda(params.splitPoolPda, params.epochIndex, programId);
  const [claimReceiptPda] = findEpochClaimReceiptPda(merkleEpochPda, params.claimant, programId);
  const disc = await anchorDiscriminator("claim_merkle_epoch");

  const vecLen = new Uint8Array(4);
  new DataView(vecLen.buffer).setUint32(0, params.proof.length, true);
  const data = new Uint8Array(8 + 8 + 8 + 4 + params.proof.length * 32);
  let offset = 0;
  data.set(disc, offset);
  offset += 8;
  data.set(u64Le(params.epochIndex), offset);
  offset += 8;
  data.set(u64Le(params.amountLamports), offset);
  offset += 8;
  data.set(vecLen, offset);
  offset += 4;
  for (const node of params.proof) {
    if (node.length !== 32) throw new Error("Each Merkle proof node must be 32 bytes");
    data.set(node, offset);
    offset += 32;
  }

  return new TransactionInstruction({
    programId,
    keys: [
      { pubkey: params.claimant, isSigner: true, isWritable: true },
      { pubkey: params.splitPoolPda, isSigner: false, isWritable: true },
      { pubkey: splitVaultPda, isSigner: false, isWritable: true },
      { pubkey: merkleEpochPda, isSigner: false, isWritable: true },
      { pubkey: claimReceiptPda, isSigner: false, isWritable: true },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
      ...splTransferKeys(params.splTransfer),
    ],
    data: Buffer.from(data),
  });
}

export async function buildCreateMerkleEpochIx(params: {
  admin: PublicKey;
  splitPoolPda: PublicKey;
  epochIndex: bigint;
  merkleRoot: Uint8Array;
  totalAllocatedLamports: bigint;
  expiresAtUnix: bigint;
  splVault?: SplVaultAccounts;
  splTransfer?: SplTransferAccounts;
  programId?: PublicKey;
}): Promise<TransactionInstruction> {
  if (params.merkleRoot.length !== 32) throw new Error("merkleRoot must be 32 bytes");
  const programId = params.programId ?? getPanoramaSplitterProgramId();
  const [splitVaultPda] = findSplitVaultPda(params.splitPoolPda, programId);
  const [merkleEpochPda] = findMerkleEpochPda(params.splitPoolPda, params.epochIndex, programId);
  const disc = await anchorDiscriminator("create_merkle_epoch");

  const data = new Uint8Array(8 + 8 + 32 + 8 + 8);
  let offset = 0;
  data.set(disc, offset);
  offset += 8;
  data.set(u64Le(params.epochIndex), offset);
  offset += 8;
  data.set(params.merkleRoot, offset);
  offset += 32;
  data.set(u64Le(params.totalAllocatedLamports), offset);
  offset += 8;
  data.set(i64Le(params.expiresAtUnix), offset);

  const extraKeys = params.splTransfer
    ? splTransferKeys(params.splTransfer)
    : splReadKeys(params.splVault);

  return new TransactionInstruction({
    programId,
    keys: [
      { pubkey: params.admin, isSigner: true, isWritable: true },
      { pubkey: params.splitPoolPda, isSigner: false, isWritable: true },
      { pubkey: splitVaultPda, isSigner: false, isWritable: true },
      { pubkey: merkleEpochPda, isSigner: false, isWritable: true },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
      ...extraKeys,
    ],
    data: Buffer.from(data),
  });
}

export async function buildSyncPoolIx(params: {
  splitPoolPda: PublicKey;
  splVault?: SplVaultAccounts;
  programId?: PublicKey;
}): Promise<TransactionInstruction> {
  const programId = params.programId ?? getPanoramaSplitterProgramId();
  const [splitVaultPda] = findSplitVaultPda(params.splitPoolPda, programId);
  const disc = await anchorDiscriminator("sync_pool");
  return new TransactionInstruction({
    programId,
    keys: [
      { pubkey: params.splitPoolPda, isSigner: false, isWritable: true },
      { pubkey: splitVaultPda, isSigner: false, isWritable: false },
      ...splReadKeys(params.splVault),
    ],
    data: Buffer.from(disc),
  });
}

export interface DecodedSplitPool {
  admin: string;
  pendingAdmin: string;
  poolKind: number;
  paymentMint: string;
  vault: string;
  vaultTokenAccount: string;
  tokenDecimals: number;
  totalShares: bigint;
  memberCount: bigint;
  accRewardPerShare: bigint;
  totalAccountedReceived: bigint;
  totalWithdrawn: bigint;
  merkleReserved: bigint;
  vaultRentReserve: bigint;
  paused: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface DecodedMemberShare {
  pool: string;
  member: string;
  shares: bigint;
  accruedUnclaimed: bigint;
  rewardDebtPerShare: bigint;
  totalClaimed: bigint;
  updatedAt: number;
  bump: number;
  expiresAt: number;
  isLegacy: boolean;
}

const RPS_PRECISION_BIG = BigInt("1000000000000000000");

/** Exact Anchor 8-byte account discriminators: sha256("account:<Name>")[0..8] */
export const SPLIT_POOL_ACCOUNT_DISCRIMINATOR = new Uint8Array([108, 164, 157, 233, 93, 74, 144, 98]);
export const MEMBER_SHARE_ACCOUNT_DISCRIMINATOR = new Uint8Array([147, 83, 53, 114, 23, 32, 6, 43]);
export const MERKLE_EPOCH_ACCOUNT_DISCRIMINATOR = new Uint8Array([7, 239, 65, 4, 4, 49, 97, 159]);
export const EPOCH_CLAIM_RECEIPT_ACCOUNT_DISCRIMINATOR = new Uint8Array([94, 184, 8, 13, 84, 22, 145, 146]);
export const EPOCH_CLAIM_RECEIPT_MIN_LEN = 89;

function hasDiscriminator(raw: Uint8Array, expected: Uint8Array): boolean {
  if (raw.byteLength < 8) return false;
  for (let i = 0; i < 8; i += 1) {
    if (raw[i] !== expected[i]) return false;
  }
  return true;
}

export function isValidEpochClaimReceiptAccount(
  info: { owner: PublicKey; data: Uint8Array } | null | undefined,
  programId: PublicKey = getPanoramaSplitterProgramId()
): boolean {
  if (!info || !info.data) return false;
  if (!info.owner.equals(programId)) return false;
  if (info.data.byteLength < EPOCH_CLAIM_RECEIPT_MIN_LEN) return false;
  return hasDiscriminator(info.data, EPOCH_CLAIM_RECEIPT_ACCOUNT_DISCRIMINATOR);
}

export interface DecodedMerkleEpoch {
  pool: string;
  epochIndex: bigint;
  merkleRoot: Uint8Array;
  totalAllocated: bigint;
  totalClaimed: bigint;
  expiresAt: number;
  closed: boolean;
  createdAt: number;
  bump: number;
}

function readU64LeView(view: DataView, offset: number): bigint {
  const lo = BigInt(view.getUint32(offset, true));
  const hi = BigInt(view.getUint32(offset + 4, true));
  return lo + (hi << BigInt(32));
}

function readI64LeView(view: DataView, offset: number): bigint {
  const u = readU64LeView(view, offset);
  const signBit = BigInt(1) << BigInt(63);
  return u >= signBit ? u - (BigInt(1) << BigInt(64)) : u;
}

function readU128LeView(view: DataView, offset: number): bigint {
  const lo = readU64LeView(view, offset);
  const hi = readU64LeView(view, offset + 8);
  return lo + (hi << BigInt(64));
}

export function decodeSplitPoolAccount(raw: Uint8Array): DecodedSplitPool {
  if (raw.byteLength < 285) {
    throw new Error(`SplitPool account data too short (${raw.byteLength} < 285)`);
  }
  if (!hasDiscriminator(raw, SPLIT_POOL_ACCOUNT_DISCRIMINATOR)) {
    throw new Error("Invalid SplitPool Anchor discriminator");
  }
  const view = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
  return {
    admin: new PublicKey(raw.subarray(40, 72)).toBase58(),
    pendingAdmin: new PublicKey(raw.subarray(72, 104)).toBase58(),
    poolKind: raw[104],
    paymentMint: new PublicKey(raw.subarray(105, 137)).toBase58(),
    vault: new PublicKey(raw.subarray(137, 169)).toBase58(),
    vaultTokenAccount: new PublicKey(raw.subarray(169, 201)).toBase58(),
    tokenDecimals: raw[201],
    totalShares: readU64LeView(view, 202),
    memberCount: readU64LeView(view, 210),
    accRewardPerShare: readU128LeView(view, 218),
    totalAccountedReceived: readU64LeView(view, 234),
    totalWithdrawn: readU64LeView(view, 242),
    merkleReserved: readU64LeView(view, 250),
    vaultRentReserve: readU64LeView(view, 258),
    paused: raw[266] !== 0,
    createdAt: Number(readI64LeView(view, 267)),
    updatedAt: Number(readI64LeView(view, 275)),
  };
}

export function decodeMemberShareAccount(raw: Uint8Array): DecodedMemberShare {
  if (raw.byteLength !== 121 && raw.byteLength < 129) {
    throw new Error(`Invalid MemberShare account length (${raw.byteLength}; expected 121 or >= 129)`);
  }
  if (!hasDiscriminator(raw, MEMBER_SHARE_ACCOUNT_DISCRIMINATOR)) {
    throw new Error("Invalid MemberShare Anchor discriminator");
  }
  const view = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
  const isLegacy = raw.byteLength === 121;
  return {
    pool: new PublicKey(raw.subarray(8, 40)).toBase58(),
    member: new PublicKey(raw.subarray(40, 72)).toBase58(),
    shares: readU64LeView(view, 72),
    accruedUnclaimed: readU64LeView(view, 80),
    rewardDebtPerShare: readU128LeView(view, 88),
    totalClaimed: readU64LeView(view, 104),
    updatedAt: Number(readI64LeView(view, 112)),
    bump: raw[120],
    expiresAt: isLegacy ? 0 : Number(readI64LeView(view, 121)),
    isLegacy,
  };
}

export function decodeMerkleEpochAccount(raw: Uint8Array): DecodedMerkleEpoch {
  if (raw.byteLength < 114) {
    throw new Error(`MerkleEpoch account data too short (${raw.byteLength} < 114)`);
  }
  if (!hasDiscriminator(raw, MERKLE_EPOCH_ACCOUNT_DISCRIMINATOR)) {
    throw new Error("Invalid MerkleEpoch Anchor discriminator");
  }
  const view = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
  return {
    pool: new PublicKey(raw.subarray(8, 40)).toBase58(),
    epochIndex: readU64LeView(view, 40),
    merkleRoot: new Uint8Array(raw.subarray(48, 80)),
    totalAllocated: readU64LeView(view, 80),
    totalClaimed: readU64LeView(view, 88),
    expiresAt: Number(readI64LeView(view, 96)),
    closed: raw[104] !== 0,
    createdAt: Number(readI64LeView(view, 105)),
    bump: raw[113],
  };
}

function compareBytes32(a: Uint8Array, b: Uint8Array): number {
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i += 1) {
    if (a[i] !== b[i]) return a[i] - b[i];
  }
  return a.length - b.length;
}

/** Locally verifies a SHA-256 Merkle proof against an on-chain `MerkleEpoch.merkle_root`. */
export async function verifyMerkleProofAgainstRoot(params: {
  splitPoolPda: PublicKey;
  epochIndex: bigint;
  claimant: PublicKey;
  amountLamports: bigint;
  proof: Uint8Array[];
  expectedRoot: Uint8Array;
}): Promise<boolean> {
  if (params.proof.length > 32 || params.expectedRoot.length !== 32) return false;
  const leafDomain = new TextEncoder().encode("panorama-splitter-leaf-v1");
  const nodeDomain = new TextEncoder().encode("panorama-splitter-node-v1");
  const leafInput = new Uint8Array(leafDomain.length + 32 + 8 + 32 + 8);
  let off = 0;
  leafInput.set(leafDomain, off);
  off += leafDomain.length;
  leafInput.set(params.splitPoolPda.toBytes(), off);
  off += 32;
  leafInput.set(u64Le(params.epochIndex), off);
  off += 8;
  leafInput.set(params.claimant.toBytes(), off);
  off += 32;
  leafInput.set(u64Le(params.amountLamports), off);

  let cur = new Uint8Array(await crypto.subtle.digest("SHA-256", leafInput));
  for (const sib of params.proof) {
    if (sib.length !== 32) return false;
    const [left, right] = compareBytes32(cur, sib) <= 0 ? [cur, sib] : [sib, cur];
    const nodeInput = new Uint8Array(nodeDomain.length + 64);
    nodeInput.set(nodeDomain, 0);
    nodeInput.set(left, nodeDomain.length);
    nodeInput.set(right, nodeDomain.length + 32);
    cur = new Uint8Array(await crypto.subtle.digest("SHA-256", nodeInput));
  }
  return compareBytes32(cur, params.expectedRoot) === 0;
}

export function computeLiveMemberClaimable(
  pool: DecodedSplitPool,
  member: DecodedMemberShare,
  liveVaultLamports?: bigint,
  nowUnixSec?: number
): bigint {
  const now = nowUnixSec ?? Math.floor(Date.now() / 1000);
  const isExpired = member.shares > BigInt(0) && member.expiresAt > 0 && now > member.expiresAt;
  let effectiveRps = pool.accRewardPerShare;

  // Include unsynced vault deposits ONLY if the member is not already past expires_at
  if (
    !isExpired &&
    liveVaultLamports !== undefined &&
    pool.totalShares > BigInt(0) &&
    pool.paymentMint === PublicKey.default.toBase58()
  ) {
    const spendable =
      liveVaultLamports > pool.vaultRentReserve
        ? liveVaultLamports - pool.vaultRentReserve
        : BigInt(0);
    const unreserved =
      spendable > pool.merkleReserved ? spendable - pool.merkleReserved : BigInt(0);
    const cumulative = unreserved + pool.totalWithdrawn;
    if (cumulative > pool.totalAccountedReceived) {
      const delta = cumulative - pool.totalAccountedReceived;
      const rpsDelta = (delta * RPS_PRECISION_BIG) / pool.totalShares;
      const exactDistributed = (rpsDelta * pool.totalShares) / RPS_PRECISION_BIG;
      if (exactDistributed > BigInt(0)) {
        effectiveRps += rpsDelta;
      }
    }
  }

  const rpsDiff =
    effectiveRps >= member.rewardDebtPerShare
      ? effectiveRps - member.rewardDebtPerShare
      : BigInt(0);
  const earned =
    member.shares > BigInt(0) ? (member.shares * rpsDiff) / RPS_PRECISION_BIG : BigInt(0);
  return member.accruedUnclaimed + earned;
}
