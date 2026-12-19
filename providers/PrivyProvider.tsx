"use client";

import React, { createContext, useContext, useMemo } from "react";
import { PrivyProvider as BasePrivyProvider } from "@privy-io/react-auth";
import { toSolanaWalletConnectors } from "@privy-io/react-auth/solana";

const PrivyConfigContext = createContext<{ configured: boolean }>({ configured: false });

export function usePrivyConfigured(): boolean {
  return useContext(PrivyConfigContext).configured;
}

export function PrivyProvider({ children }: { children: React.ReactNode }) {
  const appId = (process.env.NEXT_PUBLIC_PRIVY_APP_ID || "").trim();
  const solanaConnectors = useMemo(() => toSolanaWalletConnectors(), []);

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
        {children}
      </BasePrivyProvider>
    </PrivyConfigContext.Provider>
  );
}
