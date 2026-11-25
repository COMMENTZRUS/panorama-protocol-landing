"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { OfferType } from "@/types/offers";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAlertsService } from "@/components/services/useAlertsService";
import { MARKETPLACE_LISTING_SYMBOL } from "@/lib/marketplaceDisplay";
import { useDispatch, useSelector } from "react-redux";
import { walletSignin } from "@/utils";
import { setSigninMessage } from "@/store";
import { StoreStateType } from "@/types/store";
import { useAccountVerify, useSolanaWallet } from "@/hooks";
import { buildSolanaExplorerAddressUrl } from "@/web3/config";
import {
  isNonZeroSolanaAddress,
  isValidPositiveSolAmount,
  sanitizeNavHref,
} from "@/lib/security";

type OfferItemProps = {
  offer: OfferType;
  deploymentId?: string | null;
  purchase: (offer: OfferType, durationSeconds: bigint) => Promise<void> | void;
  remove: (offerId: string) => Promise<void> | void;
  setRemoveOfferId: (offerId: string | null) => void;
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
  const { address, connected, cluster, signMessage } = useSolanaWallet();
  const { setErrorAlert } = useAlertsService();

  const { isAuth, nonce } = useSelector((state: StoreStateType) => state.auth);
  const [busy, setBusy] = useState(false);

  const { mutateAsync: verifyAccountAsync } = useAccountVerify(
    address,
    null,
    undefined
  );

  const safeReserveHref = sanitizeNavHref(offer.panoramaReserveUrl);
  const safeSourceHref = sanitizeNavHref(offer.sourceUrl);
  const isExternalSource = Boolean(
    safeSourceHref && /^https?:\/\//i.test(safeSourceHref)
  );
  const beneficiaryExplorerUrl = isNonZeroSolanaAddress(offer.beneficiary)
    ? buildSolanaExplorerAddressUrl(offer.beneficiary, cluster)
    : null;

  const buyOffer = async (item: OfferType) => {
    if (item.purchaseOnChain === false) {
      return;
    }
    if (!connected || !address || !isNonZeroSolanaAddress(address)) {
      setErrorAlert("No Wallet Connection", "Connect a Solana wallet before purchasing.");
      return;
    }
    if (!deploymentId) {
      setErrorAlert(
        "Missing Deployment",
        "No active deployment ID found for your wallet."
      );
      return;
    }
    if (!isValidPositiveSolAmount(item.price)) {
      setErrorAlert(
        "Invalid Price",
        "Offer price is not a valid positive SOL amount."
      );
      return;
    }
    try {
      setBusy(true);
      const parsedTerm = Number(item.term);
      const duration =
        Number.isFinite(parsedTerm) && parsedTerm > 0
          ? BigInt(Math.floor(parsedTerm))
          : BigInt(3600);
      await purchase(item, duration);
    } catch (e: any) {
      setErrorAlert(
        "Purchase Failed",
        e?.message || "Solana purchase transaction failed."
      );
    } finally {
      setBusy(false);
    }
  };

  const removeOffer = async (item: OfferType) => {
    if (!connected || !address || !isNonZeroSolanaAddress(address)) {
      setErrorAlert(
        "No Wallet Connection",
        "Connect a Solana wallet before removing an offer."
      );
      return;
    }

    setRemoveOfferId(item.id);
    setBusy(true);
    try {
      if (!isAuth) {
        const { message, signature } = await walletSignin(
          nonce,
          address,
          signMessage,
          cluster
        );
        dispatch(setSigninMessage(message));
        await verifyAccountAsync({
          account_address: address,
          message,
          signature,
        });
      }
      await remove(item.id);
    } catch (e: any) {
      setRemoveOfferId(null);
      setErrorAlert(
        "Remove Failed",
        e?.message || "Could not authenticate or remove offer on Solana."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      id={`offer-${offer.id}`}
      className="w-full min-w-0 max-w-[380px] group flex flex-col items-center rounded-md overflow-hidden gap-x-8 bg-main_color cursor-pointer transition py-4 px-4 sm:px-8 shadow-[rgba(0,0,0,0.14)_0_0.125rem_0.125rem_0,rgba(0,0,0,0.2)_0_0.1875rem_0.0625rem_-0.125rem,rgba(0,0,0,0.12)_0_0.0625rem_0.3125rem_0]"
    >
      <div className="flex flex-col items-start w-full pt-4 gap-y-1">
        {offer.sourceLabel ? (
          <p className="text-xs font-semibold uppercase tracking-wide text-violet-300 pb-1">
            {offer.sourceLabel}
          </p>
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
          Beneficiary:{" "}
          {beneficiaryExplorerUrl ? (
            <a
              href={beneficiaryExplorerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-violet-300 underline"
            >
              {offer.beneficiary}
            </a>
          ) : (
            offer.beneficiary
          )}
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
            ? "Unlimited Duration Access"
            : `Term: ${offer.term}s Access`}
        </p>
        <p className="truncate w-full pb-4">{`${
          offer.term === "0" ? "Access Price" : "Term Access Price"
        }: ${offer.price} ${MARKETPLACE_LISTING_SYMBOL}`}</p>
      </div>
      <div className="flex justify-center w-full">
        {pathname === "/marketplace/offers" && (
          <Button
            className="hover:bg-main_gray"
            variant={"outline"}
            disabled={busy}
            onClick={() => void removeOffer(offer)}
          >
            {busy ? "Removing…" : "Remove"}
          </Button>
        )}
        {pathname === "/marketplace" &&
          (offer.purchaseOnChain === false ? (
            <div className="flex w-full flex-col gap-2 items-stretch">
              {safeReserveHref ? (
                <Button
                  className="bg-violet-600 text-white hover:bg-violet-500"
                  variant="default"
                  asChild
                >
                  <Link href={safeReserveHref}>
                    {offer.panoramaReserveLabel ?? "Buy on Panorama"}
                  </Link>
                </Button>
              ) : null}
              {safeSourceHref ? (
                <Button className="hover:bg-main_gray" variant="outline" asChild>
                  {isExternalSource ? (
                    <a
                      href={safeSourceHref}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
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
            <Button
              className="hover:bg-main_gray"
              variant={"outline"}
              disabled={busy}
              onClick={() => void buyOffer(offer)}
            >
              {busy ? "Submitting…" : "Buy with SOL"}
            </Button>
          ))}
      </div>
    </div>
  );
}
