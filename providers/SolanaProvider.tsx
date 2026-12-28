"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Connection, PublicKey, Transaction } from "@solana/web3.js";
import { clearApiAuthSession } from "@/lib/apiClient";
import { assertSolanaCluster } from "@/lib/onchain/panoramaMarket";
import {
  SolanaCluster,
  resolveConnectionEndpoint,
  solanaCluster,
  solanaRpcUrl,
} from "@/web3/config";

export const CONFIRM_POLL_INTERVAL_MS = 1_500;
export const CONFIRM_TIMEOUT_MS = 60_000;

/**
 * Confirms a Solana transaction signature over pure HTTP `getSignatureStatuses` polling
 * (plus `getBlockHeight` blockhash-expiry checks) so browser apps work seamlessly through
 * the server-side `/api/solana/rpc` proxy without requiring browser WebSockets.
 */
export async function confirmSignatureViaPolling(
  connection: Pick<Connection, "getSignatureStatuses" | "getBlockHeight">,
  params: {
    signature: string;
    blockhash?: string;
    lastValidBlockHeight?: number;
  },
  commitment: "confirmed" | "finalized" = "confirmed",
  options: { pollIntervalMs?: number; timeoutMs?: number } = {}
): Promise<{ value: { err: unknown } }> {
  const pollIntervalMs = Math.max(50, options.pollIntervalMs ?? CONFIRM_POLL_INTERVAL_MS);
  const timeoutMs = Math.max(500, options.timeoutMs ?? CONFIRM_TIMEOUT_MS);
  const deadline = Date.now() + timeoutMs;

  const evaluateStatus = (
    statusRes: Awaited<ReturnType<Connection["getSignatureStatuses"]>> | null | undefined
  ): { value: { err: unknown } } | null => {
    const status = statusRes?.value?.[0];
    if (!status) return null;
    if (status.err) {
      return { value: { err: status.err } };
    }
    const confirmed =
      commitment === "finalized"
        ? status.confirmationStatus === "finalized"
        : status.confirmationStatus === "confirmed" ||
          status.confirmationStatus === "finalized";
    if (confirmed) {
      return { value: { err: null } };
    }
    return null;
  };

  let pollAttempt = 0;

  while (Date.now() <= deadline) {
    pollAttempt += 1;
    // Avoid costly archival scans on the first 4 polls; switch to history search only from poll #5 onward.
    const searchTransactionHistory = pollAttempt > 4;

    try {
      const statusRes = await connection.getSignatureStatuses([params.signature], {
        searchTransactionHistory,
      });
      const resolved = evaluateStatus(statusRes);
      if (resolved) {
        return resolved;
      }
    } catch {
      // Transient RPC error (e.g., 429 / 502 / network hiccup) — keep polling until deadline
    }

    if (
      typeof params.lastValidBlockHeight === "number" &&
      typeof connection.getBlockHeight === "function"
    ) {
      try {
        const blockHeight = await connection.getBlockHeight(commitment);
        if (blockHeight > params.lastValidBlockHeight) {
          // Always perform one final archival status check before declaring blockhash expiry
          // in case the transaction landed on the last valid block right between polls.
          try {
            const finalStatusRes = await connection.getSignatureStatuses([params.signature], {
              searchTransactionHistory: true,
            });
            const finalResolved = evaluateStatus(finalStatusRes);
            if (finalResolved) {
              return finalResolved;
            }
          } catch {
            // Fall through to expiry error if final re-check also fails
          }
          throw new Error("Transaction blockhash expired before confirmation.");
        }
      } catch (err: any) {
        if (err?.message?.includes("blockhash expired")) {
          throw err;
        }
      }
    }

    if (Date.now() + pollIntervalMs > deadline) break;
    await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
  }

  throw new Error("Transaction confirmation timed out while polling Solana RPC.");
}

export type SolanaWalletId = "phantom" | "solflare" | "backpack" | "solana";

