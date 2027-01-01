"use client";

import { getApiBaseUrl, isValidSolanaAddress } from "@/lib/security";

export type SaasRole = "publisher" | "advertiser" | "creator" | "network";

export interface SaasRoleMeta {
  id: SaasRole;
  label: string;
  shortLabel: string;
  tagline: string;
  description: string;
  highlights: string[];
  href: string;
  accent: string;
  badgeBg: string;
  badgeText: string;
}

export const SAAS_ROLES: SaasRoleMeta[] = [
  {
    id: "publisher",
    label: "Publisher",
    shortLabel: "Publisher",
    tagline: "Keep 96.5% from ads & zero-PII data feeds",
    description:
      "Track live revenue, grab your 1-line embed code (with optional FTDP Data Union toggle — no second script), and claim Click Bounty payouts.",
    highlights: [
      "96.5% direct payout (3.5% flat protocol fee)",
      "1-line embed with built-in FTDP Data Union opt-in",
      "Verified views, live fill stats & instant Solana splits",
    ],
    href: "/saas/publisher",
    accent: "#34d399",
    badgeBg: "rgba(16, 185, 129, 0.16)",
    badgeText: "#6ee7b7",
  },
  {
    id: "advertiser",
    label: "Advertiser",
    shortLabel: "Advertiser",
    tagline: "Buy real views, Click Bounties & AI agents",
    description:
      "Pay only for verified human views and clicks, launch fixed-price Click Bounties, post paid creator video briefs, and run guarded AI agents.",
    highlights: [
      "Fixed-price Click Bounties & CPA Outcome rules",
      "Built-in or BYO AI agents (24h caps + Kill Switch)",
      "A2A Deal Room & open ad placements to bid on",
    ],
    href: "/saas/advertiser",
    accent: "#60a5fa",
    badgeBg: "rgba(59, 130, 246, 0.16)",
    badgeText: "#93c5fd",
  },
  {
    id: "creator",
    label: "Creator",
    shortLabel: "Creator",
    tagline: "Paid video briefs + Generative AI Studio",
    description:
      "Pick paid brand video briefs, claim Click Bounties solo or in teams, connect your own AI image/video providers, and launch Creator AI Twins.",
    highlights: [
      "Paid video briefs & Click Bounties (96.5% direct)",
      "Generative AI Studio (9 BYO image & video providers)",
      "Creator AI Twins + automatic Solana team splits",
    ],
    href: "/saas/creator",
    accent: "#f472b6",
    badgeBg: "rgba(236, 72, 153, 0.16)",
    badgeText: "#f9a8d4",
  },
  {
    id: "network",
    label: "Ad Network",
    shortLabel: "My Network",
    tagline: "Launch your own ad network & keep your fee",
    description:
      "Spin up a branded, RISC Zero verified ad network in minutes. Set your custom operator fee on top of Panorama's 3.5% base, enable Panorama Open Backfill, and approve sites.",
    highlights: [
      "Custom operator fee slider (0%–25%) settled in USDC",
      "Hybrid Private + Panorama Open Backfill (0 empty slots)",
      "Branded /join/<slug> onboarding & 1-line white-label embed",
    ],
    href: "/saas/network",
    accent: "#a78bfa",
    badgeBg: "rgba(139, 92, 246, 0.2)",
    badgeText: "#ddd6fe",
  },
];

export const SAAS_ROLE_MAP: Record<SaasRole, SaasRoleMeta> = {
  publisher: SAAS_ROLES[0],
  advertiser: SAAS_ROLES[1],
  creator: SAAS_ROLES[2],
  network: SAAS_ROLES[3],
};

const ROLE_STORAGE_KEY = "panorama_saas_role_v1";
const SESSION_UI_STORAGE_KEY = "panorama_saas_session_ui_v1";
export const SAAS_AUTH_EVENT = "panorama-saas-auth-change";

export interface SaasSessionUiState {
  authenticated: boolean;
  label: string;
  role: SaasRole;
}

export function isSaasRole(value: unknown): value is SaasRole {
  return value === "publisher" || value === "advertiser" || value === "creator" || value === "network";
}

export function getSavedSaasRole(): SaasRole | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(ROLE_STORAGE_KEY);
    return isSaasRole(raw) ? raw : null;
  } catch {
    return null;
  }
}

export function saveSaasRole(role: SaasRole): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ROLE_STORAGE_KEY, role);
  } catch {
    // ignore storage errors in private browsing
  }
}

export function saveSaasSessionUi(state: SaasSessionUiState): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(SESSION_UI_STORAGE_KEY, JSON.stringify(state));
    window.dispatchEvent(new Event(SAAS_AUTH_EVENT));
  } catch {
    // ignore storage errors
  }
}

export function getSaasSessionUi(): SaasSessionUiState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(SESSION_UI_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.authenticated === true && isSaasRole(parsed.role)) {
      return {
        authenticated: true,
        label: typeof parsed.label === "string" ? parsed.label : "Member",
        role: parsed.role,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function clearSaasSessionUi(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(SESSION_UI_STORAGE_KEY);
    window.dispatchEvent(new Event(SAAS_AUTH_EVENT));
  } catch {
    // ignore storage errors
  }
}

export function resolveSaasApiUrl(): string {
  const configured = getApiBaseUrl();
  if (configured) return configured;
  return "https://panorama-market-api-production.up.railway.app";
}

interface PrivyLinkedAccountLike {
  type?: string;
  chainType?: string;
  address?: string;
}

interface PrivyUserLike {
  id?: string;
  email?: { address?: string };
  wallet?: { address?: string; chainType?: string };
  linkedAccounts?: PrivyLinkedAccountLike[];
}

export function getPrivySolanaAddress(user: PrivyUserLike | null | undefined): string {
  if (!user) return "";
  const linked = Array.isArray(user.linkedAccounts) ? user.linkedAccounts : [];
  const solAccount = linked.find(
    (acct) =>
      acct?.type === "wallet" &&
      acct?.chainType === "solana" &&
      typeof acct.address === "string" &&
      isValidSolanaAddress(acct.address)
  );
  if (solAccount?.address) return solAccount.address;
  if (
    user.wallet?.address &&
    user.wallet.chainType === "solana" &&
    isValidSolanaAddress(user.wallet.address)
  ) {
    return user.wallet.address;
  }
  return "";
}

export function getPrivyDisplayLabel(user: PrivyUserLike | null | undefined): string {
  if (!user) return "Guest";
  if (user.email?.address) return user.email.address;
  const wallet = getPrivySolanaAddress(user);
  if (wallet) return `${wallet.slice(0, 4)}…${wallet.slice(-4)}`;
  return "Panorama Member";
}

export function getPrivyOwnerKey(user: PrivyUserLike | null | undefined): string {
  if (!user) return "anon";
  const wallet = getPrivySolanaAddress(user);
  if (wallet) return wallet;
  if (user.id) return `privy:${user.id}`;
  if (user.email?.address) return `email:${user.email.address.toLowerCase()}`;
  return "anon";
}

export function shortenAddress(addr: string): string {
  if (!addr || addr.length < 10) return addr;
  return `${addr.slice(0, 5)}…${addr.slice(-4)}`;
}
