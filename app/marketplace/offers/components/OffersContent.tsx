"use client";

import { useEffect } from "react";
import OfferItem from "@/components/OfferItem";
import { useSelector, useDispatch } from "react-redux";
import { StoreStateType } from "@/types/store";
import { PANORAMAAvatarIcon } from "@/components/PANORAMAAvatar";
import AddOfferDialog from "./AddOfferDialog";
import {
  useSolanaWallet,
  useGetPublicOffers,
  useGetContractOffers,
} from "@/hooks";
import { apiDeleteOffer } from "@/network/offers.network";
import {
  setApiPublicOffers,
  setAccountOffers,
  setPublicOffers,
} from "@/store";
import { OfferType } from "@/types/offers";
import { buildRemoveOfferTransaction } from "@/lib/onchain/panoramaMarket";
import { useAlertsService } from "@/components/services/useAlertsService";

const DUMMY_ACCOUNT_OFFERS: OfferType[] = [
  {
    id: "demo-owned-offer-4",
    deploymentId: "demo-deployment",
    beneficiary: "YourSolanaWallet...Demo",
    title: "Streaming Stick Household UGC Graph",
    description:
      "Stick-app session graph for UGC ads + shoppable overlays — demo data for CTV-style retargeting without raw IDs.",
    requiredFlags: "",
    term: "86400",
    price: "0.04",
    priceLabel: "$6 USDC / 24h",
    priceUnit: "Demo cohort pass (0.04 SOL)",
    purchaseOnChain: false,
  },
  {
    id: "demo-owned-offer-2",
    deploymentId: "demo-deployment",
    beneficiary: "YourSolanaWallet...Demo",
    title: "dCommerce Drop — Wallet Checkout Cohort",
    description:
      "Demo owned grant: buyers who completed in-ad wallet purchases from your creator storefront campaigns.",
    requiredFlags: "",
    term: "259200",
    price: "0.09",
    priceLabel: "$12 USDC / 3d",
    priceUnit: "Demo cohort pass (0.09 SOL)",
    purchaseOnChain: false,
  },
  {
    id: "demo-owned-offer-1",
    deploymentId: "demo-deployment",
    beneficiary: "YourSolanaWallet...Demo",
    title: "My UGC Channel — Ad Slot Inventory",
    description:
      "Demo listing: short-form UGC placements (pre-roll, mid-roll) with signed impression hooks for the Panorama ad network.",
    requiredFlags: "",
    term: "604800",
    price: "0.18",
    priceLabel: "$25 USDC / week",
    priceUnit: "Demo slot pass (0.18 SOL)",
    purchaseOnChain: false,
  },
  {
    id: "demo-owned-offer-3",
    deploymentId: "demo-deployment",
    beneficiary: "YourSolanaWallet...Demo",
    title: "UGC Proof-of-Impression Ready Feed",
    description:
      "Cohort tags aligned to PoI pipeline: correlation IDs, verified pod completes, and split-ready payout metadata.",
    requiredFlags: "",
    term: "2592000",
    price: "0.45",
    priceLabel: "$65 USDC / 30d",
    priceUnit: "Demo cohort pass (0.45 SOL)",
    purchaseOnChain: false,
  },
];

export default function OffersContent() {
  const dispatch = useDispatch();
  const { address, publicKey, connection, cluster, sendTransaction } =
    useSolanaWallet();
  const { getAccountOffers } = useGetContractOffers();
  const { setSuccessAlert } = useAlertsService();

  const { deploymentId, accountOffers, publicOffers } = useSelector(
    (state: StoreStateType) => state.contract
  );
  const { apiPublicOffers } = useSelector(
    (state: StoreStateType) => state.api_data
  );

  const { data: apiPublicOffersData, refetch: getApiPublicOffers } =
    useGetPublicOffers();

  const handleRemoveOffer = async (offerId: string) => {
    if (offerId.startsWith("demo-")) {
      return;
    }
    if (!publicKey) {
      throw new Error("Connect a Solana wallet before removing an offer.");
    }
    const transaction = await buildRemoveOfferTransaction({
      connection,
      authority: publicKey,
      offerId,
      cluster,
    });
    const signature = await sendTransaction(transaction);

    // Call API directly with the live offerId parameter (avoids stale React state closure).
    await apiDeleteOffer(offerId).catch(() => {});
    if (accountOffers) {
      dispatch(
        setAccountOffers(accountOffers.filter((item) => item.id !== offerId))
      );
    }
    if (publicOffers) {
      dispatch(
        setPublicOffers(publicOffers.filter((item) => item.id !== offerId))
      );
    }
    setSuccessAlert(
      "Offer Removed on Solana",
      `Confirmed tx ${signature.slice(0, 12)}… on ${cluster}.`
    );
  };

  useEffect(() => {
    if (deploymentId) {
      getApiPublicOffers();
    }
  }, [deploymentId, getApiPublicOffers]);

  useEffect(() => {
    if (apiPublicOffersData) {
      dispatch(setApiPublicOffers(apiPublicOffersData));
    }
  }, [apiPublicOffersData, dispatch]);

  useEffect(() => {
    if (apiPublicOffers && address) {
      void getAccountOffers(connection, apiPublicOffers, deploymentId, address);
    }
  }, [apiPublicOffers, deploymentId, address, connection, getAccountOffers]);

  const offersToRender =
    Array.isArray(accountOffers) && accountOffers.length > 0
      ? accountOffers
      : DUMMY_ACCOUNT_OFFERS;

  return (
    <div className="w-full min-w-0 max-w-full xl:w-[1200px]">
      <div className="w-full flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl text-slate-400 font-semibold">
          Your Market Offers
        </h1>
        {publicKey && deploymentId ? (
          <AddOfferDialog deploymentId={deploymentId} />
        ) : null}
      </div>
      <p className="text-sm text-slate-300 mt-2">
        Showing demo inventory when your connected Solana wallet has no live
        offers yet.
      </p>
      <h2 className="sr-only">Market offer listings</h2>
      {offersToRender ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-8 mt-10">
          {offersToRender.map((offer) => {
            return (
              <OfferItem
                key={offer.id}
                offer={offer}
                deploymentId={deploymentId}
                purchase={() => {}}
                remove={offer.id.startsWith("demo-") ? () => {} : handleRemoveOffer}
                setRemoveOfferId={() => {}}
              />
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
