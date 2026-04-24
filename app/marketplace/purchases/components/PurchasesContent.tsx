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
    const provider = await new ethers.JsonRpcProvider(defaultRPC);
    const marketplaceContract = await new Contract(
      marketAddress,
      MarketJson.abi,
      provider
    );

    marketplaceContract.accessPermissions().then((address) => {
      const accessContract = new Contract(
        address,
        AccessPermissionsJson.abi,
        provider
      );
      setAccessContract(accessContract);
    });
  };

  const getGrants = async (deploymentId: string, contract: Contract) => {
    const filter = await contract?.filters.AccessSet(null, deploymentId);
    const events = await contract?.queryFilter(filter);
    const grantList: GrantType[] = [];

    events?.forEach(async (event) => {
      if (!(event instanceof EventLog)) return;
      if (event.args === undefined) return;
      const alreadySeen: Set<string> = new Set<string>();
      const grantorDeploymentId = event.args[0];
      const dataId = event.args[2];
      const id =
        deploymentId &&
        deploymentId?.toString() + deploymentId?.toString() + dataId.toString();
      if (alreadySeen.has(id!!)) return;
      if (access !== null) {
        const [requiredFlags, readRoles, expires] = await access.getPermissions(
          grantorDeploymentId,
          deploymentId,
          dataId
        );
        const grantObj: GrantType = {
          dataId: dataId,
          grantorDeploymentId: grantorDeploymentId,
          requiredFlags: requiredFlags.toString(),
          readRoles: readRoles.toString(),
          expires: expires.toString(),
        };
        grantList.push(grantObj);
        setGrantList(grantList);
      }
    });
  };

  useEffect(() => {
    getMarketContract();
  }, []);

  useEffect(() => {
    if (deploymentId && access) {
      getGrants(deploymentId, access);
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
              return <GrantItem key={grant.dataId} grant={grant} />;
            })}
          </div>
        </>
      ) : (
        <PANORAMAAvatarIcon alt="loading" isAnimating={true} size="lg" />
      )}
    </div>
  );
}
