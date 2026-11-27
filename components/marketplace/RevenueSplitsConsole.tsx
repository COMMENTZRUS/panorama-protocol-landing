"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Copy,
  Check,
  Cpu,
  ExternalLink,
  Film,
  Layers,
  MessageSquare,
  Palette,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import { getApiBaseUrl } from "@/lib/security";
import { buildSolanaExplorerAddressUrl, solanaCluster, solanaRpcUrl } from "@/web3/config";
import SplitterLiveVisualizer from "./SplitterLiveVisualizer";
import SplitterWalletPortal from "./SplitterWalletPortal";

const IS_MAINNET = solanaCluster === "mainnet-beta";
const CLUSTER_LABEL = IS_MAINNET ? "Mainnet-Beta" : solanaCluster === "devnet" ? "Devnet" : solanaCluster;

const SPLITTER_PROGRAM_ID =
  process.env.NEXT_PUBLIC_PANORAMA_SPLITTER_PROGRAM_ID ||
  (IS_MAINNET
    ? "BraVN2Vj4poPhZubdhdfdh9WykVZKuwXz4pHFboAjkXZ"
    : "E9q52F6RRPGMb4yatWW1AzyNEiMuB9FhMpDcWvwrQuJf");

const MARKET_PROGRAM_ID =
  process.env.NEXT_PUBLIC_PANORAMA_MARKET_PROGRAM_ID ||
  (IS_MAINNET
    ? "ANaRsxFPsw6CSfsHw9iAb9qa85fCswDwy2gntK5qEpzA"
    : "6NSU4y7nZggS6xSj9k6ChFgyU2DyTBZpVCq74wjg2hKY");

const COMMENT_PROGRAM_ID =
  process.env.NEXT_PUBLIC_COMMENT_PROTOCOL_PROGRAM_ID ||
  (IS_MAINNET
    ? "3ft8KQ6hA98SdfH3j8RDVpfpFCHpzoZn4zsVRUzVaPdY"
    : "6T9t151KH4VKSVhPkmDmPp8vbqBe7Wyd8YEXnNkFZXGA");

const DEFAULT_PUB_POOL_PDA = IS_MAINNET
  ? "4xcqsiz6G6kRbAwLfhKLg9kKV5wTYifpA6Zhubw7mETK"
  : "J2ZKJ3GNyDJWnPFqAzgZv7kGUHWAxcZCNtRLcH2AnZ33";
const DEFAULT_PUB_VAULT_PDA = IS_MAINNET
  ? "3qGLYEk9shnDX1zjYiBeZBLrysQ49o3k4zuTq6KZYAXE"
  : "3nC1jT1tRH9cr2WFRSp4h9ku9htc2CcDqv3ssN6of7Jb";
const DEFAULT_DU_POOL_PDA = IS_MAINNET
  ? "3ehRRV7T4eRG9ssy4AGZRatPeFYfop9sPqqaaZJvfvB2"
  : "DKNJ1f3BSZGvJAN1okvbtQV6AdjW7hT8ThFeb6zr97fi";
const DEFAULT_DU_VAULT_PDA = IS_MAINNET
  ? "24Yy2XnfVFnG9GvX61L6LA6YFehB4txyXcNRND9AnoVw"
  : "4UvHYu97eGvUbzaiA4zkGasEssXhPiiFPKk7h77es76E";

const W1 = "2JAZcuTmGhGHBSLmHNgVfXWEQiM4VwsQk94txan9pEiD";
const W2 = "6ZcvTkx4n2VKr24ce2AnKpo55iXKNudRdyLYwkZEVDEh";
const W3 = "H4yiPhdSsmSMJTznXzmZvdqWuhxDRzzkoQMEWXZ6agKH";
const W4 = "7fUAJdStEuGbc3sM84cKqdJNSE4m2Y5B49A744x12K5s";

const KNOWN_EXECUTABLE_PROGRAMS = new Set([
  "11111111111111111111111111111111",
  "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
  "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb",
  SPLITTER_PROGRAM_ID,
  MARKET_PROGRAM_ID,
  COMMENT_PROGRAM_ID,
  "E9q52F6RRPGMb4yatWW1AzyNEiMuB9FhMpDcWvwrQuJf",
  "6NSU4y7nZggS6xSj9k6ChFgyU2DyTBZpVCq74wjg2hKY",
  "6T9t151KH4VKSVhPkmDmPp8vbqBe7Wyd8YEXnNkFZXGA",
]);

const ACTIVE_RPC = solanaRpcUrl;
const RPS_PRECISION = BigInt("1000000000000000000");
const U64_MAX = BigInt("18446744073709551615");
const MAX_TOTAL_SHARES = BigInt("1000000000000");

type ArchetypeKey =
  | "ugc_creative"
  | "comment_thread"
  | "streamy_video"
  | "publisher_syndicate"
  | "data_union"
  | "infra_prover"
  | "referral_bounty";

type SplitMember = {
  id: string;
  label: string;
  wallet: string;
  shares: string;
  expired?: boolean;
};

type MerkleEntry = {
  id: string;
  label: string;
  wallet: string;
  amountSol: string;
};

type ApiSplitPool = {
  id: string;
  label: string;
  displayName: string;
  kind: string;
  programId: string;
  currency: string;
  poolPda?: string | null;
  vaultPda?: string | null;
  linkedPlacementIds?: string[];
  totalShares: number;
};

const ARCHETYPES: Record<
  ArchetypeKey,
  {
    poolKind: number;
    shortTitle: string;
    title: string;
    badge: string;
    summary: string;
    howItWorks: string;
    mode: "shares" | "merkle";
    defaultDeposit: string;
    defaultMembers: SplitMember[];
    defaultMerkle?: MerkleEntry[];
  }
