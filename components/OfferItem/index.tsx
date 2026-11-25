"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { OfferType } from "@/types/offers";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAlertsService } from "@/components/services/useAlertsService";
import { useAccount, useNetwork, useSignMessage } from "wagmi";
import { parseEther } from "ethers";
import { MARKETPLACE_LISTING_SYMBOL } from "@/lib/marketplaceDisplay";
import { useDispatch, useSelector } from "react-redux";
import { walletSignin } from "@/utils";
import { setSigninMessage } from "@/store";
import { StoreStateType } from "@/types/store";
import { useAccountVerify } from "@/hooks";
import { chainId as expectedChainId } from "@/web3/config";
import {
  isValidPositiveDecimal,
  sanitizeNavHref,
} from "@/lib/security";

type OfferItemProps = {
  offer: OfferType;
  deploymentId?: string | null;
  purchase: Function;
  remove: Function;
  setRemoveOfferId: Function;
};

export default function OfferItem({
  offer,
  deploymentId,
  purchase,
  remove,
  setRemoveOfferId,
}: OfferItemProps) {
  const dispatch = useDispatch();
  const pathname = usePathname();
  const { address } = useAccount();
  const { chain } = useNetwork();
  const {
    data: signMessageData,
    signMessage,
    error: signError,
  } = useSignMessage();
  const { setErrorAlert } = useAlertsService();

  const { isAuth, nonce, signinMessage } = useSelector(
    (state: StoreStateType) => state.auth
  );

  const [isSigning, setIsSigning] = useState(false);
  const [selectedOfferId, setSelectedOfferId] = useState<string | null>(null);

  const safeReserveHref = sanitizeNavHref(offer.panoramaReserveUrl);
  const safeSourceHref = sanitizeNavHref(offer.sourceUrl);
  const isExternalSource = Boolean(safeSourceHref && /^https?:\/\//i.test(safeSourceHref));

  const buyOffer = async (item: OfferType) => {
    if (item.purchaseOnChain === false) {
      return;
    }
    if (!address) {
      setErrorAlert("No Wallet Connection", "The wallet is not connected.");
      return;
    }
    if (!chain || chain.id !== expectedChainId) {
      setErrorAlert(
        "Wrong Network",
        `Please switch your wallet to chainId ${expectedChainId} before purchasing.`
      );
      return;
    }
    if (!deploymentId) {
      setErrorAlert("Missing Deployment", "No active deployment ID found for your wallet.");
      return;
    }
    if (!isValidPositiveDecimal(item.price)) {
      setErrorAlert("Invalid Price", "Offer price is invalid and cannot be purchased.");
      return;
    }
    try {
      const duration = item.term === "0" ? 0 : 3600;
      await purchase({
        args: [[item.id], deploymentId, BigInt(duration)],
        from: address,
        value: parseEther(item.price.trim()),
      });
    } catch (e: any) {
      setErrorAlert("Purchase Failed", e?.shortMessage || e?.message || "Transaction failed.");
    }
  };

  const removeOffer = async (item: OfferType) => {
    if (!address) {
      setErrorAlert("No Wallet Connection", "The wallet is not connected.");
      return;
    }
    if (!chain || chain.id !== expectedChainId) {
      setErrorAlert(
        "Wrong Network",
        `Please switch your wallet to chainId ${expectedChainId} before removing an offer.`
      );
      return;
    }
    setRemoveOfferId(item.id);
    if (isAuth) {
      await remove({ args: [item.id] });
    } else {
      try {
        setSelectedOfferId(item.id);
        const message = await walletSignin(nonce, address, signMessage);
        dispatch(setSigninMessage(message));
        setIsSigning(true);
      } catch (e: any) {
        setRemoveOfferId(null);
        setSelectedOfferId(null);
        setErrorAlert("Authentication Failed", e?.message || "Could not prepare sign-in.");
      }
    }
  };

  const { mutate: verifyAccount } = useAccountVerify(
    address,
    signinMessage,
    signMessageData
  );

  useEffect(() => {
    if (signMessageData && signinMessage) {
      verifyAccount();
    }
  }, [signMessageData, signinMessage]);

  useEffect(() => {
    if (signError) {
      setIsSigning(false);
      setRemoveOfferId(null);
      setSelectedOfferId(null);
    }
  }, [signError]);

  useEffect(() => {
    if (isAuth && isSigning && selectedOfferId) {
      remove({ args: [selectedOfferId] });
      setIsSigning(false);
      setSelectedOfferId(null);
    }
  }, [isAuth, isSigning, selectedOfferId]);

  return (
    <div
      id={`offer-${offer.id}`}
      className="w-full min-w-0 max-w-[380px] group flex flex-col items-center rounded-md overflow-hidden gap-x-8 bg-main_color cursor-pointer transition py-4 px-4 sm:px-8 shadow-[rgba(0,0,0,0.14)_0_0.125rem_0.125rem_0,rgba(0,0,0,0.2)_0_0.1875rem_0.0625rem_-0.125rem,rgba(0,0,0,0.12)_0_0.0625rem_0.3125rem_0]"
    >
      <div className="flex flex-col items-start w-full pt-4 gap-y-1">
        {offer.sourceLabel ? (
          <p className="text-xs font-semibold uppercase tracking-wide text-violet-300 pb-1">{offer.sourceLabel}</p>
        ) : null}
        {offer.title ? (
          <p className="truncate w-full pb-4">{offer.title}</p>
        ) : (
          <p className="text-slate-500 text-sm pb-4 w-full">No Title</p>
        )}
        {offer.description ? (
          <p className="text-slate-300 text-sm pb-4 w-full min-w-0 break-words">
            {offer.description}
          </p>
        ) : (
          <p className="text-slate-500 text-sm pb-4 w-full">No Description</p>
        )}
        <p className="text-slate-300 text-sm pb-4 w-full truncate">
          Beneficiary: {offer.beneficiary}
        </p>
        <p className="text-slate-300 text-sm pb-4 w-full truncate">
          Private, Anon, Meta
        </p>
        <p className="truncate w-full pb-4">Offer ID: {offer.id}</p>
        <p className="truncate w-full pb-4">
          Deployment ID: {offer.deploymentId}
        </p>
        <p className="text-slate-300 text-sm pb-4 w-full truncate">
          {offer.term === "0"
            ? "Unlimted Duration Access"
            : "Limited Duration Access"}
        </p>
        <p className="truncate w-full pb-4">{`${
          offer.term === "0"
            ? "Unlimited Access Price"
            : "Access Per Second Price"
        }: ${offer.price} ${MARKETPLACE_LISTING_SYMBOL}`}</p>
      </div>
      <div className="flex justify-center w-full">
        {pathname === "/marketplace/offers" && (
          <Button
            className="hover:bg-main_gray"
            variant={"outline"}
            onClick={() => removeOffer(offer)}
          >
            Remove
          </Button>
        )}
        {pathname === "/marketplace" &&
          (offer.purchaseOnChain === false ? (
            <div className="flex w-full flex-col gap-2 items-stretch">
              {safeReserveHref ? (
                <Button className="bg-violet-600 text-white hover:bg-violet-500" variant="default" asChild>
                  <Link href={safeReserveHref}>{offer.panoramaReserveLabel ?? "Buy on Panorama"}</Link>
                </Button>
              ) : null}
              {safeSourceHref ? (
                <Button className="hover:bg-main_gray" variant="outline" asChild>
                  {isExternalSource ? (
                    <a href={safeSourceHref} target="_blank" rel="noopener noreferrer">
                      Open {offer.sourceLabel ?? "partner site"}
                    </a>
                  ) : (
                    <Link href={safeSourceHref}>
                      Open {offer.sourceLabel ?? "partner site"}
                    </Link>
                  )}
                </Button>
              ) : null}
              {!safeReserveHref && !safeSourceHref ? (
                <Button className="hover:bg-main_gray" variant="outline" disabled>
                  Catalog listing
                </Button>
              ) : null}
            </div>
          ) : (
            <Button className="hover:bg-main_gray" variant={"outline"} onClick={() => buyOffer(offer)}>
              Buy
            </Button>
          ))}
      </div>
    </div>
  );
}
