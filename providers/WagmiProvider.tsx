"use client";

import { chainId, defaultRPC } from "@/web3/config";
import { createWeb3Modal, defaultWagmiConfig } from "@web3modal/wagmi/react";
import { WagmiConfig, configureChains, createConfig } from "wagmi";
import { InjectedConnector } from "wagmi/connectors/injected";
import { publicProvider } from "wagmi/providers/public";

const panoramaChain = {
  id: chainId,
  name: chainId === 100 ? "Gnosis Chain" : `Panorama Chain (${chainId})`,
  network: chainId === 100 ? "gnosis" : `panorama-${chainId}`,
  nativeCurrency: {
    decimals: 18,
    name: chainId === 100 ? "xDAI" : "PANORAMA",
    symbol: chainId === 100 ? "xDAI" : "PANORAMA",
  },
  rpcUrls: {
    default: { http: [defaultRPC] },
    public: { http: [defaultRPC] },
  },
  blockExplorers: {
    default: {
      name: chainId === 100 ? "Gnosisscan" : "Panorama Explorer",
      url: chainId === 100 ? "https://gnosisscan.io" : "https://gnosisscan.io",
    },
  },
  testnet: chainId !== 100,
};

const projectId = (process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || "").trim();
const chains = [panoramaChain];

function buildWagmiConfig() {
  if (projectId) {
    const config = defaultWagmiConfig({ chains, projectId });
    createWeb3Modal({
      wagmiConfig: config,
      projectId,
      chains,
    });
    return config;
  }
  const { chains: configuredChains, publicClient, webSocketPublicClient } = configureChains(
    chains,
    [publicProvider()]
  );
  return createConfig({
    autoConnect: false,
    connectors: [new InjectedConnector({ chains: configuredChains })],
    publicClient,
    webSocketPublicClient,
  });
}

const wagmiConfig = buildWagmiConfig();

export function WagmiProvider({ children }: { children: React.ReactNode }) {
  return <WagmiConfig config={wagmiConfig}>{children}</WagmiConfig>;
}