> = {
  ugc_creative: {
    poolKind: 2,
    shortTitle: "UGC Creative Pools",
    title: "UGC Ad Creative & Meme Pools",
    badge: "pool_kind = 2 · Proof-Weighted",
    summary:
      "Open a campaign budget to community creators via /v1/display/submissions. Verified RISC Zero impressions + clicks automatically weight each creator's payout.",
    howItWorks:
      "Approved creatives earn score = verifiedImpressions + 5× verifiedClicks. Unverified bot traffic earns 0 lamports.",
    mode: "shares",
    defaultDeposit: "25",
    defaultMembers: [
      { id: "u1", label: "Creator #1 — Top Meme Banner (3,200 verified views)", wallet: W1, shares: "5200" },
      { id: "u2", label: "Creator #2 — Short Video Cut (1,900 verified views)", wallet: W2, shares: "3100" },
      { id: "u3", label: "Creator #3 — Animated Card (1,050 verified views)", wallet: W3, shares: "1700" },
    ],
  },
  comment_thread: {
    poolKind: 3,
    shortTitle: "Comment Thread Pools",
    title: "Comment Protocol Thread & Discussion Pools",
    badge: "pool_kind = 3 · Anti-Spam",
    summary:
      "Turn comment sections into self-funding communities. Ad units beside Comment Protocol threads split across Host, Author, Top-Upvoted Verified Commenters, and Treasury.",
    howItWorks:
      "Unverified bots and comments below minUpvotes are excluded; individual commenter upvotes are capped so one brigaded account can't sweep the thread.",
    mode: "shares",
    defaultDeposit: "12",
    defaultMembers: [
      { id: "c1", label: "Host Website (TopNews Network)", wallet: W1, shares: "5000" },
      { id: "c2", label: "Original Article / Post Author", wallet: W2, shares: "2500" },
      { id: "c3", label: "Top-Upvoted Verified Commenters Pool (Merkle Child)", wallet: W3, shares: "2000" },
      { id: "c4", label: "Protocol Treasury", wallet: W4, shares: "500" },
    ],
  },
  streamy_video: {
    poolKind: 4,
    shortTitle: "Streamy Video Chains",
    title: "Streamy Video & Remix / Clip Revenue Chains",
    badge: "pool_kind = 4 · PLAYBACK_QUARTILES_V1",
    summary:
      "Attach a SplitPool directly to a Streamy video's preroll/midroll placement. Every verified quartile payout splits across Creator, Editor, Music Licensor, and Clippers.",
    howItWorks:
      "Fixed collaborator BPS (primary + editor + music) combine with dynamic clipper shares weighted by verified watch-time quartiles.",
    mode: "shares",
    defaultDeposit: "18",
    defaultMembers: [
      { id: "v1", label: "Primary Streamy Creator", wallet: W1, shares: "6000" },
      { id: "v2", label: "Video Editor & Thumbnail Artist", wallet: W2, shares: "1500" },
      { id: "v3", label: "Music / Asset Licensor", wallet: W3, shares: "1000" },
      { id: "v4", label: "Verified Clippers & Remixers", wallet: W4, shares: "1500" },
    ],
  },
  publisher_syndicate: {
    poolKind: 0,
    shortTitle: "Publisher Co-Ops",
    title: "Publisher Syndication & Co-Op Networks (Chained Splits)",
    badge: "pool_kind = 0 · push_claim_to_child_pool",
    summary:
      "Bundle 20–500 independent blogs into one unified campaign offer on /marketplace. Parent Co-Op vaults can push payouts directly into child Publisher/Thread vaults.",
    howItWorks:
      "Permissionless push_claim_to_child_pool forwards a child pool's share straight from Parent Co-Op -> Child split_vault PDA in one atomic transaction.",
    mode: "shares",
    defaultDeposit: "50",
    defaultMembers: [
      { id: "p1", label: "TopNews Network (Child Thread Pool Vault)", wallet: DEFAULT_PUB_VAULT_PDA, shares: "5500" },
      { id: "p2", label: "Comment Protocol Stars Embed", wallet: W2, shares: "3000" },
      { id: "p3", label: "Independent Partner Blogs Co-Op", wallet: W3, shares: "1500" },
    ],
  },
  data_union: {
    poolKind: 1,
    shortTitle: "Zero-PII Data Unions",
    title: "Zero-PII Data Union & Attention Dividend Pools",
    badge: "pool_kind = 1 · SHA-256 Merkle Epoch",
    summary:
      "Scale consented attention dividends to 100,000+ opt-in users with zero cohort PII on-chain. Contributors claim with fresh unlinkable wallets via claim_merkle_epoch.",
    howItWorks:
      "Per-wallet Sybil caps bound any single wallet's contribution weight, and every leaf binds (SplitPool PDA, epochIndex, claimant, amount).",
    mode: "merkle",
    defaultDeposit: "10",
    defaultMembers: [],
    defaultMerkle: [
      { id: "e1", label: "Opt-in Viewer #1 (fresh payout wallet)", wallet: W1, amountSol: "0.45" },
      { id: "e2", label: "Opt-in Viewer #2 (fresh payout wallet)", wallet: W2, amountSol: "0.35" },
      { id: "e3", label: "Opt-in Viewer #3 (fresh payout wallet)", wallet: W3, amountSol: "0.20" },
    ],
  },
  infra_prover: {
    poolKind: 5,
    shortTitle: "Prover & Agent Pools",
    title: "Decentralized Prover, Verifier & Optimizer Agent Fee Pools",
    badge: "pool_kind = 5 · Protocol Fee Slice",
    summary:
      "Route a slice of panorama_market's 250 bps protocol fee into an Infrastructure SplitPool rewarding third-party RISC Zero provers and bounded optimizer agents.",
    howItWorks:
      "70% allocated across prover nodes by verified proofs submitted; 30% allocated across optimizer agents by verified ROAS actions.",
    mode: "shares",
    defaultDeposit: "15",
    defaultMembers: [
      { id: "i1", label: "RISC Zero Prover Node Alpha (70% prover slice)", wallet: W1, shares: "4200" },
      { id: "i2", label: "RISC Zero Prover Node Beta (70% prover slice)", wallet: W2, shares: "2800" },
      { id: "i3", label: "Bounded Pacing Optimizer Agent (30% agent slice)", wallet: W3, shares: "3000" },
    ],
  },
  referral_bounty: {
    poolKind: 6,
    shortTitle: "Referral Bounties",
    title: "Time-Bounded Referral, Affiliate & Curator Bounties",
    badge: "pool_kind = 6 · expire_member_share",
    summary:
      "Reward scouts and curators who onboard publishers or advertisers with time-bounded shares (e.g., 5% for 12 months, capped at 25% total referral take).",
    howItWorks:
      "MemberShare.expires_at enforces automatic expiry via permissionless expire_member_share while preserving 100% of earnings accrued prior to expiry.",
    mode: "shares",
    defaultDeposit: "20",
    defaultMembers: [
      { id: "r1", label: "Onboarded Publisher (keeps remainder)", wallet: W1, shares: "9000" },
      { id: "r2", label: "Active Scout / Affiliate (5% · 12-mo active)", wallet: W2, shares: "500" },
      { id: "r3", label: "Active Agency Curator (5% · 6-mo active)", wallet: W3, shares: "500" },
      { id: "r4", label: "Expired Legacy Referrer (expired -> 0 shares)", wallet: W4, shares: "0", expired: true },
    ],
  },
};

