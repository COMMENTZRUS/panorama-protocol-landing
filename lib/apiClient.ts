"use client";

import axios from "axios";
import { getApiBaseUrl, isJwtExpired } from "@/lib/security";

const SESSION_TOKEN_KEY = "panorama_access_token";
const SESSION_ACCOUNT_KEY = "panorama_account_address";
const LEGACY_ACCESS_TOKEN_KEY = "access_token";
const LEGACY_ACCOUNT_ADDRESS_KEY = "account_address";
const CREATOR_ID_KEY = "creator_id";
const USER_ROLE_KEY = "user_role";

let memoryAccessToken: string | null = null;
let memoryAccountAddress: string | null = null;

type UnauthorizedListener = () => void;
const unauthorizedListeners = new Set<UnauthorizedListener>();

export function onUnauthorizedSession(listener: UnauthorizedListener): () => void {
  unauthorizedListeners.add(listener);
  return () => {
    unauthorizedListeners.delete(listener);
  };
}

export function notifyUnauthorizedSession(): void {
  clearApiAuthSession();
  unauthorizedListeners.forEach((listener) => {
    try {
      listener();
    } catch {
      // ignore listener errors
    }
  });
}

export const apiClient = axios.create({
  baseURL: getApiBaseUrl(),
  timeout: 15000,
});

function getConfiguredApiOrigin(): string | null {
  const base = getApiBaseUrl();
  if (!base) return null;
  try {
    return new URL(base).origin;
  } catch {
    return null;
  }
}

