/**
 * Typed Solana Anchor client for `panorama-splitter` (O(1) u128 fixed-point Revenue Splitter).
 * Supports native SOL & standard SPL/Token-2022 Publisher Syndicates + Zero-PII Data Union Merkle Epochs.
 */
import { AccountMeta, PublicKey, SystemProgram, TransactionInstruction } from "@solana/web3.js";
import { isValidSolanaAddress } from "@/lib/security";

export const DEFAULT_PANORAMA_SPLITTER_PROGRAM_ID =
  "E9q52F6RRPGMb4yatWW1AzyNEiMuB9FhMpDcWvwrQuJf";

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

export function getPanoramaSplitterProgramId(): PublicKey {
  const raw = (
    process.env.NEXT_PUBLIC_PANORAMA_SPLITTER_PROGRAM_ID ||
    DEFAULT_PANORAMA_SPLITTER_PROGRAM_ID
  ).trim();
  if (!isValidSolanaAddress(raw)) {
    throw new Error("Invalid NEXT_PUBLIC_PANORAMA_SPLITTER_PROGRAM_ID");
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
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
      ...splReadKeys(params.splVault),
    ],
    data: Buffer.from(data),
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
