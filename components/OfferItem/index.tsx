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
import { useAccountNonce, useAccountVerify, useSolanaWallet } from "@/hooks";
import { buildSolanaExplorerAddressUrl } from "@/web3/config";
import {
  isNonZeroSolanaAddress,
  isValidPositiveSolAmount,
  sanitizeNavHref,
} from "@/lib/security";
import { ExternalLink, ShieldCheck, GitFork, Clock } from "lucide-react";
import OfferDataGraphic, { resolveOfferTheme } from "./OfferDataGraphic";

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

  const { mutateAsync: fetchNonceAsync } = useAccountNonce(address);
  const { mutateAsync: verifyAccountAsync } = useAccountVerify(
    address,
    null,
    undefined
  );

  const isDemoOffer = typeof offer.id === "string" && offer.id.startsWith("demo-");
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
    if (typeof item.id === "string" && item.id.startsWith("demo-")) {
      return;
    }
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

  const theme = resolveOfferTheme(offer);
  const priceLabel = offer.priceLabel
    ? offer.priceLabel
    : Number(offer.price) === 0
      ? offer.panoramaReserveUrl
        ? "Open for Bids"
        : "Open Union"
      : `${offer.price} ${MARKETPLACE_LISTING_SYMBOL}`;
  const termSeconds = Number(offer.term);
  const termLabel =
    !Number.isFinite(termSeconds) || termSeconds <= 0
      ? "Unlimited"
      : termSeconds % 604800 === 0
        ? `${termSeconds / 604800} ${termSeconds / 604800 === 1 ? "week" : "weeks"}`
        : termSeconds % 86400 === 0
          ? `${termSeconds / 86400} ${termSeconds / 86400 === 1 ? "day" : "days"}`
          : termSeconds % 3600 === 0
            ? `${termSeconds / 3600} ${termSeconds / 3600 === 1 ? "hour" : "hours"}`
            : `${termSeconds}s`;

  return (
    <div
      id={`offer-${offer.id}`}
      className={`w-full min-w-0 h-full group flex flex-col justify-between rounded-2xl border bg-gradient-to-br ${theme.cardBg} ${theme.cardBorder} p-4 sm:p-5 shadow-xl shadow-black/30 transition-all duration-200 hover:-translate-y-1 hover:shadow-2xl`}
    >
      <div className="flex flex-col items-start w-full gap-3">
        {/* Vibrant Category Header + Bespoke SVG Data Graphic */}
        <OfferDataGraphic offer={offer} theme={theme} />

        {/* Title & Price Pill */}
        <div className="w-full space-y-1.5 pt-0.5">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-base font-bold text-white leading-snug line-clamp-2">
              {offer.title || "Untitled Listing"}
            </h3>
            <span
              className={`shrink-0 rounded-full border px-2.5 py-0.5 font-mono text-xs font-bold ${theme.priceBadgeClass}`}
            >
              {priceLabel}
            </span>
          </div>
          <p className="text-xs text-slate-300/90 leading-relaxed line-clamp-3 break-words">
            {offer.description || "No description provided."}
          </p>
        </div>

        {/* Structured Compact Metadata Strip */}
        <div className="w-full rounded-xl border border-white/10 bg-black/25 p-2.5 space-y-1.5 text-[11px] text-slate-300">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 text-slate-400">
              <ShieldCheck size={12} className="text-emerald-300" /> Privacy
            </span>
            <span className="font-medium text-emerald-200">Zero-PII · Private / Anon</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 text-slate-400">
              <Clock size={12} className="text-violet-300" /> Access Term
            </span>
            <span className="font-mono text-white">{termLabel}</span>
          </div>
          {offer.priceUnit ? (
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400 shrink-0">Pricing Unit</span>
              <span className="font-mono text-amber-200 text-right">{offer.priceUnit}</span>
            </div>
          ) : null}
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-400 shrink-0">Paid To</span>
            <span className="truncate font-mono text-right text-violet-200">
              {beneficiaryExplorerUrl ? (
                <a
                  href={beneficiaryExplorerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-cyan-300 underline hover:text-cyan-200"
                >
                  {offer.beneficiary}
                </a>
              ) : (
                offer.beneficiary
              )}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/5 text-[10px] font-mono text-slate-400">
            <span className="truncate">ID: {offer.id}</span>
            <Link
              href="/marketplace/splits"
              className="shrink-0 inline-flex items-center gap-1 text-emerald-300 hover:text-emerald-200"
            >
              <GitFork size={10} /> Split
            </Link>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex justify-center w-full pt-4 mt-auto">
        {pathname === "/marketplace/offers" &&
          (isDemoOffer ? (
            <Button
              className="w-full rounded-full border-white/15 text-slate-400"
              variant={"outline"}
              disabled
              title="Demo preview offer — connect a wallet with live offers to remove"
            >
              Demo Listing (Read-Only)
            </Button>
          ) : (
            <Button
              className="w-full rounded-full border-rose-400/40 text-rose-200 hover:bg-rose-500/20"
              variant={"outline"}
              disabled={busy}
              onClick={() => void removeOffer(offer)}
            >
              {busy ? "Removing…" : "Remove Offer"}
            </Button>
          ))}
        {pathname === "/marketplace" &&
          (offer.purchaseOnChain === false ? (
            <div className="flex w-full flex-col gap-2 items-stretch">
              {safeReserveHref ? (
                <Button
                  className={`rounded-full border-0 shadow-md ${theme.ctaClass}`}
                  variant="default"
                  asChild
                >
                  <Link href={safeReserveHref}>
                    {offer.panoramaReserveLabel ?? "Buy on Panorama"}
                  </Link>
                </Button>
              ) : null}
              {safeSourceHref ? (
                <Button
                  className={`rounded-full ${
                    safeReserveHref
                      ? "border-white/20 bg-white/5 text-slate-100 hover:bg-white/15"
                      : `border-0 shadow-md ${theme.ctaClass}`
                  }`}
                  variant={safeReserveHref ? "outline" : "default"}
                  asChild
                >
                  {isExternalSource ? (
                    <a
                      href={safeSourceHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5"
                    >
                      Open {offer.sourceLabel ?? "Partner Site"} <ExternalLink size={12} />
                    </a>
                  ) : (
                    <Link
                      href={safeSourceHref}
                      className="inline-flex items-center justify-center gap-1.5"
                    >
                      Explore {offer.sourceLabel ?? "Demo"} <ExternalLink size={12} />
                    </Link>
                  )}
                </Button>
              ) : null}
              {!safeReserveHref && !safeSourceHref ? (
                <Button className="rounded-full border-white/15" variant="outline" disabled>
                  Catalog listing
                </Button>
              ) : null}
            </div>
          ) : (
            <Button
              className={`w-full rounded-full border-0 shadow-md ${theme.ctaClass}`}
              variant="default"
              disabled={busy}
              onClick={() => void buyOffer(offer)}
            >
              {busy ? "Submitting…" : `Buy with ${offer.price} ${MARKETPLACE_LISTING_SYMBOL}`}
            </Button>
          ))}
      </div>
    </div>
  );
}
