import { isValidSolanaAddress } from "@/lib/security";
import {
  ONCHAIN_MARKET_CACHE_TTL_MS,
  fetchCachedAccessGrantsServer,
  fetchCachedDeploymentsServer,
  fetchCachedOffersServer,
} from "@/lib/server/onchainMarketCache";
import {
  checkProxyRateLimitDistributed,
  extractClientIp,
  isSameOriginRequest,
  sanitizeRpcErrorMessage,
} from "@/lib/server/solanaRpcProxy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function GET(req: Request): Promise<Response> {
  if (!isSameOriginRequest(req, { allowSameOriginGetWithoutOriginHeader: true })) {
    return new Response(JSON.stringify({ error: "cross_origin_rejected" }), {
      status: 403,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      },
    });
  }

  const ip = extractClientIp(req.headers);
  const rl = await checkProxyRateLimitDistributed(ip, Date.now(), undefined, "market");
  if (!rl.allowed) {
    return new Response(JSON.stringify({ error: "rate_limit_exceeded" }), {
      status: 429,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
        "Retry-After": String(rl.retryAfterSec),
      },
    });
  }

  const url = new URL(req.url);
  const kind = (url.searchParams.get("kind") || "offers").trim().toLowerCase();

  if (kind === "deployments" || kind === "grants") {
    const walletRl = await checkProxyRateLimitDistributed(ip, Date.now(), 60, "market_wallet");
    if (!walletRl.allowed) {
      return new Response(JSON.stringify({ error: "rate_limit_exceeded" }), {
        status: 429,
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-store",
          "Retry-After": String(walletRl.retryAfterSec),
        },
      });
    }
  }

  try {
    if (kind === "offers") {
      const result = await fetchCachedOffersServer();
      const isPartial = Boolean(result.partial || result.truncated);
      return new Response(
        JSON.stringify({
          kind: "offers",
          ...result,
          ttlMs: ONCHAIN_MARKET_CACHE_TTL_MS,
        }),
        {
          status: 200,
          headers: {
            "Content-Type": "application/json",
            "Cache-Control": isPartial
              ? "no-store"
              : "public, max-age=15, stale-while-revalidate=30",
          },
        }
      );
    }

    if (kind === "deployments") {
      const owner = (url.searchParams.get("owner") || "").trim();
      if (!isValidSolanaAddress(owner)) {
        return new Response(
          JSON.stringify({ error: "Valid Solana 'owner' public key is required." }),
          { status: 400, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } }
        );
      }
      const result = await fetchCachedDeploymentsServer(owner);
      const isPartial = Boolean(result.partial || result.truncated);
      return new Response(
        JSON.stringify({
          kind: "deployments",
          ...result,
          ttlMs: ONCHAIN_MARKET_CACHE_TTL_MS,
        }),
        {
          status: 200,
          headers: {
            "Content-Type": "application/json",
            "Cache-Control": isPartial ? "no-store" : "private, max-age=15",
          },
        }
      );
    }

    if (kind === "grants") {
      const grantee = (url.searchParams.get("grantee") || "").trim();
      if (!isValidSolanaAddress(grantee)) {
        return new Response(
          JSON.stringify({ error: "Valid Solana 'grantee' public key is required." }),
          { status: 400, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } }
        );
      }
      const result = await fetchCachedAccessGrantsServer(grantee);
      const isPartial = Boolean(result.partial || result.truncated);
      return new Response(
        JSON.stringify({
          kind: "grants",
          ...result,
          ttlMs: ONCHAIN_MARKET_CACHE_TTL_MS,
        }),
        {
          status: 200,
          headers: {
            "Content-Type": "application/json",
            "Cache-Control": isPartial ? "no-store" : "private, max-age=15",
          },
        }
      );
    }

    return new Response(
      JSON.stringify({ error: "Unsupported kind. Expected 'offers', 'deployments', or 'grants'." }),
      { status: 400, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: sanitizeRpcErrorMessage(err, "Failed to query Solana on-chain market accounts"),
      }),
      { status: 502, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } }
    );
  }
}
