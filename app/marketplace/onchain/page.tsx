"use client";

import { useState } from "react";
import { recordAccess } from "@/lib/onchain/accessRegistry";
import { useSolanaWallet } from "@/hooks";
import {
  buildSolanaExplorerAddressUrl,
  panoramaMarketProgramId,
  solanaCluster,
} from "@/web3/config";

export default function OnchainDemo(): JSX.Element {
  const { publicKey, connected, connection, cluster, connect, sendTransaction } =
    useSolanaWallet();

  const [label, setLabel] = useState("demo-dataset");
  const [status, setStatus] = useState<string>("");
  const [txExplorerUrl, setTxExplorerUrl] = useState<string | null>(null);
  const [recordPda, setRecordPda] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const programExplorerUrl = buildSolanaExplorerAddressUrl(
    panoramaMarketProgramId,
    solanaCluster
  );

  const handleRecord = async () => {
    setTxExplorerUrl(null);
    setRecordPda(null);
    try {
      const trimmedLabel = label.trim();
      if (!trimmedLabel || trimmedLabel.length > 128) {
        setStatus("Error: Please enter a dataset label (1-128 characters).");
        return;
      }

      setSubmitting(true);
      let activePubkey = publicKey;
      if (!connected || !activePubkey) {
        setStatus("Connecting Solana wallet…");
        activePubkey = await connect();
      }

      setStatus(`Submitting record_access instruction on Solana (${cluster})…`);
      const receipt = await recordAccess({
        connection,
        publicKey: activePubkey,
        sendTransaction,
        datasetLabel: trimmedLabel,
        cluster,
      });

      setTxExplorerUrl(receipt.explorerUrl);
      setRecordPda(receipt.accessRecordPda);
      setStatus(`Confirmed Solana tx: ${receipt.signature}`);
    } catch (e: any) {
      setStatus(`Error: ${e?.message ?? String(e)}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="container mx-auto min-w-0 max-w-full overflow-x-hidden px-4 py-6 sm:px-6">
      <h1 className="text-2xl font-semibold mb-4">
        On-chain Solana Access Receipt
      </h1>
      <p className="text-sm opacity-80 mb-4 max-w-2xl">
        This demo writes an immutable access receipt PDA via{" "}
        <code>record_access</code> on the Panorama Market Anchor program (
        <code>{solanaCluster}</code>):{" "}
        {programExplorerUrl ? (
          <a
            href={programExplorerUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-violet-300 underline font-mono"
          >
            {panoramaMarketProgramId}
          </a>
        ) : (
          <code className="font-mono">{panoramaMarketProgramId}</code>
        )}
        .
      </p>
      <div className="flex flex-wrap gap-2 items-stretch sm:items-center mb-3">
        <input
          className="min-w-0 flex-1 border rounded px-3 py-2 sm:max-w-xs sm:flex-none sm:w-64 text-slate-900"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="dataset label"
          maxLength={128}
        />
        <button
          type="button"
          disabled={submitting}
          className="bg-violet-600 hover:bg-violet-500 disabled:opacity-60 text-white rounded px-4 py-2"
          onClick={() => void handleRecord()}
        >
          {submitting ? "Recording…" : "Record Access on Solana"}
        </button>
      </div>
      <div className="text-sm text-gray-300 break-all">{status}</div>
      {recordPda ? (
        <div className="text-xs text-slate-400 mt-2 break-all">
          AccessRecord PDA: <code className="font-mono">{recordPda}</code>
        </div>
      ) : null}
      {txExplorerUrl ? (
        <div className="mt-2">
          <a
            href={txExplorerUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-emerald-300 underline"
          >
            Inspect transaction on Solana Explorer
          </a>
        </div>
      ) : null}
    </main>
  );
}
