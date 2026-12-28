"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { PublicKey, Transaction } from "@solana/web3.js";
import {
  Wallet,
  RefreshCw,
  ArrowDownToLine,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  LogOut,
  Wrench,
} from "lucide-react";
import { useSolanaContext } from "@/providers/SolanaProvider";
import { resolveSaasApiUrl } from "@/lib/saasRoles";
import { U64_MAX } from "@/lib/security";
import { buildSolanaExplorerTxUrl } from "@/web3/config";
import { formatBaseUnits, shortenSolanaAddress } from "./splitFormat";
import {
  buildClaimMemberShareIx,
  buildClaimMerkleEpochIx,
  buildMigrateMemberShareIx,
  computeLiveMemberClaimable,
  decodeMemberShareAccount,
  decodeMerkleEpochAccount,
  decodeSplitPoolAccount,
  findEpochClaimReceiptPda,
  findMemberSharePda,
  findMerkleEpochPda,
  findSplitVaultPda,
  getPanoramaSplitterProgramId,
  isValidEpochClaimReceiptAccount,
  verifyMerkleProofAgainstRoot,
  type DecodedMemberShare,
  type DecodedSplitPool,
} from "@/lib/onchain/panoramaSplitter";

const RECEIPT_RENT_WARNING_LAMPORTS = BigInt(1_500_000); // ~0.0015 SOL EpochClaimReceipt rent
const MAX_API_CANDIDATE_POOLS = 25;
const MAX_API_EPOCHS_PER_POOL = 10;

const NATIVE_SOL_MINTS = new Set<string>([
  PublicKey.default.toBase58(),
  "So11111111111111111111111111111111111111112",
]);

const USDC_MINTS = new Set<string>([
  "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", // Mainnet-Beta USDC
  "4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU", // Devnet USDC
]);

export function resolvePaymentMintSymbol(paymentMint: string | null | undefined): string {
  const mint = String(paymentMint || "").trim();
  if (!mint || NATIVE_SOL_MINTS.has(mint)) return "SOL";
  if (USDC_MINTS.has(mint)) return "USDC";
  return "SPL";
}

const MAINNET_KNOWN_POOLS = [
  {
    id: "split_pub_panorama_demo",
    label: "pub-split:panorama-demo-network",
    displayName: "Panorama Publisher Syndicate (Mainnet-Beta)",
    poolPda: "4xcqsiz6G6kRbAwLfhKLg9kKV5wTYifpA6Zhubw7mETK",
  },
  {
    id: "split_du_verified_viewers",
    label: "data-union:verified-viewers-v1",
    displayName: "Verified Viewers Data Union (Mainnet-Beta)",
    poolPda: "3ehRRV7T4eRG9ssy4AGZRatPeFYfop9sPqqaaZJvfvB2",
  },
];

const DEVNET_KNOWN_POOLS = [
  {
    id: "split_pub_panorama_demo",
    label: "pub-split:panorama-demo-network",
    displayName: "Panorama Publisher Syndicate (Devnet)",
    poolPda: "J2ZKJ3GNyDJWnPFqAzgZv7kGUHWAxcZCNtRLcH2AnZ33",
  },
  {
    id: "split_du_verified_viewers",
    label: "data-union:verified-viewers-v1",
    displayName: "Verified Viewers Data Union (Devnet)",
    poolPda: "DKNJ1f3BSZGvJAN1okvbtQV6AdjW7hT8ThFeb6zr97fi",
  },
];

type SharePosition = {
  poolLabel: string;
  poolPda: string;
  pool: DecodedSplitPool;
  memberShare: DecodedMemberShare;
  claimableLamports: bigint;
  isExpired: boolean;
};

type MerkleClaimPosition = {
  poolId: string;
  poolLabel: string;
  poolPda: string;
  epochIndex: number;
  amountLamports: bigint;
  proofHex: string[];
  alreadyClaimedOnChain: boolean;
  belowReceiptRent: boolean;
};

function formatSol(lamports: bigint, decimals = 9): string {
  const nonNeg = lamports < BigInt(0) ? BigInt(0) : lamports;
  return formatBaseUnits(nonNeg, decimals, 4);
}

