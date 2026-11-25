"use client";

import { useMutation, useQuery } from "react-query";
import {
  apiGetPublicOffers,
  apiCreateOffer,
  apiDeleteOffer,
  apiAuctionBidRequest,
} from "@/network/offers.network";
import { CreateOfferPayload } from "@/types/offers";

export const useGetPublicOffers = (options?: {}) => {
  return useQuery(
    ["PublicOffers"],
    () => {
      return apiGetPublicOffers();
    },
    {
      select: (result: any) => {
        return result?.data?.data;
      },
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
      refetchOnMount: false,
      retry: false,
      ...options,
    }
  );
};

export const useCreateOffer = (
  offer_id: `0x${string}` | null,
  account_address: `0x${string}` | undefined,
  name: string,
  description: string,
  options?: {}
) => {
  const { refetch: getPublicOffersCall } = useGetPublicOffers();
  return useMutation(
    "CreateOffer",
    () => {
      if (!offer_id || !account_address || !name) {
        return Promise.reject("No offer_id, account_address or name provided!");
      }
      const payload: CreateOfferPayload = {
        data: {
          type: "market_offers",
          attributes: {
            offer_id,
            account_address,
            name,
            description,
          },
        },
      };
      return apiCreateOffer(payload);
    },
    {
      onSuccess: (result: any) => {
        getPublicOffersCall();
        return result?.data?.data;
      },
      ...options,
    }
  );
};

export const useDeleteOffer = (offerId: string | null, options?: {}) => {
  return useMutation(
    async () => {
      if (!offerId) {
        return Promise.reject("No offer ID provided!");
      }
      return apiDeleteOffer(offerId);
    },
    {
      ...options,
    }
  );
};

export const useAuctionBidRequest = (options?: {}) => {
  return useMutation(
    "AuctionBidRequest",
    async (payload: {
      marketAddress: string;
      placementId: string;
      maxWinners?: number;
      minQuality?: number;
      context?: Record<string, unknown>;
    }) => {
      const result: any = await apiAuctionBidRequest(payload);
      return result?.data?.data;
    },
    {
      ...options,
    }
  );
};
