import { Contract, formatEther } from "ethers";
import { useDispatch } from "react-redux";
import {
  addPublicOffer,
  clearPublicOffers,
  addAccountOffer,
  clearAccountOffers,
} from "@/store";
import { ApiOfferType, OfferType } from "@/types/offers";

const MAX_LIST_ITERATIONS = 500;

export const useGetContractOffers = () => {
  const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000";
  const dispatch = useDispatch();

  async function iterateOverOffers(
    market: Contract,
    deploymentId: string,
    offerIdCallback: (offerId: string) => Promise<void> | void
  ) {
    const dinfo = await market.getDeploymentInfo(deploymentId);
    let next = dinfo[0];
    const visited = new Set<string>();
    let count = 0;

    while (next && BigInt(next) !== BigInt(0) && count < MAX_LIST_ITERATIONS) {
      const key = String(next);
      if (visited.has(key)) break;
      visited.add(key);
      count += 1;

      await offerIdCallback(key);
      const olr = await market.getOfferLeftRight(next);
      next = olr[1];
    }
  }

  async function iterateOverDeployments(
    market: Contract,
    deploymentIdCallback: (deploymentId: string) => Promise<void> | void
  ) {
    let next = await market.deploymentsLLHead();
    const visited = new Set<string>();
    let count = 0;

    while (next && BigInt(next) !== BigInt(0) && count < MAX_LIST_ITERATIONS) {
      const key = String(next);
      if (visited.has(key)) break;
      visited.add(key);
      count += 1;

      await deploymentIdCallback(key);
      const dinfo = await market.getDeploymentInfo(next);
      next = dinfo[3];
    }
  }

  async function getAllOffers(
    market: Contract,
    apiPublicOffers: ApiOfferType[]
  ) {
    dispatch(clearPublicOffers());
    await iterateOverDeployments(market, async (deploymentId: string) => {
      await iterateOverOffers(market, deploymentId, async (offerId: string) => {
        const offer = await market.getOffer(offerId);
        let ethVal = BigInt(0);
        if (String(offer.token).toLowerCase() === ZERO_ADDRESS) ethVal = offer.price;
        const offerApiData = apiPublicOffers.find(
          (item) => item.id === offerId
        );
        const offerObj: OfferType = {
          id: offerId,
          title: offerApiData?.attributes?.name ?? "",
          description: offerApiData?.attributes?.description ?? "",
          price: formatEther(ethVal),
          deploymentId: offer.deploymentId,
          beneficiary: offer.beneficiary,
          requiredFlags: offer.requiredFlags.toString(),
          readRoles: offer.readRoles.toString(),
          term: offer.term.toString(),
        };
        dispatch(addPublicOffer(offerObj));
      });
    });
  }

  async function getAccountOffers(
    market: Contract,
    apiPublicOffers: ApiOfferType[],
    deploymentId: string,
    address: string
  ) {
    dispatch(clearAccountOffers());
    const targetAddr = address.toLowerCase();
    await iterateOverOffers(market, deploymentId, async (offerId: string) => {
      const offer = await market.getOffer(offerId);
      if (String(offer.beneficiary || "").toLowerCase() === targetAddr) {
        let ethVal = BigInt(0);
        if (String(offer.token).toLowerCase() === ZERO_ADDRESS) ethVal = offer.price;
        const offerApiData = apiPublicOffers.find(
          (item) => item.id === offerId
        );
        const offerObj: OfferType = {
          id: offerId,
          title: offerApiData?.attributes?.name ?? "",
          description: offerApiData?.attributes?.description ?? "",
          price: formatEther(ethVal),
          deploymentId: offer.deploymentId,
          beneficiary: offer.beneficiary,
          requiredFlags: offer.requiredFlags.toString(),
          readRoles: offer.readRoles.toString(),
          term: offer.term.toString(),
        };
        dispatch(addAccountOffer(offerObj));
      }
    });
  }

  return { getAllOffers, getAccountOffers };
};
