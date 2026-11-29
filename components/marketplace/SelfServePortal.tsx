"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useDispatch, useSelector } from "react-redux";
import {
  Check,
  Code2,
  Copy,
  ExternalLink,
  Megaphone,
  MessageSquare,
  Plus,
  Rocket,
  ShieldCheck,
  Sparkles,
  Split,
  Wallet,
} from "lucide-react";
import { useAccountNonce, useAccountVerify, useSolanaWallet } from "@/hooks";
import { apiClient, getApiAuthSession, setApiAuthSession } from "@/lib/apiClient";
import { getApiBaseUrl } from "@/lib/security";
import { setIsAuth, setSigninMessage } from "@/store";
import { StoreStateType } from "@/types/store";
import { walletSignin } from "@/utils";

type TabId = "publisher" | "advertiser" | "onchain";

interface PublisherRecord {
  id: string;
  name: string;
  domain: string;
  category: string;
  payoutWallet: string;
  status: string;
}

interface PlacementRecord {
  id: string;
  name: string;
  publisherId: string | null;
  format: string;
  lifecycleStatus: string;
}

interface CampaignRecord {
  id: string;
  name: string;
  budget: number;
  spend: number;
  targetCpa: number;
  status: string;
  ownerWallet?: string;
  createdAt?: string;
}

const MAINNET_PUBLIC_CONTRACTS = [
  {
    name: "O(1) Revenue Splitter (panorama-splitter v2)",
    programId: "BraVN2Vj4poPhZubdhdfdh9WykVZKuwXz4pHFboAjkXZ",
    detail:
      "100% permissionless on-chain SOL/USDC split vaults, chained parent-to-child pools, time-bounded referrals, and SHA-256 Merkle Data Union claims.",
    href: "/marketplace/splits",
    cta: "Open Split Pool Wallet Portal →",
  },
  {
    name: "Ad Marketplace & Settlement (panorama-market)",
    programId: "ANaRsxFPsw6CSfsHw9iAb9qa85fCswDwy2gntK5qEpzA",
    detail:
      "Permissionlessly list offers, purchase inventory/data access grants (2.5% flat protocol fee), and audit PoI settlements on Solana Mainnet-Beta.",
    href: "/marketplace/offers",
    cta: "Manage On-Chain Offers →",
  },
  {
    name: "Monetized Comment Threads (comment-protocol)",
    programId: "3ft8KQ6hA98SdfH3j8RDVpfpFCHpzoZn4zsVRUzVaPdY",
    detail:
      "Config: FJ1YaWtKidE3Y7JTmMkyaYVnSrZUP13B6LKPBN7gdG4R · Open Public AppRegistry (panorama-public): DQQSVhyd1B12Via1UKnyYe2HDa1EkVehBTZDMLzJCvcg — any wallet can create profiles, comment, and vote permissionlessly.",
    href: "/integrations/comment-protocol",
    cta: "Open Comment Protocol Guide →",
  },
];

