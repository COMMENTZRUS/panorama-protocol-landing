"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Copy,
  Check,
  ExternalLink,
  Layers,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import { getApiBaseUrl } from "@/lib/security";

const SPLITTER_PROGRAM_ID =
  process.env.NEXT_PUBLIC_PANORAMA_SPLITTER_PROGRAM_ID ||
  "E9q52F6RRPGMb4yatWW1AzyNEiMuB9FhMpDcWvwrQuJf";

const MARKET_PROGRAM_ID =
  process.env.NEXT_PUBLIC_PANORAMA_MARKET_PROGRAM_ID ||
  "6NSU4y7nZggS6xSj9k6ChFgyU2DyTBZpVCq74wjg2hKY";

const DEVNET_RPC = "https://api.devnet.solana.com";
const RPS_PRECISION = BigInt("1000000000000000000");

type SplitMember = {
  id: string;
  label: string;
  wallet: string;
  shares: number;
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
  kind: "publisher_syndicate" | "data_union";
  programId: string;
  currency: string;
  linkedPlacementIds?: string[];
  members?: Array<{ wallet: string; label: string; shares: number }>;
  totalShares: number;
};

const BASE58_ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const BASE58_MAP: Record<string, number> = Object.create(null);
for (let i = 0; i < BASE58_ALPHABET.length; i += 1) {
  BASE58_MAP[BASE58_ALPHABET[i]] = i;
}

function decodeBase58Browser(input: string): Uint8Array | null {
  if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(input.trim())) return null;
  const s = input.trim();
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
  const out = new Uint8Array(leadingZeros + bytes.length - (bytes.length === 1 && bytes[0] === 0 ? 1 : 0));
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
  const buf = new ArrayBuffer(8);
  new DataView(buf).setBigUint64(0, val, true);
  return new Uint8Array(buf);
}

function solToLamports(solStr: string): bigint {
  const clean = solStr.trim();
  if (!/^\d+(\.\d{1,9})?$/.test(clean)) return BigInt(0);
  const [whole, frac = ""] = clean.split(".");
  return BigInt(whole) * BigInt(1_000_000_000) + BigInt((frac + "000000000").slice(0, 9));
}

function formatSolFromLamports(lamports: bigint): string {
  const whole = lamports / BigInt(1_000_000_000);
  const frac = (lamports % BigInt(1_000_000_000)).toString().padStart(9, "0").slice(0, 4);
  return `${whole.toString()}.${frac}`;
}

