"use client";

import { chainId, defaultRPC } from "@/web3/config";
import { createWeb3Modal, defaultWagmiConfig } from "@web3modal/wagmi/react";
import { WagmiConfig } from "wagmi";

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
const wagmiConfig = defaultWagmiConfig({ chains, projectId });

if (projectId) {
  createWeb3Modal({
    wagmiConfig,
    projectId,
    chains,
  });
}

export function WagmiProvider({ children }: { children: React.ReactNode }) {
  return <WagmiConfig config={wagmiConfig}>{children}</WagmiConfig>;
}
