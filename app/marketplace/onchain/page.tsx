"use client";

import { useState } from "react";
import { ethers } from "ethers";
import { assertExpectedChain, recordAccess } from "@/lib/onchain/accessRegistry";
import { chainId as expectedChainId } from "@/web3/config";

export default function OnchainDemo(): JSX.Element {
  const [label, setLabel] = useState("demo-dataset");
  const [status, setStatus] = useState<string>("");

  const handleRecord = async () => {
    try {
      const trimmedLabel = label.trim();
      if (!trimmedLabel || trimmedLabel.length > 128) {
        setStatus("Error: Please enter a dataset label (1-128 characters).");
        return;
      }
      if (typeof window === "undefined" || !(window as any).ethereum) {
        setStatus("Error: No injected Web3 wallet detected.");
        return;
      }
      setStatus("Connecting wallet…");
      const provider = new ethers.BrowserProvider((window as any).ethereum);
      await assertExpectedChain(provider, expectedChainId);
      const signer = await provider.getSigner();
      setStatus("Submitting on-chain receipt…");
      const receipt = await recordAccess(signer, trimmedLabel);
      setStatus(`Recorded at tx: ${receipt.hash}`);
    } catch (e: any) {
      setStatus(`Error: ${e?.message ?? String(e)}`);
    }
  };

  return (
    <main className="container mx-auto min-w-0 max-w-full overflow-x-hidden px-4 py-6 sm:px-6">
      <h1 className="text-2xl font-semibold mb-4">On-chain Access Receipt (Phase 1)</h1>
      <p className="text-sm opacity-80 mb-4">
        This demo writes a minimal access receipt to the AccessRegistry contract on chainId{" "}
        <code>{expectedChainId}</code>. Configure
        <code className="mx-1">NEXT_PUBLIC_ACCESS_REGISTRY_ADDRESS</code> to enable.
      </p>
      <div className="flex flex-wrap gap-2 items-stretch sm:items-center mb-3">
        <input
          className="min-w-0 flex-1 border rounded px-3 py-2 sm:max-w-xs sm:flex-none sm:w-64"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="dataset label"
          maxLength={128}
        />
        <button
          type="button"
          className="bg-blue-600 text-white rounded px-4 py-2"
          onClick={handleRecord}
        >
          Record Access
        </button>
      </div>
      <div className="text-sm text-gray-300 break-all">{status}</div>
    </main>
  );
}
