"use client";

import { Connection, PublicKey, Transaction } from "@solana/web3.js";
import {
  assertSolanaCluster,
  buildRecordAccessTransaction,
  bytesToHex32,
  getPanoramaMarketProgramId,
  labelToBytes32,
} from "@/lib/onchain/panoramaMarket";
import {
  SolanaCluster,
  buildSolanaExplorerTxUrl,
  panoramaMarketProgramId,
  solanaCluster,
} from "@/web3/config";

export interface RecordAccessReceipt {
  signature: string;
  datasetId: string;
  accessRecordPda: string;
  programId: string;
  cluster: SolanaCluster;
  explorerUrl: string | null;
}

export function getAccessRegistryProgramId(): string {
  return panoramaMarketProgramId;
}

export async function toDatasetId(label: string): Promise<string> {
  const bytes = await labelToBytes32(label);
  return bytesToHex32(bytes);
}

export async function assertExpectedCluster(
  connection: Connection,
  requiredCluster: SolanaCluster = solanaCluster
): Promise<void> {
  await assertSolanaCluster(connection, requiredCluster);
}

export async function recordAccess(params: {
  connection: Connection;
  publicKey: PublicKey;
  sendTransaction: (transaction: Transaction) => Promise<string>;
  datasetLabel: string;
  cluster?: SolanaCluster;
}): Promise<RecordAccessReceipt> {
  const activeCluster = params.cluster ?? solanaCluster;
  const { transaction, datasetIdHex, accessRecordPda } =
    await buildRecordAccessTransaction({
      connection: params.connection,
      user: params.publicKey,
      datasetLabel: params.datasetLabel,
      cluster: activeCluster,
    });

  const signature = await params.sendTransaction(transaction);
  return {
    signature,
    datasetId: datasetIdHex,
    accessRecordPda: accessRecordPda.toBase58(),
    programId: getPanoramaMarketProgramId().toBase58(),
    cluster: activeCluster,
    explorerUrl: buildSolanaExplorerTxUrl(signature, activeCluster),
  };
}
