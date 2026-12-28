"use client";

import { useEffect, useCallback, useRef } from "react";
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
  onUnauthorizedSession,
  setApiAuthSession,
} from "@/lib/apiClient";
import { isDevBypassAuthEnabled, isJwtExpired, isNonZeroSolanaAddress } from "@/lib/security";
import {
  bytesToHex32,
  fetchDeploymentsForOwnerViaApi,
  labelToBytes32,
} from "@/lib/onchain/panoramaMarket";

const DEV_BYPASS_AUTH = isDevBypassAuthEnabled();
const PUBLIC_MARKETPLACE_PATHS = new Set([
  "/marketplace",
  "/marketplace/self-serve",
  "/marketplace/protocol-status",
  "/marketplace/splits",
  "/marketplace/sdk-demo",
  "/marketplace/publisher-analytics",
  "/marketplace/onchain",
  "/marketplace/purchases",
  "/marketplace/offers",
]);

export default function Header() {
  const dispatch = useDispatch();
  const router = useRouter();
  const pathname = usePathname();
  const { address, publicKey } = useSolanaWallet();

  const { isConnected } = useSelector((state: StoreStateType) => state.auth);
  const { mutate: accountNonceCall } = useAccountNonce(address);
  const accountNonceRef = useRef(accountNonceCall);
  accountNonceRef.current = accountNonceCall;

  useEffect(() => {
    return onUnauthorizedSession(() => {
      dispatch(setIsAuth(false));
      dispatch(setSigninMessage(null));
    });
  }, [dispatch]);

  const resolveDeploymentId = useCallback(async () => {
    if (!publicKey || !address || !isNonZeroSolanaAddress(address)) return;
    try {
      const deployments = await fetchDeploymentsForOwnerViaApi(publicKey);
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
  }, [address, dispatch, publicKey]);

  useEffect(() => {
    if (address) {
      dispatch(setIsConnected(true));

      if (DEV_BYPASS_AUTH) {
        setApiAuthSession("dev-access-token", address);
        dispatch(setIsAuth(true));
        return;
      }

      accountNonceRef.current();

      const { accessToken, accountAddress } = getApiAuthSession();

      // Solana Base58 addresses are case-sensitive
      if (accessToken && !isJwtExpired(accessToken) && accountAddress) {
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
    }
  }, [address, dispatch]);

  useEffect(() => {
    if (!address && pathname && !PUBLIC_MARKETPLACE_PATHS.has(pathname)) {
      router.push("/marketplace");
    }
  }, [address, pathname, router]);

  useEffect(() => {
    if (publicKey && address) {
      void resolveDeploymentId();
    }
  }, [publicKey, address, resolveDeploymentId]);

  const marketTabs = [
    { href: "/marketplace", label: "🛒 Exchange", exact: true },
    { href: "/marketplace/splits", label: "🔀 Split Pools", exact: false },
    { href: "/marketplace/self-serve", label: "🚀 Self-Serve", exact: false },
    { href: "/marketplace/protocol-status", label: "📡 Status", exact: false },
    ...(isConnected
      ? [
          { href: "/marketplace/offers", label: "📋 My Offers", exact: false },
          { href: "/marketplace/purchases", label: "📦 Purchases", exact: false },
        ]
      : []),
  ];

  return (
    <div
      className="w-full border-b"
      style={{
        borderColor: "rgba(167, 139, 250, 0.16)",
        background: "rgba(10, 5, 30, 0.78)",
        backdropFilter: "blur(14px)",
      }}
    >
      <div
        className="v2-container"
        style={{
          paddingBlock: 10,
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        <nav aria-label="Marketplace sections" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
          {marketTabs.map((tab) => {
            const active = tab.exact
              ? pathname === tab.href
              : pathname === tab.href || pathname?.startsWith(`${tab.href}/`);
            return (
              <Link
                key={tab.href}
                href={tab.href}
                style={{
                  borderRadius: 999,
                  padding: "6px 13px",
                  fontSize: 12.5,
                  fontWeight: 700,
                  textDecoration: "none",
                  border: active ? "1px solid rgba(52, 211, 153, 0.55)" : "1px solid rgba(243, 235, 221, 0.12)",
                  background: active ? "rgba(16, 185, 129, 0.16)" : "rgba(19, 10, 52, 0.65)",
                  color: active ? "#6ee7b7" : "#dcd4f4",
                  transition: "all 0.15s ease",
                }}
              >
                {tab.label}
              </Link>
            );
          })}
        </nav>

        <Box display="flex" alignItems="center">
          <ConnectWalletBtn />
          {isConnected && <NavMenu />}
        </Box>
      </div>
    </div>
  );
}
