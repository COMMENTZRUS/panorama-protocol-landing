import type { GrantType } from "@/types/grants";
import type { OfferType } from "@/types/offers";

/**
 * Curated “live” data-union style listings sourced from public surfaces
 * (https://commentprotocol.com and https://topnews.network). These are
 * catalog entries for the marketplace UI only — they are not on-chain
 * Panorama offers; use `purchaseOnChain: false` and the in-app link to
 * visit the real product.
 */
export const EXTERNAL_DATA_UNION_OFFERS: OfferType[] = [
  {
    id: "catalog-commentprotocol-stars-hero-display-300x250",
    deploymentId: "external-comment-protocol",
    beneficiary: "Comment Protocol × Panorama",
    title: "Comment Protocol — “Under the Stars” Display Slot (300×250)",
    description:
      "Featured 300×250 banner placement directly below the starfield story on commentprotocol.com. Verified by Proof of Impression with automatic Solana payouts (96.5% direct / 3.5% fee). Video ad pods are booked separately.",
    requiredFlags: "display,web,300x250,comment-protocol-home,stars-region",
    readRoles: "buyer,publisher",
    term: "0",
    price: "0",
    priceLabel: "From $2.50 CPM",
    priceUnit: "Verified display CPM",
    purchaseOnChain: false,
    sourceLabel: "Comment Protocol",
    sourceUrl: "https://commentprotocol.com",
    panoramaReserveUrl: "/saas/advertiser?tab=spaces",
    panoramaReserveLabel: "Bid on This Placement →",
  },
  {
    id: "catalog-commentprotocol-thread-nike.com",
    deploymentId: "external-comment-protocol",
    beneficiary: "Comment Protocol (public thread)",
    title: "Comment Protocol — nike.com Discussion Union",
    description:
      "Live public comment thread for nike.com with community reward pools. Opens the live thread directly on commentprotocol.com.",
    requiredFlags: "comment-protocol,domain-thread,public-index",
    readRoles: "viewer,curator",
    term: "0",
    price: "0",
    priceLabel: "Open Community Pool",
    priceUnit: "Public thread rewards",
    purchaseOnChain: false,
    sourceLabel: "Comment Protocol",
    sourceUrl: "https://commentprotocol.com/thread/nike.com",
  },
  {
    id: "catalog-commentprotocol-thread-theblockcrypto.com",
    deploymentId: "external-comment-protocol",
    beneficiary: "Comment Protocol (public thread)",
    title: "Comment Protocol — theblockcrypto.com Discussion Union",
    description:
      "Live public discussion thread for theblockcrypto.com on Comment Protocol's universal comment layer, sharing domain-scoped community rewards.",
    requiredFlags: "comment-protocol,domain-thread,public-index",
    readRoles: "viewer,curator",
    term: "0",
    price: "0",
    priceLabel: "Open Community Pool",
    priceUnit: "Public thread rewards",
    purchaseOnChain: false,
    sourceLabel: "Comment Protocol",
    sourceUrl: "https://commentprotocol.com/thread/theblockcrypto.com",
  },
  {
    id: "catalog-commentprotocol-product",
    deploymentId: "external-comment-protocol",
    beneficiary: "Comment Protocol",
    title: "Comment Protocol — Domain Comment & Reward Pools",
    description:
      "Start a public comment space on any domain and attach verified reward pools. Pairs directly with Panorama ads and automatic revenue splits for sites, authors, and top commenters.",
    requiredFlags: "comment-protocol,product-home,ugc-rewards",
    readRoles: "operator,analyst",
    term: "0",
    price: "0",
    priceLabel: "Open Community Pool",
    priceUnit: "Attach custom split pool",
    purchaseOnChain: false,
    sourceLabel: "Comment Protocol",
    sourceUrl: "https://commentprotocol.com",
  },
  {
    id: "catalog-topnews-network-display-300x250",
    deploymentId: "external-topnews-network",
    beneficiary: "TopNews Network × Panorama",
    title: "TopNews Network — Hero Display Placement (300×250)",
    description:
      "Featured 300×250 display banner on topnews.network, powered by live Panorama Proof of Impression verification and automatic 96.5% / 3.5% payouts.",
    requiredFlags: "display,web,300x250,topnews-network,hero",
    readRoles: "buyer,publisher",
    term: "0",
    price: "0",
    priceLabel: "From $3.50 CPM",
    priceUnit: "Verified display CPM",
    purchaseOnChain: false,
    sourceLabel: "TopNews Network",
    sourceUrl: "https://topnews.network",
    panoramaReserveUrl: "/saas/advertiser?tab=spaces",
    panoramaReserveLabel: "Bid on This Placement →",
  },
  {
    id: "catalog-topnews-network",
    deploymentId: "external-topnews-network",
    beneficiary: "TopNews Network",
    title: "TopNews Network — Discovery & News Feed Union",
    description:
      "Live news discovery feed on topnews.network contributing zero-PII trends into FTDP Data Unions ($0.15 USDC/query, 24h pass $12) alongside Panorama display ads.",
    requiredFlags: "topnews-network,public-marketing",
    readRoles: "viewer",
    term: "0",
    price: "0",
    priceLabel: "$0.15 / query",
    priceUnit: "x402 USDC · 24h pass $12",
    purchaseOnChain: false,
    sourceLabel: "TopNews Network",
    sourceUrl: "https://topnews.network",
  },
];

