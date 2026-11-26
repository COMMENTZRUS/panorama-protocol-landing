"use client";

import { useEffect, useState } from "react";
import { GrantType } from "@/types/grants";
import { mergeGrantsWithCatalog } from "@/data/externalDataUnionOffers";
import GrantItem from "@/components/GrantItem";
import { PANORAMAAvatarIcon } from "../../../../components/PANORAMAAvatar";
import { useSolanaWallet } from "@/hooks";
import { fetchAccessGrantsForGrantee } from "@/lib/onchain/panoramaMarket";

const DUMMY_GRANTS: GrantType[] = [
  {
    dataId: "ugc-ad-network:streaming-stick-shoppable-2026q1",
    grantorDeploymentId: "demo-grantor-ugc-ctv",
    requiredFlags: "ugc-network,streaming-stick,dcommerce-ready",
    readRoles: "auction-engine,optimizer",
    expires: "0",
  },
  {
    dataId: "dcommerce:wallet-checkout-cohort-demo",
    grantorDeploymentId: "demo-grantor-dcommerce",
    requiredFlags: "proof-of-impression,affiliate-split",
    readRoles: "strategist,settlement-preview",
    expires: "172800",
  },
];

export default function PurchasesContent() {
  const { publicKey, connection } = useSolanaWallet();
  const [grantList, setGrantList] = useState<GrantType[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    const loadGrants = async () => {
      if (!publicKey) {
        setGrantList([]);
        return;
      }
      try {
        const decoded = await fetchAccessGrantsForGrantee(connection, publicKey);
        if (cancelled) return;
        const mapped: GrantType[] = decoded
          .filter((g) => g.active)
          .map((g) => ({
            dataId: g.offerId,
            grantorDeploymentId: g.deploymentId,
            requiredFlags: "solana-pda-grant",
            readRoles: g.readRoles,
            expires: g.expiresAt.toString(),
            grantPda: g.address.toBase58(),
          }));
        setGrantList(mapped);
      } catch {
        if (!cancelled) {
          // ignore offline RPC failures; catalog & demo grants still render
          setGrantList([]);
        }
      }
    };
    void loadGrants();
    return () => {
      cancelled = true;
    };
  }, [publicKey, connection]);

  const grantsToRender = mergeGrantsWithCatalog(grantList, DUMMY_GRANTS);

  return (
    <div className="w-full min-w-0 max-w-full">
      {grantsToRender ? (
        <>
          <h1 className="text-2xl text-slate-400 font-semibold">
            Your Purchased Dataset Grants
          </h1>
          <p className="text-sm text-slate-300 mt-1 max-w-3xl">
            Live catalog grants from Comment Protocol and TopNews Network appear
            first; demo grants fill in until on-chain Solana AccessGrant PDAs
            are indexed for your connected wallet.
          </p>
          <br />
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-8 mt-2">
            {grantsToRender.map((grant) => {
              return <GrantItem key={String(grant.dataId)} grant={grant} />;
            })}
          </div>
        </>
      ) : (
        <PANORAMAAvatarIcon alt="loading" isAnimating={true} size="lg" />
      )}
    </div>
  );
}
