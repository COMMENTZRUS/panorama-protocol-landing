"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Play,
  Pause,
  Zap,
  RotateCcw,
  CheckCircle2,
  ArrowDownToLine,
  GitBranch,
  Clock,
  ShieldCheck,
  Sparkles,
  ExternalLink,
} from "lucide-react";

const RPS_PRECISION = BigInt("1000000000000000000"); // 10^18 matching Rust panorama-splitter

const SLICE_PALETTE = [
  { stroke: "#34d399", glow: "rgba(52,211,153,0.45)", bg: "bg-emerald-400", text: "text-emerald-300", hex: "#34d399" },
  { stroke: "#a78bfa", glow: "rgba(167,139,250,0.45)", bg: "bg-violet-400", text: "text-violet-300", hex: "#a78bfa" },
  { stroke: "#38bdf8", glow: "rgba(56,189,248,0.45)", bg: "bg-sky-400", text: "text-sky-300", hex: "#38bdf8" },
  { stroke: "#fbbf24", glow: "rgba(251,191,36,0.45)", bg: "bg-amber-400", text: "text-amber-300", hex: "#fbbf24" },
  { stroke: "#f472b6", glow: "rgba(244,114,182,0.45)", bg: "bg-pink-400", text: "text-pink-300", hex: "#f472b6" },
  { stroke: "#2dd4bf", glow: "rgba(45,212,191,0.45)", bg: "bg-teal-400", text: "text-teal-300", hex: "#2dd4bf" },
];

export type VisualizerMember = {
  id: string;
  label: string;
  wallet: string;
  shares: string;
  expired?: boolean;
};

export type VisualizerMerkleEntry = {
  id: string;
  label: string;
  wallet: string;
  amountSol: string;
};

type StandalonePreset = {
  key: string;
  shortLabel: string;
  title: string;
  mode: "shares" | "merkle";
  burstSol: string;
  isChained?: boolean;
  isReferral?: boolean;
  members: VisualizerMember[];
  merkle?: VisualizerMerkleEntry[];
};

const STANDALONE_PRESETS: StandalonePreset[] = [
  {
    key: "ugc_creative",
    shortLabel: "UGC Creative",
    title: "UGC Ad Creative & Meme Pool",
    mode: "shares",
    burstSol: "4.0",
    members: [
      { id: "u1", label: "Creator #1 (Viral Meme)", wallet: "2JAZcuTm...9pEiD", shares: "5200" },
      { id: "u2", label: "Creator #2 (Video Remix)", wallet: "6ZcvTkx4...VDEh", shares: "3100" },
      { id: "u3", label: "Creator #3 (Banner Pack)", wallet: "H4yiPhdS...6agKH", shares: "1700" },
    ],
  },
  {
    key: "comment_thread",
    shortLabel: "Comment Thread",
    title: "Comment Protocol Thread Pool",
    mode: "shares",
    burstSol: "2.5",
    members: [
      { id: "c1", label: "Host Website (TopNews)", wallet: "2JAZcuTm...9pEiD", shares: "5000" },
      { id: "c2", label: "Original Thread Author", wallet: "6ZcvTkx4...VDEh", shares: "2500" },
      { id: "c3", label: "Verified Commenters Vault", wallet: "4UvHYu97...76E", shares: "2000" },
      { id: "c4", label: "Protocol Treasury", wallet: "7fUAJdSt...2K5s", shares: "500" },
    ],
  },
  {
    key: "publisher_syndicate",
    shortLabel: "Chained Co-Op",
    title: "Chained Publisher Co-Op → Child Vaults",
    mode: "shares",
    burstSol: "6.0",
    isChained: true,
    members: [
      { id: "p1", label: "TopNews Network Vault", wallet: "3nC1jT1t...of7Jb", shares: "5000" },
      { id: "p2", label: "Comment Protocol Child Vault", wallet: "4UvHYu97...76E", shares: "3000" },
      { id: "p3", label: "Creator Syndicate Child Vault", wallet: "H4yiPhdS...6agKH", shares: "2000" },
    ],
  },
  {
    key: "streamy_video",
    shortLabel: "Streamy Video",
    title: "Streamy Video & Remix Chain",
    mode: "shares",
    burstSol: "5.0",
    members: [
      { id: "s1", label: "Primary Streamer", wallet: "2JAZcuTm...9pEiD", shares: "6000" },
      { id: "s2", label: "Video Editor", wallet: "6ZcvTkx4...VDEh", shares: "1500" },
      { id: "s3", label: "Thumbnail & Music", wallet: "H4yiPhdS...6agKH", shares: "1000" },
      { id: "s4", label: "Verified Clippers Pool", wallet: "7fUAJdSt...2K5s", shares: "1500" },
    ],
  },
  {
    key: "data_union",
    shortLabel: "Data Union (Merkle)",
    title: "Zero-PII Data Union Merkle Epoch",
    mode: "merkle",
    burstSol: "1.0",
    members: [],
    merkle: [
      { id: "d1", label: "Opt-in Viewer #1 (Fresh Wallet)", wallet: "2JAZcuTm...9pEiD", amountSol: "0.45" },
      { id: "d2", label: "Opt-in Viewer #2 (Fresh Wallet)", wallet: "6ZcvTkx4...VDEh", amountSol: "0.35" },
      { id: "d3", label: "Opt-in Viewer #3 (Fresh Wallet)", wallet: "H4yiPhdS...6agKH", amountSol: "0.20" },
    ],
  },
  {
    key: "infra_prover",
    shortLabel: "Prover & Agents",
    title: "RISC Zero Prover & Optimizer Pool",
    mode: "shares",
    burstSol: "3.0",
    members: [
      { id: "i1", label: "RISC Zero Prover Node A", wallet: "2JAZcuTm...9pEiD", shares: "4200" },
      { id: "i2", label: "RISC Zero Prover Node B", wallet: "6ZcvTkx4...VDEh", shares: "2800" },
      { id: "i3", label: "Bounded Optimizer Agent", wallet: "H4yiPhdS...6agKH", shares: "3000" },
    ],
  },
  {
    key: "referral_bounty",
    shortLabel: "Referral Bounties",
    title: "Time-Bounded Referral & Affiliate Pool",
    mode: "shares",
    burstSol: "5.0",
    isReferral: true,
    members: [
      { id: "r1", label: "Publisher Primary Vault", wallet: "2JAZcuTm...9pEiD", shares: "9000" },
      { id: "r2", label: "Active Partner Referrer (5%)", wallet: "6ZcvTkx4...VDEh", shares: "500" },
      { id: "r3", label: "Curator Bounty (5% · Expiring)", wallet: "H4yiPhdS...6agKH", shares: "500" },
    ],
  },
];

