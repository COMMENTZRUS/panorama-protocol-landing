"use client";

import { useState, useEffect, useCallback } from "react";
import Box from "@mui/material/Box";
import { ConnectWalletBtn } from "@/components/Buttons";
import ClientConfigManagerJson from "@/abi/ClientConfigManager.json";
import MarketJson from "@/abi/Market.json";
import { NavMenu } from "@/components/NavMenu";
import { Contract, ethers } from "ethers";
import { useAccount } from "wagmi";
import { useDispatch, useSelector } from "react-redux";
import { setDeploymentId, setIsConnected, setIsAuth, setNonce, setSigninMessage } from "@/store";
import { StoreStateType } from "@/types/store";
import Link from "next/link";
import { marketAddress, defaultRPC } from "@/web3/config";
import { usePathname, useRouter } from "next/navigation";
import { useAccountNonce } from "@/hooks";
import {
  clearApiAuthSession,
  getApiAuthSession,
  setApiAuthSession,
} from "@/lib/apiClient";
import { isDevBypassAuthEnabled } from "@/lib/security";

const DEV_BYPASS_AUTH = isDevBypassAuthEnabled();
const PUBLIC_MARKETPLACE_PATHS = new Set([
  "/marketplace",
  "/marketplace/protocol-status",
  "/marketplace/splits",
  "/marketplace/sdk-demo",
]);

export default function Header() {
  const dispatch = useDispatch();
  const router = useRouter();
  const pathname = usePathname();
  const { address } = useAccount();

  const { isConnected } = useSelector((state: StoreStateType) => state.auth);

  const [marketContract, setMarketContract] = useState<Contract | null>(null);

  const { mutate: accountNonceCall } = useAccountNonce(address);

  const getDeploymentId = useCallback(
    async (contract: Contract, walletAddress: string | undefined) => {
      if (!walletAddress || !ethers.isAddress(walletAddress)) return;
      const configAddr = await contract.clientConfig();
      if (!ethers.isAddress(configAddr)) return;
      const configMgr = new Contract(
        configAddr,
        ClientConfigManagerJson.abi,
        contract.runner
      );
      const [deploymentId] = await configMgr.currentDeploymentId(walletAddress);
      dispatch(setDeploymentId(deploymentId));
    },
    [dispatch]
  );

  const getMarketContract = async () => {
    const provider = new ethers.JsonRpcProvider(defaultRPC);
    const marketplaceContract = new Contract(
      marketAddress,
      MarketJson.abi,
      provider
    );
    setMarketContract(marketplaceContract);
  };

  useEffect(() => {
    void getMarketContract();
  }, []);

  useEffect(() => {
    if (address) {
      dispatch(setIsConnected(true));

      if (DEV_BYPASS_AUTH) {
        setApiAuthSession("dev-access-token", address);
        dispatch(setIsAuth(true));
        return;
      }

      accountNonceCall();

      const { accessToken, accountAddress } = getApiAuthSession();

      if (accessToken && accountAddress) {
        if (accountAddress.toLowerCase() === address.toLowerCase()) {
          dispatch(setIsAuth(true));
        } else {
          clearApiAuthSession();
          dispatch(setIsAuth(false));
          dispatch(setSigninMessage(null));
        }
      } else {
        clearApiAuthSession();
        dispatch(setIsAuth(false));
      }
    } else {
      clearApiAuthSession();
      dispatch(setIsConnected(false));
      dispatch(setIsAuth(false));
      dispatch(setNonce(""));
      dispatch(setSigninMessage(null));
      dispatch(setDeploymentId(null));
      if (pathname && !PUBLIC_MARKETPLACE_PATHS.has(pathname)) {
        router.push("/marketplace");
      }
    }
  }, [address, pathname, router]);

  useEffect(() => {
    if (marketContract && address) {
      void getDeploymentId(marketContract, address);
    }
  }, [marketContract, address, getDeploymentId]);

  return (
    <header className="sticky top-0 z-50 w-full flex justify-between items-center bg-main_background/[.50] backdrop-blur transition-colors duration-500 border-b border-slate-300/10 py-5 px-10">
      <Box display="flex" alignItems="center">
        <Link
          href="/marketplace"
          style={{
            color: "#f4ecd8",
            fontWeight: 700,
            fontSize: "1.05rem",
            textDecoration: "none",
            letterSpacing: "0.02em",
          }}
        >
          Panorama Protocol
        </Link>
      </Box>
      <Box display="flex" alignItems="center">
        <ConnectWalletBtn />
        {isConnected && <NavMenu />}
      </Box>
    </header>
  );
}
