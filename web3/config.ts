import { isAddress } from "ethers";

const DEFAULT_MARKET_ADDRESS = "0x381CFAfe120c0c2fFB35Fdbb06791c4BfD61eEAb";
const DEFAULT_CHAIN_ID = 100;
const DEFAULT_RPC_URL = "https://rpc.gnosischain.com/";

function resolveMarketAddress(): `0x${string}` {
  const configured = (process.env.NEXT_PUBLIC_MARKET_ADDRESS || "").trim();
  if (configured && isAddress(configured)) {
    return configured as `0x${string}`;
  }
  return DEFAULT_MARKET_ADDRESS;
}

function resolveChainId(): number {
  const parsed = Number(process.env.NEXT_PUBLIC_CHAIN_ID);
  if (Number.isInteger(parsed) && parsed > 0) {
    return parsed;
  }
  return DEFAULT_CHAIN_ID;
}

function resolveDefaultRpc(): string {
  const configured = (process.env.NEXT_PUBLIC_RPC_URL || "").trim();
  if (configured) {
    try {
      const url = new URL(configured);
      if (url.protocol === "https:") {
        return url.toString();
      }
    } catch {
      // fall through to safe public RPC
    }
  }
  return DEFAULT_RPC_URL;
}

export const marketAddress: `0x${string}` = resolveMarketAddress();
export const chainId: number = resolveChainId();
export const defaultRPC: string = resolveDefaultRpc();
