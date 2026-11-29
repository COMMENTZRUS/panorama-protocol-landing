"use client";

import { useEffect, useCallback } from "react";
import Box from "@mui/material/Box";
import { ConnectWalletBtn } from "@/components/Buttons";
import { NavMenu } from "@/components/NavMenu";
import { useDispatch, useSelector } from "react-redux";
import {
  setDeploymentId,
  setIsConnected,
  setIsAuth,
  setNonce,
  setSigninMessage,
} from "@/store";
import { StoreStateType } from "@/types/store";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAccountNonce, useSolanaWallet } from "@/hooks";
import {
  clearApiAuthSession,
  getApiAuthSession,
  setApiAuthSession,
} from "@/lib/apiClient";
import { isDevBypassAuthEnabled, isNonZeroSolanaAddress } from "@/lib/security";
import {
  bytesToHex32,
  fetchDeploymentsForOwner,
  labelToBytes32,
} from "@/lib/onchain/panoramaMarket";

const DEV_BYPASS_AUTH = isDevBypassAuthEnabled();
const PUBLIC_MARKETPLACE_PATHS = new Set([
  "/marketplace",
  "/marketplace/self-serve",
  "/marketplace/protocol-status",
  "/marketplace/splits",
  "/marketplace/sdk-demo",
]);

export default function Header() {
  const dispatch = useDispatch();
  const router = useRouter();
  const pathname = usePathname();
  const { address, publicKey, connection } = useSolanaWallet();

  const { isConnected } = useSelector((state: StoreStateType) => state.auth);
  const { mutate: accountNonceCall } = useAccountNonce(address);

  const resolveDeploymentId = useCallback(async () => {
    if (!publicKey || !address || !isNonZeroSolanaAddress(address)) return;
    try {
      const deployments = await fetchDeploymentsForOwner(connection, publicKey);
      const activeDeployment = deployments.find((d) => d.active) ?? deployments[0];
      if (activeDeployment) {
        dispatch(setDeploymentId(activeDeployment.deploymentId));
        return;
      }
    } catch {
      // fall back to deterministic owner-derived deployment ID when RPC/program has no account yet
    }
    try {
      const derived = await labelToBytes32(`deployment:${address}`);
      dispatch(setDeploymentId(bytesToHex32(derived)));
    } catch {
      dispatch(setDeploymentId(null));
    }
  }, [address, connection, dispatch, publicKey]);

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

      // Solana Base58 addresses are case-sensitive
      if (accessToken && accountAddress) {
        if (accountAddress === address) {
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
    if (publicKey && address) {
      void resolveDeploymentId();
    }
  }, [publicKey, address, resolveDeploymentId]);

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
