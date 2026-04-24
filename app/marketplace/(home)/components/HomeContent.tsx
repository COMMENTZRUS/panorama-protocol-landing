"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import OfferItem from "@/components/OfferItem";
import { PANORAMAAvatarIcon } from "../../../../components/PANORAMAAvatar";
import { StoreStateType } from "@/types/store";
import MarketJson from "@/abi/Market.json";
import { useContractWrite } from "wagmi";
import { marketAddress, chainId, defaultRPC } from "@/web3/config";
import { useGetPublicOffers, useGetContractOffers, useAuctionBidRequest } from "@/hooks";
import { useSelector, useDispatch } from "react-redux";
import { setApiPublicOffers } from "@/store";
import { Contract, ethers } from "ethers";
import { OfferType } from "@/types/offers";
import { mergeHomeOffersWithCatalog } from "@/data/externalDataUnionOffers";

const DUMMY_MARKET_OFFERS: OfferType[] = [
  {
    id: "demo-offer-1",
    deploymentId: "demo-deployment",
    beneficiary: "0xA1b2...9F00",
    title: "UGC Short-Form Feed Ad Graph",
    description:
      "Creator clip engagement, skip-after-seconds, and sponsor-tap patterns for UGC ad network pacing and slot quality scoring.",
    requiredFlags: "",
    term: "0",
    price: "12",
  },
  {
    id: "demo-offer-2",
    deploymentId: "demo-deployment",
    beneficiary: "0xB7c3...2D11",
    title: "dCommerce Buy-from-Ad Cohort",
    description:
      "Wallet-checkout completion signals tied to in-feed shoppable UGC — no redirect funnel, proof-friendly attribution tags.",
    requiredFlags: "",
    term: "86400",
    price: "4",
  },
  {
    id: "demo-offer-3",
    deploymentId: "demo-deployment",
    beneficiary: "0xC8d4...3E22",
    title: "Streaming Stick Shoppable Moment Feed",
    description:
      "Fire TV / Roku-class stick: pause-overlay clicks, trailer-to-cart hops, and co-view windows for UGC + commerce hybrid campaigns.",
    requiredFlags: "",
    term: "0",
    price: "8",
  },
  {
    id: "demo-offer-4",
    deploymentId: "demo-deployment",
    beneficiary: "0xD9e5...4F33",
    title: "UGC Livestream Sponsor Intent Pack",
    description:
      "Raid drops, pinned sponsor taps, and chat reaction bursts — built for live UGC ad auctions and brand-safety filters.",
    requiredFlags: "",
    term: "604800",
    price: "11",
  },
  {
    id: "demo-offer-5",
    deploymentId: "demo-deployment",
    beneficiary: "0xE0f6...5A44",
    title: "Creator Affiliate dCommerce Ledger",
    description:
      "On-chain style referral edges: creator → product deep links, split-ready payout hints, and verified impression joins for UGC commerce.",
    requiredFlags: "",
    term: "0",
    price: "9",
  },
  {
    id: "demo-offer-6",
    deploymentId: "demo-deployment",
    beneficiary: "0xF1a7...6B55",
    title: "Streaming Stick UGC Ad Signals (CTV)",
    description:
      "Consent-safe stick OS session trails: app opens, binge chains, and UGC ad pod completion — tuned for zkRTB-style bid filtering.",
    requiredFlags: "",
    term: "0",
    price: "10",
  },
  {
    id: "demo-offer-7",
    deploymentId: "demo-deployment",
    beneficiary: "0xA3b8...7C66",
    title: "UGC Marketplace Auction Quality Layer",
    description:
      "Cohort-level bid density, fraud flags, and creator-tier scores for the decentralized UGC ad network — feeds the auction engine mock.",
    requiredFlags: "",
    term: "172800",
    price: "13",
  },
];

export default function HomeContent() {
  const searchParams = useSearchParams();
  const placement = searchParams.get("placement");

  const dispatch = useDispatch();
  const { getAllOffers } = useGetContractOffers();

  const { deploymentId, publicOffers } = useSelector(
    (state: StoreStateType) => state.contract
  );
  const { apiPublicOffers } = useSelector(
    (state: StoreStateType) => state.api_data
  );

  const [marketContract, setMarketContract] = useState<Contract | null>(null);
  const [auctionWinners, setAuctionWinners] = useState<any[]>([]);
  const [auctionError, setAuctionError] = useState<string>("");

  const { write: purchase } = useContractWrite({
    address: marketAddress,
    abi: MarketJson.abi,
    functionName: "purchase",
    chainId: chainId,
  });

  const { data: apiPublicOffersData, refetch: getApiPublicOffers } =
    useGetPublicOffers();
  const { mutateAsync: runAuctionBidRequest } = useAuctionBidRequest();

  const getMarketContract = async () => {
    const provider = await new ethers.JsonRpcProvider(defaultRPC);
    const marketplaceContract = new Contract(
      marketAddress,
      MarketJson.abi,
      provider
    );
    setMarketContract(marketplaceContract);
  };

  useEffect(() => {
    getMarketContract();
    getApiPublicOffers();
  }, []);

  useEffect(() => {
    if (apiPublicOffersData) {
      dispatch(setApiPublicOffers(apiPublicOffersData));
    }
  }, [apiPublicOffersData]);

  useEffect(() => {
    if (apiPublicOffers && marketContract) {
      getAllOffers(marketContract, apiPublicOffers);
    }
  }, [apiPublicOffers, marketContract]);

  useEffect(() => {
    if (!placement) return;
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(`offer-${placement}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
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
    runAuction();
  }, [publicOffers]);

  const offersToRender = mergeHomeOffersWithCatalog(publicOffers, DUMMY_MARKET_OFFERS);

  return (
    <div className="w-full min-w-0 max-w-full xl:w-[1200px]">
      <h1 className="text-2xl text-slate-400 font-semibold">Market Offers</h1>
      <p className="text-sm text-slate-400 mt-2 max-w-3xl">
        Includes live catalog entries from{" "}
        <a className="text-violet-300 underline" href="https://commentprotocol.com" target="_blank" rel="noreferrer">
          Comment Protocol
        </a>{" "}
        and{" "}
        <a className="text-violet-300 underline" href="https://topnews.network" target="_blank" rel="noreferrer">
          TopNews Network
        </a>{" "}
        (links open the real sites). Panorama demo offers fill the grid when the chain has no listings yet.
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
                setAuctionWinners(Array.isArray(result?.winners) ? result.winners : []);
              } catch (err: any) {
                setAuctionError(err?.message || String(err));
              }
            }}
          >
            Refresh Auction
          </button>
        </div>
        {auctionError ? (
          <div className="text-red-300 text-sm mt-2">Auction error: {auctionError}</div>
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
                <span className="min-w-0 break-words">Offer: {winner.offerId}</span>
                <span>Score: {winner.score}</span>
                <span>Bid: {winner.bid}</span>
                <span>Quality: {winner.quality}</span>
              </div>
            ))}
          </div>
        )}
      </div>
      {offersToRender ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-8 mt-10">
          {offersToRender.map((offer) => {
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
                  purchase={purchase}
                  remove={() => {}}
                  setRemoveOfferId={() => {}}
                />
              </div>
            );
          })}
        </div>
      ) : (
        <div className="w-full flex justify-center mt-10">
          <PANORAMAAvatarIcon alt="loading" isAnimating={true} size="lg" />
        </div>
      )}
    </div>
  );
}