export default function SelfServePortal() {
  const dispatch = useDispatch();
  const { address, connected, cluster, signMessage } = useSolanaWallet();
  const { isAuth, nonce } = useSelector((state: StoreStateType) => state.auth);
  const { mutateAsync: fetchNonceAsync } = useAccountNonce(address);
  const { mutateAsync: verifyAccountAsync } = useAccountVerify(address, null, undefined);

  const [tab, setTab] = useState<TabId>("publisher");
  const [authBusy, setAuthBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Publisher self-serve state
  const [pubName, setPubName] = useState("");
  const [pubDomain, setPubDomain] = useState("");
  const [pubCategory, setPubCategory] = useState("web3");
  const [pubBusy, setPubBusy] = useState(false);
  const [publisher, setPublisher] = useState<PublisherRecord | null>(null);
  const [placements, setPlacements] = useState<PlacementRecord[]>([]);
  const [embedSnippet, setEmbedSnippet] = useState<string | null>(null);
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  // Extra placement creation state
  const [newSlotSlug, setNewSlotSlug] = useState("");
  const [newSlotName, setNewSlotName] = useState("");
  const [newSlotFormat, setNewSlotFormat] = useState("display");
  const [slotBusy, setSlotBusy] = useState(false);

  // Advertiser campaign state
  const [campName, setCampName] = useState("");
  const [campBudget, setCampBudget] = useState("250");
  const [campCpa, setCampCpa] = useState("2.5");
  const [campBusy, setCampBusy] = useState(false);
  const [myCampaigns, setMyCampaigns] = useState<CampaignRecord[]>([]);

  const apiBase = getApiBaseUrl();

  const loadSelfServeState = useCallback(async () => {
    if (!apiBase || !address) return;
    const { accessToken } = getApiAuthSession();
    if (!accessToken) return;
    try {
      const [mineRes, campRes] = await Promise.all([
        apiClient.get(`${apiBase}/v1/publishers/mine`),
        apiClient.get(`${apiBase}/campaigns?limit=100`),
      ]);
      const mine = mineRes.data?.data;
      if (mine?.bound) {
        setPublisher(mine.publisher || { id: mine.publisherId, name: mine.publisherId, domain: "", category: "web3", payoutWallet: address, status: "active" });
        setPlacements(Array.isArray(mine.placements) ? mine.placements : []);
        setEmbedSnippet(mine.embedSnippet || null);
      } else {
        setPublisher(null);
        setPlacements([]);
        setEmbedSnippet(null);
      }
      const allCamps: CampaignRecord[] = Array.isArray(campRes.data?.data) ? campRes.data.data : [];
      setMyCampaigns(allCamps.filter((c) => c.ownerWallet === address));
    } catch {
      // ignore initial load error until user signs in
    }
  }, [address, apiBase]);

  useEffect(() => {
    if (isAuth && address) {
      void loadSelfServeState();
    } else {
      setPublisher(null);
      setPlacements([]);
      setEmbedSnippet(null);
      setMyCampaigns([]);
    }
  }, [isAuth, address, loadSelfServeState]);

  const handleSelfServeSignIn = async () => {
    setErrorMsg(null);
    setStatusMsg(null);
    if (!connected || !address) {
      setErrorMsg("Connect your Solana wallet using the button in the top-right header first.");
      return;
    }
    if (!apiBase) {
      setErrorMsg("API endpoint is not configured in this environment.");
      return;
    }
    try {
      setAuthBusy(true);
      let activeNonce = nonce;
      if (!activeNonce) {
        const nonceResult: any = await fetchNonceAsync();
        activeNonce = nonceResult?.data?.data?.attributes?.nonce || "";
      }
      if (!activeNonce) {
        throw new Error("Could not fetch SIWS login nonce from market-api.");
      }
      const { message, signature } = await walletSignin(
        activeNonce,
        address,
        signMessage,
        cluster,
        "self_serve"
      );
      dispatch(setSigninMessage(message));
      await verifyAccountAsync({
        account_address: address,
        message,
        signature,
        requested_role: "self_serve",
      });
      setStatusMsg("Verified self-serve Solana session active (tenant-isolated JWT issued).");
      await loadSelfServeState();
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.error || err?.message || "Solana SIWS sign-in failed.");
    } finally {
      setAuthBusy(false);
    }
  };

  const handleRegisterPublisher = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    if (!isAuth || !address) {
      setErrorMsg("Sign in with your Solana wallet first.");
      return;
    }
    if (pubName.trim().length < 2) {
      setErrorMsg("Enter a site or app name (at least 2 characters).");
      return;
    }
    try {
      setPubBusy(true);
      const res = await apiClient.post(`${apiBase}/v1/publishers/self-register`, {
        name: pubName.trim(),
        domain: pubDomain.trim() || undefined,
        category: pubCategory,
        payoutWallet: address,
      });
      const payload = res.data?.data;
      if (payload?.access_token) {
        setApiAuthSession(payload.access_token, address);
        dispatch(setIsAuth(true));
      }
      setPublisher(payload?.publisher || null);
      setPlacements(Array.isArray(payload?.placements) ? payload.placements : payload?.placement ? [payload.placement] : []);
      setEmbedSnippet(payload?.embedSnippet || null);
      setStatusMsg(`Live publisher provisioned: ${payload?.publisherId}. Your embed slot is active now.`);
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.error || err?.message || "Publisher self-registration failed.");
    } finally {
      setPubBusy(false);
    }
  };

  const handleCreatePlacement = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    if (!isAuth) {
      setErrorMsg("Sign in with your Solana wallet first.");
      return;
    }
    try {
      setSlotBusy(true);
      const res = await apiClient.post(`${apiBase}/placements`, {
        id: newSlotSlug.trim() || undefined,
        name: newSlotName.trim() || "Custom Ad Slot",
        format: newSlotFormat,
        lifecycleStatus: "active",
      });
      const created: PlacementRecord | undefined = res.data?.data;
      if (created) {
        setPlacements((prev) => [...prev, created]);
        setNewSlotSlug("");
        setNewSlotName("");
        setStatusMsg(`Created live placement ${created.id}.`);
      }
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.error || err?.message || "Could not create placement.");
    } finally {
      setSlotBusy(false);
    }
  };

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    if (!isAuth) {
      setErrorMsg("Sign in with your Solana wallet first.");
      return;
    }
    const budgetNum = Number(campBudget);
    const cpaNum = Number(campCpa);
    if (!campName.trim()) {
      setErrorMsg("Enter a campaign name.");
      return;
    }
    if (!Number.isFinite(budgetNum) || budgetNum <= 0) {
      setErrorMsg("Budget must be a positive number.");
      return;
    }
    if (!Number.isFinite(cpaNum) || cpaNum <= 0) {
      setErrorMsg("Target CPA must be a positive number.");
      return;
    }
    try {
      setCampBusy(true);
      const res = await apiClient.post(`${apiBase}/campaigns`, {
        name: campName.trim(),
        budget: budgetNum,
        targetCpa: cpaNum,
        status: "active",
      });
      const created: CampaignRecord | undefined = res.data?.data;
      if (created) {
        setMyCampaigns((prev) => [created, ...prev]);
        setCampName("");
        setStatusMsg(`Campaign "${created.name}" is live on Mainnet-Beta market-api.`);
      }
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.error || err?.message || "Could not create campaign.");
    } finally {
      setCampBusy(false);
    }
  };

  const handleToggleCampaign = async (camp: CampaignRecord) => {
    setErrorMsg(null);
    const nextStatus = camp.status === "active" ? "paused" : "active";
    try {
      const res = await apiClient.patch(`${apiBase}/campaigns/${camp.id}`, { status: nextStatus });
      const updated: CampaignRecord | undefined = res.data?.data;
      if (updated) {
        setMyCampaigns((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      }
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.error || err?.message || "Could not update campaign.");
    }
  };

  const copyEmbed = async () => {
    if (!embedSnippet) return;
    try {
      await navigator.clipboard.writeText(embedSnippet);
      setCopiedSnippet(true);
      setTimeout(() => setCopiedSnippet(false), 2000);
    } catch {
      setCopiedSnippet(false);
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto px-4 py-8 sm:px-8 text-slate-100 space-y-6">
      {/* Header */}
      <div className="rounded-2xl border border-violet-400/25 bg-[#12092b]/90 p-6 sm:p-8 shadow-xl">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-300 mb-2">
          <Sparkles size={14} /> 100% Self-Service · Solana Mainnet-Beta Live
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#f4ecd8]">
          Self-Serve Onboarding Portal
        </h1>
        <p className="mt-2 text-sm text-violet-200/85 max-w-3xl leading-relaxed">
          No sales calls, no manual allowlists, and no waiting. Connect any Solana wallet (Phantom, Solflare, or
          Backpack) to register your publisher site, launch wallet-owned ad campaigns, deploy O(1) SOL/USDC revenue
          split pools, or post on-chain comments immediately.
        </p>

        {/* Auth Session Strip */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-violet-400/25 bg-black/30 px-4 py-3">
          <div className="flex items-center gap-3 text-xs sm:text-sm">
            <Wallet size={18} className="text-violet-300 shrink-0" />
            <div>
              <div className="font-semibold text-white">
                {connected && address
                  ? `Wallet: ${address.slice(0, 6)}…${address.slice(-6)}`
                  : "Step 1: Connect a Solana wallet in the top-right header"}
              </div>
              <div className="text-xs text-violet-300/80">
                {isAuth
                  ? "Authenticated via Sign-In With Solana (Role: self_serve · tenant-isolated)"
                  : "Sign one gasless Ed25519 message to unlock self-serve publisher & advertiser actions"}
              </div>
            </div>
          </div>
          <button
            type="button"
            disabled={!connected || authBusy}
            onClick={() => void handleSelfServeSignIn()}
            className="inline-flex items-center gap-2 rounded-lg bg-violet-400 px-4 py-2 text-xs font-bold text-[#14072c] hover:bg-violet-300 disabled:opacity-50 transition cursor-pointer"
          >
            <ShieldCheck size={15} />
            {authBusy ? "Signing in…" : isAuth ? "Refresh Self-Serve Session" : "Sign In (Self-Serve)"}
          </button>
        </div>

        {statusMsg ? (
          <div className="mt-3 rounded-lg border border-emerald-400/40 bg-emerald-950/40 px-4 py-2.5 text-xs text-emerald-200">
            {statusMsg}
          </div>
        ) : null}
        {errorMsg ? (
          <div className="mt-3 rounded-lg border border-rose-400/40 bg-rose-950/40 px-4 py-2.5 text-xs text-rose-200">
            {errorMsg}
          </div>
        ) : null}
      </div>

      {/* Mode Tabs */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Self-serve workflows">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "publisher"}
          onClick={() => setTab("publisher")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold cursor-pointer transition ${
            tab === "publisher"
              ? "bg-violet-400 text-[#14072c]"
              : "border border-violet-400/30 bg-[#12092b]/80 text-violet-200 hover:bg-violet-500/20"
          }`}
        >
          <Code2 size={15} /> Publisher / Creator Setup
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "advertiser"}
          onClick={() => setTab("advertiser")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold cursor-pointer transition ${
            tab === "advertiser"
              ? "bg-violet-400 text-[#14072c]"
              : "border border-violet-400/30 bg-[#12092b]/80 text-violet-200 hover:bg-violet-500/20"
          }`}
        >
          <Megaphone size={15} /> Advertiser Campaigns
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "onchain"}
          onClick={() => setTab("onchain")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold cursor-pointer transition ${
            tab === "onchain"
              ? "bg-violet-400 text-[#14072c]"
              : "border border-violet-400/30 bg-[#12092b]/80 text-violet-200 hover:bg-violet-500/20"
          }`}
        >
          <Split size={15} /> Permissionless Contracts
        </button>
      </div>

      {/* Tab 1: Publisher Self-Serve */}
      {tab === "publisher" ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <form
            onSubmit={(e) => void handleRegisterPublisher(e)}
            className="rounded-2xl border border-violet-400/25 bg-[#12092b]/85 p-6 space-y-4"
          >
            <div>
              <h2 className="text-lg font-bold text-[#f4ecd8]">
                {publisher ? "Update Publisher Profile" : "Register Your Site or App"}
              </h2>
              <p className="text-xs text-violet-200/80 mt-1">
                Calls <code>POST /v1/publishers/self-register</code> to bind your Solana wallet to your own isolated
                Publisher ID and activate your first display slot immediately.
              </p>
            </div>
            <label className="block text-xs">
              <span className="block text-violet-200 mb-1 font-medium">Site / Publication / App Name</span>
              <input
                type="text"
                value={pubName}
                onChange={(e) => setPubName(e.target.value)}
                placeholder="Solana Builders Daily"
                maxLength={120}
                className="w-full rounded-lg border border-violet-400/35 bg-black/35 px-3 py-2 text-white"
              />
            </label>
            <label className="block text-xs">
              <span className="block text-violet-200 mb-1 font-medium">Website Domain (optional)</span>
              <input
                type="text"
                value={pubDomain}
                onChange={(e) => setPubDomain(e.target.value)}
                placeholder="solanabuilders.xyz"
                maxLength={160}
                className="w-full rounded-lg border border-violet-400/35 bg-black/35 px-3 py-2 text-white"
              />
            </label>
            <label className="block text-xs">
              <span className="block text-violet-200 mb-1 font-medium">Category</span>
              <select
                value={pubCategory}
                onChange={(e) => setPubCategory(e.target.value)}
                className="w-full rounded-lg border border-violet-400/35 bg-[#120733] px-3 py-2 text-white"
              >
                <option value="web3">Web3 / Solana</option>
                <option value="news">News &amp; Media</option>
                <option value="creator">Creator / Video / UGC</option>
                <option value="developer">Developer Tools / Docs</option>
                <option value="community">Community / Comments</option>
              </select>
            </label>
            <button
              type="submit"
              disabled={!isAuth || pubBusy}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-400 px-4 py-2.5 text-xs font-bold text-[#0c1d15] hover:bg-emerald-300 disabled:opacity-50 cursor-pointer transition"
            >
              <Rocket size={14} />
              {pubBusy
                ? "Provisioning…"
                : publisher
                ? "Update Live Publisher Profile"
                : "Provision Live Publisher ID →"}
            </button>
          </form>

          <div className="rounded-2xl border border-violet-400/25 bg-[#12092b]/85 p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#f4ecd8]">Your Live Embed &amp; Ad Slots</h2>
            {publisher ? (
              <>
                <div className="rounded-xl border border-emerald-400/30 bg-emerald-950/25 p-3.5 text-xs space-y-1">
                  <div>
                    <span className="text-violet-300">Publisher ID: </span>
                    <code className="text-emerald-200 font-semibold">{publisher.id}</code>
                  </div>
                  <div>
                    <span className="text-violet-300">Payout Wallet: </span>
                    <code className="text-violet-100">{publisher.payoutWallet}</code>
                  </div>
                </div>
                {embedSnippet ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-violet-200">Ready-to-paste embed snippet</span>
                      <button
                        type="button"
                        onClick={() => void copyEmbed()}
                        className="inline-flex items-center gap-1 rounded-md border border-violet-400/35 px-2.5 py-1 text-[11px] font-semibold text-violet-200 hover:bg-violet-500/20 cursor-pointer"
                      >
                        {copiedSnippet ? <Check size={12} /> : <Copy size={12} />}
                        {copiedSnippet ? "Copied" : "Copy"}
                      </button>
                    </div>
                    <pre className="rounded-xl bg-black/50 border border-violet-400/20 p-3 text-[11px] text-violet-100 overflow-x-auto whitespace-pre-wrap">
                      {embedSnippet}
                    </pre>
                  </div>
                ) : null}

                <div className="space-y-2 pt-2 border-t border-violet-400/20">
                  <div className="text-xs font-semibold text-violet-200">
                    Active Placements ({placements.length})
                  </div>
                  <ul className="space-y-1.5 text-xs">
                    {placements.map((pl) => (
                      <li
                        key={pl.id}
                        className="flex items-center justify-between rounded-lg bg-black/30 px-3 py-2 border border-violet-400/15"
                      >
                        <div>
                          <div className="font-mono text-violet-100">{pl.id}</div>
                          <div className="text-[11px] text-violet-300/75">
                            {pl.name} · {pl.format}
                          </div>
                        </div>
                        <span className="rounded-full bg-emerald-400/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-200">
                          {pl.lifecycleStatus}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <form onSubmit={(e) => void handleCreatePlacement(e)} className="grid gap-2 pt-2 sm:grid-cols-3">
                    <input
                      type="text"
                      value={newSlotSlug}
                      onChange={(e) => setNewSlotSlug(e.target.value)}
                      placeholder="sidebar-300x250"
                      className="rounded-lg border border-violet-400/30 bg-black/35 px-2.5 py-1.5 text-xs text-white"
                    />
                    <input
                      type="text"
                      value={newSlotName}
                      onChange={(e) => setNewSlotName(e.target.value)}
                      placeholder="Sidebar Slot"
                      className="rounded-lg border border-violet-400/30 bg-black/35 px-2.5 py-1.5 text-xs text-white"
                    />
                    <button
                      type="submit"
                      disabled={slotBusy}
                      className="inline-flex items-center justify-center gap-1 rounded-lg bg-violet-400 px-3 py-1.5 text-xs font-bold text-[#14072c] hover:bg-violet-300 cursor-pointer"
                    >
                      <Plus size={13} /> {slotBusy ? "Adding…" : "Add Slot"}
                    </button>
                  </form>
                </div>
              </>
            ) : (
              <p className="text-xs text-violet-200/75 leading-relaxed">
                Sign in with your Solana wallet and register your site on the left. Panorama immediately mints a
                wallet-isolated Publisher ID, activates your first display slot on Neon Postgres, and generates your
                live embed snippet.
              </p>
            )}
          </div>
        </div>
      ) : null}

      {/* Tab 2: Advertiser Self-Serve Campaigns */}
      {tab === "advertiser" ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <form
            onSubmit={(e) => void handleCreateCampaign(e)}
            className="rounded-2xl border border-violet-400/25 bg-[#12092b]/85 p-6 space-y-4"
          >
            <div>
              <h2 className="text-lg font-bold text-[#f4ecd8]">Launch a Wallet-Owned Campaign</h2>
              <p className="text-xs text-violet-200/80 mt-1">
                Calls <code>POST /campaigns</code> pinned strictly to your connected Solana wallet. Only your wallet
                can edit, pause, or adjust your campaign budget.
              </p>
            </div>
            <label className="block text-xs">
              <span className="block text-violet-200 mb-1 font-medium">Campaign Name</span>
              <input
                type="text"
                value={campName}
                onChange={(e) => setCampName(e.target.value)}
                placeholder="Solana DeFi Launch — Q4"
                maxLength={160}
                className="w-full rounded-lg border border-violet-400/35 bg-black/35 px-3 py-2 text-white"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs">
                <span className="block text-violet-200 mb-1 font-medium">Budget (USD / USDC equiv.)</span>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  value={campBudget}
                  onChange={(e) => setCampBudget(e.target.value)}
                  className="w-full rounded-lg border border-violet-400/35 bg-black/35 px-3 py-2 text-white"
                />
              </label>
              <label className="block text-xs">
                <span className="block text-violet-200 mb-1 font-medium">Target CPA</span>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={campCpa}
                  onChange={(e) => setCampCpa(e.target.value)}
                  className="w-full rounded-lg border border-violet-400/35 bg-black/35 px-3 py-2 text-white"
                />
              </label>
            </div>
            <button
              type="submit"
              disabled={!isAuth || campBusy}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-400 px-4 py-2.5 text-xs font-bold text-[#0c1d15] hover:bg-emerald-300 disabled:opacity-50 cursor-pointer transition"
            >
              <Megaphone size={14} />
              {campBusy ? "Creating…" : "Create Live Campaign →"}
            </button>
          </form>

          <div className="rounded-2xl border border-violet-400/25 bg-[#12092b]/85 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#f4ecd8]">Your Wallet&apos;s Campaigns ({myCampaigns.length})</h2>
              <Link
                href="/marketplace/offers"
                className="text-xs text-violet-300 hover:text-white underline"
              >
                List On-Chain Offer →
              </Link>
            </div>
            {myCampaigns.length === 0 ? (
              <p className="text-xs text-violet-200/75 leading-relaxed">
                No wallet-owned campaigns yet. Sign in above and create your first self-serve campaign — you can also
                submit ad creatives directly on <Link href="/demo" className="underline text-violet-200">/demo</Link>.
              </p>
            ) : (
              <div className="space-y-2.5">
                {myCampaigns.map((c) => (
                  <div
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-violet-400/20 bg-black/30 px-4 py-3 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-white">{c.name}</div>
                      <div className="text-[11px] text-violet-300/80 font-mono">
                        Budget: {c.budget} · Spend: {c.spend} · Target CPA: {c.targetCpa}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                          c.status === "active"
                            ? "bg-emerald-400/20 text-emerald-200"
                            : "bg-amber-400/20 text-amber-200"
                        }`}
                      >
                        {c.status}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleToggleCampaign(c)}
                        className="rounded-md border border-violet-400/35 px-2.5 py-1 text-[11px] font-semibold text-violet-200 hover:bg-violet-500/20 cursor-pointer"
                      >
                        {c.status === "active" ? "Pause" : "Resume"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : null}

      {/* Tab 3: Permissionless Mainnet Contracts */}
      {tab === "onchain" ? (
        <div className="grid gap-4 md:grid-cols-3">
          {MAINNET_PUBLIC_CONTRACTS.map((item) => (
            <div
              key={item.programId}
              className="rounded-2xl border border-violet-400/25 bg-[#12092b]/85 p-5 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-emerald-300 text-xs font-semibold">
                  <MessageSquare size={14} /> Permissionless on Mainnet-Beta
                </div>
                <h3 className="text-base font-bold text-[#f4ecd8]">{item.name}</h3>
                <div className="rounded-lg bg-black/40 px-2.5 py-1.5 font-mono text-[11px] text-violet-200 break-all">
                  {item.programId}
                </div>
                <p className="text-xs text-violet-200/80 leading-relaxed">{item.detail}</p>
              </div>
              <Link
                href={item.href}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-violet-300 hover:text-white no-underline"
              >
                {item.cta} <ExternalLink size={12} />
              </Link>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