export interface InjectedSolanaProvider {
  isPhantom?: boolean;
  isSolflare?: boolean;
  isBackpack?: boolean;
  publicKey?: { toBase58(): string; toBytes?(): Uint8Array } | null;
  isConnected?: boolean;
  connect: (opts?: { onlyIfTrusted?: boolean }) => Promise<{ publicKey?: { toBase58(): string } } | void>;
  disconnect: () => Promise<void>;
  signMessage?: (
    message: Uint8Array,
    display?: "utf8" | "hex"
  ) => Promise<{ signature: Uint8Array } | Uint8Array>;
  signAndSendTransaction?: (
    transaction: Transaction,
    options?: { skipPreflight?: boolean; preflightCommitment?: string }
  ) => Promise<{ signature: string } | string>;
  signTransaction?: (transaction: Transaction) => Promise<Transaction>;
  on?: (event: string, listener: (...args: any[]) => void) => void;
  off?: (event: string, listener: (...args: any[]) => void) => void;
  removeListener?: (event: string, listener: (...args: any[]) => void) => void;
}

export interface DetectedSolanaWallet {
  id: SolanaWalletId;
  name: string;
  installUrl: string;
  provider: InjectedSolanaProvider;
}

export interface SolanaContextValue {
  publicKey: PublicKey | null;
  address: string | undefined;
  connected: boolean;
  connecting: boolean;
  walletId: SolanaWalletId | null;
  walletName: string | null;
  cluster: SolanaCluster;
  rpcUrl: string;
  connection: Connection;
  availableWallets: DetectedSolanaWallet[];
  error: string | null;
  connect: (walletId?: SolanaWalletId) => Promise<PublicKey>;
  disconnect: () => Promise<void>;
  signMessage: (message: Uint8Array) => Promise<Uint8Array>;
  sendTransaction: (transaction: Transaction) => Promise<string>;
}

const SolanaContext = createContext<SolanaContextValue | null>(null);

function detectSolanaWallets(): DetectedSolanaWallet[] {
  if (typeof window === "undefined") return [];
  const win = window as any;
  const found: DetectedSolanaWallet[] = [];
  const seen = new Set<InjectedSolanaProvider>();

  const pushIfNew = (
    id: SolanaWalletId,
    name: string,
    installUrl: string,
    provider: InjectedSolanaProvider | undefined | null
  ) => {
    if (!provider || typeof provider.connect !== "function") return;
    if (seen.has(provider)) return;
    seen.add(provider);
    found.push({ id, name, installUrl, provider });
  };

  const phantomProvider: InjectedSolanaProvider | undefined =
    win.phantom?.solana?.isPhantom
      ? win.phantom.solana
      : win.solana?.isPhantom
        ? win.solana
        : undefined;
  pushIfNew("phantom", "Phantom", "https://phantom.app/", phantomProvider);

  const solflareProvider: InjectedSolanaProvider | undefined =
    win.solflare?.isSolflare
      ? win.solflare
      : win.solana?.isSolflare
        ? win.solana
        : undefined;
  pushIfNew("solflare", "Solflare", "https://solflare.com/", solflareProvider);

  const backpackProvider: InjectedSolanaProvider | undefined =
    win.backpack?.solana
      ? win.backpack.solana
      : win.backpack?.isBackpack
        ? win.backpack
        : win.xnft?.solana;
  pushIfNew("backpack", "Backpack", "https://backpack.app/", backpackProvider);

  if (win.solana && !seen.has(win.solana)) {
    pushIfNew("solana", "Solana Wallet", "https://phantom.app/", win.solana);
  }

  return found;
}

function toPublicKeyOrNull(raw: unknown): PublicKey | null {
  if (!raw) return null;
  try {
    if (raw instanceof PublicKey) return raw;
    if (typeof raw === "string") return new PublicKey(raw);
    if (typeof (raw as any).toBase58 === "function") {
      return new PublicKey((raw as any).toBase58());
    }
    if (typeof (raw as any).toBytes === "function") {
      return new PublicKey((raw as any).toBytes());
    }
  } catch {
    return null;
  }
  return null;
}

