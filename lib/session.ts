"use client";

import { isJwtExpired } from "./security";
import {
  clearApiAuthSession,
  getApiAuthSession,
  notifyUnauthorizedSession,
  onUnauthorizedSession,
  setApiAuthSession,
} from "./apiClient";

const ACCESS_TOKEN_KEY = "access_token";
const ACCOUNT_ADDRESS_KEY = "account_address";
const CREATOR_ID_KEY = "creator_id";
const USER_ROLE_KEY = "user_role";

function getSessionStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

export { onUnauthorizedSession, notifyUnauthorizedSession };

export function setSession(params: {
  accessToken: string;
  accountAddress?: string | null;
  creatorId?: string | null;
  role?: string | null;
}): void {
  setApiAuthSession(params.accessToken, params.accountAddress ?? null, {
    creatorId: params.creatorId ?? null,
    role: params.role ?? null,
  });
}

export function clearSession(): void {
  clearApiAuthSession();
}

export function getStoredAccessToken(): string | null {
  const ss = getSessionStorage();
  const token = getApiAuthSession().accessToken || (ss ? ss.getItem(ACCESS_TOKEN_KEY) : null);
  if (!token) return null;
  if (isJwtExpired(token)) {
    clearSession();
    return null;
  }
  return token;
}

export function getStoredAccountAddress(): string | null {
  const ss = getSessionStorage();
  return getApiAuthSession().accountAddress || (ss ? ss.getItem(ACCOUNT_ADDRESS_KEY) : null);
}

export function getStoredCreatorId(): string | null {
  const ss = getSessionStorage();
  if (!ss) return null;
  return ss.getItem(CREATOR_ID_KEY);
}

export function getStoredUserRole(): string | null {
  const ss = getSessionStorage();
  if (!ss) return null;
  return ss.getItem(USER_ROLE_KEY);
}

export function hasMatchingSession(connectedAddress: string | undefined): boolean {
  if (!connectedAddress) return false;
  const token = getStoredAccessToken();
  const storedAddress = getStoredAccountAddress();
  if (!token || !storedAddress) return false;
  // Base58 Solana addresses are strictly case-sensitive.
  return storedAddress === connectedAddress.trim();
}
