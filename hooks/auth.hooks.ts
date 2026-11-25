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
  account_address: `0x${string}` | undefined,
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
                nonce: "dev-nonce",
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

export const useAccountVerify = (
  account_address: `0x${string}` | undefined,
  message: string | null,
  signature: `0x${string}` | undefined,
  options?: {}
) => {
  const dispatch = useDispatch();
  return useMutation(
    "AccountVerify",
    () => {
      if (DEV_BYPASS_AUTH) {
        return Promise.resolve({
          data: {
            data: {
              attributes: {
                access_token: "dev-access-token",
                account_address,
              },
            },
          },
        });
      }
      if (!account_address || !message || !signature) {
        return Promise.reject(
          "No account_address, message or signature provided!"
        );
      }
      const payload: AccountVerifyPayload = {
        data: {
          type: "market_accounts",
          attributes: {
            account_address,
            message,
            signature,
          },
        },
      };
      return apiAccountVerify(payload);
    },
    {
      onError: () => {
        dispatch(setIsAuth(false));
      },
      onSuccess: (result: any) => {
        const accessToken = result?.data?.data?.attributes?.access_token;
        const verifiedAddress =
          result?.data?.data?.attributes?.account_address || account_address;
        if (accessToken && typeof accessToken === "string") {
          setApiAuthSession(accessToken, verifiedAddress);
          dispatch(setIsAuth(true));
        } else {
          dispatch(setIsAuth(false));
        }
      },
      ...options,
    }
  );
};