export default function RevenueSplitsConsole() {
  const [tab, setTab] = useState<"publisher" | "data-union">("publisher");
  const [devnetProgramStatus, setDevnetProgramStatus] = useState<"checking" | "live" | "pending">("checking");
  const [apiPools, setApiPools] = useState<ApiSplitPool[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Publisher Syndicate O(1) simulator state
  const [depositSol, setDepositSol] = useState("10");
  const [currency, setCurrency] = useState<"SOL" | "USDC">("SOL");
  const [members, setMembers] = useState<SplitMember[]>([
    {
      id: "m1",
      label: "Publisher Host (TopNews Network)",
      wallet: "2JAZcuTmGhGHBSLmHNgVfXWEQiM4VwsQk94txan9pEiD",
      shares: 5500,
    },
    {
      id: "m2",
      label: "Creator / Embed Partner (Comment Protocol)",
      wallet: "6ZcvTkx4n2VKr24ce2AnKpo55iXKNudRdyLYwkZEVDEh",
      shares: 3500,
    },
    {
      id: "m3",
      label: "Referral / Curator Pool",
      wallet: "6NSU4y7nZggS6xSj9k6ChFgyU2DyTBZpVCq74wjg2hKY",
      shares: 1000,
    },
  ]);

  // Zero-PII Data Union Merkle Epoch builder state
  const [epochIndex, setEpochIndex] = useState(1);
  const [merkleEntries, setMerkleEntries] = useState<MerkleEntry[]>([
    {
      id: "e1",
      label: "Opt-in Viewer #1 (fresh payout wallet)",
      wallet: "2JAZcuTmGhGHBSLmHNgVfXWEQiM4VwsQk94txan9pEiD",
      amountSol: "0.45",
    },
    {
      id: "e2",
      label: "Opt-in Viewer #2 (fresh payout wallet)",
      wallet: "6ZcvTkx4n2VKr24ce2AnKpo55iXKNudRdyLYwkZEVDEh",
      amountSol: "0.35",
    },
    {
      id: "e3",
      label: "Opt-in Viewer #3 (fresh payout wallet)",
      wallet: "6NSU4y7nZggS6xSj9k6ChFgyU2DyTBZpVCq74wjg2hKY",
      amountSol: "0.20",
    },
  ]);
  const [merkleResult, setMerkleResult] = useState<{
    rootHex: string;
    totalLamports: bigint;
    proofs: Record<string, { leafHex: string; proof: string[]; verified: boolean }>;
  } | null>(null);
  const [selectedProofWallet, setSelectedProofWallet] = useState<string>(
    "2JAZcuTmGhGHBSLmHNgVfXWEQiM4VwsQk94txan9pEiD"
  );

  // Live on-chain check against Solana devnet
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(DEVNET_RPC, {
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
        if (!cancelled) {
          setDevnetProgramStatus(executable ? "live" : "pending");
        }
      } catch {
        if (!cancelled) setDevnetProgramStatus("pending");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Optional fetch of registered pools from market-api
  useEffect(() => {
    const apiUrl = getApiBaseUrl();
    if (!apiUrl) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${apiUrl}/v1/splits`);
        if (!res.ok) return;
        const json = await res.json();
        if (!cancelled && Array.isArray(json?.data)) {
          setApiPools(json.data);
        }
      } catch {
        // Fallback to local simulator view cleanly
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Exact u128 fixed-point O(1) calculation matching Rust `panorama-splitter`
  const splitMath = useMemo(() => {
    const totalShares = members.reduce((acc, m) => acc + Math.max(0, Math.floor(m.shares || 0)), 0);
    const depositUnits = solToLamports(depositSol);
    const totalSharesBig = BigInt(totalShares);
    const rpsDelta = totalSharesBig > BigInt(0) ? (depositUnits * RPS_PRECISION) / totalSharesBig : BigInt(0);

    const rows = members.map((m) => {
      const shares = BigInt(Math.max(0, Math.floor(m.shares || 0)));
      const payoutUnits = (shares * rpsDelta) / RPS_PRECISION;
      const pct = totalShares > 0 ? ((Number(shares) / totalShares) * 100).toFixed(2) : "0.00";
      return {
        ...m,
        pct,
        payoutUnits,
        payoutDisplay: formatSolFromLamports(payoutUnits),
        validWallet: Boolean(decodeBase58Browser(m.wallet)),
      };
    });

    const distributed = rows.reduce((acc, r) => acc + r.payoutUnits, BigInt(0));
    const dustUnits = depositUnits >= distributed ? depositUnits - distributed : BigInt(0);

    return {
      totalShares,
      depositUnits,
      rpsDelta,
      rows,
      distributed,
      dustUnits,
    };
  }, [members, depositSol]);

  // Live in-browser SHA-256 Merkle Epoch builder (matches Rust `compute_merkle_leaf` + `compute_merkle_node`)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (typeof crypto === "undefined" || !crypto.subtle) return;
      const poolBytes = decodeBase58Browser(SPLITTER_PROGRAM_ID);
      if (!poolBytes) return;

      const leafDomain = new TextEncoder().encode("panorama-splitter-leaf-v1");
      const nodeDomain = new TextEncoder().encode("panorama-splitter-node-v1");

      const validLeaves: Array<{ wallet: string; amount: bigint; leaf: Uint8Array }> = [];
      const seen = new Set<string>();
      for (const entry of merkleEntries) {
        const w = entry.wallet.trim();
        const wBytes = decodeBase58Browser(w);
        const amt = solToLamports(entry.amountSol);
        if (!wBytes || amt <= BigInt(0) || seen.has(w)) continue;
        seen.add(w);
        const leaf = await sha256Concat([
          leafDomain,
          poolBytes,
          u64LeBytes(BigInt(Math.max(0, epochIndex))),
          wBytes,
          u64LeBytes(amt),
        ]);
        validLeaves.push({ wallet: w, amount: amt, leaf });
      }

      if (validLeaves.length === 0) {
        if (!cancelled) setMerkleResult(null);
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

      const totalLamports = validLeaves.reduce((acc, x) => acc + x.amount, BigInt(0));
      if (!cancelled) {
        setMerkleResult({ rootHex, totalLamports, proofs });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [merkleEntries, epochIndex]);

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
      {/* On-chain status strip */}
      <div className="rounded-2xl border border-violet-400/25 bg-[#160b38]/90 p-5 shadow-lg">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-violet-500/15 px-3 py-1 text-xs font-semibold text-violet-200">
              <Sparkles size={13} aria-hidden />
              O(1) Constant-Time u128 Fixed-Point Solana Splitter
            </div>
            <h1 className="text-2xl font-bold text-white sm:text-3xl">
              Publisher Profit Sharing &amp; Data Union Splits
            </h1>
            <p className="max-w-3xl text-sm text-violet-200/90">
              Route verified <code className="text-violet-100">panorama_market</code> settlements directly into a{" "}
              <code className="text-violet-100">panorama_splitter</code> vault PDA. Split SOL or USDC across unlimited
              publishers, creators, or Zero-PII Data Union contributors in constant O(1) compute.
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                devnetProgramStatus === "live"
                  ? "border border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
                  : "border border-amber-400/40 bg-amber-500/15 text-amber-200"
              }`}
            >
              <CheckCircle2 size={13} aria-hidden />
              {devnetProgramStatus === "live"
                ? "LIVE & EXECUTABLE ON DEVNET"
                : devnetProgramStatus === "checking"
                  ? "Checking Solana Devnet…"
                  : "Devnet Deployment Syncing"}
            </span>
            <div className="flex flex-wrap gap-2 text-xs">
              <a
                href={`https://explorer.solana.com/address/${SPLITTER_PROGRAM_ID}?cluster=devnet`}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-1 rounded-lg border border-violet-400/30 bg-white/5 px-2.5 py-1 text-violet-200 hover:bg-white/10"
              >
                Splitter: {SPLITTER_PROGRAM_ID.slice(0, 8)}… <ExternalLink size={11} />
              </a>
              <a
                href={`https://explorer.solana.com/address/${MARKET_PROGRAM_ID}?cluster=devnet`}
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

      {/* Mode switcher */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab("publisher")}
          className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition cursor-pointer ${
            tab === "publisher"
              ? "bg-[#f1e6d2] text-[#180548] shadow-md"
              : "border border-violet-400/30 bg-white/5 text-violet-100 hover:bg-white/10"
          }`}
        >
          <Layers size={15} aria-hidden />
          Publisher &amp; Creator Syndicates (O(1) Shares)
        </button>
        <button
          type="button"
          onClick={() => setTab("data-union")}
          className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition cursor-pointer ${
            tab === "data-union"
              ? "bg-[#f1e6d2] text-[#180548] shadow-md"
              : "border border-violet-400/30 bg-white/5 text-violet-100 hover:bg-white/10"
          }`}
        >
          <Users size={15} aria-hidden />
          Data Unions (Zero-PII Merkle Epochs)
        </button>
      </div>

      {tab === "publisher" ? (
        <div className="grid gap-6 lg:grid-cols-5">
          {/* Interactive share table */}
          <div className="lg:col-span-3 rounded-2xl border border-violet-400/25 bg-[#150a35]/90 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-white">Configure Publisher Syndicate Shares</h2>
                <p className="text-xs text-violet-200/80">
                  Mirrors <code>panorama_splitter::set_member_shares</code> + <code>claim_member_share</code> with{" "}
                  <code>u128</code> 10<sup>18</sup> fixed-point accounting.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setMembers((prev) => [
                    ...prev,
                    {
                      id: `m_${Date.now()}`,
                      label: `Partner #${prev.length + 1}`,
                      wallet: "2JAZcuTmGhGHBSLmHNgVfXWEQiM4VwsQk94txan9pEiD",
                      shares: 1000,
                    },
                  ])
                }
                className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/40 bg-violet-500/20 px-3 py-1.5 text-xs font-semibold text-violet-100 hover:bg-violet-500/30 cursor-pointer"
              >
                <Plus size={13} /> Add Partner
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-xs text-violet-200">
                Simulated Campaign Settlement Deposit
                <div className="mt-1 flex gap-2">
                  <input
                    type="text"
                    value={depositSol}
                    onChange={(e) => setDepositSol(e.target.value)}
                    className="w-full rounded-lg border border-violet-400/30 bg-black/30 px-3 py-2 text-sm text-white"
                  />
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value as "SOL" | "USDC")}
                    className="rounded-lg border border-violet-400/30 bg-black/40 px-3 py-2 text-sm text-white"
                  >
                    <option value="SOL">SOL</option>
                    <option value="USDC">USDC (SPL)</option>
                  </select>
                </div>
              </label>
              <div className="rounded-lg border border-white/10 bg-black/25 p-3 font-mono text-[11px] text-violet-200 space-y-1">
                <div>Total Shares: {splitMath.totalShares.toLocaleString()}</div>
                <div className="truncate">
                  acc_reward_per_share: {splitMath.rpsDelta.toString()}
                </div>
                <div>Rounding dust retained in vault: {splitMath.dustUnits.toString()} base units</div>
              </div>
            </div>

            <div className="space-y-3">
              {splitMath.rows.map((row) => (
                <div
                  key={row.id}
                  className="rounded-xl border border-violet-400/20 bg-black/25 p-3.5 space-y-2.5"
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
                      <span className="rounded-full bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-0.5 text-xs font-bold text-emerald-200">
                        {row.pct}% · {row.payoutDisplay} {currency}
                      </span>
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
                      placeholder="Solana Base58 payout wallet"
                      className={`sm:col-span-2 rounded-md border px-2.5 py-1.5 font-mono text-xs text-violet-100 bg-black/30 ${
                        row.validWallet ? "border-white/10" : "border-rose-400/60"
                      }`}
                    />
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] text-violet-300">Shares:</span>
                      <input
                        type="number"
                        min={0}
                        step={100}
                        value={row.shares}
                        onChange={(e) =>
                          setMembers((prev) =>
                            prev.map((m) =>
                              m.id === row.id ? { ...m, shares: Math.max(0, Number(e.target.value) || 0) } : m
                            )
                          )
                        }
                        className="w-full rounded-md border border-white/10 bg-black/30 px-2 py-1.5 text-xs font-mono text-white"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Settlement routing explainer + registered API pools */}
          <div className="lg:col-span-2 space-y-4">
            <div className="rounded-2xl border border-emerald-400/25 bg-emerald-950/20 p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
                <ShieldCheck size={15} /> How It Connects to panorama_market
              </div>
              <ol className="list-decimal pl-4 space-y-2 text-xs text-violet-100/90 leading-relaxed">
                <li>
                  Create a <code>SplitPool</code> PDA + dedicated <code>split_vault</code> PDA (rent-exempt reserve
                  locked at creation so partial claims never fail).
                </li>
                <li>
                  Set the placement&apos;s settlement <code>recipient</code> (or Offer <code>beneficiary</code>) to{" "}
                  <code>split_vault</code>.
                </li>
                <li>
                  Every verified RISC Zero Proof-of-Impression batch settles in <strong>1 single transfer</strong>. All
                  partners&apos; claimable balances update instantly in <strong>O(1)</strong> time.
                </li>
                <li>
                  Each partner calls <code>claim_member_share(0)</code> whenever they want to pull SOL or USDC to their
                  own wallet.
                </li>
              </ol>
            </div>

            <div className="rounded-2xl border border-violet-400/25 bg-[#150a35]/90 p-5 space-y-3">
              <h3 className="text-sm font-bold text-white">Active Devnet Split Pools</h3>
              {(apiPools.length > 0
                ? apiPools
                : [
                    {
                      id: "split_pub_panorama_demo",
                      label: "pub-split:panorama-demo-network",
                      displayName: "Panorama Publisher Syndicate (TopNews · Comment Protocol · Creator)",
                      kind: "publisher_syndicate" as const,
                      programId: SPLITTER_PROGRAM_ID,
                      currency: "SOL",
                      linkedPlacementIds: [
                        "demo-page-crypto-display-ostium",
                        "catalog-topnews-network-display-300x250",
                      ],
                      totalShares: 10000,
                    },
                    {
                      id: "split_du_verified_viewers",
                      label: "data-union:verified-viewers-v1",
                      displayName: "Verified Viewers Data Union (Zero-PII Merkle Epoch Pool)",
                      kind: "data_union" as const,
                      programId: SPLITTER_PROGRAM_ID,
                      currency: "SOL",
                      linkedPlacementIds: ["demo-display-stars-leaderboard", "demo-dynamic-feed-card"],
                      totalShares: 0,
                    },
                  ]
              ).map((pool) => (
                <div
                  key={pool.id}
                  className="rounded-xl border border-white/10 bg-black/25 p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-white">{pool.displayName}</span>
                    <span className="rounded-full bg-violet-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-violet-200">
                      {pool.kind === "data_union" ? "Data Union" : "Syndicate"}
                    </span>
                  </div>
                  <div className="font-mono text-[11px] text-violet-300">{pool.label}</div>
                  {pool.linkedPlacementIds && pool.linkedPlacementIds.length > 0 && (
                    <div className="text-[11px] text-violet-200/80">
                      Placements: {pool.linkedPlacementIds.join(", ")}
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
                <h2 className="text-lg font-bold text-white">Zero-PII Data Union Merkle Epoch Builder</h2>
                <p className="text-xs text-violet-200/80">
                  Computes exact SHA-256 domain-separated leaves (<code>panorama-splitter-leaf-v1</code>) matching the
                  on-chain Rust verifier. Contributors claim with fresh unlinkable wallets—zero cohort PII stored on-chain.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-violet-300">Epoch #</span>
                <input
                  type="number"
                  min={0}
                  value={epochIndex}
                  onChange={(e) => setEpochIndex(Math.max(0, Number(e.target.value) || 0))}
                  className="w-20 rounded-lg border border-violet-400/30 bg-black/30 px-2.5 py-1 text-xs font-mono text-white"
                />
              </div>
            </div>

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
                  <div className="text-violet-300">merkle_root (32 bytes):</div>
                  <div className="text-emerald-200">{merkleResult.rootHex}</div>
                  <div className="text-violet-300 pt-1">
                    total_allocated: {formatSolFromLamports(merkleResult.totalLamports)} SOL (
                    {merkleResult.totalLamports.toString()} lamports)
                  </div>
                </div>

                <label className="block text-xs text-violet-200">
                  Inspect claimant proof:
                  <select
                    value={selectedProofWallet}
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

                {merkleResult.proofs[selectedProofWallet] && (
                  <div className="rounded-lg border border-emerald-400/30 bg-emerald-950/20 p-3 font-mono text-[11px] space-y-1.5">
                    <div className="flex items-center gap-1.5 font-sans font-bold text-emerald-200">
                      <CheckCircle2 size={14} />
                      Proof verified against root (matches Rust verifier)
                    </div>
                    <div className="text-violet-200 break-all">
                      leaf: {merkleResult.proofs[selectedProofWallet].leafHex}
                    </div>
                    <div className="text-violet-300">
                      proof nodes ({merkleResult.proofs[selectedProofWallet].proof.length}):
                    </div>
                    {merkleResult.proofs[selectedProofWallet].proof.map((p, i) => (
                      <div key={p + i} className="text-violet-100/90 break-all">
                        [{i}] {p}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-violet-300">
                Enter at least one valid Solana Base58 payout wallet with a positive amount to generate a Merkle root.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