function resolveRequestOrigin(rawUrl?: string, baseURL?: string): string | null {
  const url = rawUrl || "";
  const base = baseURL || getApiBaseUrl();
  try {
    if (/^https?:\/\//i.test(url)) {
      return new URL(url).origin;
    }
    if (base) {
      return new URL(url, base.endsWith("/") ? base : `${base}/`).origin;
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Attach Authorization strictly to requests targeting the configured Panorama API origin.
 * Never mutates global axios.defaults.headers.common to avoid leaking Bearer tokens cross-origin.
 */
apiClient.interceptors.request.use((config) => {
  const token = getApiAuthSession().accessToken;
  if (!token || isJwtExpired(token)) {
    if (token) {
      notifyUnauthorizedSession();
    }
    if (config.headers) {
      delete (config.headers as Record<string, unknown>)["Authorization"];
    }
    return config;
  }

  const allowedOrigin = getConfiguredApiOrigin();
  const targetOrigin = resolveRequestOrigin(config.url, config.baseURL);

  if (allowedOrigin && targetOrigin === allowedOrigin) {
    config.headers = config.headers || ({} as any);
    (config.headers as Record<string, string>)["Authorization"] = `Bearer ${token}`;
  } else if (config.headers) {
    delete (config.headers as Record<string, unknown>)["Authorization"];
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const cfg = error?.config;
    if (status === 401 && cfg) {
      const allowedOrigin = getConfiguredApiOrigin();
      const targetOrigin = resolveRequestOrigin(cfg.url, cfg.baseURL);
      const authHeader =
        (cfg.headers && (cfg.headers["Authorization"] || cfg.headers["authorization"])) ||
        (typeof cfg.headers?.get === "function" ? cfg.headers.get("Authorization") : null);
      if (allowedOrigin && targetOrigin === allowedOrigin && authHeader) {
        notifyUnauthorizedSession();
      }
    }
    return Promise.reject(error);
  }
);

export function setApiAuthSession(
  accessToken: string,
  accountAddress?: string | null,
  meta?: { creatorId?: string | null; role?: string | null }
): void {
  const normalizedAddress = accountAddress && accountAddress.trim() ? accountAddress.trim() : null;
  memoryAccessToken = accessToken;
  memoryAccountAddress = normalizedAddress;
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.setItem(SESSION_TOKEN_KEY, accessToken);
      window.sessionStorage.setItem(LEGACY_ACCESS_TOKEN_KEY, accessToken);
      if (normalizedAddress) {
        // Solana Base58 addresses are strictly case-sensitive.
        window.sessionStorage.setItem(SESSION_ACCOUNT_KEY, normalizedAddress);
        window.sessionStorage.setItem(LEGACY_ACCOUNT_ADDRESS_KEY, normalizedAddress);
      } else {
        window.sessionStorage.removeItem(SESSION_ACCOUNT_KEY);
        window.sessionStorage.removeItem(LEGACY_ACCOUNT_ADDRESS_KEY);
      }
      if (meta && "creatorId" in meta) {
        if (meta.creatorId) window.sessionStorage.setItem(CREATOR_ID_KEY, meta.creatorId);
        else window.sessionStorage.removeItem(CREATOR_ID_KEY);
      }
      if (meta && "role" in meta) {
        if (meta.role) window.sessionStorage.setItem(USER_ROLE_KEY, meta.role);
        else window.sessionStorage.removeItem(USER_ROLE_KEY);
      }
      // Clean up legacy localStorage keys so tokens do not persist indefinitely across sessions
      window.localStorage.removeItem(LEGACY_ACCESS_TOKEN_KEY);
      window.localStorage.removeItem(LEGACY_ACCOUNT_ADDRESS_KEY);
      window.localStorage.removeItem(CREATOR_ID_KEY);
      window.localStorage.removeItem(USER_ROLE_KEY);
    } catch {
      // sessionStorage may be unavailable in restricted contexts; in-memory token still works
    }
  }
}

export function getApiAuthSession(): { accessToken: string | null; accountAddress: string | null } {
  if (memoryAccessToken) {
    if (isJwtExpired(memoryAccessToken)) {
      clearApiAuthSession();
      return { accessToken: null, accountAddress: null };
    }
    return { accessToken: memoryAccessToken, accountAddress: memoryAccountAddress };
  }
  if (typeof window !== "undefined") {
    try {
      const token =
        window.sessionStorage.getItem(SESSION_TOKEN_KEY) ||
        window.sessionStorage.getItem(LEGACY_ACCESS_TOKEN_KEY);
      const account =
        window.sessionStorage.getItem(SESSION_ACCOUNT_KEY) ||
        window.sessionStorage.getItem(LEGACY_ACCOUNT_ADDRESS_KEY);
      if (token) {
        if (isJwtExpired(token)) {
          clearApiAuthSession();
          return { accessToken: null, accountAddress: null };
        }
        memoryAccessToken = token;
        memoryAccountAddress = account && account.trim() ? account.trim() : null;
      }
    } catch {
      // ignore storage errors
    }
  }
  return { accessToken: memoryAccessToken, accountAddress: memoryAccountAddress };
}

export function clearApiAuthSession(): void {
  memoryAccessToken = null;
  memoryAccountAddress = null;
  // Also ensure global axios default header is never left populated
  if (axios.defaults?.headers?.common) {
    delete axios.defaults.headers.common["Authorization"];
  }
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.removeItem(SESSION_TOKEN_KEY);
      window.sessionStorage.removeItem(SESSION_ACCOUNT_KEY);
      window.sessionStorage.removeItem(LEGACY_ACCESS_TOKEN_KEY);
      window.sessionStorage.removeItem(LEGACY_ACCOUNT_ADDRESS_KEY);
      window.sessionStorage.removeItem(CREATOR_ID_KEY);
      window.sessionStorage.removeItem(USER_ROLE_KEY);
      window.localStorage.removeItem(LEGACY_ACCESS_TOKEN_KEY);
      window.localStorage.removeItem(LEGACY_ACCOUNT_ADDRESS_KEY);
      window.localStorage.removeItem(CREATOR_ID_KEY);
      window.localStorage.removeItem(USER_ROLE_KEY);
    } catch {
      // ignore storage errors
    }
  }
}