export function SolanaProvider({ children }: { children: React.ReactNode }) {
  const connection = useMemo(
    () =>
      new Connection(resolveConnectionEndpoint(solanaRpcUrl, solanaCluster), {
        commitment: "confirmed",
        disableRetryOnRateLimit: false,
      }),
    []
  );

  const [availableWallets, setAvailableWallets] = useState<DetectedSolanaWallet[]>([]);
  const [activeWallet, setActiveWallet] = useState<DetectedSolanaWallet | null>(null);
  const [publicKey, setPublicKey] = useState<PublicKey | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const lastAddressRef = useRef<string | null>(null);

  useEffect(() => {
    const refresh = () => {
      setAvailableWallets(detectSolanaWallets());
    };
    refresh();
    const timer = window.setTimeout(refresh, 350);
    window.addEventListener("load", refresh);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("load", refresh);
    };
  }, []);

  useEffect(() => {
    const provider = activeWallet?.provider;
    if (!provider || typeof provider.on !== "function") return;

    const handleAccountChanged = (nextKey: unknown) => {
      const parsed = toPublicKeyOrNull(nextKey) ?? toPublicKeyOrNull(provider.publicKey);
      const nextBase58 = parsed ? parsed.toBase58() : null;
      if (nextBase58 !== lastAddressRef.current) {
        clearApiAuthSession();
        lastAddressRef.current = nextBase58;
      }
      setPublicKey(parsed);
      if (!parsed) {
        setActiveWallet(null);
      }
    };

    const handleDisconnect = () => {
      clearApiAuthSession();
      lastAddressRef.current = null;
      setPublicKey(null);
      setActiveWallet(null);
    };

    const handleConnect = (nextKey: unknown) => {
      const parsed = toPublicKeyOrNull(nextKey) ?? toPublicKeyOrNull(provider.publicKey);
      if (parsed) {
        lastAddressRef.current = parsed.toBase58();
        setPublicKey(parsed);
      }
    };

    provider.on("accountChanged", handleAccountChanged);
    provider.on("disconnect", handleDisconnect);
    provider.on("connect", handleConnect);

    return () => {
      const remove = provider.off?.bind(provider) ?? provider.removeListener?.bind(provider);
      if (remove) {
        remove("accountChanged", handleAccountChanged);
        remove("disconnect", handleDisconnect);
        remove("connect", handleConnect);
      }
    };
  }, [activeWallet]);

  const connect = useCallback(
    async (requestedWalletId?: SolanaWalletId): Promise<PublicKey> => {
      setError(null);
      const wallets = detectSolanaWallets();
      setAvailableWallets(wallets);

      const chosen = requestedWalletId
        ? wallets.find((w) => w.id === requestedWalletId)
        : wallets[0];

      if (!chosen) {
        const msg =
          "No Solana wallet detected. Install Phantom, Solflare, or Backpack to connect.";
        setError(msg);
        throw new Error(msg);
      }

      setConnecting(true);
      try {
        const result = await chosen.provider.connect();
        const pk =
          toPublicKeyOrNull((result as any)?.publicKey) ??
          toPublicKeyOrNull(chosen.provider.publicKey);
        if (!pk) {
          throw new Error("Wallet connected without returning a valid Solana public key.");
        }
        const nextBase58 = pk.toBase58();
        if (lastAddressRef.current && lastAddressRef.current !== nextBase58) {
          clearApiAuthSession();
        }
        lastAddressRef.current = nextBase58;
        setActiveWallet(chosen);
        setPublicKey(pk);
        return pk;
      } catch (err: any) {
        const msg = err?.message || "Failed to connect Solana wallet.";
        setError(msg);
        throw err;
      } finally {
        setConnecting(false);
      }
    },
    []
  );

  const disconnect = useCallback(async (): Promise<void> => {
    setError(null);
    try {
      await activeWallet?.provider.disconnect?.();
    } catch {
      // ignore provider disconnect errors and still clear local state
    } finally {
      clearApiAuthSession();
      lastAddressRef.current = null;
      setPublicKey(null);
      setActiveWallet(null);
    }
  }, [activeWallet]);

  const signMessage = useCallback(
    async (message: Uint8Array): Promise<Uint8Array> => {
      if (!activeWallet?.provider || !publicKey) {
        throw new Error("Connect a Solana wallet before signing a message.");
      }
      if (typeof activeWallet.provider.signMessage !== "function") {
        throw new Error(`${activeWallet.name} does not support Ed25519 message signing.`);
      }
      const res = await activeWallet.provider.signMessage(message, "utf8");
      const rawSig = res instanceof Uint8Array ? res : res?.signature;
      if (!(rawSig instanceof Uint8Array) || rawSig.length !== 64) {
        throw new Error("Wallet returned an invalid Ed25519 signature.");
      }
      return rawSig;
    },
    [activeWallet, publicKey]
  );

  const sendTransaction = useCallback(
    async (transaction: Transaction): Promise<string> => {
      if (!activeWallet?.provider || !publicKey) {
        throw new Error("Connect a Solana wallet before submitting a transaction.");
      }
      await assertSolanaCluster(connection, solanaCluster);
      const latest = await connection.getLatestBlockhash("confirmed");
      transaction.feePayer = transaction.feePayer ?? publicKey;
      // Always stamp the fresh blockhash & matching lastValidBlockHeight so expiry checks align.
      transaction.recentBlockhash = latest.blockhash;
      transaction.lastValidBlockHeight = latest.lastValidBlockHeight;

      let signature: string;
      // Prefer signTransaction + sendRawTransaction via our cluster-verified /api/solana/rpc proxy
      // so the wallet cannot broadcast on a mismatched RPC cluster or overwrite recentBlockhash.
      if (typeof activeWallet.provider.signTransaction === "function") {
        const signed = await activeWallet.provider.signTransaction(transaction);
        signature = await connection.sendRawTransaction(signed.serialize(), {
          preflightCommitment: "confirmed",
        });
      } else if (typeof activeWallet.provider.signAndSendTransaction === "function") {
        const res = await activeWallet.provider.signAndSendTransaction(transaction, {
          preflightCommitment: "confirmed",
        });
        signature = typeof res === "string" ? res : res?.signature;
      } else {
        throw new Error(`${activeWallet.name} does not support transaction signing.`);
      }

      if (!signature || typeof signature !== "string") {
        throw new Error("Wallet did not return a transaction signature.");
      }

      const confirmation = await confirmSignatureViaPolling(
        connection,
        {
          signature,
          blockhash: latest.blockhash,
          lastValidBlockHeight: latest.lastValidBlockHeight,
        },
        "confirmed"
      );
      if (confirmation?.value?.err) {
        throw new Error(
          `Transaction failed on-chain: ${JSON.stringify(confirmation.value.err)}`
        );
      }
      return signature;
    },
    [activeWallet, publicKey, connection]
  );

  const value = useMemo<SolanaContextValue>(
    () => ({
      publicKey,
      address: publicKey ? publicKey.toBase58() : undefined,
      connected: Boolean(publicKey),
      connecting,
      walletId: activeWallet?.id ?? null,
      walletName: activeWallet?.name ?? null,
      cluster: solanaCluster,
      rpcUrl: solanaRpcUrl,
      connection,
      availableWallets,
      error,
      connect,
      disconnect,
      signMessage,
      sendTransaction,
    }),
    [
      publicKey,
      connecting,
      activeWallet,
      connection,
      availableWallets,
      error,
      connect,
      disconnect,
      signMessage,
      sendTransaction,
    ]
  );

  return <SolanaContext.Provider value={value}>{children}</SolanaContext.Provider>;
}

export function useSolanaContext(): SolanaContextValue {
  const ctx = useContext(SolanaContext);
  if (!ctx) {
    throw new Error("useSolanaContext must be used inside <SolanaProvider>");
  }
  return ctx;
}
