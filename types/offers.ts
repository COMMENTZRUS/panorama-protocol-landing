export type OfferType = {
  id: string;
  title: string;
  description: string;
  price: string;
  deploymentId: string;
  beneficiary: string;
  requiredFlags: string;
  readRoles?: string;
  term: string;
  bid?: number;
  qualityScore?: number;
  campaignId?: string;
  /** Off-chain catalog row: hide on-chain Buy and show `sourceUrl` instead. */
  purchaseOnChain?: boolean;
  /** Short partner name for badges and CTA copy. */
  sourceLabel?: string;
  /** Canonical page for this listing (Comment Protocol thread, TopNews home, etc.). */
  sourceUrl?: string;
  /** In-app path (e.g. `/marketplace?placement=…`) for “Buy on Panorama” when `purchaseOnChain` is false. */
  panoramaReserveUrl?: string;
  /** Label for the Panorama reserve CTA (defaults in UI). */
  panoramaReserveLabel?: string;
};

export interface CreateOfferPayload {
  data: {
    type: "market_offers";
    attributes: {
      offer_id: `0x${string}`;
      account_address: `0x${string}`;
      name: string;
      description: string;
    };
  };
}

export type ApiOfferType = {
  type: "market_public_offers";
  id: `0x${string}`;
  attributes: {
    account_address: `0x${string}`;
    name: string;
    description: string;
  };
};
