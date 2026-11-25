"use client";

import { useState, useEffect } from "react";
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
import { useAccount, useSignMessage } from "wagmi";
import { parseEther, isAddress } from "ethers";
import { StoreStateType } from "@/types/store";
import { walletSignin } from "@/utils";
import { setSigninMessage } from "@/store";
import { useAccountVerify, useCreateOffer } from "@/hooks";
import { Contract, TransactionResponse, EventLog } from "ethers";
import { MARKETPLACE_LISTING_SYMBOL } from "@/lib/marketplaceDisplay";
import { assertExpectedChain } from "@/lib/onchain/accessRegistry";
import {
  isValidBytes32,
  isValidNonNegativeInt,
  isValidPositiveDecimal,
} from "@/lib/security";
import { chainId as expectedChainId } from "@/web3/config";

type AddOfferDialogProps = {
  deploymentId?: string;
  contract: Contract;
};

export default function AddOfferDialog({
  deploymentId,
  contract,
}: AddOfferDialogProps) {
  const dispatch = useDispatch();
  const { address } = useAccount();
  const {
    data: signMessageData,
    signMessage,
    error: signError,
  } = useSignMessage();

  const { isAuth, nonce, signinMessage } = useSelector(
    (state: StoreStateType) => state.auth
  );

  const [open, setOpen] = useState(false);
  const [isSigning, setIsSigning] = useState(false);
  const [offerTitle, setOfferTitle] = useState("");
  const [offerDescription, setOfferDescription] = useState("");
  const [offerPrice, setOfferPrice] = useState("");
  const [requiredFlags, setRequiredFlags] = useState("1");
  const [readRoles, setReadRoles] = useState("1");
  const [term, setTerm] = useState("1");
  const [offerId, setOfferId] = useState<`0x${string}` | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const clearState = () => {
    setOfferTitle("");
    setOfferDescription("");
    setOfferPrice("");
    setRequiredFlags("1");
    setReadRoles("1");
    setTerm("1");
    setSubmitError(null);
  };

  const closeDialog = () => {
    setOpen(false);
    clearState();
  };

  const onNewOfferClick = async () => {
    setSubmitError(null);
    if (isAuth) {
      setOpen(true);
    } else {
      try {
        const message = await walletSignin(nonce, address, signMessage);
        dispatch(setSigninMessage(message));
        setIsSigning(true);
      } catch (e: any) {
        setSubmitError(e?.message || "Wallet authentication failed.");
      }
    }
  };

  const onSubmit = async () => {
    setSubmitError(null);
    if (!address || !isAddress(address)) {
      setSubmitError("Connect a valid wallet address before posting an offer.");
      return;
    }
    if (!deploymentId || !isValidBytes32(deploymentId)) {
      setSubmitError("A valid deploymentId (bytes32) is required.");
      return;
    }
    if (!offerTitle.trim() || offerTitle.trim().length > 120) {
      setSubmitError("Offer title must be between 1 and 120 characters.");
      return;
    }
    if (!isValidPositiveDecimal(offerPrice)) {
      setSubmitError("Price must be a valid positive number.");
      return;
    }
    if (
      !isValidNonNegativeInt(requiredFlags) ||
      !isValidNonNegativeInt(readRoles) ||
      !isValidNonNegativeInt(term)
    ) {
      setSubmitError("Flags, read roles, and access type must be non-negative integers.");
      return;
    }

    try {
      setIsSubmitting(true);
      await assertExpectedChain(contract.runner?.provider, expectedChainId);

      const defaultDataIds = [
        "0x35b7cedc9d1feae95b41395a8e7a5f133c908e302fa8807100284fefa684fc7b",
      ];
      const price = parseEther(offerPrice.trim());
      const token = "0x0000000000000000000000000000000000000000";

      const newOffer = [
        deploymentId,
        defaultDataIds,
        BigInt(requiredFlags.trim()),
        BigInt(readRoles.trim()),
        BigInt(term.trim()),
        price,
        token,
        address,
      ];
      const txResponse: TransactionResponse = await contract.addOffer(newOffer);
      setOpen(false);

      const txReceipt = await txResponse.wait();
      if (!txReceipt) {
        setSubmitError("Offer transaction was not confirmed.");
        return;
      }
      for (const event of txReceipt.logs) {
        if (!(event instanceof EventLog) || event.args === undefined) continue;
        if (event.eventName !== "OfferPosted") continue;
        const newOfferId = event.args[0] as `0x${string}`;
        setOfferId(newOfferId);
        break;
      }
    } catch (e: any) {
      setSubmitError(e?.shortMessage || e?.message || "Failed to post offer.");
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
      clearState();
    }
  }, [offerId]);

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
    if (isAuth && isSigning) {
      setOpen(true);
      setIsSigning(false);
    }
  }, [isAuth, isSigning]);

  useEffect(() => {
    if (signError) {
      setIsSigning(false);
    }
  }, [signError]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button
        type="button"
        variant="outline"
        className="inline-flex items-center justify-center border-none rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 h-10 px-4 py-2 bg-violet-600 hover:bg-violet-500 text-white"
        onClick={onNewOfferClick}
      >
        <AddCircleIcon fontSize="small" className="mr-2" />
        New Offer
      </Button>
      <DialogOverlay className="bg-black/50" />
      <DialogContent className="bg-main_color border-none backdrop:bg-gray">
        <DialogHeader>
          <DialogTitle>New Offer</DialogTitle>
        </DialogHeader>
        <div className="py-3 px-8">
          {submitError ? (
            <p className="mb-3 rounded bg-red-950/60 px-3 py-2 text-xs text-red-200" role="alert">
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
              label={"Access Type"}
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
            onClick={onSubmit}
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
  );
}
