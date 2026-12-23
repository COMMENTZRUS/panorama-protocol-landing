"use client";

import { isJwtExpired } from "./security";
import { clearApiAuthSession, getApiAuthSession } from "./apiClient";

const ACCESS_TOKEN_KEY = "access_token";
const ACCOUNT_ADDRESS_KEY = "account_address";
const CREATOR_ID_KEY = "creator_id";
const USER_ROLE_KEY = "user_role";

type UnauthorizedListener = () => void;
const unauthorizedListeners = new Set<UnauthorizedListener>();

function getSessionStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function getLegacyLocalStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function clearLegacyLocalAuthKeys(): void {
  const ls = getLegacyLocalStorage();
  if (!ls) return;
  ls.removeItem(ACCESS_TOKEN_KEY);
  ls.removeItem(ACCOUNT_ADDRESS_KEY);
  ls.removeItem(CREATOR_ID_KEY);
  ls.removeItem(USER_ROLE_KEY);
}

export function onUnauthorizedSession(listener: UnauthorizedListener): () => void {
  unauthorizedListeners.add(listener);
  return () => {
    unauthorizedListeners.delete(listener);
  };
}

export function notifyUnauthorizedSession(): void {
  clearSession();
  unauthorizedListeners.forEach((listener) => {
    try {
      listener();
    } catch {
      // ignore listener errors
    }
  });
}

export function setSession(params: {
  accessToken: string;
  accountAddress?: string | null;
  creatorId?: string | null;
  role?: string | null;
}): void {
  const ss = getSessionStorage();
  clearLegacyLocalAuthKeys();
  if (!ss) return;

  ss.setItem(ACCESS_TOKEN_KEY, params.accessToken);
  if (params.accountAddress && params.accountAddress.trim()) {
    // Solana Base58 addresses are strictly case-sensitive.
    ss.setItem(ACCOUNT_ADDRESS_KEY, params.accountAddress.trim());
  } else {
    ss.removeItem(ACCOUNT_ADDRESS_KEY);
  }
  if (params.creatorId) {
    ss.setItem(CREATOR_ID_KEY, params.creatorId);
  } else {
    ss.removeItem(CREATOR_ID_KEY);
  }
  if (params.role) {
    ss.setItem(USER_ROLE_KEY, params.role);
  } else {
    ss.removeItem(USER_ROLE_KEY);
  }
}

export function clearSession(): void {
  clearApiAuthSession();
  const ss = getSessionStorage();
  if (ss) {
    ss.removeItem(ACCESS_TOKEN_KEY);
    ss.removeItem(ACCOUNT_ADDRESS_KEY);
    ss.removeItem(CREATOR_ID_KEY);
    ss.removeItem(USER_ROLE_KEY);
  }
  clearLegacyLocalAuthKeys();
}

export function getStoredAccessToken(): string | null {
  const ss = getSessionStorage();
  const token = (ss ? ss.getItem(ACCESS_TOKEN_KEY) : null) || getApiAuthSession().accessToken;
  if (!token) return null;
  if (isJwtExpired(token)) {
    clearSession();
    return null;
  }
  return token;
}

export function getStoredAccountAddress(): string | null {
  const ss = getSessionStorage();
  if (!ss) return null;
  return ss.getItem(ACCOUNT_ADDRESS_KEY);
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
