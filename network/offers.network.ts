"use client";

import axios from "axios";
import { CreateOfferPayload } from "@/types/offers";
import { marketAddress } from "@/web3/config";

const DEV_BYPASS_AUTH = process.env.NEXT_PUBLIC_DEV_BYPASS_AUTH === "true";

export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4010";
export const PUBLIC_OFFERS_URL = `${API_URL}/market_public/${marketAddress}/offers`;
export const OFFER_URL = `${API_URL}/market/${marketAddress}/offers`;
export const AUCTION_BID_REQUEST_URL = `${API_URL}/auction/bid-request`;

export const apiGetPublicOffers = (): Promise<Response> => {
  if (DEV_BYPASS_AUTH) {
    return Promise.resolve({
      data: {
        data: [],
      },
    } as any);
  }
  return axios.get(PUBLIC_OFFERS_URL, {});
};

export const apiCreateOffer = (data: CreateOfferPayload): Promise<Response> => {
  if (DEV_BYPASS_AUTH) {
    return Promise.resolve({
      data: {
        data: data.data?.attributes ?? {},
      },
    } as any);
  }
  return axios.post(OFFER_URL, data);
};

export const apiDeleteOffer = (id: string) => {
  if (DEV_BYPASS_AUTH) {
    return Promise.resolve({
      data: {
        id,
      },
    } as any);
  }
  return axios.delete(`${OFFER_URL}/${id}`, {});
};

export const apiAuctionBidRequest = (payload: {
  marketAddress: string;
  placementId: string;
  maxWinners?: number;
  minQuality?: number;
  context?: Record<string, unknown>;
}) => {
  return axios.post(AUCTION_BID_REQUEST_URL, payload);
};
