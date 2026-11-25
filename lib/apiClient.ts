"use client";

import axios from "axios";
import { getApiBaseUrl } from "@/lib/security";

const SESSION_TOKEN_KEY = "panorama_access_token";
const SESSION_ACCOUNT_KEY = "panorama_account_address";

let memoryAccessToken: string | null = null;
let memoryAccountAddress: string | null = null;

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

/**
 * Attach Authorization strictly to requests targeting the configured Panorama API origin.
 * Never mutates global axios.defaults.headers.common to avoid leaking Bearer tokens cross-origin.
 */
apiClient.interceptors.request.use((config) => {
  const token = getApiAuthSession().accessToken;
  if (!token) {
    if (config.headers) {
      delete (config.headers as Record<string, unknown>)["Authorization"];
    }
    return config;
  }

  const allowedOrigin = getConfiguredApiOrigin();
  const baseURL = config.baseURL || getApiBaseUrl();
  const rawUrl = config.url || "";
  let targetOrigin: string | null = null;
  try {
    if (/^https?:\/\//i.test(rawUrl)) {
      targetOrigin = new URL(rawUrl).origin;
    } else if (baseURL) {
      targetOrigin = new URL(rawUrl, baseURL.endsWith("/") ? baseURL : `${baseURL}/`).origin;
    }
  } catch {
    targetOrigin = null;
  }

  if (allowedOrigin && targetOrigin === allowedOrigin) {
    config.headers = config.headers || ({} as any);
    (config.headers as Record<string, string>)["Authorization"] = `Bearer ${token}`;
  } else if (config.headers) {
    delete (config.headers as Record<string, unknown>)["Authorization"];
  }
  return config;
});

export function setApiAuthSession(accessToken: string, accountAddress?: string | null): void {
  memoryAccessToken = accessToken;
  memoryAccountAddress = accountAddress ? accountAddress.toLowerCase() : null;
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.setItem(SESSION_TOKEN_KEY, accessToken);
      if (memoryAccountAddress) {
        window.sessionStorage.setItem(SESSION_ACCOUNT_KEY, memoryAccountAddress);
      }
      // Clean up legacy localStorage keys so tokens do not persist indefinitely across sessions
      window.localStorage.removeItem("access_token");
      window.localStorage.removeItem("account_address");
    } catch {
      // sessionStorage may be unavailable in restricted contexts; in-memory token still works
    }
  }
}

export function getApiAuthSession(): { accessToken: string | null; accountAddress: string | null } {
  if (memoryAccessToken) {
    return { accessToken: memoryAccessToken, accountAddress: memoryAccountAddress };
  }
  if (typeof window !== "undefined") {
    try {
      const token = window.sessionStorage.getItem(SESSION_TOKEN_KEY);
      const account = window.sessionStorage.getItem(SESSION_ACCOUNT_KEY);
      if (token) {
        memoryAccessToken = token;
        memoryAccountAddress = account ? account.toLowerCase() : null;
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
      window.localStorage.removeItem("access_token");
      window.localStorage.removeItem("account_address");
    } catch {
      // ignore storage errors
    }
  }
}
