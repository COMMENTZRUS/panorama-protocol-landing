"use client";
import MarketJson from "@/abi/Market.json";
import AccessPermissionsJson from "@/abi/AccessPermissions.json";
import { StoreStateType } from "@/types/store";
import { useSelector } from "react-redux";
import { useEffect, useState } from "react";
import { Contract, EventLog, ethers } from "ethers";
import { GrantType } from "@/types/grants";
import { mergeGrantsWithCatalog } from "@/data/externalDataUnionOffers";
import GrantItem from "@/components/GrantItem";
import { PANORAMAAvatarIcon } from "../../../../components/PANORAMAAvatar";
import { marketAddress, defaultRPC } from "@/web3/config";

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

export default function OffersContent() {
  const [access, setAccessContract] = useState<Contract | null>(null);
  const [grantList, setGrantList] = useState<GrantType[] | null>(null);

  const { deploymentId } = useSelector(
    (state: StoreStateType) => state.contract
  );

  const getMarketContract = async () => {
    try {
      const provider = new ethers.JsonRpcProvider(defaultRPC);
      const marketplaceContract = new Contract(
        marketAddress,
        MarketJson.abi,
        provider
      );

      const accessAddr = await marketplaceContract.accessPermissions();
      if (!ethers.isAddress(accessAddr)) return;
      const accessContract = new Contract(
        accessAddr,
        AccessPermissionsJson.abi,
        provider
      );
      setAccessContract(accessContract);
    } catch {
      // ignore offline RPC failures; catalog & demo grants still render
    }
  };

  const getGrants = async (targetDeploymentId: string, contract: Contract) => {
    const filter = contract.filters.AccessSet(null, targetDeploymentId);
    const events = await contract.queryFilter(filter);
    const collected: GrantType[] = [];
    const alreadySeen = new Set<string>();

    for (const event of events) {
      if (!(event instanceof EventLog) || event.args === undefined) continue;
      const grantorDeploymentId = event.args[0];
      const dataId = event.args[2];
      const dedupKey = `${String(grantorDeploymentId)}:${String(targetDeploymentId)}:${String(dataId)}`;
      if (alreadySeen.has(dedupKey)) continue;
      alreadySeen.add(dedupKey);

      const [requiredFlags, readRoles, expires] = await contract.getPermissions(
        grantorDeploymentId,
        targetDeploymentId,
        dataId
      );
      collected.push({
        dataId,
        grantorDeploymentId,
        requiredFlags: requiredFlags.toString(),
        readRoles: readRoles.toString(),
        expires: expires.toString(),
      });
    }
    setGrantList(collected);
  };

  useEffect(() => {
    void getMarketContract();
  }, []);

  useEffect(() => {
    if (deploymentId && access) {
      void getGrants(deploymentId, access);
    }
  }, [deploymentId, access]);

  const grantsToRender = mergeGrantsWithCatalog(grantList, DUMMY_GRANTS);

  return (
    <div className="w-full min-w-0 max-w-full">
      {grantsToRender ? (
        <>
          <h1 className="text-2xl text-slate-400 font-semibold">
            Your Purchased Dataset Grants
          </h1>
          <p className="text-sm text-slate-300 mt-1 max-w-3xl">
            Live catalog grants from Comment Protocol and TopNews Network appear first; demo grants fill in until
            on-chain AccessRegistry events are indexed for your deployment.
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
