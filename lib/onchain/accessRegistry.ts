"use client";

import { ethers } from "ethers";
import { chainId as expectedChainId } from "@/web3/config";

const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000";

export const ACCESS_REGISTRY_ABI = [
  {
    inputs: [
      { internalType: "bytes32", name: "datasetId", type: "bytes32" },
      { internalType: "address", name: "user", type: "address" },
    ],
    name: "recordAccess",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: "bytes32", name: "datasetId", type: "bytes32" },
      { indexed: true, internalType: "address", name: "user", type: "address" },
      { indexed: false, internalType: "uint256", name: "blockTime", type: "uint256" },
    ],
    name: "AccessRecorded",
    type: "event",
  },
];

export function getAccessRegistryAddress(): string | undefined {
  const configured = (process.env.NEXT_PUBLIC_ACCESS_REGISTRY_ADDRESS || "").trim();
  if (!configured || !ethers.isAddress(configured) || configured.toLowerCase() === ZERO_ADDRESS) {
    return undefined;
  }
  return ethers.getAddress(configured);
}

export function toDatasetId(label: string): string {
  const trimmed = label.trim();
  if (!trimmed) {
    throw new Error("Dataset label must not be empty");
  }
  return ethers.id(trimmed);
}

export async function assertExpectedChain(
  provider: ethers.Provider | null | undefined,
  requiredChainId: number = expectedChainId
): Promise<void> {
  if (!provider) {
    throw new Error("Wallet provider unavailable");
  }
  const network = await provider.getNetwork();
  if (network.chainId !== BigInt(requiredChainId)) {
    throw new Error(
      `Wrong network connected (chainId ${network.chainId.toString()}). Please switch your wallet to chainId ${requiredChainId}.`
    );
  }
}

export async function recordAccess(
  signer: ethers.Signer,
  datasetLabel: string,
  userAddress?: string
): Promise<ethers.TransactionReceipt> {
  const address = getAccessRegistryAddress();
  if (!address) {
    throw new Error("Valid NEXT_PUBLIC_ACCESS_REGISTRY_ADDRESS is not configured");
  }

  await assertExpectedChain(signer.provider, expectedChainId);

  const recipient = userAddress ?? (await signer.getAddress());
  if (!ethers.isAddress(recipient) || recipient.toLowerCase() === ZERO_ADDRESS) {
    throw new Error("Invalid recipient wallet address");
  }

  const contract = new ethers.Contract(address, ACCESS_REGISTRY_ABI, signer);
  const datasetId = toDatasetId(datasetLabel);
  const tx = await contract.recordAccess(datasetId, ethers.getAddress(recipient));
  const receipt = await tx.wait();
  if (!receipt) {
    throw new Error("Transaction receipt was not confirmed");
  }
  return receipt as ethers.TransactionReceipt;
}
