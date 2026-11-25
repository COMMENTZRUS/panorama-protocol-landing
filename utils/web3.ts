import { SiweMessage } from "siwe";
import { isAddress } from "ethers";
import { chainId } from "@/web3/config";

const SIWE_TTL_MS = 10 * 60 * 1000;

export const walletSignin = async (
  nonce: string,
  address: `0x${string}` | undefined,
  signMessage: Function
) => {
  if (!address || !isAddress(address)) {
    throw new Error("A valid connected wallet address is required to sign in.");
  }
  if (!nonce || typeof nonce !== "string" || nonce.trim().length < 8) {
    throw new Error("A valid server nonce is required before signing.");
  }

  const now = new Date();
  const expirationTime = new Date(now.getTime() + SIWE_TTL_MS).toISOString();

  const messageRaw = new SiweMessage({
    domain: window.location.host,
    address,
    statement: "Sign in to Panorama Protocol Marketplace",
    uri: window.location.origin,
    version: "1",
    chainId,
    nonce: nonce.trim(),
    issuedAt: now.toISOString(),
    expirationTime,
  });
  const message = messageRaw.prepareMessage();
  await signMessage({ message });
  return message;
};
