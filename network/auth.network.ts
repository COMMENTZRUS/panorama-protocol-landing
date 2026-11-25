"use client";

import { apiClient } from "@/lib/apiClient";
import { getApiBaseUrl } from "@/lib/security";
import { AccountVerifyPayload, AccountNoncePayload } from "@/types/auth";

export const API_URL = getApiBaseUrl();
export const ACCOUNT_NONCE_URL = `${API_URL}/market_public/accounts/nonce`;
export const ACCOUNT_VERIFY_URL = `${API_URL}/market_public/accounts/verify`;

export const apiAccountNonce = (
  data: AccountNoncePayload
): Promise<any> => {
  if (!API_URL) {
    return Promise.reject(new Error("NEXT_PUBLIC_API_URL is not configured"));
  }
  return apiClient.post(ACCOUNT_NONCE_URL, data);
};

export const apiAccountVerify = (
  data: AccountVerifyPayload
): Promise<any> => {
  if (!API_URL) {
    return Promise.reject(new Error("NEXT_PUBLIC_API_URL is not configured"));
  }
  return apiClient.post(ACCOUNT_VERIFY_URL, data);
};