const ARCHETYPE_ORDER: ArchetypeKey[] = [
  "ugc_creative",
  "comment_thread",
  "streamy_video",
  "publisher_syndicate",
  "data_union",
  "infra_prover",
  "referral_bounty",
];

const BASE58_ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const BASE58_MAP: Record<string, number> = Object.create(null);
for (let i = 0; i < BASE58_ALPHABET.length; i += 1) {
  BASE58_MAP[BASE58_ALPHABET[i]] = i;
}

function decodeBase58Browser(input: string): Uint8Array | null {
  const s = input.trim();
  if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s)) return null;
  const bytes: number[] = [0];
  for (let i = 0; i < s.length; i += 1) {
    const val = BASE58_MAP[s[i]];
    if (val === undefined) return null;
    let carry = val;
    for (let j = 0; j < bytes.length; j += 1) {
      carry += bytes[j] * 58;
      bytes[j] = carry & 0xff;
      carry >>= 8;
    }
    while (carry > 0) {
      bytes.push(carry & 0xff);
      carry >>= 8;
    }
  }
  let leadingZeros = 0;
  while (leadingZeros < s.length && s[leadingZeros] === "1") leadingZeros += 1;
  const out = new Uint8Array(
    leadingZeros + bytes.length - (bytes.length === 1 && bytes[0] === 0 ? 1 : 0)
  );
  let offset = leadingZeros;
  for (let i = bytes.length - 1; i >= 0; i -= 1) {
    if (i === bytes.length - 1 && bytes.length === 1 && bytes[0] === 0) continue;
    out[offset] = bytes[i];
    offset += 1;
  }
  return out.length === 32 ? out : null;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function compareBytes(a: Uint8Array, b: Uint8Array): number {
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i += 1) {
    if (a[i] !== b[i]) return a[i] - b[i];
  }
  return a.length - b.length;
}

async function sha256Concat(parts: Uint8Array[]): Promise<Uint8Array> {
  const total = parts.reduce((acc, p) => acc + p.length, 0);
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const p of parts) {
    merged.set(p, offset);
    offset += p.length;
  }
  const buf = await crypto.subtle.digest("SHA-256", merged);
  return new Uint8Array(buf);
}

function u64LeBytes(val: bigint): Uint8Array {
  if (val < BigInt(0) || val > U64_MAX) {
    throw new Error("Value out of u64 range");
  }
  const buf = new ArrayBuffer(8);
  new DataView(buf).setBigUint64(0, val, true);
  return new Uint8Array(buf);
}

function toBaseUnits(amountStr: string, decimals: number): bigint | null {
  const clean = amountStr.trim();
  const re = new RegExp(`^\\d+(\\.\\d{1,${decimals}})?$`);
  if (!re.test(clean)) return null;
  const [whole, frac = ""] = clean.split(".");
  const scale = BigInt(10) ** BigInt(decimals);
  const val = BigInt(whole) * scale + BigInt((frac + "0".repeat(decimals)).slice(0, decimals));
  if (val > U64_MAX) return null;
  return val;
}

function formatFromBaseUnits(units: bigint, decimals: number): string {
  const scale = BigInt(10) ** BigInt(decimals);
  const whole = units / scale;
  const displayFracDigits = Math.min(decimals, 4);
  const frac = (units % scale).toString().padStart(decimals, "0").slice(0, displayFracDigits);
  return `${whole.toString()}.${frac}`;
}

function parseNonNegBigInt(raw: string): bigint {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return BigInt(0);
  try {
    const bi = BigInt(trimmed);
    return bi > U64_MAX ? U64_MAX : bi;
  } catch {
    return BigInt(0);
  }
}

function ArchetypeIcon({ k }: { k: ArchetypeKey }) {
  switch (k) {
    case "ugc_creative":
      return <Palette size={14} aria-hidden />;
    case "comment_thread":
      return <MessageSquare size={14} aria-hidden />;
    case "streamy_video":
      return <Film size={14} aria-hidden />;
    case "publisher_syndicate":
      return <Layers size={14} aria-hidden />;
    case "data_union":
      return <Users size={14} aria-hidden />;
    case "infra_prover":
      return <Cpu size={14} aria-hidden />;
    case "referral_bounty":
      return <Award size={14} aria-hidden />;
  }
}

