"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogOverlay,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import MDInput from "@/components/Elements/MDInput";
import AddCircleIcon from "@mui/icons-material/AddCircleOutlineOutlined";
import { useDispatch, useSelector } from "react-redux";
import { StoreStateType } from "@/types/store";
import { walletSignin } from "@/utils";
import { setSigninMessage } from "@/store";
import { useAccountNonce, useAccountVerify, useCreateOffer, useSolanaWallet } from "@/hooks";
import { MARKETPLACE_LISTING_SYMBOL } from "@/lib/marketplaceDisplay";
import { buildAddOfferTransaction } from "@/lib/onchain/panoramaMarket";
import { buildSolanaExplorerTxUrl } from "@/web3/config";
import {
  isNonZeroSolanaAddress,
  isValidBytes32,
  isValidNonNegativeInt,
  isValidPositiveSolAmount,
} from "@/lib/security";

type AddOfferDialogProps = {
  deploymentId?: string;
};

export default function AddOfferDialog({ deploymentId }: AddOfferDialogProps) {
  const dispatch = useDispatch();
  const { address, publicKey, connection, cluster, signMessage, sendTransaction } =
    useSolanaWallet();

  const { isAuth, nonce } = useSelector((state: StoreStateType) => state.auth);

  const [open, setOpen] = useState(false);
  const [offerTitle, setOfferTitle] = useState("");
  const [offerDescription, setOfferDescription] = useState("");
  const [offerPrice, setOfferPrice] = useState("");
  const [requiredFlags, setRequiredFlags] = useState("1");
  const [readRoles, setReadRoles] = useState("1");
  const [term, setTerm] = useState("86400");
  const [offerId, setOfferId] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [lastExplorerUrl, setLastExplorerUrl] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { mutateAsync: fetchNonceAsync } = useAccountNonce(address);
  const { mutateAsync: verifyAccountAsync } = useAccountVerify(
    address,
    null,
    undefined
  );

  const clearState = useCallback(() => {
    setOfferTitle("");
    setOfferDescription("");
    setOfferPrice("");
    setRequiredFlags("1");
    setReadRoles("1");
    setTerm("86400");
    setSubmitError(null);
  }, []);

  const closeDialog = () => {
    setOpen(false);
    clearState();
  };

  const onNewOfferClick = async () => {
    setSubmitError(null);
    if (isAuth) {
      setOpen(true);
      return;
    }
    try {
      let activeNonce = nonce;
      if (!activeNonce) {
        const nonceResult: any = await fetchNonceAsync();
        activeNonce = nonceResult?.data?.data?.attributes?.nonce || "";
      }
      if (!activeNonce) {
        throw new Error("Could not fetch SIWS login nonce from market-api.");
      }
      const { message, signature } = await walletSignin(
        activeNonce,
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
      setOpen(true);
    } catch (e: any) {
      setSubmitError(e?.message || "Solana wallet authentication failed.");
    }
  };

  const onSubmit = async () => {
    setSubmitError(null);
    if (!publicKey || !address || !isNonZeroSolanaAddress(address)) {
      setSubmitError(
        "Connect a valid Solana wallet address before posting an offer."
      );
      return;
    }
    if (!deploymentId || !isValidBytes32(deploymentId)) {
      setSubmitError("A valid deploymentId (32-byte hex) is required.");
      return;
    }
    if (!offerTitle.trim() || offerTitle.trim().length > 120) {
      setSubmitError("Offer title must be between 1 and 120 characters.");
      return;
    }
    if (!isValidPositiveSolAmount(offerPrice)) {
      setSubmitError(
        "Price must be a valid positive SOL amount (up to 9 decimal places)."
      );
      return;
    }
    if (
      !isValidNonNegativeInt(requiredFlags) ||
      !isValidNonNegativeInt(readRoles) ||
      !isValidNonNegativeInt(term)
    ) {
      setSubmitError(
        "Flags, read roles, and term duration must be non-negative integers."
      );
      return;
    }

    try {
      setIsSubmitting(true);
      const { transaction, offerIdHex } = await buildAddOfferTransaction({
        connection,
        beneficiary: publicKey,
        deploymentId,
        priceSol: offerPrice.trim(),
        requiredFlags: requiredFlags.trim(),
        readRoles: readRoles.trim(),
        termSeconds: term.trim(),
        cluster,
      });

      const signature = await sendTransaction(transaction);
      setLastExplorerUrl(buildSolanaExplorerTxUrl(signature, cluster));
      setOfferId(offerIdHex);
      setOpen(false);
    } catch (e: any) {
      setSubmitError(e?.message || "Failed to post offer on Solana.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const { mutate: createOfferApiCall } = useCreateOffer(
    offerId,
    address,
    offerTitle.trim(),
    offerDescription.trim()
  );

  useEffect(() => {
    if (offerId) {
      createOfferApiCall();
      setOfferId(null);
      clearState();
    }
  }, [offerId, createOfferApiCall, clearState]);

  return (
    <div className="flex flex-col items-end gap-1">
      <Dialog open={open} onOpenChange={setOpen}>
        <Button
          type="button"
          variant="outline"
          className="inline-flex items-center justify-center border-none rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 h-10 px-4 py-2 bg-violet-600 hover:bg-violet-500 text-white"
          onClick={() => void onNewOfferClick()}
        >
          <AddCircleIcon fontSize="small" className="mr-2" />
          New Offer
        </Button>
        <DialogOverlay className="bg-black/50" />
        <DialogContent className="bg-main_color border-none backdrop:bg-gray">
          <DialogHeader>
            <DialogTitle>New Solana Market Offer ({cluster})</DialogTitle>
          </DialogHeader>
          <div className="py-3 px-8">
            {submitError ? (
              <p
                className="mb-3 rounded bg-red-950/60 px-3 py-2 text-xs text-red-200"
                role="alert"
              >
                {submitError}
              </p>
            ) : null}
            <div className="pb-4">
              <MDInput
                inputProps={{
                  data: `add-offer-title`,
                  autoComplete: "off",
                  maxLength: 120,
                }}
                type="text"
                label={"Offer Title"}
                variant="standard"
                fullWidth
                value={offerTitle}
                onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                  setOfferTitle(event.target.value)
                }
              />
            </div>
            <div className="pb-4">
              <MDInput
                inputProps={{
                  data: `add-offer-description`,
                  autoComplete: "off",
                  maxLength: 1000,
                }}
                type="text"
                label={"Offer Description"}
                variant="standard"
                fullWidth
                value={offerDescription}
                onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                  setOfferDescription(event.target.value)
                }
              />
            </div>
            <div className="pb-4">
              <MDInput
                inputProps={{
                  data: `add-offer-term`,
                  autoComplete: "off",
                }}
                type="text"
                label={"Term Duration (seconds)"}
                variant="standard"
                fullWidth
                value={term}
                onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                  setTerm(event.target.value)
                }
              />
              <div className="pb-4">
                <MDInput
                  inputProps={{
                    data: `add-offer-price`,
                    autoComplete: "off",
                  }}
                  type="text"
                  label={`Price (${MARKETPLACE_LISTING_SYMBOL})`}
                  variant="standard"
                  fullWidth
                  value={offerPrice}
                  onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                    setOfferPrice(event.target.value)
                  }
                />
              </div>
              <div className="pb-4">
                <MDInput
                  inputProps={{
                    data: `add-offer-required-flags`,
                    autoComplete: "off",
                  }}
                  type="text"
                  label={"Required Flags"}
                  variant="standard"
                  fullWidth
                  value={requiredFlags}
                  onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                    setRequiredFlags(event.target.value)
                  }
                />
              </div>
              <div className="pb-4">
                <MDInput
                  inputProps={{
                    data: `add-offer-read-roles`,
                    autoComplete: "off",
                  }}
                  type="text"
                  label={"Read Roles"}
                  variant="standard"
                  fullWidth
                  value={readRoles}
                  onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                    setReadRoles(event.target.value)
                  }
                />
              </div>
            </div>
          </div>
          <DialogFooter className="sm:justify-between">
            <Button
              type="button"
              variant="outline"
              className="hover:bg-main_gray"
              onClick={closeDialog}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-violet-600 hover:bg-violet-500 text-white"
              onClick={() => void onSubmit()}
              disabled={
                isSubmitting ||
                !offerTitle.trim() ||
                !offerPrice.trim() ||
                !requiredFlags.trim() ||
                !readRoles.trim() ||
                !term.trim()
              }
            >
              {isSubmitting ? "Submitting…" : "Post Offer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {!open && submitError ? (
        <p className="text-xs text-red-300" role="alert">
          {submitError}
        </p>
      ) : null}
      {lastExplorerUrl ? (
        <a
          href={lastExplorerUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-emerald-300 underline"
        >
          View posted offer on Solana Explorer
        </a>
      ) : null}
    </div>
  );
}
