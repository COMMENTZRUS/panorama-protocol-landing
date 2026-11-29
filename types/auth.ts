export interface AccountNoncePayload {
  data: {
    type: "market_accounts";
    attributes: {
      account_address: string;
    };
  };
}

export interface AccountVerifyPayload {
  data: {
    type: "market_accounts";
    attributes: {
      account_address: string;
      message: string | null;
      signature: string;
      requested_role?: string;
    };
  };
}
