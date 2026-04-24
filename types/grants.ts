export type GrantType = {
  grantorDeploymentId: any;
  dataId: any;
  expires: number | string;
  requiredFlags: any;
  readRoles: any;
  /** Partner display name for catalog grants. */
  sourceLabel?: string;
  /** Link to the live grant / product context. */
  sourceUrl?: string;
  /** Read-only catalog grant (not from AccessRegistry events). */
  catalogOnly?: boolean;
};
