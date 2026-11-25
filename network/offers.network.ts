"use client";

import { apiClient } from "@/lib/apiClient";
import {
  getApiBaseUrl,
  isDevBypassAuthEnabled,
  isValidOfferIdPathSegment,
} from "@/lib/security";
import { CreateOfferPayload } from "@/types/offers";
import { marketAddress } from "@/web3/config";

const DEV_BYPASS_AUTH = isDevBypassAuthEnabled();

export const API_URL = getApiBaseUrl();
export const PUBLIC_OFFERS_URL = `${API_URL}/market_public/${encodeURIComponent(marketAddress)}/offers`;
export const OFFER_URL = `${API_URL}/market/${encodeURIComponent(marketAddress)}/offers`;
export const AUCTION_BID_REQUEST_URL = `${API_URL}/auction/bid-request`;

export const apiGetPublicOffers = (): Promise<any> => {
  if (DEV_BYPASS_AUTH) {
    return Promise.resolve({
      data: {
        data: [],
      },
    } as any);
  }
  if (!API_URL) {
    return Promise.resolve({ data: { data: [] } } as any);
  }
  return apiClient.get(PUBLIC_OFFERS_URL, {});
};

export const apiCreateOffer = (data: CreateOfferPayload): Promise<any> => {
  if (DEV_BYPASS_AUTH) {
    return Promise.resolve({
      data: {
        data: data.data?.attributes ?? {},
      },
    } as any);
  }
  if (!API_URL) {
    return Promise.reject(new Error("NEXT_PUBLIC_API_URL is not configured"));
  }
  return apiClient.post(OFFER_URL, data);
};

export const apiDeleteOffer = (id: string) => {
  if (!isValidOfferIdPathSegment(id)) {
    return Promise.reject(new Error("Invalid offer ID format"));
  }
  if (DEV_BYPASS_AUTH) {
    return Promise.resolve({
      data: {
        id,
      },
    } as any);
  }
  if (!API_URL) {
    return Promise.reject(new Error("NEXT_PUBLIC_API_URL is not configured"));
  }
  return apiClient.delete(`${OFFER_URL}/${encodeURIComponent(id.trim())}`, {});
};

export const apiAuctionBidRequest = (payload: {
  marketAddress: string;
  placementId: string;
  maxWinners?: number;
  minQuality?: number;
  context?: Record<string, unknown>;
}) => {
  if (!API_URL) {
    return Promise.resolve({ data: { data: { winners: [] } } } as any);
  }
  return apiClient.post(AUCTION_BID_REQUEST_URL, payload);
};
