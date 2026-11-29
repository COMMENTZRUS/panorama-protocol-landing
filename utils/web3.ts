import bs58 from "bs58";
import { isNonZeroSolanaAddress, isValidSolanaSignature } from "@/lib/security";
import { SolanaCluster, solanaCluster } from "@/web3/config";

const SIWS_TTL_MS = 10 * 60 * 1000;

export interface BuildSiwsMessageParams {
  domain: string;
  address: string;
  uri: string;
  cluster?: SolanaCluster;
  nonce: string;
  role?: string;
  statement?: string;
  issuedAt?: string;
  expirationTime?: string;
}

/**
 * Build a deterministic Sign-In With Solana (SIWS) message bound to domain, cluster, nonce, role, and TTL.
 */
export function buildSiwsMessage({
  domain,
  address,
  uri,
  cluster = solanaCluster,
  nonce,
  role = "self_serve",
  statement = "Sign in to Panorama Protocol Marketplace",
  issuedAt,
  expirationTime,
}: BuildSiwsMessageParams): string {
  const cleanDomain = domain.trim();
  const cleanAddress = address.trim();
  const cleanUri = uri.trim();
  const cleanNonce = nonce.trim();
  const cleanRole = role.trim().toLowerCase() || "self_serve";

  if (!cleanDomain) {
    throw new Error("SIWS domain is required.");
  }
  if (!isNonZeroSolanaAddress(cleanAddress)) {
    throw new Error("A valid Solana wallet address is required to build a SIWS message.");
  }
  if (!cleanUri) {
    throw new Error("SIWS URI is required.");
  }
  if (!cleanNonce || cleanNonce.length < 8) {
    throw new Error("A valid server nonce is required before signing.");
  }

  const now = new Date();
  const issued = issuedAt ?? now.toISOString();
  const expires = expirationTime ?? new Date(now.getTime() + SIWS_TTL_MS).toISOString();

  return [
    `${cleanDomain} wants you to sign in with your Solana account:`,
    cleanAddress,
    "",
    statement,
    "",
    `URI: ${cleanUri}`,
    "Version: 1",
    `Chain ID: solana:${cluster}`,
    `Nonce: ${cleanNonce}`,
    `Role: ${cleanRole}`,
    `Issued At: ${issued}`,
    `Expiration Time: ${expires}`,
  ].join("\n");
}

export interface WalletSigninResult {
  message: string;
  signature: string;
  role: string;
}

/**
 * Sign-In With Solana (SIWS) using Ed25519 message signing and Base58 signature encoding.
 */
export const walletSignin = async (
  nonce: string,
  address: string | undefined,
  signMessage: (message: Uint8Array) => Promise<Uint8Array>,
  cluster: SolanaCluster = solanaCluster,
  role: string = "self_serve"
): Promise<WalletSigninResult> => {
  if (!address || !isNonZeroSolanaAddress(address)) {
    throw new Error("A valid connected Solana wallet address is required to sign in.");
  }
  if (!nonce || typeof nonce !== "string" || nonce.trim().length < 8) {
    throw new Error("A valid server nonce is required before signing.");
  }

  const cleanRole = role.trim().toLowerCase() || "self_serve";
  const message = buildSiwsMessage({
    domain: window.location.host,
    address,
    uri: window.location.origin,
    cluster,
    nonce: nonce.trim(),
    role: cleanRole,
  });

  const encodedMessage = new TextEncoder().encode(message);
  const rawSignature = await signMessage(encodedMessage);
  const signature = bs58.encode(rawSignature);

  if (!isValidSolanaSignature(signature)) {
    throw new Error("Wallet returned a malformed Ed25519 signature.");
  }

  return { message, signature, role: cleanRole };
};
