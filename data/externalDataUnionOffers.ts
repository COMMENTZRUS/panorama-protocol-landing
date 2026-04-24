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
    beneficiary: "Comment Protocol × Panorama (reference slot)",
    title: "Comment Protocol — “under the stars” display placement (300×250)",
    description:
      "Hero/stars region on commentprotocol.com: IAB medium rectangle (300×250) below the starfield story. Embed uses the static HTML we ship in this repo; flight booking and settlement run through Panorama when wired to market-api + contracts. Streaming / video pods are not interchangeable with this web display unit — treat CTV as separate inventory.",
    requiredFlags: "display,web,300x250,comment-protocol-home,stars-region",
    readRoles: "buyer,publisher",
    term: "0",
    price: "120",
    purchaseOnChain: false,
    sourceLabel: "Comment Protocol",
    sourceUrl: "https://commentprotocol.com",
    panoramaReserveUrl:
      "/marketplace?placement=catalog-commentprotocol-stars-hero-display-300x250",
    panoramaReserveLabel: "Buy on Panorama",
  },
  {
    id: "catalog-commentprotocol-thread-nike.com",
    deploymentId: "external-comment-protocol",
    beneficiary: "Comment Protocol (public thread)",
    title: "Comment Protocol — nike.com discussion union",
    description:
      "Live Comment Protocol thread on nike.com: public comment space with prize-pool mechanics for domain-scoped discussion. Opens the real thread on commentprotocol.com (member counts and pool values update on their site).",
    requiredFlags: "comment-protocol,domain-thread,public-index",
    readRoles: "viewer,curator",
    term: "0",
    price: "0",
    purchaseOnChain: false,
    sourceLabel: "Comment Protocol",
    sourceUrl: "https://commentprotocol.com/thread/nike.com",
  },
  {
    id: "catalog-commentprotocol-thread-theblockcrypto.com",
    deploymentId: "external-comment-protocol",
    beneficiary: "Comment Protocol (public thread)",
    title: "Comment Protocol — theblockcrypto.com discussion union",
    description:
      "Live thread for theblockcrypto.com on Comment Protocol’s universal comment layer — same domain-scoped rewards model as other active domains listed on their homepage.",
    requiredFlags: "comment-protocol,domain-thread,public-index",
    readRoles: "viewer,curator",
    term: "0",
    price: "0",
    purchaseOnChain: false,
    sourceLabel: "Comment Protocol",
    sourceUrl: "https://commentprotocol.com/thread/theblockcrypto.com",
  },
  {
    id: "catalog-commentprotocol-product",
    deploymentId: "external-comment-protocol",
    beneficiary: "Comment Protocol",
    title: "Comment Protocol — domain-scoped comment + prize pools",
    description:
      "Product surface: start a discussion on any domain, attach a prize pool, and deploy rewards (their site advertises a small fixed SOL amount to birth a new comment space). Useful as a real adjacent data union for UGC and publisher inventory stories in Panorama.",
    requiredFlags: "comment-protocol,product-home,ugc-rewards",
    readRoles: "operator,analyst",
    term: "0",
    price: "0",
    purchaseOnChain: false,
    sourceLabel: "Comment Protocol",
    sourceUrl: "https://commentprotocol.com",
  },
  {
    id: "catalog-topnews-network-display-300x250",
    deploymentId: "external-topnews-network",
    beneficiary: "TopNews Network × Panorama (display 300×250)",
    title: "TopNews Network — hero display placement (300×250)",
    description:
      "Public marketing / feed surfaces on topnews.network: reserve this IAB medium rectangle for Panorama-backed display, same ingest + analytics keys as the live demo board on panoramaprotocol.com/demo.",
    requiredFlags: "display,web,300x250,topnews-network,hero",
    readRoles: "buyer,publisher",
    term: "0",
    price: "95",
    purchaseOnChain: false,
    sourceLabel: "TopNews Network",
    sourceUrl: "https://topnews.network",
    panoramaReserveUrl: "/marketplace?placement=catalog-topnews-network-display-300x250",
    panoramaReserveLabel: "Buy on Panorama",
  },
  {
    id: "catalog-topnews-network",
    deploymentId: "external-topnews-network",
    beneficiary: "TopNews Network",
    title: "TopNews Network — discovery / feed union (public site)",
    description:
      "Public TopNews Network marketing surface (topnews.network). Treat as a lightweight real “news discovery” union for demos: link out for the live experience while Panorama marketplace cards stay the single grid.",
    requiredFlags: "topnews-network,public-marketing",
    readRoles: "viewer",
    term: "0",
    price: "0",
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
