"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Sparkles, RefreshCw, Activity, GitFork, ExternalLink } from "lucide-react";
import OfferItem from "@/components/OfferItem";
import { PANORAMAAvatarIcon } from "../../../../components/PANORAMAAvatar";
import {
  LiveA2aRfpRow,
  LiveBountyRow,
  LiveDataUnionRow,
  LiveMarketplaceBoards,
} from "@/components/marketplace/LiveMarketplaceBoards";
import { resolveSaasApiUrl } from "@/lib/saasRoles";
import { StoreStateType } from "@/types/store";
import {
  buildSolanaExplorerTxUrl,
  marketAddress,
  panoramaMarketProgramId,
  solanaCluster,
} from "@/web3/config";
import {
  useGetPublicOffers,
  useGetContractOffers,
  useAuctionBidRequest,
  useSolanaWallet,
} from "@/hooks";
import { useSelector, useDispatch } from "react-redux";
import { setApiPublicOffers } from "@/store";
import { OfferType } from "@/types/offers";
import { buildPurchaseOfferTransaction } from "@/lib/onchain/panoramaMarket";
import { useAlertsService } from "@/components/services/useAlertsService";
import {
  EXTERNAL_DATA_UNION_OFFERS,
  mergeHomeOffersWithCatalog,
} from "@/data/externalDataUnionOffers";

const DUMMY_MARKET_OFFERS: OfferType[] = [
  {
    id: "demo-offer-2",
    deploymentId: "demo-ugc-ad-network",
    beneficiary: "Pan2Com...2D11",
    title: "dCommerce Buy-from-Ad Cohort",
    description:
      "Wallet-checkout completion signals tied to in-feed shoppable UGC — no redirect funnel, proof-friendly attribution tags.",
    requiredFlags: "",
    readRoles: "buyer,analyst",
    term: "86400",
    price: "0.04",
    priceLabel: "$6 USDC / 24h",
    priceUnit: "Demo cohort pass (0.04 SOL)",
    purchaseOnChain: false,
    sourceLabel: "UGC ads (demo)",
    sourceUrl: "/ad-network",
  },
  {
    id: "demo-offer-7",
    deploymentId: "demo-ugc-ad-network",
    beneficiary: "Pan7Auc...7C66",
    title: "UGC Marketplace Auction Quality Layer",
    description:
      "Aggregate bid density, fraud checks, and creator quality scores for the open creator ad network (illustrative demo listing).",
    requiredFlags: "",
    readRoles: "buyer,analyst",
    term: "172800",
    price: "0.07",
    priceLabel: "$10 USDC / 48h",
    priceUnit: "Demo cohort pass (0.07 SOL)",
    purchaseOnChain: false,
    sourceLabel: "UGC ads (demo)",
    sourceUrl: "/ad-network",
  },
  {
    id: "demo-offer-4",
    deploymentId: "demo-ugc-ad-network",
    beneficiary: "Pan4Liv...4F33",
    title: "UGC Livestream Sponsor Intent Pack",
    description:
      "Raid drops, pinned sponsor taps, and chat reaction bursts — built for live UGC ad auctions and brand-safety filters.",
    requiredFlags: "",
    readRoles: "buyer,analyst",
    term: "604800",
    price: "0.14",
    priceLabel: "$20 USDC / week",
    priceUnit: "Demo cohort pass (0.14 SOL)",
    purchaseOnChain: false,
    sourceLabel: "UGC ads (demo)",
    sourceUrl: "/ad-network",
  },
  {
    id: "demo-offer-3",
    deploymentId: "demo-streamy-os",
    beneficiary: "Pan3Str...3E22",
    title: "Streaming Stick Shoppable Moment Feed",
    description:
      "Fire TV / Roku-class stick: pause-overlay clicks, trailer-to-cart hops, and co-view windows for UGC + commerce hybrid campaigns.",
    requiredFlags: "",
    readRoles: "buyer,analyst",
    term: "2592000",
    price: "0.32",
    priceLabel: "$45 USDC / 30d",
    priceUnit: "Demo cohort pass (0.32 SOL)",
    purchaseOnChain: false,
    sourceLabel: "Streamy OS (demo)",
    sourceUrl: "/ad-network",
  },
  {
    id: "demo-offer-5",
    deploymentId: "demo-ugc-ad-network",
    beneficiary: "Pan5Aff...5A44",
    title: "Creator Affiliate dCommerce Ledger",
    description:
      "On-chain style referral edges: creator → product deep links, split-ready payout hints, and verified impression joins for UGC commerce.",
    requiredFlags: "",
    readRoles: "buyer,analyst",
    term: "2592000",
    price: "0.35",
    priceLabel: "$50 USDC / 30d",
    priceUnit: "Demo cohort pass (0.35 SOL)",
    purchaseOnChain: false,
    sourceLabel: "UGC ads (demo)",
    sourceUrl: "/ad-network",
  },
  {
    id: "demo-offer-6",
    deploymentId: "demo-streamy-os",
    beneficiary: "Pan6Ctv...6B55",
    title: "Streaming Stick UGC Ad Signals (CTV)",
    description:
      "Consent-safe stick OS session trails: app opens, binge chains, and UGC ad pod completion — tuned for zkRTB-style bid filtering.",
    requiredFlags: "",
    readRoles: "buyer,analyst",
    term: "2592000",
    price: "0.42",
    priceLabel: "$60 USDC / 30d",
    priceUnit: "Demo cohort pass (0.42 SOL)",
    purchaseOnChain: false,
    sourceLabel: "Streamy OS (demo)",
    sourceUrl: "/ad-network",
  },
  {
    id: "demo-offer-1",
    deploymentId: "demo-ugc-ad-network",
    beneficiary: "Pan1UGC...9F00",
    title: "UGC Short-Form Feed Ad Graph",
    description:
      "Creator clip engagement, skip-after-seconds, and sponsor-tap patterns for UGC ad network pacing and slot quality scoring.",
    requiredFlags: "",
    readRoles: "buyer,analyst",
    term: "2592000",
    price: "0.50",
    priceLabel: "$75 USDC / 30d",
    priceUnit: "Demo cohort pass (0.50 SOL)",
    purchaseOnChain: false,
    sourceLabel: "UGC ads (demo)",
    sourceUrl: "/ad-network",
  },
];

