"use client";

import { useEffect, useState, useMemo } from "react";
import OfferItem from "@/components/OfferItem";
import { useSelector, useDispatch } from "react-redux";
import { StoreStateType } from "@/types/store";
import { PANORAMAAvatarIcon } from "@/components/PANORAMAAvatar";
import MarketJson from "@/abi/Market.json";
import { useContractWrite, useAccount } from "wagmi";
import AddOfferDialog from "./AddOfferDialog";
import { marketAddress, chainId } from "@/web3/config";
import { Contract, Signer } from "ethers";
import {
  useEthersSigner,
  useGetPublicOffers,
  useDeleteOffer,
  useGetContractOffers,
} from "@/hooks";
import { setApiPublicOffers, setAccountOffers, setPublicOffers } from "@/store";
import { OfferType } from "@/types/offers";

const DUMMY_ACCOUNT_OFFERS: OfferType[] = [
  {
    id: "demo-owned-offer-1",
    deploymentId: "demo-deployment",
    beneficiary: "0xYourWallet...Demo",
    title: "My UGC Channel — Ad Slot Inventory",
    description:
      "Demo listing: short-form UGC placements (pre-roll, mid-roll) with signed impression hooks for the Panorama ad network.",
    requiredFlags: "",
    term: "0",
    price: "5",
  },
  {
    id: "demo-owned-offer-2",
    deploymentId: "demo-deployment",
    beneficiary: "0xYourWallet...Demo",
    title: "dCommerce Drop — Wallet Checkout Cohort",
    description:
      "Demo owned grant: buyers who completed in-ad wallet purchases from your creator storefront campaigns.",
    requiredFlags: "",
    term: "259200",
    price: "7",
  },
  {
    id: "demo-owned-offer-3",
    deploymentId: "demo-deployment",
    beneficiary: "0xYourWallet...Demo",
    title: "UGC Proof-of-Impression Ready Feed",
    description:
      "Cohort tags aligned to PoI pipeline: correlation IDs, verified pod completes, and split-ready payout metadata.",
    requiredFlags: "",
    term: "0",
    price: "6",
  },
  {
    id: "demo-owned-offer-4",
    deploymentId: "demo-deployment",
    beneficiary: "0xYourWallet...Demo",
    title: "Streaming Stick Household UGC Graph",
    description:
      "Stick-app session graph for UGC ads + shoppable overlays — demo data for CTV-style retargeting without raw IDs.",
    requiredFlags: "",
    term: "86400",
    price: "8",
  },
];

export default function OffersContent() {
  const dispatch = useDispatch();
  const ethersSigner = useEthersSigner({ chainId });
  const { address } = useAccount();
  const { getAccountOffers } = useGetContractOffers();

  const { deploymentId, accountOffers, publicOffers } = useSelector(
    (state: StoreStateType) => state.contract
  );
  const { apiPublicOffers } = useSelector(
    (state: StoreStateType) => state.api_data
  );

  const [marketContract, setMarketContract] = useState<Contract | null>(null);
  const [removeOfferId, setRemoveOfferId] = useState<string | null>(null);

  const { mutate: deleteOfferApiData } = useDeleteOffer(removeOfferId);

  const {
    isLoading, // to do - use this for processing notification
    isSuccess: isRemoveSuccess,
    write: remove,
  } = useContractWrite({
    address: marketAddress,
    abi: MarketJson.abi,
    functionName: "removeOffer",
    chainId: chainId,
  } as any);

  const getMarketContract = async (signer: Signer) => {
    const marketplaceContract = await new Contract(
      marketAddress,
      MarketJson.abi,
      signer
    );
    setMarketContract(marketplaceContract);
  };

  const { data: apiPublicOffersData, refetch: getApiPublicOffers } =
    useGetPublicOffers();

  useEffect(() => {
    ethersSigner && getMarketContract(ethersSigner);
  }, [ethersSigner]);

  useEffect(() => {
    if (deploymentId) {
      getApiPublicOffers();
    }
  }, [deploymentId]);

  useEffect(() => {
    if (apiPublicOffersData) {
      dispatch(setApiPublicOffers(apiPublicOffersData));
    }
  }, [apiPublicOffersData]);

  useEffect(() => {
    if (apiPublicOffers && deploymentId && address && marketContract) {
      getAccountOffers(marketContract, apiPublicOffers, deploymentId, address);
    }
  }, [apiPublicOffers, deploymentId, marketContract]);

  useEffect(() => {
    if (isRemoveSuccess && removeOfferId) {
      deleteOfferApiData();
      if (accountOffers) {
        const filteredAccountOffers = accountOffers.filter(
          (item) => item.id !== removeOfferId
        );
        dispatch(setAccountOffers(filteredAccountOffers));
      }
      if (publicOffers) {
        const filteredPublicOffers = publicOffers.filter(
          (item) => item.id !== removeOfferId
        );

        dispatch(setPublicOffers(filteredPublicOffers));
      }
      setRemoveOfferId(null);
    }
  }, [isRemoveSuccess]);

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
        {marketContract && deploymentId && (
          <AddOfferDialog
            deploymentId={deploymentId}
            contract={marketContract}
          />
        )}
      </div>
      <p className="text-sm text-slate-300 mt-2">
        Showing demo inventory when connected account has no live offers yet.
      </p>
      {offersToRender ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-8 mt-10">
          {offersToRender.map((offer) => {
            return (
              <OfferItem
                key={offer.id}
                offer={offer}
                deploymentId={deploymentId}
                purchase={() => {}}
                remove={remove}
                setRemoveOfferId={setRemoveOfferId}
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