type RecipientLedger = {
  accruedUnclaimed: bigint;
  totalClaimed: bigint;
  rewardDebt: bigint;
};

type ActivityEvent = {
  id: number;
  ix: string;
  detail: string;
  tone: "emerald" | "cyan" | "amber" | "violet";
};

function parseSharesSafe(raw: string): bigint {
  const clean = String(raw || "").replace(/[^\d]/g, "");
  if (!clean) return BigInt(0);
  try {
    return BigInt(clean);
  } catch {
    return BigInt(0);
  }
}

function toBaseUnitsSimple(valStr: string, decimals: number): bigint {
  const clean = String(valStr || "").trim();
  if (!/^\d+(\.\d+)?$/.test(clean)) return BigInt(0);
  const [whole, frac = ""] = clean.split(".");
  const padded = (frac + "0".repeat(decimals)).slice(0, decimals);
  return BigInt(whole) * BigInt(10) ** BigInt(decimals) + BigInt(padded || "0");
}

function formatUnitsCompact(units: bigint, decimals: number, showDecimals = 3): string {
  const neg = units < BigInt(0);
  const abs = neg ? -units : units;
  const scale = BigInt(10) ** BigInt(decimals);
  const whole = abs / scale;
  const frac = (abs % scale).toString().padStart(decimals, "0").slice(0, showDecimals);
  return `${neg ? "-" : ""}${whole.toString()}.${frac}`;
}

export interface SplitterLiveVisualizerProps {
  /** Optional controlled mode synced to RevenueSplitsConsole */
  archetypeKey?: string;
  archetypeTitle?: string;
  mode?: "shares" | "merkle";
  currency?: "SOL" | "USDC";
  members?: VisualizerMember[];
  merkleEntries?: VisualizerMerkleEntry[];
  onToggleExpiry?: (memberId: string) => void;
  showStandaloneCta?: boolean;
}

