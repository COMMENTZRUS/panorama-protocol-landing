"use client";

import { useState } from "react";
import { useSolanaWallet } from "@/hooks/web3.hooks";
import { buildSolanaExplorerAddressUrl } from "@/web3/config";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";

function truncateAddress(addr: string): string {
  if (addr.length <= 12) return addr;
  return `${addr.slice(0, 4)}…${addr.slice(-4)}`;
}

export function ConnectWalletBtn() {
  const {
    address,
    connected,
    connecting,
    walletName,
    cluster,
    availableWallets,
    connect,
    disconnect,
    error,
  } = useSolanaWallet();

  const [localError, setLocalError] = useState<string | null>(null);
  const explorerUrl = address ? buildSolanaExplorerAddressUrl(address, cluster) : null;

  if (connected && address) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="outline"
            className="border-violet-400/40 bg-violet-950/60 text-slate-100 hover:bg-violet-900/70 flex items-center gap-2"
          >
            <span className="inline-block h-2 w-2 rounded-full bg-emerald-400" />
            <span className="font-mono text-xs">{truncateAddress(address)}</span>
            <span className="rounded bg-violet-800/80 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-violet-200">
              {cluster}
            </span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="border-none w-[240px] py-2 px-2 mt-2 bg-main_color text-slate-200">
          <div className="px-2 py-1.5 text-xs text-slate-400">
            <div>{walletName || "Solana Wallet"}</div>
            <div className="font-mono text-[11px] break-all text-slate-300 mt-1">
              {address}
            </div>
          </div>
          {explorerUrl ? (
            <DropdownMenuItem asChild className="focus:bg-main_gray cursor-pointer text-sm rounded">
              <a href={explorerUrl} target="_blank" rel="noopener noreferrer">
                View on Solana Explorer
              </a>
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem
            onClick={() => void disconnect()}
            className="focus:bg-main_gray cursor-pointer text-sm rounded text-red-300"
          >
            Disconnect Wallet
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  return (
    <div className="flex flex-col items-end">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            disabled={connecting}
            className="bg-violet-600 hover:bg-violet-500 text-white text-sm px-4 py-2 rounded-md"
          >
            {connecting ? "Connecting…" : "Connect Solana Wallet"}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="border-none w-[260px] py-2 px-2 mt-2 bg-main_color text-slate-200">
          <div className="px-2 py-1 text-[11px] uppercase tracking-wider text-slate-400">
            Solana ({cluster})
          </div>
          {availableWallets.length > 0 ? (
            availableWallets.map((w) => (
              <DropdownMenuItem
                key={w.id}
                onClick={async () => {
                  setLocalError(null);
                  try {
                    await connect(w.id);
                  } catch (e: any) {
                    setLocalError(e?.message || "Connection rejected.");
                  }
                }}
                className="focus:bg-main_gray cursor-pointer text-sm rounded py-2"
              >
                Connect {w.name}
              </DropdownMenuItem>
            ))
          ) : (
            <div className="px-2 py-2 text-xs text-slate-300 space-y-2">
              <p>No Solana wallet extension detected in this browser.</p>
              <div className="flex flex-col gap-1 text-violet-300 underline">
                <a href="https://phantom.app/" target="_blank" rel="noopener noreferrer">
                  Install Phantom
                </a>
                <a href="https://solflare.com/" target="_blank" rel="noopener noreferrer">
                  Install Solflare
                </a>
                <a href="https://backpack.app/" target="_blank" rel="noopener noreferrer">
                  Install Backpack
                </a>
              </div>
            </div>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      {localError || error ? (
        <span className="mt-1 text-[11px] text-red-300 max-w-[240px] truncate" role="alert">
          {localError || error}
        </span>
      ) : null}
    </div>
  );
}
