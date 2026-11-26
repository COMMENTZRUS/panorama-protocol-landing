export type GrantType = {
  grantorDeploymentId: any;
  dataId: any;
  expires: number | string;
  requiredFlags: any;
  readRoles: any;
  /** Solana AccessGrant PDA address when loaded on-chain. */
  grantPda?: string;
  /** Partner display name for catalog grants. */
  sourceLabel?: string;
  /** Link to the live grant / product context. */
  sourceUrl?: string;
  /** Read-only catalog grant (not from on-chain AccessGrant PDAs). */
  catalogOnly?: boolean;
};
