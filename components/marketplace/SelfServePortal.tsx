"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useDispatch, useSelector } from "react-redux";
import {
  Check,
  Code2,
  Copy,
  ExternalLink,
  ImagePlus,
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
import { getPanoramaSplitterProgramId } from "@/lib/onchain/panoramaSplitter";
import { resolveSaasApiUrl } from "@/lib/saasRoles";
import { sanitizeExternalUrl, sanitizeMediaUrl } from "@/lib/security";
import { panoramaMarketProgramId, solanaCluster } from "@/web3/config";
import { shortenSolanaAddress } from "./splitFormat";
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
  allowNetworkBackfill?: boolean;
}

interface OpenPlacementOption {
  id: string;
  name: string;
  publisherName: string;
  domain: string;
  floorOverride: number;
}

interface LiveAdRecord {
  lineItem: {
    id: string;
    placementId: string;
    openNetwork?: boolean;
    bid: number;
    status: string;
  };
  creative: {
    id: string;
    title: string;
    assetUrl: string;
    clickUrl: string;
  } | null;
  campaign: {
    id: string;
    name: string;
    budget: number;
    spend: number;
    status: string;
  } | null;
}

const MAX_BANNER_BYTES = 512 * 1024;
const ALLOWED_BANNER_TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);

const IS_MAINNET = solanaCluster === "mainnet-beta";
const CLUSTER_LABEL = IS_MAINNET ? "Mainnet-Beta" : solanaCluster === "devnet" ? "Devnet" : solanaCluster;
const ACTIVE_SPLITTER_PROGRAM_ID = getPanoramaSplitterProgramId(solanaCluster).toBase58();
const ACTIVE_MARKET_PROGRAM_ID = panoramaMarketProgramId;
const ACTIVE_COMMENT_PROGRAM_ID =
  process.env.NEXT_PUBLIC_COMMENT_PROTOCOL_PROGRAM_ID ||
  (IS_MAINNET
    ? "3ft8KQ6hA98SdfH3j8RDVpfpFCHpzoZn4zsVRUzVaPdY"
    : "6T9t151KH4VKSVhPkmDmPp8vbqBe7Wyd8YEXnNkFZXGA");

