"use client";

import { useMutation } from "react-query";
import { apiAccountVerify, apiAccountNonce } from "@/network/auth.network";
import { setApiAuthSession } from "@/lib/apiClient";
import { isDevBypassAuthEnabled } from "@/lib/security";
import { AccountVerifyPayload, AccountNoncePayload } from "@/types/auth";
import { useDispatch } from "react-redux";
import { setIsAuth, setNonce } from "@/store";

const DEV_BYPASS_AUTH = isDevBypassAuthEnabled();

export const useAccountNonce = (
  account_address: string | undefined,
  options?: {}
) => {
  const dispatch = useDispatch();
  return useMutation(
    "AccountNonce",
    () => {
      if (DEV_BYPASS_AUTH) {
        return Promise.resolve({
          data: {
            data: {
              attributes: {
                nonce: "dev-nonce-solana-1234",
              },
            },
          },
        });
      }
      if (!account_address) {
        return Promise.reject("No account_address provided!");
      }
      const payload: AccountNoncePayload = {
        data: {
          type: "market_accounts",
          attributes: {
            account_address,
          },
        },
      };
      return apiAccountNonce(payload);
    },
    {
      onError: () => {
        dispatch(setNonce(""));
      },
      onSuccess: (result: any) => {
        const nonce = result?.data?.data?.attributes?.nonce;
        if (nonce) {
          dispatch(setNonce(nonce));
        }
      },
      ...options,
    }
  );
};

export interface AccountVerifyOverrides {
  account_address?: string;
  message?: string | null;
  signature?: string;
  requested_role?: string;
}

export const useAccountVerify = (
  account_address: string | undefined,
  message: string | null,
  signature: string | undefined,
  options?: {}
) => {
  const dispatch = useDispatch();
  return useMutation(
    "AccountVerify",
    (overrides?: AccountVerifyOverrides) => {
      const targetAddress = overrides?.account_address ?? account_address;
      const targetMessage = overrides?.message ?? message;
      const targetSignature = overrides?.signature ?? signature;
      const requestedRole = overrides?.requested_role ?? "self_serve";

      if (DEV_BYPASS_AUTH) {
        return Promise.resolve({
          data: {
            data: {
              attributes: {
                access_token: "dev-access-token",
                account_address: targetAddress,
                role: requestedRole,
              },
            },
          },
        });
      }
      if (!targetAddress || !targetMessage || !targetSignature) {
        return Promise.reject(
          "No account_address, message or signature provided!"
        );
      }
      const payload: AccountVerifyPayload = {
        data: {
          type: "market_accounts",
          attributes: {
            account_address: targetAddress,
            message: targetMessage,
            signature: targetSignature,
            requested_role: requestedRole,
          },
        },
      };
      return apiAccountVerify(payload);
    },
    {
      onError: () => {
        dispatch(setIsAuth(false));
      },
      onSuccess: (result: any, overrides?: AccountVerifyOverrides) => {
        const attrs = result?.data?.data?.attributes;
        const accessToken = attrs?.access_token;
        const verifiedAddress =
          attrs?.account_address || overrides?.account_address || account_address;
        if (accessToken && typeof accessToken === "string") {
          setApiAuthSession(accessToken, verifiedAddress, {
            role: typeof attrs?.role === "string" ? attrs.role : null,
            creatorId: typeof attrs?.creator_id === "string" ? attrs.creator_id : null,
          });
          dispatch(setIsAuth(true));
        } else {
          dispatch(setIsAuth(false));
        }
      },
      ...options,
    }
  );
};
