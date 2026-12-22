"use client";

import React, { createContext, useContext, useEffect, useMemo, useRef } from "react";
import {
  PrivyProvider as BasePrivyProvider,
  getIdentityToken,
  useIdentityToken,
  usePrivy,
} from "@privy-io/react-auth";
import { toSolanaWalletConnectors } from "@privy-io/react-auth/solana";
import { setSaasAuthTokenProvider, setSaasIdentityTokenProvider } from "@/lib/saasApi";

const PrivyConfigContext = createContext<{ configured: boolean }>({ configured: false });

export function usePrivyConfigured(): boolean {
  return useContext(PrivyConfigContext).configured;
}

function PrivyAuthBridge({ children }: { children: React.ReactNode }) {
  const { authenticated, getAccessToken } = usePrivy();
  const { identityToken } = useIdentityToken();
  const identityTokenRef = useRef<string | null>(identityToken ?? null);
  identityTokenRef.current = identityToken ?? null;

  const authProvider = useMemo(
    () =>
      authenticated
        ? async () => {
            try {
              return await getAccessToken();
            } catch {
              return null;
            }
          }
        : null,
    [authenticated, getAccessToken]
  );

  const identityProvider = useMemo(
    () =>
      authenticated
        ? async () => {
            try {
              if (typeof getIdentityToken === "function") {
                const tok = await getIdentityToken();
                if (typeof tok === "string" && tok.trim()) return tok.trim();
              }
            } catch {
              // Identity tokens may not be enabled yet in Privy Dashboard.
            }
            return identityTokenRef.current;
          }
        : null,
    [authenticated]
  );

  // Register synchronously before children render or fire mount effects.
  setSaasAuthTokenProvider(authProvider);
  setSaasIdentityTokenProvider(identityProvider);

  useEffect(() => {
    setSaasAuthTokenProvider(authProvider);
    setSaasIdentityTokenProvider(identityProvider);
    return () => {
      setSaasAuthTokenProvider(null);
      setSaasIdentityTokenProvider(null);
    };
  }, [authProvider, identityProvider]);

  return <>{children}</>;
}

export function PrivyProvider({ children }: { children: React.ReactNode }) {
  const appId = (process.env.NEXT_PUBLIC_PRIVY_APP_ID || "").trim();
  const solanaConnectors = useMemo(() => toSolanaWalletConnectors(), []);

  useEffect(() => {
    if (!appId) {
      setSaasAuthTokenProvider(null);
      setSaasIdentityTokenProvider(null);
    }
  }, [appId]);

  if (!appId) {
    return (
      <PrivyConfigContext.Provider value={{ configured: false }}>
        {children}
      </PrivyConfigContext.Provider>
    );
  }

  return (
    <PrivyConfigContext.Provider value={{ configured: true }}>
      <BasePrivyProvider
        appId={appId}
        config={{
          appearance: {
            theme: "dark",
            accentColor: "#7c5cff",
            logo: "/favicon.svg",
            walletChainType: "solana-only",
          },
          loginMethods: ["email", "wallet"],
          externalWallets: {
            solana: {
              connectors: solanaConnectors,
            },
          },
          embeddedWallets: {
            solana: {
              createOnLogin: "users-without-wallets",
            },
          },
        }}
      >
        <PrivyAuthBridge>{children}</PrivyAuthBridge>
      </BasePrivyProvider>
    </PrivyConfigContext.Provider>
  );
}