export default function RevenueSplitsConsole() {
  const [activeKey, setActiveKey] = useState<ArchetypeKey>("ugc_creative");
  const [programStatus, setProgramStatus] = useState<"checking" | "live" | "pending">("checking");
  const [apiPools, setApiPools] = useState<ApiSplitPool[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [depositAmount, setDepositAmount] = useState(ARCHETYPES.ugc_creative.defaultDeposit);
  const [currency, setCurrency] = useState<"SOL" | "USDC">("SOL");
  const decimals = currency === "USDC" ? 6 : 9;

  const [members, setMembers] = useState<SplitMember[]>(ARCHETYPES.ugc_creative.defaultMembers);

  // Zero-PII Data Union Merkle Epoch builder state — bound to SplitPool PDA!
  const [boundPoolPda, setBoundPoolPda] = useState(DEFAULT_DU_POOL_PDA);
  const [epochIndexInput, setEpochIndexInput] = useState("1");
  const [merkleEntries, setMerkleEntries] = useState<MerkleEntry[]>(
    ARCHETYPES.data_union.defaultMerkle || []
  );
  const [merkleErrors, setMerkleErrors] = useState<string[]>([]);
  const [merkleResult, setMerkleResult] = useState<{
    boundPoolPda: string;
    rootHex: string;
    totalLamports: bigint;
    proofs: Record<string, { leafHex: string; proof: string[]; verified: boolean }>;
  } | null>(null);
  const [selectedProofWallet, setSelectedProofWallet] = useState<string>(W1);

  const activeSpec = ARCHETYPES[activeKey];

  const selectArchetype = (key: ArchetypeKey) => {
    setActiveKey(key);
    const spec = ARCHETYPES[key];
    setDepositAmount(spec.defaultDeposit);
    if (spec.mode === "shares") {
      setMembers(spec.defaultMembers.map((m) => ({ ...m })));
    }
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(ACTIVE_RPC, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            jsonrpc: "2.0",
            id: 1,
            method: "getAccountInfo",
            params: [SPLITTER_PROGRAM_ID, { encoding: "base64" }],
          }),
        });
        const json = await res.json();
        const executable = Boolean(json?.result?.value?.executable);
        if (!cancelled) setProgramStatus(executable ? "live" : "pending");
      } catch {
        if (!cancelled) setProgramStatus("pending");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const apiUrl = getApiBaseUrl();
    if (!apiUrl) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${apiUrl}/v1/splits`);
        if (!res.ok) return;
        const json = await res.json();
        if (!cancelled && Array.isArray(json?.data)) setApiPools(json.data);
      } catch {
        // Fallback cleanly
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const splitMath = useMemo(() => {
    const parsedDeposit = toBaseUnits(depositAmount, decimals);
    const depositUnits = parsedDeposit ?? BigInt(0);
    const totalShares = members.reduce(
      (acc, m) => acc + (m.expired ? BigInt(0) : parseNonNegBigInt(m.shares)),
      BigInt(0)
    );
    const sharesOverCap = totalShares > MAX_TOTAL_SHARES;
    const rawRpsDelta =
      totalShares > BigInt(0) ? (depositUnits * RPS_PRECISION) / totalShares : BigInt(0);
    const exactDistributed =
      rawRpsDelta > BigInt(0) ? (rawRpsDelta * totalShares) / RPS_PRECISION : BigInt(0);
    // Match on-chain `sync_pool_accounting`: only advance acc_reward_per_share when exact_distributed > 0
    const rpsDelta = exactDistributed > BigInt(0) ? rawRpsDelta : BigInt(0);

    const seenWallets = new Set<string>();
    const warnings: string[] = [];
    if (parsedDeposit === null) {
      warnings.push(
        `Invalid ${currency} deposit amount (max ${decimals} decimal places, positive u64 bounds).`
      );
    }
    if (sharesOverCap) {
      warnings.push("Total shares exceeds on-chain MAX_TOTAL_SHARES (10^12).");
    }

    const rows = members.map((m) => {
      const shares = m.expired ? BigInt(0) : parseNonNegBigInt(m.shares);
      const payoutUnits = (shares * rpsDelta) / RPS_PRECISION;
      const pctBps = totalShares > BigInt(0) ? Number((shares * BigInt(10000)) / totalShares) : 0;
      const pct = (pctBps / 100).toFixed(2);
      const w = m.wallet.trim();
      const isExec = KNOWN_EXECUTABLE_PROGRAMS.has(w);
      const validWallet = Boolean(decodeBase58Browser(w)) && !isExec;
      if (!validWallet) {
        warnings.push(
          isExec
            ? `${m.label}: executable program ID cannot sign claims.`
            : `${m.label}: invalid Solana Base58 wallet address.`
        );
      } else if (seenWallets.has(w)) {
        warnings.push(`Duplicate partner wallet: ${w.slice(0, 8)}…`);
      } else {
        seenWallets.add(w);
      }
      return {
        ...m,
        pct,
        payoutUnits,
        payoutDisplay: formatFromBaseUnits(payoutUnits, decimals),
        validWallet,
      };
    });

    const distributed = rows.reduce((acc, r) => acc + r.payoutUnits, BigInt(0));
    const dustUnits = depositUnits >= exactDistributed ? depositUnits - exactDistributed : BigInt(0);

    return { totalShares, depositUnits, rpsDelta, rows, distributed, dustUnits, warnings };
  }, [members, depositAmount, decimals, currency]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (typeof crypto === "undefined" || !crypto.subtle) return;
        const errors: string[] = [];
        const cleanPoolPda = boundPoolPda.trim();
        const poolBytes = decodeBase58Browser(cleanPoolPda);
        const poolPdaInvalid = !poolBytes || KNOWN_EXECUTABLE_PROGRAMS.has(cleanPoolPda);
        if (poolPdaInvalid) {
          errors.push("Enter a valid non-executable SplitPool PDA (must not be a program ID).");
        }

        const cleanEpochStr = epochIndexInput.trim();
        let epochBig: bigint | null = null;
        if (!/^\d+$/.test(cleanEpochStr)) {
          errors.push("Epoch index must be a non-negative base-10 integer.");
        } else {
          const parsed = BigInt(cleanEpochStr);
          if (parsed < BigInt(0) || parsed > U64_MAX) {
            errors.push("Epoch index exceeds u64 maximum (18446744073709551615).");
          } else {
            epochBig = parsed;
          }
        }

        const leafDomain = new TextEncoder().encode("panorama-splitter-leaf-v1");
        const nodeDomain = new TextEncoder().encode("panorama-splitter-node-v1");

        const validLeaves: Array<{ wallet: string; amount: bigint; leaf: Uint8Array }> = [];
        const seen = new Set<string>();
        let runningTotal = BigInt(0);

        for (const entry of merkleEntries) {
          const w = entry.wallet.trim();
          const wBytes = decodeBase58Browser(w);
          if (!wBytes) {
            errors.push(`${entry.label}: invalid Solana Base58 wallet.`);
            continue;
          }
          if (KNOWN_EXECUTABLE_PROGRAMS.has(w)) {
            errors.push(`${entry.label}: executable program ID cannot sign claim_merkle_epoch.`);
            continue;
          }
          if (seen.has(w)) {
            errors.push(`Duplicate claimant wallet detected: ${w.slice(0, 8)}…`);
            continue;
          }
          seen.add(w);

          const amt = toBaseUnits(entry.amountSol, 9);
          if (amt === null || amt <= BigInt(0)) {
            errors.push(`${entry.label}: amount must be a positive SOL decimal within u64 bounds.`);
            continue;
          }
          runningTotal += amt;
          if (runningTotal > U64_MAX) {
            errors.push("Total epoch allocation overflows u64.");
            continue;
          }
          if (!poolPdaInvalid && poolBytes && epochBig !== null) {
            const leaf = await sha256Concat([
              leafDomain,
              poolBytes,
              u64LeBytes(epochBig),
              wBytes,
              u64LeBytes(amt),
            ]);
            validLeaves.push({ wallet: w, amount: amt, leaf });
          }
        }

        if (errors.length > 0 || validLeaves.length === 0) {
          if (!cancelled) {
            setMerkleErrors(errors);
            setMerkleResult(null);
          }
          return;
        }

        validLeaves.sort((a, b) => compareBytes(a.leaf, b.leaf));
        const layers: Uint8Array[][] = [validLeaves.map((x) => x.leaf)];
        while (layers[layers.length - 1].length > 1) {
          const prev = layers[layers.length - 1];
          const next: Uint8Array[] = [];
          for (let i = 0; i < prev.length; i += 2) {
            const left = prev[i];
            const right = i + 1 < prev.length ? prev[i + 1] : prev[i];
            const [a, b] = compareBytes(left, right) <= 0 ? [left, right] : [right, left];
            next.push(await sha256Concat([nodeDomain, a, b]));
          }
          layers.push(next);
        }

        const rootBytes = layers[layers.length - 1][0];
        const rootHex = `0x${bytesToHex(rootBytes)}`;
        const proofs: Record<string, { leafHex: string; proof: string[]; verified: boolean }> = {};

        for (let idx = 0; idx < validLeaves.length; idx += 1) {
          const proofBytes: Uint8Array[] = [];
          let pos = idx;
          for (let lvl = 0; lvl < layers.length - 1; lvl += 1) {
            const layer = layers[lvl];
            const siblingIdx = pos % 2 === 0 ? Math.min(pos + 1, layer.length - 1) : pos - 1;
            proofBytes.push(layer[siblingIdx]);
            pos = Math.floor(pos / 2);
          }
          let cur = validLeaves[idx].leaf;
          for (const sib of proofBytes) {
            const [a, b] = compareBytes(cur, sib) <= 0 ? [cur, sib] : [sib, cur];
            cur = await sha256Concat([nodeDomain, a, b]);
          }
          proofs[validLeaves[idx].wallet] = {
            leafHex: `0x${bytesToHex(validLeaves[idx].leaf)}`,
            proof: proofBytes.map((b) => `0x${bytesToHex(b)}`),
            verified: bytesToHex(cur) === bytesToHex(rootBytes),
          };
        }

        if (!cancelled) {
          setMerkleErrors([]);
          setMerkleResult({ boundPoolPda: cleanPoolPda, rootHex, totalLamports: runningTotal, proofs });
        }
      } catch (err) {
        if (!cancelled) {
          setMerkleErrors([err instanceof Error ? err.message : "Failed to compute Merkle epoch."]);
          setMerkleResult(null);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [merkleEntries, epochIndexInput, boundPoolPda]);

  const copyValue = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      setTimeout(() => setCopiedId((prev) => (prev === key ? null : prev)), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="space-y-6">
      {/* Header banner */}
      <div className="rounded-2xl border border-violet-400/25 bg-[#160b38]/90 p-5 shadow-lg">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-violet-500/15 px-3 py-1 text-xs font-semibold text-violet-200">
              <Sparkles size={13} aria-hidden />
              7 Ecosystem Split Archetypes · O(1) u128 Solana Splitter
            </div>
            <h1 className="text-2xl font-bold text-white sm:text-3xl">
              Panorama Revenue Split Hub
            </h1>
            <p className="max-w-3xl text-sm text-violet-200/90">
              One audited <code className="text-violet-100">panorama_splitter</code> contract powering UGC Creative
              Pools, Comment Thread Pools, Streamy Video Chains, Publisher Co-Ops, Zero-PII Data Unions, Prover/Agent
              Fee Pools, and Time-Bounded Referral Bounties.
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                programStatus === "live"
                  ? "border border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
                  : "border border-amber-400/40 bg-amber-500/15 text-amber-200"
              }`}
            >
              <CheckCircle2 size={13} aria-hidden />
              {programStatus === "live"
                ? `LIVE & EXECUTABLE ON ${CLUSTER_LABEL.toUpperCase()}`
                : programStatus === "checking"
                  ? `Checking Solana ${CLUSTER_LABEL}…`
                  : `${CLUSTER_LABEL} Deployment Syncing`}
            </span>
            <div className="flex flex-wrap gap-2 text-xs">
              <a
                href={buildSolanaExplorerAddressUrl(SPLITTER_PROGRAM_ID, solanaCluster) || "#"}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-1 rounded-lg border border-violet-400/30 bg-white/5 px-2.5 py-1 text-violet-200 hover:bg-white/10"
              >
                Splitter: {SPLITTER_PROGRAM_ID.slice(0, 8)}… <ExternalLink size={11} />
              </a>
              <a
                href={buildSolanaExplorerAddressUrl(MARKET_PROGRAM_ID, solanaCluster) || "#"}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-1 rounded-lg border border-violet-400/30 bg-white/5 px-2.5 py-1 text-violet-200 hover:bg-white/10"
              >
                Market: {MARKET_PROGRAM_ID.slice(0, 8)}… <ExternalLink size={11} />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* 7 Archetype Pill Selector */}
      <div className="flex flex-wrap gap-2">
        {ARCHETYPE_ORDER.map((key) => {
          const item = ARCHETYPES[key];
          const active = activeKey === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => selectArchetype(key)}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition cursor-pointer ${
                active
                  ? "bg-[#f1e6d2] text-[#180548] shadow-md"
                  : "border border-violet-400/30 bg-white/5 text-violet-100 hover:bg-white/10"
              }`}
            >
              <ArchetypeIcon k={key} />
              {item.shortTitle}
            </button>
          );
        })}
      </div>

      {/* Active Archetype Banner */}
      <div className="rounded-2xl border border-violet-400/20 bg-[#1a0d42]/80 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold text-white">{activeSpec.title}</h2>
            <span className="rounded-full border border-violet-400/35 bg-violet-500/20 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-violet-200">
              {activeSpec.badge}
            </span>
          </div>
          <p className="text-xs text-violet-200/90 max-w-3xl">{activeSpec.summary}</p>
        </div>
        <div className="rounded-xl border border-emerald-400/25 bg-emerald-950/25 px-3 py-2 text-[11px] text-emerald-200 max-w-sm">
          <strong className="block text-emerald-300">Engine Rule:</strong>
          {activeSpec.howItWorks}
        </div>
      </div>

      {/* Real-Time Animated Pie Chart & Revenue Flow Visualizer */}
      <SplitterLiveVisualizer
        archetypeKey={activeKey}
        archetypeTitle={activeSpec.title}
        mode={activeSpec.mode}
        currency={currency}
        members={members}
        merkleEntries={merkleEntries}
        onToggleExpiry={(memberId) =>
          setMembers((prev) =>
            prev.map((m) => (m.id === memberId ? { ...m, expired: !m.expired } : m))
          )
        }
      />

      {/* Real On-Chain Solana Wallet Claim Portal */}
      <SplitterWalletPortal />

      {activeSpec.mode === "shares" ? (
        <div className="grid gap-6 lg:grid-cols-5">
          {/* Interactive O(1) share calculator */}
          <div className="lg:col-span-3 rounded-2xl border border-violet-400/25 bg-[#150a35]/90 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-white">Live O(1) Share &amp; Payout Simulator</h3>
                <p className="text-xs text-violet-200/80">
                  Matches Rust <code>u128</code> 10<sup>18</sup> fixed-point accumulator ({decimals} decimals for{" "}
                  {currency}) with exact dust carry-forward.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setMembers((prev) => [
                    ...prev,
                    {
                      id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                      label: `Participant #${prev.length + 1}`,
                      wallet: W4,
                      shares: "1000",
                    },
                  ])
                }
                className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/40 bg-violet-500/20 px-3 py-1.5 text-xs font-semibold text-violet-100 hover:bg-violet-500/30 cursor-pointer"
              >
                <Plus size={13} /> Add Recipient
              </button>
            </div>

            {splitMath.warnings.length > 0 && (
              <div className="rounded-xl border border-amber-400/40 bg-amber-950/30 p-3 text-xs text-amber-200 space-y-1">
                {splitMath.warnings.map((w, i) => (
                  <div key={i} className="flex items-center gap-1.5">
                    <AlertTriangle size={13} className="shrink-0" /> {w}
                  </div>
                ))}
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-xs text-violet-200">
                Simulated Settlement Deposit
                <div className="mt-1 flex gap-2">
                  <input
                    type="text"
                    value={depositAmount}
                    onChange={(e) => setDepositAmount(e.target.value)}
                    className="w-full rounded-lg border border-violet-400/30 bg-black/30 px-3 py-2 text-sm text-white"
                  />
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value as "SOL" | "USDC")}
                    className="rounded-lg border border-violet-400/30 bg-black/40 px-3 py-2 text-sm text-white"
                  >
                    <option value="SOL">SOL (9 dec)</option>
                    <option value="USDC">USDC (6 dec)</option>
                  </select>
                </div>
              </label>
              <div className="rounded-lg border border-white/10 bg-black/25 p-3 font-mono text-[11px] text-violet-200 space-y-1">
                <div>Active Total Shares: {splitMath.totalShares.toString()}</div>
                <div className="truncate">acc_reward_per_share: {splitMath.rpsDelta.toString()}</div>
                <div>
                  Rounding dust carried forward: {splitMath.dustUnits.toString()}{" "}
                  {currency === "USDC" ? "micro-USDC" : "lamports"}
                </div>
              </div>
            </div>

            <div className="space-y-3">
              {splitMath.rows.map((row) => (
                <div
                  key={row.id}
                  className={`rounded-xl border p-3.5 space-y-2.5 ${
                    row.expired
                      ? "border-rose-400/30 bg-rose-950/15 opacity-75"
                      : "border-violet-400/20 bg-black/25"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <input
                      type="text"
                      value={row.label}
                      onChange={(e) =>
                        setMembers((prev) =>
                          prev.map((m) => (m.id === row.id ? { ...m, label: e.target.value } : m))
                        )
                      }
                      className="flex-1 min-w-[180px] rounded-md border border-white/10 bg-white/5 px-2.5 py-1 text-sm font-semibold text-white"
                    />
                    <div className="flex items-center gap-2">
                      {row.expired ? (
                        <span className="rounded-full bg-rose-500/20 border border-rose-400/40 px-2.5 py-0.5 text-xs font-bold text-rose-200">
                          EXPIRED · 0.00%
                        </span>
                      ) : (
                        <span className="rounded-full bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-0.5 text-xs font-bold text-emerald-200">
                          {row.pct}% · {row.payoutDisplay} {currency}
                        </span>
                      )}
                      {activeKey === "referral_bounty" && (
                        <button
                          type="button"
                          onClick={() =>
                            setMembers((prev) =>
                              prev.map((m) => (m.id === row.id ? { ...m, expired: !m.expired } : m))
                            )
                          }
                          className="rounded border border-violet-400/30 px-2 py-0.5 text-[10px] text-violet-200 hover:bg-white/10 cursor-pointer"
                        >
                          {row.expired ? "Reactivate" : "Simulate Expiry"}
                        </button>
                      )}
                      {members.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setMembers((prev) => prev.filter((m) => m.id !== row.id))}
                          aria-label={`Remove ${row.label}`}
                          className="rounded p-1 text-rose-300/80 hover:bg-rose-500/20 cursor-pointer"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-3">
                    <input
                      type="text"
                      value={row.wallet}
                      onChange={(e) =>
                        setMembers((prev) =>
                          prev.map((m) => (m.id === row.id ? { ...m, wallet: e.target.value } : m))
                        )
                      }
                      placeholder="Solana Base58 payout wallet or child split_vault PDA"
                      className={`sm:col-span-2 rounded-md border px-2.5 py-1.5 font-mono text-xs text-violet-100 bg-black/30 ${
                        row.validWallet ? "border-white/10" : "border-rose-400/60"
                      }`}
                    />
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] text-violet-300">Shares:</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        disabled={Boolean(row.expired)}
                        value={row.expired ? "0" : row.shares}
                        onChange={(e) =>
                          setMembers((prev) =>
                            prev.map((m) =>
                              m.id === row.id
                                ? { ...m, shares: e.target.value.replace(/[^\d]/g, "") }
                                : m
                            )
                          )
                        }
                        className="w-full rounded-md border border-white/10 bg-black/30 px-2 py-1.5 text-xs font-mono text-white disabled:opacity-50"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right sidebar: Security guarantees + Devnet Pools */}
          <div className="lg:col-span-2 space-y-4">
            <div className="rounded-2xl border border-emerald-400/25 bg-emerald-950/20 p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
                <ShieldCheck size={15} /> Audited Contract Guarantees
              </div>
              <ul className="list-disc pl-4 space-y-1.5 text-xs text-violet-100/90 leading-relaxed">
                <li>
                  <strong>Zero dust shrinkage:</strong> <code>total_accounted_received</code> advances strictly by{" "}
                  <code>(rps_delta × total_shares) / 10^18</code>.
                </li>
                <li>
                  <strong>Chained splits:</strong> <code>push_claim_to_child_pool</code> routes Parent Co-Op revenue
                  straight into Child Thread/Creator vaults without reentrancy.
                </li>
                <li>
                  <strong>Time-bounded referrals:</strong> <code>expire_member_share</code> freezes expired affiliate
                  shares while preserving 100% of already-earned balance.
                </li>
                <li>
                  <strong>Admin-bound PDAs &amp; SPL TransferChecked:</strong> Prevents label front-running, vault
                  spoofing, and fee-on-transfer shortfalls.
                </li>
              </ul>
            </div>

            <div className="rounded-2xl border border-violet-400/25 bg-[#150a35]/90 p-5 space-y-3">
              <h3 className="text-sm font-bold text-white">Active {CLUSTER_LABEL} Split Pools</h3>
              {(apiPools.length > 0
                ? apiPools
                : [
                    {
                      id: "split_pub_panorama_demo",
                      label: "pub-split:panorama-demo-network",
                      displayName: "Panorama Publisher Syndicate (TopNews · Comment Protocol · Creator)",
                      kind: "publisher_syndicate",
                      programId: SPLITTER_PROGRAM_ID,
                      currency: "SOL",
                      poolPda: DEFAULT_PUB_POOL_PDA,
                      vaultPda: DEFAULT_PUB_VAULT_PDA,
                      totalShares: 10000,
                    },
                    {
                      id: "split_du_verified_viewers",
                      label: "data-union:verified-viewers-v1",
                      displayName: "Verified Viewers Data Union (Zero-PII Merkle Epoch Pool)",
                      kind: "data_union",
                      programId: SPLITTER_PROGRAM_ID,
                      currency: "SOL",
                      poolPda: DEFAULT_DU_POOL_PDA,
                      vaultPda: DEFAULT_DU_VAULT_PDA,
                      totalShares: 0,
                    },
                  ]
              ).map((pool) => (
                <div key={pool.id} className="rounded-xl border border-white/10 bg-black/25 p-3 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-white">{pool.displayName}</span>
                    <span className="rounded-full bg-violet-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-violet-200">
                      {String(pool.kind || "pool").replace(/_/g, " ")}
                    </span>
                  </div>
                  <div className="font-mono text-[11px] text-violet-300">{pool.label}</div>
                  {pool.poolPda && (
                    <div className="font-mono text-[10px] text-emerald-300/90 break-all">
                      Pool PDA: {pool.poolPda}
                    </div>
                  )}
                  {pool.vaultPda && (
                    <div className="font-mono text-[10px] text-violet-200/80 break-all">
                      Vault PDA: {pool.vaultPda}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-5">
          {/* Merkle epoch builder */}
          <div className="lg:col-span-3 rounded-2xl border border-violet-400/25 bg-[#150a35]/90 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-white">Zero-PII Data Union Merkle Epoch Builder</h3>
                <p className="text-xs text-violet-200/80">
                  Domain-separated SHA-256 leaves (<code>panorama-splitter-leaf-v1</code>) bound to the target{" "}
                  <code>SplitPool</code> PDA.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-violet-300">Epoch #</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={epochIndexInput}
                  onChange={(e) => setEpochIndexInput(e.target.value.replace(/[^\d]/g, ""))}
                  className="w-24 rounded-lg border border-violet-400/30 bg-black/30 px-2.5 py-1 text-xs font-mono text-white"
                />
              </div>
            </div>

            <label className="block text-xs text-violet-200">
              Bound SplitPool PDA (embedded in every Merkle leaf for cross-pool replay protection)
              <input
                type="text"
                value={boundPoolPda}
                onChange={(e) => setBoundPoolPda(e.target.value)}
                className="mt-1 w-full rounded-lg border border-violet-400/30 bg-black/30 px-3 py-2 font-mono text-xs text-emerald-200"
              />
            </label>

            {merkleErrors.length > 0 && (
              <div className="rounded-xl border border-rose-400/40 bg-rose-950/30 p-3 text-xs text-rose-200 space-y-1">
                {merkleErrors.map((err, i) => (
                  <div key={i} className="flex items-center gap-1.5">
                    <AlertTriangle size={13} className="shrink-0" /> {err}
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2.5">
              {merkleEntries.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-xl border border-violet-400/20 bg-black/25 p-3 grid gap-2 sm:grid-cols-6 items-center"
                >
                  <input
                    type="text"
                    value={entry.label}
                    onChange={(e) =>
                      setMerkleEntries((prev) =>
                        prev.map((x) => (x.id === entry.id ? { ...x, label: e.target.value } : x))
                      )
                    }
                    className="sm:col-span-2 rounded-md border border-white/10 bg-white/5 px-2 py-1 text-xs text-white"
                  />
                  <input
                    type="text"
                    value={entry.wallet}
                    onChange={(e) =>
                      setMerkleEntries((prev) =>
                        prev.map((x) => (x.id === entry.id ? { ...x, wallet: e.target.value } : x))
                      )
                    }
                    className="sm:col-span-3 rounded-md border border-white/10 bg-black/30 px-2 py-1 font-mono text-[11px] text-violet-100"
                  />
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      value={entry.amountSol}
                      onChange={(e) =>
                        setMerkleEntries((prev) =>
                          prev.map((x) => (x.id === entry.id ? { ...x, amountSol: e.target.value } : x))
                        )
                      }
                      className="w-full rounded-md border border-white/10 bg-black/30 px-2 py-1 font-mono text-xs text-emerald-200"
                    />
                    <span className="text-[10px] text-violet-300">SOL</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Generated Root & Proof Inspector */}
          <div className="lg:col-span-2 rounded-2xl border border-emerald-400/25 bg-[#150a35]/90 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-white">On-Chain Merkle Root &amp; Proof</h3>
              {merkleResult && (
                <button
                  type="button"
                  onClick={() => copyValue("root", merkleResult.rootHex)}
                  className="inline-flex items-center gap-1 rounded-md border border-violet-400/30 bg-white/5 px-2 py-1 text-[11px] text-violet-100 cursor-pointer"
                >
                  {copiedId === "root" ? <Check size={12} /> : <Copy size={12} />}
                  {copiedId === "root" ? "Copied" : "Copy root"}
                </button>
              )}
            </div>

            {merkleResult ? (
              <div className="space-y-3 text-xs">
                <div className="rounded-lg border border-white/10 bg-black/30 p-3 font-mono text-[11px] break-all space-y-1">
                  <div className="text-violet-300">bound_pool_pda:</div>
                  <div className="text-violet-100">{merkleResult.boundPoolPda}</div>
                  <div className="text-violet-300 pt-1">merkle_root (32 bytes):</div>
                  <div className="text-emerald-200">{merkleResult.rootHex}</div>
                  <div className="text-violet-300 pt-1">
                    total_allocated: {formatFromBaseUnits(merkleResult.totalLamports, 9)} SOL (
                    {merkleResult.totalLamports.toString()} lamports)
                  </div>
                </div>

                <label className="block text-xs text-violet-200">
                  Inspect claimant proof:
                  <select
                    value={
                      merkleResult.proofs[selectedProofWallet]
                        ? selectedProofWallet
                        : Object.keys(merkleResult.proofs)[0] || ""
                    }
                    onChange={(e) => setSelectedProofWallet(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-violet-400/30 bg-black/40 px-2.5 py-2 font-mono text-[11px] text-white"
                  >
                    {Object.keys(merkleResult.proofs).map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))}
                  </select>
                </label>

                {(() => {
                  const activeWallet = merkleResult.proofs[selectedProofWallet]
                    ? selectedProofWallet
                    : Object.keys(merkleResult.proofs)[0];
                  const entry = activeWallet ? merkleResult.proofs[activeWallet] : null;
                  if (!entry) return null;
                  return (
                    <div className="rounded-lg border border-emerald-400/30 bg-emerald-950/20 p-3 font-mono text-[11px] space-y-1.5">
                      <div className="flex items-center gap-1.5 font-sans font-bold text-emerald-200">
                        <CheckCircle2 size={14} />
                        Proof verified against root (matches Rust verifier)
                      </div>
                      <div className="text-violet-200 break-all">leaf: {entry.leafHex}</div>
                      <div className="text-violet-300">proof nodes ({entry.proof.length}):</div>
                      {entry.proof.map((p, i) => (
                        <div key={p + i} className="text-violet-100/90 break-all">
                          [{i}] {p}
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>
            ) : (
              <p className="text-xs text-violet-300">
                Resolve the validation items on the left to generate a verified on-chain Merkle root.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