export default function SplitterLiveVisualizer(props: SplitterLiveVisualizerProps) {
  const isControlled = Boolean(props.archetypeKey);
  const [standaloneIdx, setStandaloneIdx] = useState(0);
  const [standaloneCurrency, setStandaloneCurrency] = useState<"SOL" | "USDC">("SOL");
  const [standaloneExpiredIds, setStandaloneExpiredIds] = useState<Record<string, boolean>>({});

  const activePreset = STANDALONE_PRESETS[standaloneIdx];
  const effectiveKey = props.archetypeKey ?? activePreset.key;
  const effectiveTitle = props.archetypeTitle ?? activePreset.title;
  const effectiveMode = props.mode ?? activePreset.mode;
  const effectiveCurrency = props.currency ?? standaloneCurrency;
  const decimals = effectiveCurrency === "USDC" ? 6 : 9;

  const effectiveMembers = useMemo<VisualizerMember[]>(() => {
    if (props.members) return props.members;
    return activePreset.members.map((m) => ({
      ...m,
      expired: Boolean(standaloneExpiredIds[m.id]),
    }));
  }, [props.members, activePreset, standaloneExpiredIds]);

  const effectiveMerkle = useMemo<VisualizerMerkleEntry[]>(() => {
    if (props.merkleEntries) return props.merkleEntries;
    return activePreset.merkle ?? [];
  }, [props.merkleEntries, activePreset]);

  const isChainedMode = effectiveKey === "publisher_syndicate";
  const isReferralMode = effectiveKey === "referral_bounty";

  // Simulation state (BigInt exact accounting matching Rust panorama-splitter!)
  const [isPlaying, setIsPlaying] = useState(true);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [pulseTick, setPulseTick] = useState(0);
  const [claimingId, setClaimingId] = useState<string | null>(null);

  const [totalDeposited, setTotalDeposited] = useState<bigint>(BigInt(0));
  const [totalAccounted, setTotalAccounted] = useState<bigint>(BigInt(0));
  const [totalWithdrawn, setTotalWithdrawn] = useState<bigint>(BigInt(0));
  const [accRps, setAccRps] = useState<bigint>(BigInt(0));
  const [ledger, setLedger] = useState<Record<string, RecipientLedger>>({});
  const [merkleClaimedIds, setMerkleClaimedIds] = useState<Record<string, boolean>>({});
  const [events, setEvents] = useState<ActivityEvent[]>([]);
  const eventSeqRef = useRef(1);
  const prevSharesRef = useRef<Record<string, bigint>>({});
  const claimTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flashClaimHighlight = useCallback((id: string) => {
    setClaimingId(id);
    if (claimTimerRef.current) clearTimeout(claimTimerRef.current);
    claimTimerRef.current = setTimeout(() => {
      setClaimingId((c) => (c === id ? null : c));
    }, 700);
  }, []);

  useEffect(() => {
    return () => {
      if (claimTimerRef.current) clearTimeout(claimTimerRef.current);
    };
  }, []);

  const pushEvent = useCallback((ix: string, detail: string, tone: ActivityEvent["tone"]) => {
    const id = eventSeqRef.current++;
    setEvents((prev) => [{ id, ix, detail, tone }, ...prev].slice(0, 4));
  }, []);

  // Reset simulation cleanly when archetype or currency changes
  const resetSimulation = useCallback(() => {
    prevSharesRef.current = {};
    setTotalDeposited(BigInt(0));
    setTotalAccounted(BigInt(0));
    setTotalWithdrawn(BigInt(0));
    setAccRps(BigInt(0));
    setLedger({});
    setMerkleClaimedIds({});
    setEvents([
      {
        id: eventSeqRef.current++,
        ix: effectiveMode === "merkle" ? "create_merkle_epoch" : "initialize_split_pool",
        detail:
          effectiveMode === "merkle"
            ? "Merkle root committed on-chain · merkle_reserved locked"
            : `SplitPool PDA ready (${effectiveCurrency}) · O(1) u128 accumulator initialized`,
        tone: "violet",
      },
    ]);
  }, [effectiveMode, effectiveCurrency]);

  useEffect(() => {
    resetSimulation();
  }, [effectiveKey, effectiveCurrency, resetSimulation]);

  // Settle any newly expired or share-changed members in-place cleanly without losing accrued balance!
  useEffect(() => {
    if (effectiveMode !== "shares") return;
    setLedger((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const m of effectiveMembers) {
        const curShares = m.expired ? BigInt(0) : parseSharesSafe(m.shares);
        const oldShares = prevSharesRef.current[m.id];
        if (!next[m.id]) {
          next[m.id] = { accruedUnclaimed: BigInt(0), totalClaimed: BigInt(0), rewardDebt: accRps };
          changed = true;
        } else if (oldShares !== undefined && oldShares !== curShares) {
          // Settle earnings accrued under oldShares up to current accRps before freezing/updating!
          const cur = next[m.id];
          const diff = accRps >= cur.rewardDebt ? accRps - cur.rewardDebt : BigInt(0);
          const earned = (oldShares * diff) / RPS_PRECISION;
          next[m.id] = {
            ...cur,
            accruedUnclaimed: cur.accruedUnclaimed + earned,
            rewardDebt: accRps,
          };
          changed = true;
        }
        prevSharesRef.current[m.id] = curShares;
      }
      return changed ? next : prev;
    });
  }, [effectiveMembers, accRps, effectiveMode]);

  // Trigger a single verified settlement deposit pulse!
  const triggerDepositBurst = useCallback(() => {
    setPulseTick((t) => t + 1);

    if (effectiveMode === "merkle") {
      // In Merkle mode, animate the next unclaimed opt-in viewer claiming via SHA-256 Merkle proof!
      const unclaimed = effectiveMerkle.filter((e) => !merkleClaimedIds[e.id]);
      if (unclaimed.length === 0) {
        setMerkleClaimedIds({});
        pushEvent(
          "create_merkle_epoch",
          `New Epoch opened · ${effectiveMerkle.length} unlinkable leaves funded`,
          "violet"
        );
      } else {
        const nextClaimant = unclaimed[0];
        flashClaimHighlight(nextClaimant.id);
        setMerkleClaimedIds((prev) => ({ ...prev, [nextClaimant.id]: true }));
        pushEvent(
          "claim_merkle_epoch",
          `${nextClaimant.label} claimed ${nextClaimant.amountSol} SOL → EpochClaimReceipt PDA created`,
          "emerald"
        );
      }
      return;
    }

    const totalShares = effectiveMembers.reduce(
      (acc, m) => acc + (m.expired ? BigInt(0) : parseSharesSafe(m.shares)),
      BigInt(0)
    );
    if (totalShares <= BigInt(0)) return;

    const burstStr = effectiveCurrency === "USDC" ? "250.00" : activePreset.burstSol;
    const burstUnits = toBaseUnitsSimple(burstStr, decimals);
    if (burstUnits <= BigInt(0)) return;

    const nextDeposited = totalDeposited + burstUnits;
    const delta = nextDeposited - totalAccounted;
    const rpsDelta = (delta * RPS_PRECISION) / totalShares;
    const exactDistributed = (rpsDelta * totalShares) / RPS_PRECISION;

    setTotalDeposited(nextDeposited);
    if (exactDistributed > BigInt(0)) {
      setAccRps((prev) => prev + rpsDelta);
      setTotalAccounted((prev) => prev + exactDistributed);
    }
    pushEvent(
      "sync_pool",
      `+${burstStr} ${effectiveCurrency} RISC Zero verified batch → split across ${
        effectiveMembers.filter((m) => !m.expired && parseSharesSafe(m.shares) > BigInt(0)).length
      } active shares in O(1)`,
      "emerald"
    );
  }, [
    effectiveMode,
    effectiveMerkle,
    merkleClaimedIds,
    effectiveMembers,
    effectiveCurrency,
    activePreset.burstSol,
    decimals,
    totalDeposited,
    totalAccounted,
    pushEvent,
  ]);

  // Keep latest burst callback in a ref so the 2.6s interval never resets on state updates
  const burstRef = useRef(triggerDepositBurst);
  useEffect(() => {
    burstRef.current = triggerDepositBurst;
  }, [triggerDepositBurst]);

  // Auto-stream settlements every 2.6s while Playing (with one crisp initial pulse on mount/switch)
  useEffect(() => {
    if (!isPlaying) return;
    const kickoff = setTimeout(() => {
      burstRef.current();
    }, 700);
    const interval = setInterval(() => {
      burstRef.current();
    }, 2600);
    return () => {
      clearTimeout(kickoff);
      clearInterval(interval);
    };
  }, [isPlaying, effectiveKey, effectiveCurrency]);

  // Compute live display rows (both shares and merkle modes)
  const shareSummary = useMemo(() => {
    const totalShares = effectiveMembers.reduce(
      (acc, m) => acc + (m.expired ? BigInt(0) : parseSharesSafe(m.shares)),
      BigInt(0)
    );

    const rows = effectiveMembers.map((m, idx) => {
      const shares = m.expired ? BigInt(0) : parseSharesSafe(m.shares);
      const entry = ledger[m.id] ?? {
        accruedUnclaimed: BigInt(0),
        totalClaimed: BigInt(0),
        rewardDebt: accRps,
      };
      const rpsDiff = accRps >= entry.rewardDebt ? accRps - entry.rewardDebt : BigInt(0);
      const liveDelta = (shares * rpsDiff) / RPS_PRECISION;
      const unclaimed = entry.accruedUnclaimed + liveDelta;
      const claimed = entry.totalClaimed;
      const totalEarned = unclaimed + claimed;
      const pct = totalShares > BigInt(0) ? Number((shares * BigInt(10000)) / totalShares) / 100 : 0;
      const color = SLICE_PALETTE[idx % SLICE_PALETTE.length];
      return {
        ...m,
        sharesBig: shares,
        pct,
        unclaimed,
        claimed,
        totalEarned,
        color,
      };
    });

    const totalUnclaimed = rows.reduce((a, r) => a + r.unclaimed, BigInt(0));
    const totalClaimedAll = rows.reduce((a, r) => a + r.claimed, BigInt(0));
    const vaultBalance = totalDeposited >= totalWithdrawn ? totalDeposited - totalWithdrawn : BigInt(0);
    const dustCarry =
      totalDeposited >= totalUnclaimed + totalClaimedAll
        ? totalDeposited - (totalUnclaimed + totalClaimedAll)
        : BigInt(0);

    return { totalShares, rows, totalUnclaimed, totalClaimedAll, vaultBalance, dustCarry };
  }, [effectiveMembers, ledger, accRps, totalDeposited, totalWithdrawn]);

  const merkleSummary = useMemo(() => {
    const items = effectiveMerkle.map((e, idx) => {
      const units = toBaseUnitsSimple(e.amountSol, 9);
      return {
        ...e,
        units,
        claimed: Boolean(merkleClaimedIds[e.id]),
        color: SLICE_PALETTE[idx % SLICE_PALETTE.length],
      };
    });
    const totalUnits = items.reduce((a, x) => a + x.units, BigInt(0));
    const claimedUnits = items.reduce((a, x) => a + (x.claimed ? x.units : BigInt(0)), BigInt(0));
    const reservedUnits = totalUnits - claimedUnits;
    const rows = items.map((x) => ({
      ...x,
      pct: totalUnits > BigInt(0) ? Number((x.units * BigInt(10000)) / totalUnits) / 100 : 0,
    }));
    return { rows, totalUnits, claimedUnits, reservedUnits };
  }, [effectiveMerkle, merkleClaimedIds]);

  // Claim action for one share recipient (or push_claim_to_child_pool for chained vaults!)
  const handleClaimMember = (memberId: string) => {
    const row = shareSummary.rows.find((r) => r.id === memberId);
    if (!row || row.unclaimed <= BigInt(0)) return;
    flashClaimHighlight(memberId);

    const claimAmt = row.unclaimed;
    setLedger((prev) => {
      const cur = prev[memberId] ?? {
        accruedUnclaimed: BigInt(0),
        totalClaimed: BigInt(0),
        rewardDebt: accRps,
      };
      return {
        ...prev,
        [memberId]: {
          accruedUnclaimed: BigInt(0),
          totalClaimed: cur.totalClaimed + claimAmt,
          rewardDebt: accRps,
        },
      };
    });
    setTotalWithdrawn((prev) => prev + claimAmt);
    const ixName = isChainedMode ? "push_claim_to_child_pool" : "claim_member_share";
    pushEvent(
      ixName,
      `${row.label} ${isChainedMode ? "received" : "claimed"} ${formatUnitsCompact(
        claimAmt,
        decimals
      )} ${effectiveCurrency}`,
      "cyan"
    );
  };

  const handleClaimAll = () => {
    if (effectiveMode === "merkle") {
      const allMap: Record<string, boolean> = {};
      for (const e of effectiveMerkle) allMap[e.id] = true;
      setMerkleClaimedIds(allMap);
      pushEvent(
        "claim_merkle_epoch",
        `All ${effectiveMerkle.length} unlinkable viewer proofs verified & claimed`,
        "cyan"
      );
      return;
    }

    // Compute claimedSum purely BEFORE calling setLedger (React 18 StrictMode-safe)
    const claimableRows = shareSummary.rows.filter((r) => r.unclaimed > BigInt(0));
    const claimedSum = claimableRows.reduce((acc, r) => acc + r.unclaimed, BigInt(0));
    if (claimedSum <= BigInt(0)) return;

    setLedger((prev) => {
      const next = { ...prev };
      for (const row of claimableRows) {
        next[row.id] = {
          accruedUnclaimed: BigInt(0),
          totalClaimed: row.claimed + row.unclaimed,
          rewardDebt: accRps,
        };
      }
      return next;
    });
    setTotalWithdrawn((prev) => prev + claimedSum);
    pushEvent(
      isChainedMode ? "push_claim_to_child_pool" : "claim_member_share",
      `Settled ${formatUnitsCompact(claimedSum, decimals)} ${effectiveCurrency} across all recipients`,
      "cyan"
    );
  };

  const handleToggleExpiry = (memberId: string, label: string, currentlyExpired: boolean) => {
    if (props.onToggleExpiry) {
      props.onToggleExpiry(memberId);
    } else {
      setStandaloneExpiredIds((prev) => ({ ...prev, [memberId]: !prev[memberId] }));
    }
    pushEvent(
      currentlyExpired ? "set_member_shares" : "expire_member_share",
      currentlyExpired
        ? `${label} reactivated for future deposits`
        : `${label} expired → shares frozen at 0, prior unclaimed preserved`,
      "amber"
    );
  };

  // Build SVG Donut geometry
  const donutSlices = useMemo(() => {
    const radius = 78;
    const circumference = 2 * Math.PI * radius;
    const source =
      effectiveMode === "merkle"
        ? merkleSummary.rows.map((r) => ({ id: r.id, label: r.label, pct: r.pct, color: r.color }))
        : shareSummary.rows.map((r) => ({ id: r.id, label: r.label, pct: r.pct, color: r.color }));

    let cumulativePct = 0;
    return source.map((s) => {
      const len = (s.pct / 100) * circumference;
      const offset = -((cumulativePct / 100) * circumference);
      cumulativePct += s.pct;
      return { ...s, len, offset, circumference, radius };
    });
  }, [effectiveMode, merkleSummary.rows, shareSummary.rows]);

  const activeRowsCount =
    effectiveMode === "merkle" ? merkleSummary.rows.length : shareSummary.rows.length;

  return (
    <div className="rounded-2xl border border-violet-400/35 bg-gradient-to-br from-[#170b3d]/95 via-[#120832]/95 to-[#0b1530]/95 p-5 sm:p-6 shadow-2xl shadow-violet-950/50 space-y-5">
      <style>{`
        @keyframes splitterPipeDash {
          from { stroke-dashoffset: 36; }
          to { stroke-dashoffset: 0; }
        }
        @keyframes splitterPulseWave {
          0% { transform: scale(0.95); opacity: 0.7; }
          100% { transform: scale(1.13); opacity: 0; }
        }
        .splitter-pipe-flow {
          stroke-dasharray: 6 6;
          animation: splitterPipeDash 1.1s linear infinite;
        }
        .splitter-pulse-ring {
          transform-origin: center;
          animation: splitterPulseWave 0.9s ease-out forwards;
        }
      `}</style>

      {/* Top Header + Playback Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
            <span className="relative flex h-2 w-2">
              {isPlaying && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              )}
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            Real-Time O(1) Solana Splitter Visualizer
          </div>
          <h3 className="text-lg sm:text-xl font-bold text-white flex flex-wrap items-center gap-2">
            {effectiveTitle}
            <span className="rounded-md border border-violet-400/30 bg-violet-500/15 px-2 py-0.5 font-mono text-[11px] font-normal text-violet-200">
              {effectiveMode === "merkle" ? "SHA-256 Merkle Epoch" : "u128 · 10^18 RPS"}
            </span>
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
              isPlaying
                ? "border border-amber-400/40 bg-amber-500/20 text-amber-100 hover:bg-amber-500/30"
                : "border border-emerald-400/40 bg-emerald-500/20 text-emerald-100 hover:bg-emerald-500/30"
            }`}
          >
            {isPlaying ? <Pause size={13} /> : <Play size={13} />}
            {isPlaying ? "Pause Stream" : "Play Live Stream"}
          </button>

          <button
            type="button"
            onClick={triggerDepositBurst}
            className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/45 bg-violet-500/25 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-violet-500/40 transition cursor-pointer"
          >
            <Zap size={13} className="text-amber-300" />
            {effectiveMode === "merkle"
              ? "Simulate Proof Claim"
              : `+ Drop ${effectiveCurrency === "USDC" ? "250 USDC" : `${activePreset.burstSol} SOL`}`}
          </button>

          <button
            type="button"
            onClick={handleClaimAll}
            className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-100 hover:bg-cyan-500/30 transition cursor-pointer"
          >
            <ArrowDownToLine size={13} />
            {isChainedMode ? "Push All → Child Vaults" : "Claim All"}
          </button>

          <button
            type="button"
            onClick={resetSimulation}
            aria-label="Reset splitter simulation"
            className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs text-violet-200 hover:bg-white/10 transition cursor-pointer"
          >
            <RotateCcw size={13} />
          </button>
        </div>
      </div>

      {/* Standalone 7-Archetype Switcher (shown on /demo; omitted inside RevenueSplitsConsole which has its own tabs) */}
      {!isControlled && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-y border-white/10 py-3">
          <div className="flex flex-wrap gap-1.5">
            {STANDALONE_PRESETS.map((preset, idx) => {
              const active = idx === standaloneIdx;
              return (
                <button
                  key={preset.key}
                  type="button"
                  onClick={() => setStandaloneIdx(idx)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                    active
                      ? "bg-white text-[#140836] shadow-md shadow-violet-500/25"
                      : "border border-violet-400/25 bg-black/25 text-violet-200 hover:bg-violet-500/20"
                  }`}
                >
                  {preset.shortLabel}
                </button>
              );
            })}
          </div>
          {effectiveMode === "shares" && (
            <div className="flex items-center gap-1 rounded-full border border-white/15 bg-black/30 p-0.5 text-[11px]">
              {(["SOL", "USDC"] as const).map((cur) => (
                <button
                  key={cur}
                  type="button"
                  onClick={() => setStandaloneCurrency(cur)}
                  className={`rounded-full px-2.5 py-0.5 font-bold transition cursor-pointer ${
                    standaloneCurrency === cur
                      ? "bg-violet-500 text-white"
                      : "text-violet-300 hover:text-white"
                  }`}
                >
                  {cur}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Main Stage: Animated Donut Chart (Left) + Animated Flow Pipes & Live Recipient Cards (Right) */}
      <div className="grid gap-6 lg:grid-cols-12 items-center">
        {/* Left: Animated SVG Donut Chart */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-black/25 p-5 relative overflow-hidden">
          <div className="relative w-[228px] h-[228px] flex items-center justify-center">
            <svg viewBox="0 0 220 220" className="w-full h-full -rotate-90 overflow-visible" role="img" aria-label="Live revenue split pie chart">
              {/* Background track */}
              <circle
                cx="110"
                cy="110"
                r="78"
                fill="none"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="22"
              />

              {/* Pulse wave on every incoming settlement deposit */}
              {pulseTick > 0 && (
                <circle
                  key={`pulse-${pulseTick}`}
                  cx="110"
                  cy="110"
                  r="90"
                  fill="none"
                  stroke="rgba(52,211,153,0.75)"
                  strokeWidth="3"
                  className="splitter-pulse-ring"
                />
              )}

              {/* Animated Donut Segments */}
              {donutSlices.map((slice) => {
                const isHovered = hoveredId === slice.id;
                const gap = slice.pct > 0 && slice.pct < 100 ? 2.4 : 0;
                const visibleLen = Math.max(0, slice.len - gap);
                return (
                  <circle
                    key={slice.id}
                    cx="110"
                    cy="110"
                    r={slice.radius}
                    fill="none"
                    stroke={slice.color.stroke}
                    strokeWidth={isHovered ? 28 : 22}
                    strokeLinecap="butt"
                    strokeDasharray={`${visibleLen} ${slice.circumference}`}
                    strokeDashoffset={slice.offset}
                    onMouseEnter={() => setHoveredId(slice.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    style={{
                      transition:
                        "stroke-dasharray 650ms cubic-bezier(0.22,1,0.36,1), stroke-dashoffset 650ms cubic-bezier(0.22,1,0.36,1), stroke-width 180ms ease, opacity 180ms ease",
                      opacity: hoveredId && !isHovered ? 0.45 : 1,
                      filter: isHovered ? `drop-shadow(0 0 10px ${slice.color.glow})` : "none",
                      cursor: "pointer",
                    }}
                  />
                );
              })}
            </svg>

            {/* Center Live Vault Readout */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-violet-300">
                {effectiveMode === "merkle" ? "Epoch Pool" : "Settled Inflow"}
              </span>
              <span className="mt-0.5 text-2xl font-extrabold tracking-tight text-white tabular-nums">
                {effectiveMode === "merkle"
                  ? `${formatUnitsCompact(merkleSummary.totalUnits, 9, 2)}`
                  : `${formatUnitsCompact(totalDeposited, decimals, effectiveCurrency === "USDC" ? 0 : 2)}`}
              </span>
              <span className="text-[11px] font-semibold text-emerald-300">
                {effectiveMode === "merkle" ? "SOL · Merkle Root" : effectiveCurrency}
              </span>
              <span className="mt-1.5 rounded-full bg-white/10 px-2 py-0.5 font-mono text-[9px] text-violet-200">
                {effectiveMode === "merkle"
                  ? `${Object.values(merkleClaimedIds).filter(Boolean).length}/${effectiveMerkle.length} claimed`
                  : `O(1) · 1 tx`}
              </span>
            </div>
          </div>

          {/* Live On-Chain Accumulator Stats Strip */}
          <div className="mt-4 w-full grid grid-cols-2 gap-2 text-[11px]">
            <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2">
              <div className="text-[10px] text-violet-300">
                {effectiveMode === "merkle" ? "merkle_reserved" : "Vault Unclaimed"}
              </div>
              <div className="font-mono font-bold text-amber-200 tabular-nums">
                {effectiveMode === "merkle"
                  ? `${formatUnitsCompact(merkleSummary.reservedUnits, 9)} SOL`
                  : `${formatUnitsCompact(shareSummary.totalUnclaimed, decimals)} ${effectiveCurrency}`}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2">
              <div className="text-[10px] text-violet-300">Claimed to Wallets</div>
              <div className="font-mono font-bold text-cyan-200 tabular-nums">
                {effectiveMode === "merkle"
                  ? `${formatUnitsCompact(merkleSummary.claimedUnits, 9)} SOL`
                  : `${formatUnitsCompact(shareSummary.totalClaimedAll, decimals)} ${effectiveCurrency}`}
              </div>
            </div>
          </div>

          {effectiveMode === "shares" && (
            <div className="mt-2.5 w-full rounded-lg border border-emerald-400/20 bg-emerald-950/25 px-3 py-1.5 font-mono text-[10px] text-emerald-200/90 flex items-center justify-between gap-2">
              <span className="truncate">acc_rps: {accRps.toString()}</span>
              <span className="shrink-0 text-emerald-300">dust: {shareSummary.dustCarry.toString()}</span>
            </div>
          )}
        </div>

        {/* Right: Animated SVG Revenue Pipes + Live Recipient Balances */}
        <div className="lg:col-span-7 space-y-3">
          {/* Animated Revenue Flow Header Pipeline (Verified Batch -> Split Vault -> Recipients) */}
          <div className="rounded-xl border border-violet-400/20 bg-black/30 px-4 py-3">
            <svg viewBox="0 0 600 72" className="w-full h-16 overflow-visible" aria-hidden="true">
              {/* Pipe 1: RISC Zero Batch -> Split Vault PDA */}
              <line
                x1="158"
                y1="36"
                x2="258"
                y2="36"
                stroke="#34d399"
                strokeWidth="3"
                strokeOpacity="0.35"
              />
              <line
                x1="158"
                y1="36"
                x2="258"
                y2="36"
                stroke="#34d399"
                strokeWidth="3"
                className={isPlaying ? "splitter-pipe-flow" : ""}
              />
              {isPlaying && (
                <circle r="4" fill="#6ee7b7">
                  <animateMotion dur="1.3s" repeatCount="indefinite" path="M158,36 L258,36" />
                </circle>
              )}

              {/* Fanning Pipes: Split Vault PDA -> Recipients */}
              {donutSlices.slice(0, 6).map((slice, idx) => {
                const count = Math.min(6, Math.max(1, activeRowsCount));
                const targetY = count === 1 ? 36 : 12 + (idx * 48) / (count - 1);
                const d = `M 402 36 C 446 36, 446 ${targetY}, 488 ${targetY}`;
                const strokeW = Math.max(1.5, Math.min(5, (slice.pct / 100) * 7));
                const isHov = hoveredId === slice.id;
                return (
                  <g key={`pipe-${slice.id}`}>
                    <path
                      d={d}
                      fill="none"
                      stroke={slice.color.stroke}
                      strokeWidth={isHov ? strokeW + 1.5 : strokeW}
                      strokeOpacity={slice.pct > 0 ? 0.35 : 0.1}
                    />
                    {slice.pct > 0 && (
                      <path
                        d={d}
                        fill="none"
                        stroke={slice.color.stroke}
                        strokeWidth={isHov ? strokeW + 1 : strokeW}
                        className={isPlaying ? "splitter-pipe-flow" : ""}
                      />
                    )}
                    {isPlaying && slice.pct > 0 && (
                      <circle r="3.2" fill={slice.color.stroke}>
                        <animateMotion
                          dur={`${Math.max(0.9, 1.8 - slice.pct / 100)}s`}
                          repeatCount="indefinite"
                          path={d}
                        />
                      </circle>
                    )}
                  </g>
                );
              })}

              {/* Node 1: Verified Ad Batch */}
              <rect x="2" y="12" width="156" height="48" rx="12" fill="rgba(16,185,129,0.14)" stroke="rgba(52,211,153,0.45)" />
              <text x="80" y="32" textAnchor="middle" fill="#a7f3d0" fontSize="11" fontWeight="700" fontFamily="system-ui, sans-serif">
                RISC Zero Verified
              </text>
              <text x="80" y="48" textAnchor="middle" fill="#d1fae5" fontSize="9.5" fontFamily="monospace">
                Ad Settlement Batch
              </text>

              {/* Node 2: Split Vault PDA */}
              <rect x="258" y="10" width="144" height="52" rx="12" fill="rgba(139,92,246,0.22)" stroke="rgba(167,139,250,0.65)" />
              <text x="330" y="31" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="700" fontFamily="system-ui, sans-serif">
                split_vault PDA
              </text>
              <text x="330" y="48" textAnchor="middle" fill="#ddd6fe" fontSize="9.5" fontFamily="monospace">
                {effectiveMode === "merkle" ? "SHA-256 Merkle Root" : "O(1) Accumulator"}
              </text>

              {/* Node 3: Recipients */}
              <rect x="488" y="12" width="110" height="48" rx="12" fill="rgba(56,189,248,0.14)" stroke="rgba(56,189,248,0.45)" />
              <text x="543" y="32" textAnchor="middle" fill="#bae6fd" fontSize="11" fontWeight="700" fontFamily="system-ui, sans-serif">
                {isChainedMode ? "Child Vaults" : effectiveMode === "merkle" ? "Fresh Wallets" : "Recipients"}
              </text>
              <text x="543" y="48" textAnchor="middle" fill="#e0f2fe" fontSize="9.5" fontFamily="monospace">
                {activeRowsCount} active paths
              </text>
            </svg>
          </div>

          {/* Recipient Live Cards */}
          <div className="space-y-2.5">
            {effectiveMode === "shares"
              ? shareSummary.rows.map((row) => {
                  const isHovered = hoveredId === row.id;
                  const isJustClaimed = claimingId === row.id;
                  const unclaimedRatio =
                    row.totalEarned > BigInt(0)
                      ? Number((row.unclaimed * BigInt(100)) / row.totalEarned)
                      : 0;
                  const claimedRatio =
                    row.totalEarned > BigInt(0) ? 100 - unclaimedRatio : 0;

                  return (
                    <div
                      key={row.id}
                      onMouseEnter={() => setHoveredId(row.id)}
                      onMouseLeave={() => setHoveredId(null)}
                      className={`rounded-xl border px-3.5 py-2.5 transition-all ${
                        isJustClaimed
                          ? "border-cyan-400/70 bg-cyan-950/35 shadow-md shadow-cyan-500/20"
                          : isHovered
                          ? "border-violet-300/60 bg-white/10"
                          : row.expired
                          ? "border-rose-400/30 bg-rose-950/15"
                          : "border-white/10 bg-black/25"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="h-3 w-3 rounded-full shrink-0"
                            style={{ backgroundColor: row.color.hex }}
                          />
                          <span className="text-xs sm:text-sm font-semibold text-white truncate">
                            {row.label}
                          </span>
                          {row.expired ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 border border-rose-400/40 px-2 py-0.5 text-[10px] font-bold text-rose-200">
                              <Clock size={10} /> EXPIRED · 0%
                            </span>
                          ) : (
                            <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-bold text-violet-100 tabular-nums">
                              {row.pct.toFixed(1)}%
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          {isReferralMode && (
                            <button
                              type="button"
                              onClick={() => handleToggleExpiry(row.id, row.label, Boolean(row.expired))}
                              className="rounded-full border border-amber-400/35 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-200 hover:bg-amber-500/30 cursor-pointer"
                            >
                              {row.expired ? "Reactivate" : "Expire"}
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={row.unclaimed <= BigInt(0)}
                            onClick={() => handleClaimMember(row.id)}
                            className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-100 hover:bg-emerald-500/35 disabled:opacity-35 disabled:cursor-not-allowed transition cursor-pointer"
                          >
                            {isChainedMode ? <GitBranch size={11} /> : <ArrowDownToLine size={11} />}
                            {isChainedMode ? "Push → Vault" : "Claim"}
                          </button>
                        </div>
                      </div>

                      {/* Dual-segment bar: Claimed (cyan) + Unclaimed (slice color) */}
                      <div className="mt-2 h-2 w-full rounded-full bg-white/10 overflow-hidden flex">
                        <div
                          className="h-full bg-cyan-400 transition-all duration-500"
                          style={{ width: `${claimedRatio}%` }}
                        />
                        <div
                          className="h-full transition-all duration-500"
                          style={{ width: `${unclaimedRatio}%`, backgroundColor: row.color.hex }}
                        />
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                        <span className="text-amber-200 tabular-nums">
                          Unclaimed: {formatUnitsCompact(row.unclaimed, decimals)} {effectiveCurrency}
                        </span>
                        <span className="text-cyan-200 tabular-nums">
                          Claimed: {formatUnitsCompact(row.claimed, decimals)} {effectiveCurrency}
                        </span>
                      </div>
                    </div>
                  );
                })
              : merkleSummary.rows.map((row) => {
                  const isHovered = hoveredId === row.id;
                  const isJustClaimed = claimingId === row.id;
                  return (
                    <div
                      key={row.id}
                      onMouseEnter={() => setHoveredId(row.id)}
                      onMouseLeave={() => setHoveredId(null)}
                      className={`rounded-xl border px-3.5 py-2.5 transition-all ${
                        isJustClaimed
                          ? "border-emerald-400/75 bg-emerald-950/40"
                          : isHovered
                          ? "border-violet-300/60 bg-white/10"
                          : "border-white/10 bg-black/25"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="h-3 w-3 rounded-full shrink-0"
                            style={{ backgroundColor: row.color.hex }}
                          />
                          <span className="text-xs sm:text-sm font-semibold text-white truncate">
                            {row.label}
                          </span>
                          <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-bold text-violet-100 tabular-nums">
                            {row.pct.toFixed(1)}% · {row.amountSol} SOL
                          </span>
                        </div>
                        {row.claimed ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-200">
                            <CheckCircle2 size={12} /> EpochClaimReceipt ✓
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              flashClaimHighlight(row.id);
                              setMerkleClaimedIds((prev) => ({ ...prev, [row.id]: true }));
                              pushEvent(
                                "claim_merkle_epoch",
                                `${row.label} verified SHA-256 leaf & claimed ${row.amountSol} SOL`,
                                "emerald"
                              );
                            }}
                            className="inline-flex items-center gap-1 rounded-full border border-violet-400/40 bg-violet-500/20 px-2.5 py-0.5 text-[11px] font-bold text-violet-100 hover:bg-violet-500/35 cursor-pointer"
                          >
                            <Sparkles size={11} /> Claim Proof
                          </button>
                        )}
                      </div>
                      <div className="mt-2 h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full transition-all duration-500"
                          style={{
                            width: row.claimed ? "100%" : "18%",
                            backgroundColor: row.claimed ? "#34d399" : row.color.hex,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
          </div>
        </div>
      </div>

      {/* Bottom Live Instruction Feed + Mathematical Conservation Badge */}
      <div className="rounded-xl border border-white/10 bg-black/30 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1 min-w-0 flex-1">
          <div className="text-[10px] font-bold uppercase tracking-wider text-violet-300 flex items-center gap-1.5">
            <ShieldCheck size={12} className="text-emerald-300" /> Live Solana Instruction Stream (Invariant Checked)
          </div>
          <div className="space-y-1">
            {events.slice(0, 2).map((ev) => (
              <div key={ev.id} className="text-[11px] font-mono text-violet-100/90 truncate">
                <span
                  className={`mr-1.5 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                    ev.tone === "emerald"
                      ? "bg-emerald-500/20 text-emerald-300"
                      : ev.tone === "cyan"
                      ? "bg-cyan-500/20 text-cyan-300"
                      : ev.tone === "amber"
                      ? "bg-amber-500/20 text-amber-300"
                      : "bg-violet-500/20 text-violet-200"
                  }`}
                >
                  {ev.ix}
                </span>
                {ev.detail}
              </div>
            ))}
          </div>
        </div>

        {props.showStandaloneCta && (
          <Link
            href="/marketplace/splits"
            className="shrink-0 inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-4 py-2 text-xs font-bold text-emerald-100 hover:bg-emerald-500/35 transition"
          >
            Open Full Split Hub &amp; Merkle Builder <ExternalLink size={13} />
          </Link>
        )}
      </div>
    </div>
  );
}