export const EXTERNAL_DATA_UNION_GRANTS: GrantType[] = [
  {
    dataId: "catalog:commentprotocol:active-domain-threads",
    grantorDeploymentId: "comment-protocol",
    requiredFlags: "public-thread-index,prize-pool-metadata",
    readRoles: "analyst,optimizer-preview",
    expires: "0",
    sourceLabel: "Comment Protocol",
    sourceUrl: "https://commentprotocol.com",
    catalogOnly: true,
  },
  {
    dataId: "catalog:topnews:network-public-surface",
    grantorDeploymentId: "topnews-network",
    requiredFlags: "discovery-feed,public-surface",
    readRoles: "viewer",
    expires: "0",
    sourceLabel: "TopNews Network",
    sourceUrl: "https://topnews.network",
    catalogOnly: true,
  },
];

/**
 * Marketplace home merge order:
 * 1. Partner / public-surface catalog (Comment Protocol, TopNews) — always first.
 * 2. On-chain or API `publicOffers` when present (deduped by id).
 * 3. Streamy OS / UGC demo rows — always appended so dummy inventory stays visible below partners
 *    even when the contract already has listings.
 */
export function mergeHomeOffersWithCatalog(
  publicOffers: OfferType[] | null,
  dummyOffers: OfferType[]
): OfferType[] {
  const out: OfferType[] = [...EXTERNAL_DATA_UNION_OFFERS];
  const seen = new Set(out.map((o) => o.id));

  const chain = Array.isArray(publicOffers) ? publicOffers : [];
  for (const o of chain) {
    if (!seen.has(o.id)) {
      out.push(o);
      seen.add(o.id);
    }
  }

  for (const o of dummyOffers) {
    if (!seen.has(o.id)) {
      out.push(o);
      seen.add(o.id);
    }
  }

  return out;
}

export function mergeGrantsWithCatalog(live: GrantType[] | null | undefined, dummy: GrantType[]): GrantType[] {
  const out: GrantType[] = [...EXTERNAL_DATA_UNION_GRANTS];
  const seen = new Set(out.map((g) => String(g.dataId)));
  const rest = live && live.length > 0 ? live : dummy;
  for (const g of rest) {
    const id = String(g.dataId);
    if (!seen.has(id)) {
      out.push(g);
      seen.add(id);
    }
  }
  return out;
}