const CLUSTER_PUBLIC_CONTRACTS = [
  {
    name: "Automatic Revenue Splitter (panorama-splitter v2)",
    programId: ACTIVE_SPLITTER_PROGRAM_ID,
    detail:
      "Open on-chain SOL/USDC split vaults, chained parent-to-child pools, time-limited referrals, and privacy-safe Data Union claims.",
    href: "/marketplace/splits",
    cta: "Open Split Pool Wallet Portal →",
    icon: "split" as const,
  },
  {
    name: "Ad Marketplace & Settlement (panorama-market)",
    programId: ACTIVE_MARKET_PROGRAM_ID,
    detail: `List placements or data offers, buy verified access grants (96.5% direct / 3.5% protocol fee), and audit Proof of Impression payouts on Solana ${CLUSTER_LABEL}.`,
    href: "/marketplace/offers",
    cta: "Manage On-Chain Offers →",
    icon: "market" as const,
  },
  {
    name: "Monetized Comment Threads (comment-protocol)",
    programId: ACTIVE_COMMENT_PROGRAM_ID,
    detail: IS_MAINNET
      ? "Config: FJ1YaWtKidE3Y7JTmMkyaYVnSrZUP13B6LKPBN7gdG4R · Open Public AppRegistry (panorama-public): DQQSVhyd1B12Via1UKnyYe2HDa1EkVehBTZDMLzJCvcg — any wallet can create profiles, comment, and vote without waiting for approval."
      : `Solana ${CLUSTER_LABEL} comment-protocol deployment — any wallet can create profiles, comment, and vote without waiting for approval.`,
    href: "/integrations/comment-protocol",
    cta: "Open Comment Protocol Guide →",
    icon: "comment" as const,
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
  const [slotBusy, setSlotBusy] = useState(false);

  // Advertiser live ad launcher state
  const [openPlacements, setOpenPlacements] = useState<OpenPlacementOption[]>([
    {
      id: "*",
      name: "All Open Self-Serve Publisher Slots (Network-Wide)",
      publisherName: "Panorama Open Network",
      domain: "",
      floorOverride: 0,
    },
  ]);
  const [adTitle, setAdTitle] = useState("");
  const [adClickUrl, setAdClickUrl] = useState("https://");
  const [adPlacementId, setAdPlacementId] = useState("*");
  const [adBudget, setAdBudget] = useState("250");
  const [adBid, setAdBid] = useState("2.5");
  const [bannerFileName, setBannerFileName] = useState<string | null>(null);
  const [bannerMime, setBannerMime] = useState<string>("");
  const [bannerBase64, setBannerBase64] = useState<string>("");
  const [bannerPreview, setBannerPreview] = useState<string | null>(null);
  const [adBusy, setAdBusy] = useState(false);
  const [myAds, setMyAds] = useState<LiveAdRecord[]>([]);

  const apiBase = resolveSaasApiUrl();

  const loadOpenPlacements = useCallback(async () => {
    if (!apiBase) return;
    try {
      const res = await apiClient.get(`${apiBase}/v1/self-serve/placements`);
      if (Array.isArray(res.data?.data) && res.data.data.length > 0) {
        setOpenPlacements(res.data.data);
      }
    } catch {
      // keep default "*" option
    }
  }, [apiBase]);

  const loadSelfServeState = useCallback(async () => {
    if (!apiBase || !address) return;
    const { accessToken } = getApiAuthSession();
    if (!accessToken) return;
    try {
      const [mineRes, adsRes] = await Promise.all([
        apiClient.get(`${apiBase}/v1/publishers/mine`),
        apiClient.get(`${apiBase}/v1/self-serve/ads/mine`),
      ]);
      const mine = mineRes.data?.data;
      if (mine?.bound) {
        setPublisher(
          mine.publisher || {
            id: mine.publisherId,
            name: mine.publisherId,
            domain: "",
            category: "web3",
            payoutWallet: address,
            status: "active",
          }
        );
        setPlacements(Array.isArray(mine.placements) ? mine.placements : []);
        setEmbedSnippet(mine.embedSnippet || null);
      } else {
        setPublisher(null);
        setPlacements([]);
        setEmbedSnippet(null);
      }
      setMyAds(Array.isArray(adsRes.data?.data) ? adsRes.data.data : []);
    } catch {
      // ignore until signed in
    }
  }, [address, apiBase]);

  useEffect(() => {
    void loadOpenPlacements();
  }, [loadOpenPlacements]);

  useEffect(() => {
    if (isAuth && address) {
      void loadSelfServeState();
    } else {
      setPublisher(null);
      setPlacements([]);
      setEmbedSnippet(null);
      setMyAds([]);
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
      setPlacements(
        Array.isArray(payload?.placements)
          ? payload.placements
          : payload?.placement
          ? [payload.placement]
          : []
      );
      setEmbedSnippet(payload?.embedSnippet || null);
      setStatusMsg(
        `Live publisher provisioned: ${payload?.publisherId}. Paste the snippet on your site — network backfill is already active.`
      );
      await loadOpenPlacements();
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
        format: "display",
        lifecycleStatus: "active",
        allowNetworkBackfill: true,
      });
      const created: PlacementRecord | undefined = res.data?.data;
      if (created) {
        setPlacements((prev) => [...prev, created]);
        setNewSlotSlug("");
        setNewSlotName("");
        setStatusMsg(`Created live placement ${created.id}.`);
        await loadOpenPlacements();
      }
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.error || err?.message || "Could not create placement.");
    } finally {
      setSlotBusy(false);
    }
  };

  const handleBannerSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_BANNER_TYPES.has(file.type)) {
      setErrorMsg("Banner must be PNG, JPEG, WebP, or GIF.");
      return;
    }
    if (file.size > MAX_BANNER_BYTES) {
      setErrorMsg("Banner image must be 512 KB or smaller.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      const commaIdx = dataUrl.indexOf(",");
      if (commaIdx === -1) return;
      setBannerFileName(file.name);
      setBannerMime(file.type);
      setBannerBase64(dataUrl.slice(commaIdx + 1));
      setBannerPreview(dataUrl);
    };
    reader.readAsDataURL(file);
  };

  const handleLaunchSelfServeAd = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    if (!isAuth) {
      setErrorMsg("Sign in with your Solana wallet first.");
      return;
    }
    if (adTitle.trim().length < 2) {
      setErrorMsg("Enter an ad title (at least 2 characters).");
      return;
    }
    const safeClickUrl = sanitizeExternalUrl(adClickUrl);
    if (!safeClickUrl) {
      setErrorMsg("Enter a valid https:// destination URL.");
      return;
    }
    const budgetNum = Number(adBudget);
    const bidNum = Number(adBid);
    if (!Number.isFinite(budgetNum) || budgetNum <= 0) {
      setErrorMsg("Budget must be a positive number.");
      return;
    }
    if (!Number.isFinite(bidNum) || bidNum <= 0) {
      setErrorMsg("Bid must be a positive number.");
      return;
    }
    try {
      setAdBusy(true);
      const res = await apiClient.post(`${apiBase}/v1/self-serve/ads`, {
        title: adTitle.trim(),
        clickUrl: safeClickUrl,
        placementId: adPlacementId,
        budget: budgetNum,
        bid: bidNum,
        ...(bannerBase64 ? { dataBase64: bannerBase64, mimeType: bannerMime } : {}),
      });
      const created: LiveAdRecord | undefined = res.data?.data;
      if (created?.lineItem) {
        setMyAds((prev) => [created, ...prev]);
        setAdTitle("");
        setBannerFileName(null);
        setBannerBase64("");
        setBannerMime("");
        setBannerPreview(null);
        setStatusMsg(
          `Ad "${created.creative?.title || "Live Ad"}" is now LIVE on ${
            created.lineItem.placementId === "*" ? "all open self-serve publisher slots" : created.lineItem.placementId
          }!`
        );
      }
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.error || err?.message || "Could not publish live ad.");
    } finally {
      setAdBusy(false);
    }
  };

  const handleToggleAd = async (item: LiveAdRecord) => {
    setErrorMsg(null);
    const nextStatus = item.lineItem.status === "active" ? "paused" : "active";
    try {
      const res = await apiClient.patch(
        `${apiBase}/v1/self-serve/ads/${encodeURIComponent(item.lineItem.id)}`,
        {
          status: nextStatus,
        }
      );
      const updated = res.data?.data;
      if (updated) {
        setMyAds((prev) =>
          prev.map((row) => (row.lineItem.id === updated.id ? { ...row, lineItem: updated } : row))
        );
      }
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.error || err?.message || "Could not update ad status.");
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
          <Sparkles size={14} /> 100% Permissionless Self-Service · Solana {CLUSTER_LABEL} Live
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#f4ecd8]">
          Self-Serve Onboarding Portal
        </h1>
        <p className="mt-2 text-sm text-violet-200/85 max-w-3xl leading-relaxed">
          Install verified ads on your site or launch a live display banner across the open network in under 2 minutes —
          no sales calls, no manual allowlists, and no waiting.
        </p>

        {/* Clear 3-Step Setup Instructions Strip */}
        <div className="mt-5 grid gap-3 md:grid-cols-2 text-xs">
          <div className="rounded-xl border border-violet-400/25 bg-black/25 p-4 space-y-1.5">
            <div className="font-bold text-emerald-300 uppercase tracking-wide text-[11px]">
              For Publishers — Install in 3 Steps
            </div>
            <ol className="list-decimal list-inside space-y-1 text-violet-100/90 leading-relaxed">
              <li>Connect your Solana wallet (top-right) and click <strong>Sign In (Self-Serve)</strong>.</li>
              <li>Register your site name below to mint your isolated <code>pub_...</code> ID &amp; live slot.</li>
              <li>Paste the generated <code>panorama-display-loader.js</code> snippet into your HTML — ads fill immediately via network backfill + live advertiser bids.</li>
            </ol>
          </div>
          <div className="rounded-xl border border-violet-400/25 bg-black/25 p-4 space-y-1.5">
            <div className="font-bold text-violet-300 uppercase tracking-wide text-[11px]">
              For Advertisers — Run Live Ads in 3 Steps
            </div>
            <ol className="list-decimal list-inside space-y-1 text-violet-100/90 leading-relaxed">
              <li>Connect your Solana wallet (top-right) and click <strong>Sign In (Self-Serve)</strong>.</li>
              <li>Open the <strong>Advertiser Live Ad Launcher</strong> tab, upload a banner (PNG/JPEG/WebP/GIF), set your <code>https://</code> link, budget, and bid.</li>
              <li>Target <strong>All Open Self-Serve Slots (*)</strong> or a specific publisher slot and click <strong>Publish Live Ad</strong> — your banner starts serving immediately.</li>
            </ol>
          </div>
        </div>

        {/* Auth Session Strip */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-violet-400/25 bg-black/30 px-4 py-3">
          <div className="flex items-center gap-3 text-xs sm:text-sm">
            <Wallet size={18} className="text-violet-300 shrink-0" />
            <div>
              <div className="font-semibold text-white">
                {connected && address
                  ? `Wallet: ${shortenSolanaAddress(address, 6, 6)}`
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
          <Code2 size={15} /> Publisher Install &amp; Embed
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
          <Megaphone size={15} /> Advertiser Live Ad Launcher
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
                Calls <code>POST /v1/publishers/self-register</code> to bind your Solana wallet to an isolated
                Publisher ID and activate your starter slot with immediate network backfill.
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
                      <span className="text-xs font-medium text-violet-200">
                        Paste this into your HTML (works immediately)
                      </span>
                      <button
                        type="button"
                        onClick={() => void copyEmbed()}
                        className="inline-flex items-center gap-1 rounded-md border border-violet-400/35 px-2.5 py-1 text-[11px] font-semibold text-violet-200 hover:bg-violet-500/20 cursor-pointer"
                      >
                        {copiedSnippet ? <Check size={12} /> : <Copy size={12} />}
                        {copiedSnippet ? "Copied" : "Copy Snippet"}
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
                            {pl.name} · {pl.format} · backfill {pl.allowNetworkBackfill !== false ? "on" : "off"}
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
                Sign in with your Solana wallet and register your site on the left. Panorama immediately mints your
                Publisher ID, enables network backfill so your banner renders right away, and outputs the live{" "}
                <code>panorama-display-loader.js</code> HTML snippet.
              </p>
            )}
          </div>
        </div>
      ) : null}

      {/* Tab 2: Advertiser Live Ad Launcher */}
      {tab === "advertiser" ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <form
            onSubmit={(e) => void handleLaunchSelfServeAd(e)}
            className="rounded-2xl border border-violet-400/25 bg-[#12092b]/85 p-6 space-y-4"
          >
            <div>
              <h2 className="text-lg font-bold text-[#f4ecd8]">Publish a Live Self-Serve Display Ad</h2>
              <p className="text-xs text-violet-200/80 mt-1">
                Calls <code>POST /v1/self-serve/ads</code> to verify your banner image (PNG/JPEG/WebP/GIF), create your
                wallet-owned campaign, and activate live delivery immediately.
              </p>
            </div>
            <label className="block text-xs">
              <span className="block text-violet-200 mb-1 font-medium">Ad Title</span>
              <input
                type="text"
                value={adTitle}
                onChange={(e) => setAdTitle(e.target.value)}
                placeholder="Swap Fast on Solana — 0% Fees"
                maxLength={120}
                className="w-full rounded-lg border border-violet-400/35 bg-black/35 px-3 py-2 text-white"
              />
            </label>
            <label className="block text-xs">
              <span className="block text-violet-200 mb-1 font-medium">Destination Click URL (HTTPS)</span>
              <input
                type="url"
                value={adClickUrl}
                onChange={(e) => setAdClickUrl(e.target.value)}
                placeholder="https://yourproject.com"
                className="w-full rounded-lg border border-violet-400/35 bg-black/35 px-3 py-2 text-white"
              />
            </label>
            <label className="block text-xs">
              <span className="block text-violet-200 mb-1 font-medium">Target Publisher Placement</span>
              <select
                value={adPlacementId}
                onChange={(e) => setAdPlacementId(e.target.value)}
                className="w-full rounded-lg border border-violet-400/35 bg-[#120733] px-3 py-2 text-white"
              >
                {openPlacements.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.id === "*"
                      ? p.name
                      : `${p.publisherName} — ${p.name} (${p.id})`}
                  </option>
                ))}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs">
                <span className="block text-violet-200 mb-1 font-medium">Campaign Budget (USDC)</span>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  value={adBudget}
                  onChange={(e) => setAdBudget(e.target.value)}
                  className="w-full rounded-lg border border-violet-400/35 bg-black/35 px-3 py-2 text-white"
                />
              </label>
              <label className="block text-xs">
                <span className="block text-violet-200 mb-1 font-medium">Bid (USDC · higher wins slot)</span>
                <input
                  type="number"
                  step="0.05"
                  min="0.05"
                  value={adBid}
                  onChange={(e) => setAdBid(e.target.value)}
                  className="w-full rounded-lg border border-violet-400/35 bg-black/35 px-3 py-2 text-white"
                />
              </label>
            </div>
            <div className="text-xs space-y-2">
              <span className="block text-violet-200 font-medium">
                Banner Image (300×250 recommended · PNG/JPEG/WebP/GIF ≤ 512 KB, optional)
              </span>
              <label className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-violet-400/45 bg-black/30 px-4 py-3 text-violet-200 hover:bg-violet-500/15 cursor-pointer transition">
                <ImagePlus size={16} />
                <span>{bannerFileName ? `Selected: ${bannerFileName}` : "Choose banner image (or leave blank for sample creative)"}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={handleBannerSelect}
                  className="hidden"
                />
              </label>
              {bannerPreview ? (
                <div className="rounded-lg border border-violet-400/25 bg-black/40 p-2 flex justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={bannerPreview}
                    alt="Banner preview"
                    className="max-h-36 rounded object-contain"
                  />
                </div>
              ) : null}
            </div>
            <button
              type="submit"
              disabled={!isAuth || adBusy}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-400 px-4 py-2.5 text-xs font-bold text-[#0c1d15] hover:bg-emerald-300 disabled:opacity-50 cursor-pointer transition"
            >
              <Megaphone size={14} />
              {adBusy ? "Publishing Live Ad…" : "Publish Live Ad Now →"}
            </button>
          </form>

          <div className="rounded-2xl border border-violet-400/25 bg-[#12092b]/85 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#f4ecd8]">Your Live Self-Serve Ads ({myAds.length})</h2>
              <Link href="/marketplace/offers" className="text-xs text-violet-300 hover:text-white underline">
                On-Chain Offers →
              </Link>
            </div>
            {myAds.length === 0 ? (
              <p className="text-xs text-violet-200/75 leading-relaxed">
                No live self-serve ads yet. Sign in above and publish your first banner on the left — it starts serving
                immediately across open self-serve publisher placements via <code>GET /v1/display/ads</code>.
              </p>
            ) : (
              <div className="space-y-3">
                {myAds.map((row) => (
                  <div
                    key={row.lineItem.id}
                    className="rounded-xl border border-violet-400/20 bg-black/30 p-3.5 text-xs space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-semibold text-white">
                          {row.creative?.title || row.campaign?.name || row.lineItem.id}
                        </div>
                        <div className="text-[11px] text-violet-300/80 font-mono mt-0.5">
                          Target: {row.lineItem.placementId === "*" ? "Open Network (*)" : row.lineItem.placementId} · Bid:{" "}
                          {row.lineItem.bid}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                            row.lineItem.status === "active"
                              ? "bg-emerald-400/20 text-emerald-200"
                              : "bg-amber-400/20 text-amber-200"
                          }`}
                        >
                          {row.lineItem.status}
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleToggleAd(row)}
                          className="rounded-md border border-violet-400/35 px-2.5 py-1 text-[11px] font-semibold text-violet-200 hover:bg-violet-500/20 cursor-pointer"
                        >
                          {row.lineItem.status === "active" ? "Pause" : "Resume"}
                        </button>
                      </div>
                    </div>
                    {row.creative?.assetUrl ? (() => {
                      const safeAsset = sanitizeMediaUrl(row.creative.assetUrl);
                      if (!safeAsset) return null;
                      return (
                        <div className="flex items-center gap-3 pt-1">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={safeAsset}
                            alt={row.creative.title}
                            referrerPolicy="no-referrer"
                            className="h-12 w-16 rounded border border-violet-400/20 object-cover bg-black/40"
                          />
                          <div className="truncate text-[11px] text-violet-200/75">
                            Link: <span className="font-mono">{row.creative.clickUrl}</span>
                          </div>
                        </div>
                      );
                    })() : null}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : null}

      {/* Tab 3: Permissionless Cluster Contracts */}
      {tab === "onchain" ? (
        <div className="grid gap-4 md:grid-cols-3">
          {CLUSTER_PUBLIC_CONTRACTS.map((item) => (
            <div
              key={item.programId}
              className="rounded-2xl border border-violet-400/25 bg-[#12092b]/85 p-5 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-emerald-300 text-xs font-semibold">
                  {item.icon === "split" ? (
                    <Split size={14} />
                  ) : item.icon === "market" ? (
                    <ShieldCheck size={14} />
                  ) : (
                    <MessageSquare size={14} />
                  )}{" "}
                  Open on {CLUSTER_LABEL}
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
