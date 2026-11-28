import {
  isDevelopmentRuntime,
  isNonZeroSolanaAddress,
  isValidSolanaAddress,
  isValidSolanaSignature,
} from "@/lib/security";

export type SolanaCluster = "devnet" | "testnet" | "mainnet-beta";

export const DEVNET_PANORAMA_MARKET_PROGRAM_ID = "6NSU4y7nZggS6xSj9k6ChFgyU2DyTBZpVCq74wjg2hKY";
export const MAINNET_PANORAMA_MARKET_PROGRAM_ID = "ANaRsxFPsw6CSfsHw9iAb9qa85fCswDwy2gntK5qEpzA";
export const DEVNET_PANORAMA_SPLITTER_PROGRAM_ID = "E9q52F6RRPGMb4yatWW1AzyNEiMuB9FhMpDcWvwrQuJf";
export const MAINNET_PANORAMA_SPLITTER_PROGRAM_ID = "BraVN2Vj4poPhZubdhdfdh9WykVZKuwXz4pHFboAjkXZ";

export const KNOWN_DEVNET_PROGRAM_IDS = new Set<string>([
  DEVNET_PANORAMA_MARKET_PROGRAM_ID,
  DEVNET_PANORAMA_SPLITTER_PROGRAM_ID,
]);

export const PANORAMA_MARKET_PROGRAM_ID = DEVNET_PANORAMA_MARKET_PROGRAM_ID;
export const DEFAULT_SOLANA_CLUSTER: SolanaCluster = "devnet";
export const DEFAULT_SOLANA_RPC_URL = "https://api.devnet.solana.com";
export const SOLANA_EXPLORER_URL = "https://explorer.solana.com";
export const NATIVE_CURRENCY_SYMBOL = "SOL";

const LOCAL_DEV_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

const CLUSTER_DEFAULT_RPCS: Record<SolanaCluster, string> = {
  devnet: "https://api.devnet.solana.com",
  testnet: "https://api.testnet.solana.com",
  "mainnet-beta": "https://api.mainnet-beta.solana.com",
};

export function resolveSolanaCluster(): SolanaCluster {
  const raw = (process.env.NEXT_PUBLIC_SOLANA_CLUSTER || "").trim().toLowerCase();
  if (raw === "mainnet-beta" || raw === "devnet" || raw === "testnet") {
    return raw;
  }
  return DEFAULT_SOLANA_CLUSTER;
}

function resolveSolanaRpcUrl(cluster: SolanaCluster): string {
  const configured = (process.env.NEXT_PUBLIC_SOLANA_RPC_URL || "").trim();
  if (configured) {
    try {
      const url = new URL(configured);
      const isHttps = url.protocol === "https:";
      const isLocalHttp =
        url.protocol === "http:" &&
        isDevelopmentRuntime() &&
        LOCAL_DEV_HOSTS.has(url.hostname.toLowerCase());
      if (isHttps || isLocalHttp) {
        return url.toString().replace(/\/$/, "");
      }
    } catch {
      // fall through to safe public Solana RPC
    }
  }
  return CLUSTER_DEFAULT_RPCS[cluster] || DEFAULT_SOLANA_RPC_URL;
}

export function resolvePanoramaMarketProgramId(
  cluster: SolanaCluster = resolveSolanaCluster(),
  configuredOverride?: string
): string {
  const configured = (
    configuredOverride ??
    process.env.NEXT_PUBLIC_PANORAMA_MARKET_PROGRAM_ID ??
    ""
  ).trim();
  const defaultId =
    cluster === "mainnet-beta"
      ? MAINNET_PANORAMA_MARKET_PROGRAM_ID
      : DEVNET_PANORAMA_MARKET_PROGRAM_ID;
  const resolved = configured && isNonZeroSolanaAddress(configured) ? configured : defaultId;
  if (cluster === "mainnet-beta" && KNOWN_DEVNET_PROGRAM_IDS.has(resolved)) {
    throw new Error(
      `Refusing to use Devnet program ID (${resolved}) on Solana mainnet-beta.`
    );
  }
  return resolved;
}

export const solanaCluster: SolanaCluster = resolveSolanaCluster();
export const solanaRpcUrl: string = resolveSolanaRpcUrl(solanaCluster);
export const panoramaMarketProgramId: string = resolvePanoramaMarketProgramId(solanaCluster);
export const marketConfigIdLabel: string =
  (process.env.NEXT_PUBLIC_PANORAMA_MARKET_CONFIG_ID || "").trim() || "panorama-market-v1";

/** Alias for API paths (`/market/:marketAddress/offers`) and auction bid requests. */
export const marketAddress: string = panoramaMarketProgramId;
export const defaultRPC: string = solanaRpcUrl;
export const nativeCurrencySymbol: string = NATIVE_CURRENCY_SYMBOL;
export const solanaExplorerUrl: string = SOLANA_EXPLORER_URL;

export function buildSolanaExplorerTxUrl(
  signature: string,
  cluster: SolanaCluster = solanaCluster
): string | null {
  if (!isValidSolanaSignature(signature)) return null;
  const base = `${SOLANA_EXPLORER_URL}/tx/${encodeURIComponent(signature.trim())}`;
  return cluster === "mainnet-beta" ? base : `${base}?cluster=${encodeURIComponent(cluster)}`;
}

export function buildSolanaExplorerAddressUrl(
  address: string,
  cluster: SolanaCluster = solanaCluster
): string | null {
  if (!isValidSolanaAddress(address)) return null;
  const base = `${SOLANA_EXPLORER_URL}/address/${encodeURIComponent(address.trim())}`;
  return cluster === "mainnet-beta" ? base : `${base}?cluster=${encodeURIComponent(cluster)}`;
}