export default function HomeContent() {
  const searchParams = useSearchParams();
  const placement = searchParams.get("placement");

  const dispatch = useDispatch();
  const { publicKey, connection, cluster, sendTransaction } = useSolanaWallet();
  const { getAllOffers } = useGetContractOffers();
  const { setSuccessAlert } = useAlertsService();

  const { deploymentId, publicOffers } = useSelector(
    (state: StoreStateType) => state.contract
  );
  const { apiPublicOffers } = useSelector(
    (state: StoreStateType) => state.api_data
  );

  const apiUrl = useMemo(() => resolveSaasApiUrl(), []);
  const [auctionWinners, setAuctionWinners] = useState<any[]>([]);
  const [auctionError, setAuctionError] = useState<string>("");
  const [lastTxUrl, setLastTxUrl] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<
    "all" | "bounties" | "ftdp" | "agentic" | "comment" | "topnews" | "streamy" | "ugc"
  >("all");

  // Live Exchange Boards & Real Protocol Telemetry from market-api
  const [liveLoading, setLiveLoading] = useState<boolean>(true);
  const [liveBounties, setLiveBounties] = useState<LiveBountyRow[]>([]);
  const [liveDataUnions, setLiveDataUnions] = useState<LiveDataUnionRow[]>([]);
  const [liveA2aRfps, setLiveA2aRfps] = useState<LiveA2aRfpRow[]>([]);
  const [liveRfvCount, setLiveRfvCount] = useState<number>(0);
  const [liveSplitCount, setLiveSplitCount] = useState<number>(0);
  const [liveTotals, setLiveTotals] = useState<{
    campaignsActive: number;
    placementsActive: number;
    impressions: number;
    proofsVerified: number;
  }>({ campaignsActive: 0, placementsActive: 0, impressions: 0, proofsVerified: 0 });

  const loadLiveExchange = useCallback(async () => {
    setLiveLoading(true);
    try {
      const [sumRes, bntRes, duRes, rfpRes, rfvRes, splitRes] = await Promise.allSettled([
        fetch(`${apiUrl}/v1/status/summary`).then((r) => (r.ok ? r.json() : null)),
        fetch(`${apiUrl}/v1/bounties`).then((r) => (r.ok ? r.json() : null)),
        fetch(`${apiUrl}/v1/x402/data-unions`).then((r) => (r.ok ? r.json() : null)),
        fetch(`${apiUrl}/v1/a2a/rfps`).then((r) => (r.ok ? r.json() : null)),
        fetch(`${apiUrl}/v1/rfv/requests`).then((r) => (r.ok ? r.json() : null)),
        fetch(`${apiUrl}/v1/splits`).then((r) => (r.ok ? r.json() : null)),
      ]);

      if (sumRes.status === "fulfilled" && sumRes.value?.data?.totals) {
        const t = sumRes.value.data.totals;
        setLiveTotals({
          campaignsActive: Number(t.campaignsActive ?? 0),
          placementsActive: Number(t.placementsActive ?? 0),
          impressions: Number(t.eventsTotal ?? t.impressions ?? t.events ?? 0),
          proofsVerified: Number(t.proofsVerified ?? 0),
        });
      }
      if (bntRes.status === "fulfilled" && Array.isArray(bntRes.value?.data)) {
        setLiveBounties(bntRes.value.data);
      }
      if (duRes.status === "fulfilled" && Array.isArray(duRes.value?.data)) {
        setLiveDataUnions(duRes.value.data);
      }
      if (rfpRes.status === "fulfilled" && Array.isArray(rfpRes.value?.data)) {
        setLiveA2aRfps(rfpRes.value.data);
      }
      if (rfvRes.status === "fulfilled" && Array.isArray(rfvRes.value?.data)) {
        setLiveRfvCount(rfvRes.value.data.filter((r: any) => r?.status === "open").length);
      }
      if (splitRes.status === "fulfilled" && Array.isArray(splitRes.value?.data)) {
        setLiveSplitCount(splitRes.value.data.length);
      }
    } finally {
      setLiveLoading(false);
    }
  }, [apiUrl]);

  useEffect(() => {
    void loadLiveExchange();
  }, [loadLiveExchange]);

  const { data: apiPublicOffersData, refetch: getApiPublicOffers } =
    useGetPublicOffers();
  const { mutateAsync: runAuctionBidRequest } = useAuctionBidRequest();

  const purchaseOffer = async (offer: OfferType, durationSeconds: bigint) => {
    if (!publicKey) {
      throw new Error("Connect a Solana wallet before purchasing an offer.");
    }
    const { transaction } = await buildPurchaseOfferTransaction({
      connection,
      grantee: publicKey,
      offerId: offer.id,
      beneficiary: offer.beneficiary,
      durationSeconds,
      cluster,
    });
    const signature = await sendTransaction(transaction);
    const explorerUrl = buildSolanaExplorerTxUrl(signature, cluster);
    setLastTxUrl(explorerUrl);
    setSuccessAlert(
      "Offer Purchased on Solana",
      `Confirmed tx ${signature.slice(0, 12)}… on ${cluster}.`
    );
  };

  useEffect(() => {
    getApiPublicOffers();
  }, [getApiPublicOffers]);

  useEffect(() => {
    if (apiPublicOffersData) {
      dispatch(setApiPublicOffers(apiPublicOffersData));
    }
  }, [apiPublicOffersData, dispatch]);

  useEffect(() => {
    if (apiPublicOffers) {
      void getAllOffers(connection, apiPublicOffers);
    }
  }, [apiPublicOffers, connection, getAllOffers]);

  useEffect(() => {
    if (!placement) return;
    const frame = window.requestAnimationFrame(() => {
      document
        .getElementById(`offer-${placement}`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [placement]);

  useEffect(() => {
    const runAuction = async () => {
      try {
        setAuctionError("");
        const result: any = await runAuctionBidRequest({
          marketAddress,
          placementId: "home-top",
          maxWinners: 3,
          minQuality: 0,
          context: { page: "home" },
        });
        setAuctionWinners(Array.isArray(result?.winners) ? result.winners : []);
      } catch (err: any) {
        setAuctionError(err?.message || String(err));
      }
    };
    void runAuction();
  }, [publicOffers, runAuctionBidRequest]);

  const offersToRender = mergeHomeOffersWithCatalog(
    publicOffers,
    DUMMY_MARKET_OFFERS
  );
  const matchesFilter = (offer: OfferType) => {
    if (activeCategory === "all") return true;
    if (activeCategory === "bounties" || activeCategory === "ftdp" || activeCategory === "agentic") return false;
    const hay = `${offer.id} ${offer.title} ${offer.sourceLabel || ""}`.toLowerCase();
    if (activeCategory === "comment") return hay.includes("comment");
    if (activeCategory === "topnews") return hay.includes("topnews");
    if (activeCategory === "streamy") return hay.includes("streamy") || hay.includes("streaming") || hay.includes("ctv");
    if (activeCategory === "ugc") return hay.includes("ugc") || hay.includes("commerce") || hay.includes("affiliate");
    return true;
  };
  const totalBountyUsdc = liveBounties.reduce((sum, b) => sum + Number(b.totalBountyUsdc || 0), 0);
  const partnerCatalogCount = EXTERNAL_DATA_UNION_OFFERS.length;
  const partnerOffers = offersToRender.slice(0, partnerCatalogCount).filter(matchesFilter);
  const streamyUgcAndChainOffers = offersToRender.slice(partnerCatalogCount).filter(matchesFilter);
  const maxWinnerScore = Math.max(
    1,
    ...auctionWinners.map((w) => Number(w?.score) || 0)
  );

  return (
    <div className="w-full min-w-0 max-w-full space-y-6">
      {/* V2 Obsidian-Indigo Glass Solana Marketplace Hero */}
      <div
        className="v2-card space-y-5"
        style={{
          padding: "clamp(20px, 3vw, 28px)",
          borderColor: "rgba(167, 139, 250, 0.32)",
          background:
            "radial-gradient(ellipse 75% 85% at 15% 0%, rgba(124, 92, 255, 0.24), rgba(13, 7, 38, 0.94) 68%)",
        }}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="v2-pill v2-pill--emerald">
              <span className="v2-live-dot" />
              ⚡ Proof-of-Impression · Solana {solanaCluster}
            </div>
            <h1 className="v2-display" style={{ fontSize: "clamp(1.75rem, 3.2vw, 2.5rem)" }}>
              Panorama Ad &amp; <span className="v2-gradient-text">Data Union Marketplace</span> 🛒
            </h1>
            <p className="text-sm text-violet-200/85 max-w-3xl leading-relaxed">
              Launch or claim fixed-price{" "}
              <Link href="/saas/advertiser?tab=bounties" className="text-emerald-300 font-semibold underline hover:text-emerald-200">
                Click Bounties
              </Link>
              , query zero-PII{" "}
              <Link href="/ftdp" className="text-violet-300 font-semibold underline hover:text-violet-200">
                FTDP x402 Data Unions
              </Link>{" "}
              (96.5% to sites), trade in the{" "}
              <Link href="/agentic-ad-commerce" className="text-cyan-300 font-semibold underline hover:text-cyan-200">
                A2A Agent Deal Room
              </Link>
              , and explore live partner inventory from{" "}
              <a
                className="text-emerald-300 font-semibold underline hover:text-emerald-200"
                href="https://commentprotocol.com"
                target="_blank"
                rel="noopener noreferrer"
              >
                Comment Protocol
              </a>{" "}
              &amp;{" "}
              <a
                className="text-amber-300 font-semibold underline hover:text-amber-200"
                href="https://topnews.network"
                target="_blank"
                rel="noopener noreferrer"
              >
                TopNews Network
              </a>{" "}
              — backed by RISC Zero 3.1 proofs and automatic Solana revenue splits.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/saas/advertiser?tab=bounties"
              className="v2-btn-emerald"
              style={{ padding: "8px 14px", fontSize: 12.5, borderRadius: 999 }}
            >
              🎯 Start Your First Click Bounty
            </Link>
            <Link
              href="/marketplace/splits"
              className="v2-btn-primary"
              style={{ padding: "8px 14px", fontSize: 12.5, borderRadius: 999 }}
            >
              <GitFork size={13} /> 🔀 7+ Payout Split Templates
            </Link>
            <Link
              href="/agentic-ad-commerce"
              className="v2-btn-secondary"
              style={{ padding: "8px 14px", fontSize: 12.5, borderRadius: 999 }}
            >
              🤖 Agentic &amp; MCP <ExternalLink size={12} />
            </Link>
          </div>
        </div>

        {lastTxUrl ? (
          <div className="rounded-xl border border-emerald-400/45 bg-emerald-950/45 px-4 py-2.5 text-xs text-emerald-200 flex items-center justify-between">
            <span>✅ Purchase confirmed on Solana {solanaCluster}</span>
            <a
              href={lastTxUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-bold inline-flex items-center gap-1"
            >
              View on Solana Explorer <ExternalLink size={12} />
            </a>
          </div>
        ) : null}

        {/* 4 LIVE Protocol KPI Cards */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 12,
          }}
        >
          {/* KPI 1: Live Campaigns & Spaces */}
          <div className="rounded-xl border border-emerald-400/30 bg-emerald-950/25 p-3.5 flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold text-emerald-200/80">📈 Live Campaigns &amp; Spaces</p>
              <p className="text-2xl font-extrabold text-white tabular-nums">
                {liveLoading ? "…" : `${liveTotals.campaignsActive} · ${liveTotals.placementsActive}`}
              </p>
              <span className="text-[10px] font-mono text-emerald-300">
                {liveTotals.proofsVerified > 0 ? `${liveTotals.proofsVerified.toLocaleString()} zk proofs verified` : "Live pipeline active"}
              </span>
            </div>
            <svg viewBox="0 0 80 40" className="w-20 h-10 shrink-0" aria-hidden="true">
              <defs>
                <linearGradient id="kpi-em" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#34d399" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#34d399" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d="M2,34 L16,28 L30,30 L44,18 L58,14 L76,6 L76,38 L2,38 Z" fill="url(#kpi-em)" />
              <path d="M2,34 L16,28 L30,30 L44,18 L58,14 L76,6" fill="none" stroke="#34d399" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          </div>

          {/* KPI 2: Live Click Bounties */}
          <div className="rounded-xl border border-amber-400/30 bg-amber-950/25 p-3.5 flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold text-amber-200/80">🎯 Open Click Bounties</p>
              <p className="text-2xl font-extrabold text-white tabular-nums">
                {liveLoading ? "…" : `${liveBounties.length} Live`}
              </p>
              <span className="text-[10px] font-mono text-amber-300">
                ${totalBountyUsdc.toLocaleString()} USDC pool · 96.5% net
              </span>
            </div>
            <svg viewBox="0 0 76 40" className="w-20 h-10 shrink-0" aria-hidden="true">
              {[16, 22, 19, 28, 33, 38].map((h, i) => (
                <rect key={i} x={i * 12 + 2} y={40 - h} width="8" height={h} rx="3" fill={i === 5 ? "#fbbf24" : "rgba(251,191,36,0.48)"} />
              ))}
            </svg>
          </div>

          {/* KPI 3: Live FTDP x402 Data Unions */}
          <div className="rounded-xl border border-violet-400/35 bg-violet-950/30 p-3.5 flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold text-violet-200/80">🔐 FTDP x402 Data Unions</p>
              <p className="text-2xl font-extrabold text-white tabular-nums">
                {liveLoading ? "…" : `${liveDataUnions.length} Feeds`}
              </p>
              <span className="text-[10px] font-mono text-violet-300">96.5% to sites · Zero PII</span>
            </div>
            <svg viewBox="0 0 80 40" className="w-20 h-10 shrink-0" aria-hidden="true">
              <path d="M2,24 L16,24 L24,10 L32,32 L40,18 L50,24 L62,14 L78,22" fill="none" stroke="#a78bfa" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>

          {/* KPI 4: Split Vaults + Remote MCP */}
          <div className="rounded-xl border border-sky-400/30 bg-sky-950/25 p-3.5 flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold text-sky-200/80">🤖 Split Vaults &amp; MCP</p>
              <p className="text-2xl font-extrabold text-white tabular-nums">
                {liveLoading ? "…" : `${liveSplitCount || 7} · 16`}
              </p>
              <span className="text-[10px] font-mono text-sky-300">Auto Splits · 16 MCP Tools · 3 Resources</span>
            </div>
            <svg viewBox="0 0 44 44" className="w-11 h-11 -rotate-90 shrink-0" aria-hidden="true">
              <circle cx="22" cy="22" r="16" fill="none" stroke="#34d399" strokeWidth="6" strokeDasharray="48 101" strokeDashoffset="0" />
              <circle cx="22" cy="22" r="16" fill="none" stroke="#38bdf8" strokeWidth="6" strokeDasharray="28 101" strokeDashoffset="-50" />
              <circle cx="22" cy="22" r="16" fill="none" stroke="#a78bfa" strokeWidth="6" strokeDasharray="21 101" strokeDashoffset="-80" />
            </svg>
          </div>
        </div>
      </div>

      {/* Visual Ranked RTB Winner Preview */}
      <div className="min-w-0 max-w-full p-5 rounded-2xl border border-violet-400/30 bg-gradient-to-br from-[#160b38]/95 to-[#0e1538]/95 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Activity size={16} className="text-cyan-300" />
            <h2 className="text-base sm:text-lg font-bold text-white">Live RTB Auction Scoreboard</h2>
            <span className="rounded-full bg-cyan-500/15 border border-cyan-400/30 px-2 py-0.5 font-mono text-[10px] text-cyan-200">
              placement: home-top
            </span>
          </div>
          <button
            type="button"
            className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-violet-600 to-cyan-600 hover:from-violet-500 hover:to-cyan-500 px-3.5 py-1.5 text-xs font-bold text-white shadow transition cursor-pointer"
            onClick={async () => {
              try {
                setAuctionError("");
                const result: any = await runAuctionBidRequest({
                  marketAddress,
                  placementId: "home-top",
                  maxWinners: 3,
                  minQuality: 0,
                  context: { page: "home", manualRefresh: true },
                });
                setAuctionWinners(
                  Array.isArray(result?.winners) ? result.winners : []
                );
              } catch (err: any) {
                setAuctionError(err?.message || String(err));
              }
            }}
          >
            <RefreshCw size={12} /> Refresh Auction
          </button>
        </div>
        {auctionError ? (
          /401|missing bearer token|unauthorized/i.test(auctionError) ? (
            <div className="text-violet-200/80 text-xs mt-2">
              Sign in with email or a Solana wallet to query live authenticated RTB auction bids.
            </div>
          ) : (
            <div className="text-rose-300 text-xs mt-2">
              Auction error: {auctionError}
            </div>
          )
        ) : null}
        {auctionWinners.length === 0 ? (
          <div className="text-slate-300 text-xs mt-3">
            No live bids returned yet — click Refresh Auction or explore catalog placements below.
          </div>
        ) : (
          <div className="mt-4 space-y-2.5">
            {auctionWinners.map((winner, idx) => {
              const scoreNum = Number(winner.score) || 0;
              const pct = Math.max(12, Math.min(100, Math.round((scoreNum / maxWinnerScore) * 100)));
              const rankColors = [
                { bar: "from-amber-400 to-emerald-400", badge: "bg-amber-400/20 text-amber-200 border-amber-400/40" },
                { bar: "from-cyan-400 to-sky-500", badge: "bg-cyan-400/20 text-cyan-200 border-cyan-400/40" },
                { bar: "from-pink-400 to-violet-500", badge: "bg-violet-400/20 text-violet-200 border-violet-400/40" },
              ][idx % 3];
              return (
                <div
                  key={`${winner.offerId}-${idx}`}
                  className="rounded-xl border border-white/10 bg-black/30 p-3 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold ${rankColors.badge}`}>
                        #{idx + 1}
                      </span>
                      <span className="font-mono font-semibold text-white truncate">
                        {winner.offerId}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                      <span className="rounded bg-white/10 px-2 py-0.5 text-emerald-200">
                        Score: {winner.score}
                      </span>
                      <span className="rounded bg-white/10 px-2 py-0.5 text-amber-200">
                        Bid: ${Number(winner.bid || 0).toFixed(2)} CPM
                      </span>
                      <span className="rounded bg-white/10 px-2 py-0.5 text-cyan-200">
                        Quality: {winner.quality}
                      </span>
                    </div>
                  </div>
                  <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${rankColors.bar} transition-all duration-500`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Interactive Color-Coded Category Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: "all", label: "✨ All Offerings", activeCls: "bg-white text-[#140836]" },
            { id: "bounties", label: `🎯 Click Bounties (${liveBounties.length})`, activeCls: "bg-emerald-400 text-[#051d1a]" },
            { id: "ftdp", label: `🔐 FTDP Data Unions (${liveDataUnions.length})`, activeCls: "bg-violet-400 text-[#14072c]" },
            { id: "agentic", label: "🤖 Agentic & A2A", activeCls: "bg-cyan-400 text-[#041426]" },
            { id: "comment", label: "💬 Comment Protocol", activeCls: "bg-emerald-300 text-[#051d1a]" },
            { id: "topnews", label: "📰 TopNews Network", activeCls: "bg-amber-400 text-[#1d0d04]" },
            { id: "streamy", label: "📺 Streamy OS / CTV", activeCls: "bg-sky-400 text-[#041426]" },
            { id: "ugc", label: "🎬 UGC & dCommerce", activeCls: "bg-pink-400 text-[#1f0618]" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveCategory(tab.id)}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition cursor-pointer ${
              activeCategory === tab.id
                ? `${tab.activeCls} shadow-md`
                : "border border-violet-400/30 bg-white/5 text-violet-100 hover:bg-white/15"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Live Click Bounties, FTDP x402 Data Unions & Agentic A2A Deal Room */}
      <LiveMarketplaceBoards
        bounties={liveBounties}
        dataUnions={liveDataUnions}
        a2aRfps={liveA2aRfps}
        openRfvCount={liveRfvCount}
        loading={liveLoading}
        onRefresh={() => void loadLiveExchange()}
        activeSection={activeCategory}
      />

      {offersToRender ? (
        <>
          {partnerOffers.length > 0 && (
            <>
              <div className="pt-2">
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  📰 Comment Protocol &amp; TopNews Partner Catalog
                </h2>
                <p className="text-xs text-violet-200/70 mt-1 max-w-3xl">
                  Live partner surfaces with embedded viewability, split ratios, and thread-union telemetry.
                </p>
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
                  gap: 22,
                }}
              >
                {partnerOffers.map((offer) => {
                  const ring = placement === offer.id;
                  return (
                    <div
                      key={offer.id}
                      className={
                        ring
                          ? "rounded-2xl p-1 shadow-[0_0_28px_rgba(251,191,36,0.28)] ring-2 ring-amber-400/90"
                          : undefined
                      }
                    >
                      <OfferItem
                        offer={offer}
                        deploymentId={deploymentId}
                        purchase={purchaseOffer}
                        remove={() => {}}
                        setRemoveOfferId={() => {}}
                      />
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {streamyUgcAndChainOffers.length > 0 ? (
            <>
              <div className="pt-6">
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-violet-400" />
                  🎬 Streamy OS · CTV Quartiles, UGC &amp; dCommerce Demos
                </h2>
                <p className="text-xs text-violet-200/70 mt-1 max-w-3xl">
                  Interactive demo cohorts showing playback quartiles, creator velocity curves, dCommerce funnels,
                  and live Solana Market program offers.
                </p>
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
                  gap: 22,
                }}
              >
                {streamyUgcAndChainOffers.map((offer) => {
                  const ring = placement === offer.id;
                  return (
                    <div
                      key={offer.id}
                      className={
                        ring
                          ? "rounded-2xl p-1 shadow-[0_0_28px_rgba(251,191,36,0.28)] ring-2 ring-amber-400/90"
                          : undefined
                      }
                    >
                      <OfferItem
                        offer={offer}
                        deploymentId={deploymentId}
                        purchase={purchaseOffer}
                        remove={() => {}}
                        setRemoveOfferId={() => {}}
                      />
                    </div>
                  );
                })}
              </div>
            </>
          ) : null}
        </>
      ) : (
        <div className="w-full flex justify-center mt-10">
          <PANORAMAAvatarIcon alt="loading" isAnimating={true} size="lg" />
        </div>
      )}
    </div>
  );
}