function parseStrictPositiveU64(raw: unknown): bigint | null {
  const str = String(raw ?? "").trim();
  if (!/^\d+$/.test(str)) return null;
  try {
    const val = BigInt(str);
    if (val <= BigInt(0) || val > U64_MAX) return null;
    return val;
  } catch {
    return null;
  }
}

function hexToBytes32(hex: string): Uint8Array | null {
  const clean = String(hex || "").replace(/^0x/i, "");
  if (!/^[0-9a-fA-F]{64}$/.test(clean)) return null;
  const out = new Uint8Array(32);
  for (let i = 0; i < 32; i += 1) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export default function SplitterWalletPortal() {
  const {
    publicKey,
    address,
    connected,
    connecting,
    walletName,
    cluster,
    connection,
    availableWallets,
    connect,
    disconnect,
    sendTransaction,
  } = useSolanaContext();

  const [walletSolBalance, setWalletSolBalance] = useState<bigint | null>(null);
  const [customPoolPda, setCustomPoolPda] = useState("");
  const [loading, setLoading] = useState(false);
  const [sharePositions, setSharePositions] = useState<SharePosition[]>([]);
  const [merklePositions, setMerklePositions] = useState<MerkleClaimPosition[]>([]);
  const [statusMsg, setStatusMsg] = useState<{ tone: "ok" | "err"; text: string; txSig?: string } | null>(
    null
  );
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const requestIdRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  const explorerTxUrl = (sig: string) => buildSolanaExplorerTxUrl(sig, cluster) || "";

  const refreshPositions = useCallback(
    async (explicitCustomPda?: string) => {
      if (!publicKey || !address) return;
      const reqId = ++requestIdRef.current;
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      try {
        const programId = getPanoramaSplitterProgramId();
        const bal = await connection.getBalance(publicKey, "confirmed");
        if (requestIdRef.current !== reqId) return;
        setWalletSolBalance(BigInt(bal));

        // Include cluster-matched canonical SplitPool PDAs (never cross-contaminate Devnet & Mainnet-Beta!)
        const candidates = new Map<
          string,
          { id: string; label: string; epochs: Array<{ epochIndex: number }> }
        >();
        const knownPools =
          cluster === "mainnet-beta"
            ? MAINNET_KNOWN_POOLS
            : cluster === "devnet"
              ? DEVNET_KNOWN_POOLS
              : [];
        for (const p of knownPools) {
          candidates.set(p.poolPda, { id: p.id, label: p.displayName, epochs: [] });
        }

        const apiUrl = resolveSaasApiUrl();
        if (apiUrl) {
          try {
            const res = await fetch(`${apiUrl}/v1/splits`, { signal: controller.signal });
            if (res.ok) {
              const json = await res.json();
              if (Array.isArray(json?.data)) {
                for (const p of json.data.slice(0, MAX_API_CANDIDATE_POOLS)) {
                  if (typeof p?.poolPda === "string" && p.poolPda.trim()) {
                    candidates.set(p.poolPda.trim(), {
                      id: String(p.id || ""),
                      label: String(p.displayName || p.label || p.poolPda),
                      epochs: Array.isArray(p.epochs) ? p.epochs.slice(0, MAX_API_EPOCHS_PER_POOL) : [],
                    });
                  }
                }
              }
            }
          } catch {
            // API unreachable or aborted; continue direct RPC scan
          }
        }
        if (requestIdRef.current !== reqId) return;

        const trimmedCustom = String(explicitCustomPda ?? "").trim();
        if (trimmedCustom) {
          try {
            const validCustom = new PublicKey(trimmedCustom).toBase58();
            if (!candidates.has(validCustom)) {
              candidates.set(validCustom, {
                id: "custom",
                label: `Custom Pool (${validCustom.slice(0, 8)}…)`,
                epochs: [],
              });
            }
          } catch {
            setStatusMsg({ tone: "err", text: "Invalid Base58 SplitPool PDA entered." });
          }
        }

        const foundShares: SharePosition[] = [];
        const foundMerkle: MerkleClaimPosition[] = [];
        const nowSec = Math.floor(Date.now() / 1000);

        for (const [poolPdaStr, meta] of candidates.entries()) {
          if (requestIdRef.current !== reqId) return;
          try {
            const poolKey = new PublicKey(poolPdaStr);
            const [vaultKey] = findSplitVaultPda(poolKey, programId);
            const [memberShareKey] = findMemberSharePda(poolKey, publicKey, programId);

            const [poolInfo, memberInfo, vaultBal] = await Promise.all([
              connection.getAccountInfo(poolKey, "confirmed"),
              connection.getAccountInfo(memberShareKey, "confirmed"),
              connection.getBalance(vaultKey, "confirmed"),
            ]);
            if (requestIdRef.current !== reqId) return;

            if (!poolInfo?.data || !poolInfo.owner.equals(programId)) continue;
            const decodedPool = decodeSplitPoolAccount(poolInfo.data);

            if (memberInfo?.data && memberInfo.owner.equals(programId)) {
              const decodedMember = decodeMemberShareAccount(memberInfo.data);
              const claimable = computeLiveMemberClaimable(
                decodedPool,
                decodedMember,
                BigInt(vaultBal),
                nowSec
              );
              const isExpired =
                decodedMember.shares > BigInt(0) &&
                decodedMember.expiresAt > 0 &&
                nowSec > decodedMember.expiresAt;
              foundShares.push({
                poolLabel: meta.label,
                poolPda: poolPdaStr,
                pool: decodedPool,
                memberShare: decodedMember,
                claimableLamports: claimable,
                isExpired,
              });
            }

            // Audit #3 H-5: Verify EVERY API Merkle proof against live on-chain SplitPool & MerkleEpoch!
            if (
              apiUrl &&
              meta.id &&
              meta.id !== "custom" &&
              meta.epochs.length > 0 &&
              !decodedPool.paused &&
              decodedPool.paymentMint === PublicKey.default.toBase58()
            ) {
              for (const ep of meta.epochs) {
                if (requestIdRef.current !== reqId) return;
                const epIdx = Number(ep.epochIndex);
                if (!Number.isSafeInteger(epIdx) || epIdx < 0) continue;
                try {
                  const proofRes = await fetch(
                    `${apiUrl}/v1/splits/${encodeURIComponent(meta.id)}/epochs/${epIdx}/proof/${encodeURIComponent(
                      address
                    )}`,
                    { signal: controller.signal }
                  );
                  if (!proofRes.ok) continue;
                  const proofJson = await proofRes.json();
                  const d = proofJson?.data;
                  const amtLamports = parseStrictPositiveU64(d?.amountLamports);
                  if (!amtLamports || !Array.isArray(d?.proof) || d.proof.length > 32) continue;

                  const proofBytes: Uint8Array[] = [];
                  let badNode = false;
                  for (const h of d.proof) {
                    const parsedNode = hexToBytes32(String(h));
                    if (!parsedNode) {
                      badNode = true;
                      break;
                    }
                    proofBytes.push(parsedNode);
                  }
                  if (badNode) continue;

                  const [epochPda] = findMerkleEpochPda(poolKey, BigInt(epIdx), programId);
                  const [receiptPda] = findEpochClaimReceiptPda(epochPda, publicKey, programId);
                  const [epochInfo, receiptInfo] = await Promise.all([
                    connection.getAccountInfo(epochPda, "confirmed"),
                    connection.getAccountInfo(receiptPda, "confirmed"),
                  ]);
                  if (requestIdRef.current !== reqId) return;
                  if (!epochInfo?.data || !epochInfo.owner.equals(programId)) continue;

                  const decodedEpoch = decodeMerkleEpochAccount(epochInfo.data);
                  if (decodedEpoch.pool !== poolPdaStr || decodedEpoch.closed) continue;
                  if (decodedEpoch.expiresAt > 0 && nowSec > decodedEpoch.expiresAt) continue;

                  const proofValid = await verifyMerkleProofAgainstRoot({
                    splitPoolPda: poolKey,
                    epochIndex: BigInt(epIdx),
                    claimant: publicKey,
                    amountLamports: amtLamports,
                    proof: proofBytes,
                    expectedRoot: decodedEpoch.merkleRoot,
                  });
                  if (!proofValid) continue;

                  foundMerkle.push({
                    poolId: meta.id,
                    poolLabel: meta.label,
                    poolPda: poolPdaStr,
                    epochIndex: epIdx,
                    amountLamports: amtLamports,
                    proofHex: d.proof.map(String),
                    alreadyClaimedOnChain: isValidEpochClaimReceiptAccount(receiptInfo, programId),
                    belowReceiptRent: amtLamports < RECEIPT_RENT_WARNING_LAMPORTS,
                  });
                } catch {
                  // Skip invalid or unverified epoch proof
                }
              }
            }
          } catch {
            // Skip invalid or non-matching pool account
          }
        }

        if (requestIdRef.current === reqId) {
          setSharePositions(foundShares);
          setMerklePositions(foundMerkle);
        }
      } finally {
        if (requestIdRef.current === reqId) {
          setLoading(false);
        }
      }
    },
    [publicKey, address, connection, cluster]
  );

  useEffect(() => {
    if (connected && publicKey) {
      void refreshPositions();
    } else {
      requestIdRef.current += 1;
      abortRef.current?.abort();
      setSharePositions([]);
      setMerklePositions([]);
      setWalletSolBalance(null);
    }
    return () => {
      abortRef.current?.abort();
    };
  }, [connected, publicKey, refreshPositions]);

  const handleClaimShare = async (pos: SharePosition) => {
    if (!publicKey) return;
    if (pos.pool.paymentMint !== PublicKey.default.toBase58()) {
      setStatusMsg({
        tone: "err",
        text: "SPL token pool claim requires associated token accounts; use the CLI/SDK for SPL pools.",
      });
      return;
    }
    const key = `share:${pos.poolPda}`;
    setBusyKey(key);
    setStatusMsg(null);
    try {
      // On-chain `claim_member_share` atomically runs `auto_expire_if_needed` BEFORE `sync_pool_accounting`
      const ix = await buildClaimMemberShareIx({
        member: publicKey,
        splitPoolPda: new PublicKey(pos.poolPda),
        amountLamports: BigInt(0),
      });
      const sig = await sendTransaction(new Transaction().add(ix));
      setStatusMsg({
        tone: "ok",
        text: `Claimed ${formatSol(pos.claimableLamports)} SOL on-chain!`,
        txSig: sig,
      });
      await refreshPositions(customPoolPda);
    } catch (err) {
      setStatusMsg({
        tone: "err",
        text: err instanceof Error ? err.message : "Transaction rejected or failed.",
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleMigrateLegacy = async (pos: SharePosition) => {
    if (!publicKey) return;
    const key = `migrate:${pos.poolPda}`;
    setBusyKey(key);
    setStatusMsg(null);
    try {
      const ix = await buildMigrateMemberShareIx({
        payer: publicKey,
        splitPoolPda: new PublicKey(pos.poolPda),
        member: publicKey,
      });
      const sig = await sendTransaction(new Transaction().add(ix));
      setStatusMsg({
        tone: "ok",
        text: "Migrated legacy 121-byte MemberShare PDA to v2 129-byte layout!",
        txSig: sig,
      });
      await refreshPositions(customPoolPda);
    } catch (err) {
      setStatusMsg({
        tone: "err",
        text: err instanceof Error ? err.message : "Migration transaction failed.",
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleClaimMerkle = async (pos: MerkleClaimPosition) => {
    if (!publicKey) return;
    const key = `merkle:${pos.poolPda}:${pos.epochIndex}`;
    setBusyKey(key);
    setStatusMsg(null);
    try {
      const proofBytes = pos.proofHex.map((h) => {
        const b = hexToBytes32(h);
        if (!b) throw new Error("Invalid 32-byte Merkle proof node");
        return b;
      });
      const ix = await buildClaimMerkleEpochIx({
        claimant: publicKey,
        splitPoolPda: new PublicKey(pos.poolPda),
        epochIndex: BigInt(pos.epochIndex),
        amountLamports: pos.amountLamports,
        proof: proofBytes,
      });
      const sig = await sendTransaction(new Transaction().add(ix));
      setStatusMsg({
        tone: "ok",
        text: `Merkle Epoch #${pos.epochIndex} claimed (${formatSol(pos.amountLamports)} SOL)!`,
        txSig: sig,
      });
      await refreshPositions(customPoolPda);
    } catch (err) {
      setStatusMsg({
        tone: "err",
        text: err instanceof Error ? err.message : "Merkle claim transaction failed.",
      });
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="rounded-2xl border border-cyan-400/30 bg-gradient-to-r from-[#0e1c3a]/90 via-[#150c3a]/90 to-[#1a0b38]/90 p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-300">
            <Wallet size={14} /> Real On-Chain Wallet Claim Portal · Solana {cluster}
          </div>
          <p className="text-xs text-violet-200/85">
            Connect Phantom, Solflare, or Backpack to inspect live on-chain <code>MemberShare</code> PDAs and
            cryptographically verified Zero-PII Merkle Epoch proofs, then sign 1-click self-custodial claims directly
            against <code>panorama_splitter</code>.
          </p>
        </div>

        {!connected ? (
          <div className="flex flex-wrap items-center gap-2">
            {availableWallets.length > 0 ? (
              availableWallets.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  disabled={connecting}
                  onClick={() => void connect(w.id)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/45 bg-cyan-500/20 px-4 py-2 text-xs font-bold text-cyan-100 hover:bg-cyan-500/35 transition cursor-pointer disabled:opacity-50"
                >
                  <Wallet size={13} /> {connecting ? "Connecting…" : `Connect ${w.name}`}
                </button>
              ))
            ) : (
              <a
                href="https://phantom.app/"
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/40 bg-cyan-500/15 px-4 py-2 text-xs font-bold text-cyan-100 hover:bg-cyan-500/30 transition"
              >
                Install Phantom / Solflare <ExternalLink size={12} />
              </a>
            )}
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <div className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-1.5 font-mono text-xs text-emerald-200">
              {walletName}: {shortenSolanaAddress(address, 6, 4)}
              {walletSolBalance !== null ? ` · ${formatSol(walletSolBalance)} SOL` : ""}
            </div>
            <button
              type="button"
              onClick={() => void refreshPositions(customPoolPda)}
              disabled={loading}
              className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-violet-100 hover:bg-white/10 cursor-pointer"
            >
              <RefreshCw size={12} className={loading ? "animate-spin" : ""} /> Refresh
            </button>
            <button
              type="button"
              onClick={() => void disconnect()}
              className="inline-flex items-center gap-1 rounded-full border border-rose-400/30 bg-rose-500/15 px-3 py-1.5 text-xs text-rose-200 hover:bg-rose-500/30 cursor-pointer"
            >
              <LogOut size={12} /> Disconnect
            </button>
          </div>
        )}
      </div>

      {statusMsg && (
        <div
          className={`rounded-xl border p-3 text-xs flex flex-wrap items-center justify-between gap-2 ${
            statusMsg.tone === "ok"
              ? "border-emerald-400/40 bg-emerald-950/35 text-emerald-200"
              : "border-rose-400/40 bg-rose-950/35 text-rose-200"
          }`}
        >
          <span className="flex items-center gap-1.5">
            {statusMsg.tone === "ok" ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
            {statusMsg.text}
          </span>
          {statusMsg.txSig && explorerTxUrl(statusMsg.txSig) && (
            <a
              href={explorerTxUrl(statusMsg.txSig)}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex items-center gap-1 font-mono underline text-emerald-100"
            >
              View on Solana Explorer <ExternalLink size={12} />
            </a>
          )}
        </div>
      )}

      {connected && (
        <div className="space-y-3 border-t border-white/10 pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={customPoolPda}
              onChange={(e) => setCustomPoolPda(e.target.value)}
              placeholder="Inspect any custom SplitPool PDA (Base58)…"
              className="flex-1 min-w-[240px] rounded-lg border border-violet-400/30 bg-black/30 px-3 py-1.5 font-mono text-xs text-white"
            />
            <button
              type="button"
              onClick={() => void refreshPositions(customPoolPda)}
              className="rounded-lg border border-violet-400/40 bg-violet-500/20 px-3 py-1.5 text-xs font-semibold text-violet-100 hover:bg-violet-500/35 cursor-pointer"
            >
              Scan On-Chain PDAs
            </button>
          </div>

          {sharePositions.length === 0 && merklePositions.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-black/25 p-3.5 text-xs text-violet-200/80">
              {loading
                ? "Scanning Solana RPC for MemberShare PDAs and on-chain verified Merkle Epochs…"
                : "No on-chain MemberShare PDAs or active Merkle Epoch proofs found for this wallet yet. Paste any SplitPool PDA above and click Scan to inspect."}
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {sharePositions.map((pos) => {
                const ticker = resolvePaymentMintSymbol(pos.pool.paymentMint);
                return (
                <div
                  key={pos.poolPda}
                  className="rounded-xl border border-emerald-400/25 bg-black/30 p-3.5 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-white">{pos.poolLabel}</span>
                    <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 font-mono text-[10px] text-emerald-200">
                      {pos.memberShare.shares.toString()} shares
                    </span>
                  </div>
                  <div className="font-mono text-[11px] text-violet-200 flex justify-between">
                    <span>Claimable: {formatSol(pos.claimableLamports, pos.pool.tokenDecimals)} {ticker}</span>
                    <span>Claimed: {formatSol(pos.memberShare.totalClaimed, pos.pool.tokenDecimals)} {ticker}</span>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {pos.memberShare.isLegacy ? (
                      <button
                        type="button"
                        disabled={busyKey === `migrate:${pos.poolPda}`}
                        onClick={() => void handleMigrateLegacy(pos)}
                        className="inline-flex items-center gap-1 rounded-full border border-amber-400/45 bg-amber-500/20 px-3 py-1 text-xs font-bold text-amber-100 hover:bg-amber-500/35 cursor-pointer"
                      >
                        <Wrench size={12} /> Migrate Legacy Share (121→129B)
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={
                          pos.pool.paused ||
                          pos.claimableLamports <= BigInt(0) ||
                          busyKey === `share:${pos.poolPda}`
                        }
                        onClick={() => void handleClaimShare(pos)}
                        className="inline-flex items-center gap-1 rounded-full border border-emerald-400/45 bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-100 hover:bg-emerald-500/35 disabled:opacity-40 cursor-pointer"
                      >
                        <ArrowDownToLine size={12} />
                        {busyKey === `share:${pos.poolPda}` ? "Signing…" : "Sign & Claim On-Chain"}
                      </button>
                    )}
                  </div>
                </div>
                );
              })}

              {merklePositions.map((pos) => (
                <div
                  key={`${pos.poolPda}:${pos.epochIndex}`}
                  className="rounded-xl border border-violet-400/30 bg-black/30 p-3.5 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-white">
                      {pos.poolLabel} · Epoch #{pos.epochIndex}
                    </span>
                    <span className="rounded-full bg-violet-500/20 px-2 py-0.5 font-mono text-[10px] text-violet-200">
                      {formatSol(pos.amountLamports)} SOL
                    </span>
                  </div>
                  {pos.belowReceiptRent && !pos.alreadyClaimedOnChain && (
                    <div className="text-[11px] text-amber-200 flex items-center gap-1">
                      <AlertTriangle size={12} /> Warning: claim amount is smaller than ~0.0015 SOL receipt account rent.
                    </div>
                  )}
                  {pos.alreadyClaimedOnChain ? (
                    <span className="inline-flex items-center gap-1 text-emerald-300 font-semibold">
                      <CheckCircle2 size={13} /> Claimed On-Chain (EpochClaimReceipt PDA exists)
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={busyKey === `merkle:${pos.poolPda}:${pos.epochIndex}`}
                      onClick={() => void handleClaimMerkle(pos)}
                      className="inline-flex items-center gap-1 rounded-full border border-violet-400/45 bg-violet-500/25 px-3 py-1 text-xs font-bold text-white hover:bg-violet-500/40 cursor-pointer"
                    >
                      <Sparkles size={12} />
                      {busyKey === `merkle:${pos.poolPda}:${pos.epochIndex}`
                        ? "Signing…"
                        : "Sign & Claim Merkle Proof"}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
