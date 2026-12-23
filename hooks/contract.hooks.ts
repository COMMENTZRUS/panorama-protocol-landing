"use client";

import { useCallback } from "react";
import { Connection } from "@solana/web3.js";
import { useDispatch } from "react-redux";
import {
  addPublicOffer,
  clearPublicOffers,
  addAccountOffer,
  clearAccountOffers,
} from "@/store";
import { fetchAllOffers } from "@/lib/onchain/panoramaMarket";
import { ApiOfferType, OfferType } from "@/types/offers";

export const useGetContractOffers = () => {
  const dispatch = useDispatch();

  const getAllOffers = useCallback(async (
    connection: Connection,
    apiPublicOffers: ApiOfferType[]
  ) => {
    dispatch(clearPublicOffers());
    try {
      const onchainOffers = await fetchAllOffers(connection);
      for (const offer of onchainOffers) {
        const offerApiData = apiPublicOffers.find(
          (item) => item.id === offer.offerId
        );
        const offerObj: OfferType = {
          id: offer.offerId,
          title: offerApiData?.attributes?.name ?? "",
          description: offerApiData?.attributes?.description ?? "",
          price: offer.priceSol,
          deploymentId: offer.deploymentId,
          beneficiary: offer.beneficiary,
          requiredFlags: offer.requiredFlags,
          readRoles: offer.readRoles,
          term: offer.termSeconds,
        };
        dispatch(addPublicOffer(offerObj));
      }
    } catch {
      // ignore offline RPC failures so catalog and demo offers still render
    }
  }, [dispatch]);

  const getAccountOffers = useCallback(async (
    connection: Connection,
    apiPublicOffers: ApiOfferType[],
    deploymentId: string | null | undefined,
    address: string
  ) => {
    dispatch(clearAccountOffers());
    const targetAddr = address.trim();
    try {
      const onchainOffers = await fetchAllOffers(connection);
      for (const offer of onchainOffers) {
        // Solana Base58 public keys are case-sensitive
        if (offer.beneficiary !== targetAddr) continue;
        if (deploymentId && offer.deploymentId !== deploymentId) continue;

        const offerApiData = apiPublicOffers.find(
          (item) => item.id === offer.offerId
        );
        const offerObj: OfferType = {
          id: offer.offerId,
          title: offerApiData?.attributes?.name ?? "",
          description: offerApiData?.attributes?.description ?? "",
          price: offer.priceSol,
          deploymentId: offer.deploymentId,
          beneficiary: offer.beneficiary,
          requiredFlags: offer.requiredFlags,
          readRoles: offer.readRoles,
          term: offer.termSeconds,
        };
        dispatch(addAccountOffer(offerObj));
      }
    } catch {
      // ignore offline RPC failures so demo offers still render
    }
  }, [dispatch]);

  return { getAllOffers, getAccountOffers };
};
