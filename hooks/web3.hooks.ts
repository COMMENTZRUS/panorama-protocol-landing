"use client";

import { useSolanaContext } from "@/providers/SolanaProvider";

/** Primary Solana wallet context hook (Phantom / Solflare / Backpack / window.solana). */
export function useSolanaWallet() {
  return useSolanaContext();
}

/** Convenience hook returning the active Solana RPC Connection and cluster. */
export function useSolanaConnection() {
  const { connection, cluster, rpcUrl } = useSolanaContext();
  return { connection, cluster, rpcUrl };
}
