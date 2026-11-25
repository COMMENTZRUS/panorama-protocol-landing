"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import OfferItem from "@/components/OfferItem";
import { PANORAMAAvatarIcon } from "../../../../components/PANORAMAAvatar";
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
    id: "demo-offer-1",
    deploymentId: "demo-ugc-ad-network",
    beneficiary: "Pan1UGC...9F00",
    title: "UGC Short-Form Feed Ad Graph",
    description:
      "Creator clip engagement, skip-after-seconds, and sponsor-tap patterns for UGC ad network pacing and slot quality scoring.",
    requiredFlags: "",
    readRoles: "buyer,analyst",
    term: "0",
    price: "0.12",
    purchaseOnChain: false,
    sourceLabel: "UGC ads (demo)",
    sourceUrl: "/ad-network",
  },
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
    term: "0",
    price: "0.08",
    purchaseOnChain: false,
    sourceLabel: "Streamy OS (demo)",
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
    price: "0.11",
    purchaseOnChain: false,
    sourceLabel: "UGC ads (demo)",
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
    term: "0",
    price: "0.09",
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
    term: "0",
    price: "0.10",
    purchaseOnChain: false,
    sourceLabel: "Streamy OS (demo)",
    sourceUrl: "/ad-network",
  },
  {
    id: "demo-offer-7",
    deploymentId: "demo-ugc-ad-network",
    beneficiary: "Pan7Auc...7C66",
    title: "UGC Marketplace Auction Quality Layer",
    description:
      "Cohort-level bid density, fraud flags, and creator-tier scores for the decentralized UGC ad network — feeds the auction engine mock.",
    requiredFlags: "",
    readRoles: "buyer,analyst",
    term: "172800",
    price: "0.13",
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

  const [auctionWinners, setAuctionWinners] = useState<any[]>([]);
  const [auctionError, setAuctionError] = useState<string>("");
  const [lastTxUrl, setLastTxUrl] = useState<string | null>(null);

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
  }, []);

  useEffect(() => {
    if (apiPublicOffersData) {
      dispatch(setApiPublicOffers(apiPublicOffersData));
    }
  }, [apiPublicOffersData]);

  useEffect(() => {
    if (apiPublicOffers) {
      void getAllOffers(connection, apiPublicOffers);
    }
  }, [apiPublicOffers, connection]);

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
  }, [publicOffers]);

  const offersToRender = mergeHomeOffersWithCatalog(
    publicOffers,
    DUMMY_MARKET_OFFERS
  );
  const partnerCatalogCount = EXTERNAL_DATA_UNION_OFFERS.length;
  const partnerOffers = offersToRender.slice(0, partnerCatalogCount);
  const streamyUgcAndChainOffers = offersToRender.slice(partnerCatalogCount);

  return (
    <div className="w-full min-w-0 max-w-full xl:w-[1200px]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl text-slate-400 font-semibold">Market Offers</h1>
        <span className="text-xs font-mono text-violet-300 bg-violet-950/60 border border-violet-500/30 rounded px-2.5 py-1">
          Solana {solanaCluster} · Program {panoramaMarketProgramId.slice(0, 6)}…
          {panoramaMarketProgramId.slice(-4)}
        </span>
      </div>
      {lastTxUrl ? (
        <div className="mt-3 rounded border border-emerald-400/40 bg-emerald-950/40 px-3 py-2 text-xs text-emerald-200">
          Purchase confirmed on Solana —{" "}
          <a
            href={lastTxUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="underline font-semibold"
          >
            View transaction on Solana Explorer
          </a>
        </div>
      ) : null}
      <p className="text-sm text-slate-400 mt-2 max-w-3xl">
        The first cards are live-style catalog rows for{" "}
        <a
          className="text-violet-300 underline"
          href="https://commentprotocol.com"
          target="_blank"
          rel="noopener noreferrer"
        >
          Comment Protocol
        </a>{" "}
        and{" "}
        <a
          className="text-violet-300 underline"
          href="https://topnews.network"
          target="_blank"
          rel="noopener noreferrer"
        >
          TopNews Network
        </a>{" "}
        (links open the real sites). Below that we always show Streamy OS /
        stick-stream mocks and UGC ad-network demo inventory from the same grid
        used when Solana is quiet — plus any live Panorama Market program offers
        in between.
      </p>
      <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="rounded border border-violet-400/30 bg-violet-900/20 px-3 py-2">
          <p className="text-xs text-slate-300">Sample active campaigns</p>
          <p className="text-lg font-semibold">42</p>
        </div>
        <div className="rounded border border-violet-400/30 bg-violet-900/20 px-3 py-2">
          <p className="text-xs text-slate-300">Sample daily verified events</p>
          <p className="text-lg font-semibold">1.8M</p>
        </div>
        <div className="rounded border border-violet-400/30 bg-violet-900/20 px-3 py-2">
          <p className="text-xs text-slate-300">Sample avg proof latency</p>
          <p className="text-lg font-semibold">420 ms</p>
        </div>
      </div>
      <div className="mt-4 min-w-0 max-w-full p-4 rounded border border-violet-400/30 bg-violet-900/20">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-medium">RTB Winner Preview</h2>
          <button
            className="bg-violet-600 hover:bg-violet-500 px-3 py-1 rounded text-sm"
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
            Refresh Auction
          </button>
        </div>
        {auctionError ? (
          <div className="text-red-300 text-sm mt-2">
            Auction error: {auctionError}
          </div>
        ) : null}
        {auctionWinners.length === 0 ? (
          <div className="text-slate-300 text-sm mt-2">No winners yet.</div>
        ) : (
          <div className="mt-3 space-y-2">
            {auctionWinners.map((winner, idx) => (
              <div
                key={`${winner.offerId}-${idx}`}
                className="text-sm bg-black/20 rounded px-3 py-2 flex flex-wrap gap-x-4 gap-y-1 justify-between"
              >
                <span className="min-w-0 break-words">
                  Offer: {winner.offerId}
                </span>
                <span>Score: {winner.score}</span>
                <span>Bid: {winner.bid}</span>
                <span>Quality: {winner.quality}</span>
              </div>
            ))}
          </div>
        )}
      </div>
      {offersToRender ? (
        <>
          <h2 className="mt-10 text-lg font-medium text-slate-300">
            Comment Protocol &amp; TopNews catalog
          </h2>
          <p className="text-xs text-slate-500 mt-1 max-w-3xl">
            Reference placements and public-surface unions — same rows linked
            from /demo and integrations.
          </p>
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-8 mt-4">
            {partnerOffers.map((offer) => {
              const ring = placement === offer.id;
              return (
                <div
                  key={offer.id}
                  className={
                    ring
                      ? "rounded-xl p-1 shadow-[0_0_28px_rgba(251,191,36,0.22)] ring-2 ring-amber-400/90"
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

          {streamyUgcAndChainOffers.length > 0 ? (
            <>
              <h2 className="mt-14 text-lg font-medium text-slate-300">
                Streamy OS · stick streams &amp; UGC ad demos
              </h2>
              <p className="text-xs text-slate-500 mt-1 max-w-3xl">
                Dummy data-union style rows (Streamy OS telemetry mocks + UGC ad
                graph cohorts) stay pinned here under the partner catalog. When
                the Solana market program returns offers, those listings appear
                in this section too (deduped by id).
              </p>
              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-8 mt-4">
                {streamyUgcAndChainOffers.map((offer) => {
                  const ring = placement === offer.id;
                  return (
                    <div
                      key={offer.id}
                      className={
                        ring
                          ? "rounded-xl p-1 shadow-[0_0_28px_rgba(251,191,36,0.22)] ring-2 ring-amber-400/90"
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
