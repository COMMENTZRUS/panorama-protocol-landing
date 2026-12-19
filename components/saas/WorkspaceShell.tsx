"use client";

import React, { useCallback, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePrivy } from "@privy-io/react-auth";
import { Check, Copy, LogOut, Sparkles, Wallet } from "lucide-react";
import { Header } from "@/components/saas/Header";
import { Footer } from "@/components/saas/Footer";
import { SaasRoleIcon } from "@/components/saas/saasUi";
import { usePrivyConfigured } from "@/providers/PrivyProvider";
import { setSaasAuthTokenProvider, useClipboardCopy } from "@/lib/saasApi";
import {
  SAAS_ROLES,
  SAAS_ROLE_MAP,
  SaasRole,
  clearSaasSessionUi,
  getPrivyDisplayLabel,
  getPrivyOwnerKey,
  getPrivySolanaAddress,
  saveSaasRole,
  shortenAddress,
} from "@/lib/saasRoles";

export interface WorkspaceUserContext {
  isAuthenticated: boolean;
  openLogin: () => void;
  displayLabel: string;
  email: string;
  solanaWallet: string;
  ownerKey: string;
}

interface WorkspaceShellProps {
  role: SaasRole;
  title: string;
  subtitle: string;
  children: (ctx: WorkspaceUserContext) => React.ReactNode;
}

interface WorkspaceBodyProps extends WorkspaceShellProps {
  authenticated: boolean;
  authConfigured: boolean;
  displayLabel: string;
  email: string;
  solanaWallet: string;
  ownerKey: string;
  openLogin: () => void;
  onLogout?: () => void;
}

function WorkspaceBody({
  role,
  title,
  subtitle,
  authenticated,
  authConfigured,
  displayLabel,
  email,
  solanaWallet,
  ownerKey,
  openLogin,
  onLogout,
  children,
}: WorkspaceBodyProps) {
  const router = useRouter();
  const { isCopied, copy } = useClipboardCopy();
  const roleMeta = SAAS_ROLE_MAP[role];

  useEffect(() => {
    saveSaasRole(role);
  }, [role]);

  const ctx = useMemo<WorkspaceUserContext>(
    () => ({
      isAuthenticated: authenticated,
      openLogin,
      displayLabel,
      email,
      solanaWallet,
      ownerKey,
    }),
    [authenticated, openLogin, displayLabel, email, solanaWallet, ownerKey]
  );

  return (
    <div style={{ display: "grid", gap: 20 }}>
      {/* Top Workspace Bar with Role Switcher + Account Chip */}
      <div
        className="v2-card"
        style={{
          borderRadius: 18,
          borderColor: "rgba(167, 139, 250, 0.28)",
          background: "linear-gradient(135deg, rgba(28, 15, 74, 0.85), rgba(11, 6, 33, 0.92))",
          padding: "18px 22px",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 14,
        }}
      >
        <div style={{ display: "grid", gap: 4 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "3px 10px",
                borderRadius: 999,
                background: roleMeta.badgeBg,
                color: roleMeta.badgeText,
                fontSize: 11.5,
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.06em",
              }}
            >
              <SaasRoleIcon role={role} />
              {roleMeta.label} Dashboard
            </span>
            <span style={{ fontSize: 12.5, color: "#c9bce9" }}>
              {authenticated ? `Signed in as ${displayLabel}` : "Live Read-Only Preview"}
            </span>
          </div>
          <h1 style={{ margin: 0, fontSize: "clamp(20px, 3vw, 26px)", color: "#ffffff" }}>{title}</h1>
          <p style={{ margin: 0, fontSize: 13.5, color: "#d8ccec" }}>{subtitle}</p>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
          {/* 3-Way Workspace Switcher */}
          <div
            role="navigation"
            aria-label="Switch dashboard role"
            style={{
              display: "inline-flex",
              padding: 4,
              borderRadius: 10,
              background: "rgba(12, 5, 34, 0.65)",
              border: "1px solid #4f3b84",
              gap: 4,
            }}
          >
            {SAAS_ROLES.map((item) => {
              const isCurrent = item.id === role;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    saveSaasRole(item.id);
                    router.push(item.href);
                  }}
                  style={{
                    border: "none",
                    borderRadius: 7,
                    padding: "6px 11px",
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 5,
                    background: isCurrent ? item.accent : "transparent",
                    color: isCurrent ? "#120829" : "#d8ccec",
                  }}
                >
                  <SaasRoleIcon role={item.id} />
                  {item.shortLabel}
                </button>
              );
            })}
          </div>

          {authenticated ? (
            <>
              {solanaWallet ? (
                <button
                  type="button"
                  onClick={() => void copy(solanaWallet, "wallet")}
                  title="Copy your Solana payout wallet address"
                  style={{
                    borderRadius: 9,
                    border: "1px solid #5e499c",
                    padding: "7px 11px",
                    background: "rgba(255,255,255,0.06)",
                    color: "#f4ecd8",
                    fontSize: 12,
                    fontFamily: "monospace",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <Wallet className="w-3.5 h-3.5" />
                  {shortenAddress(solanaWallet)}
                  {isCopied("wallet") ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              ) : null}

              <button
                type="button"
                onClick={onLogout}
                style={{
                  borderRadius: 9,
                  border: "1px solid #6d58a8",
                  padding: "7px 11px",
                  background: "transparent",
                  color: "#f4ecd8",
                  cursor: "pointer",
                  fontSize: 12.5,
                  fontWeight: 600,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                }}
              >
                <LogOut className="w-3.5 h-3.5" />
                Log out
              </button>
            </>
          ) : authConfigured ? (
            <button
              type="button"
              onClick={openLogin}
              style={{
                borderRadius: 9,
                border: "none",
                padding: "8px 14px",
                background: "#f4ecd8",
                color: "#1b0d42",
                cursor: "pointer",
                fontSize: 13,
                fontWeight: 800,
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <Sparkles className="w-3.5 h-3.5" />
              Sign in with Privy →
            </button>
          ) : null}
        </div>
      </div>

      {!authenticated ? (
        <div
          style={{
            border: `1px solid ${roleMeta.accent}`,
            borderRadius: 12,
            background: "rgba(31, 14, 78, 0.85)",
            padding: "11px 16px",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
            fontSize: 13,
            color: "#e9e2fb",
          }}
        >
          {authConfigured ? (
            <>
              <span>
                Exploring live Panorama network data as a guest. Sign in with your email or Solana wallet to save ad spaces,
                place bids, or submit videos.
              </span>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  type="button"
                  onClick={openLogin}
                  style={{
                    borderRadius: 8,
                    border: "none",
                    padding: "6px 12px",
                    background: roleMeta.accent,
                    color: "#120829",
                    fontWeight: 800,
                    fontSize: 12.5,
                    cursor: "pointer",
                  }}
                >
                  Sign in / Create Account
                </button>
                <Link
                  href="/saas/signup"
                  style={{
                    borderRadius: 8,
                    border: "1px solid #6d58a8",
                    padding: "6px 11px",
                    color: "#f4ecd8",
                    textDecoration: "none",
                    fontSize: 12.5,
                    fontWeight: 600,
                  }}
                >
                  All 3 Roles
                </Link>
              </div>
            </>
          ) : (
            <span>
              Read-only guest preview active. Set <code>NEXT_PUBLIC_PRIVY_APP_ID</code> in this environment to enable
              Publisher, Advertiser, and UGC Creator sign-in.
            </span>
          )}
        </div>
      ) : null}

      <React.Fragment key={authenticated ? ownerKey || "auth" : "guest"}>
        {children(ctx)}
      </React.Fragment>
    </div>
  );
}

function AuthenticatedWorkspace(props: WorkspaceShellProps) {
  const { ready, authenticated, user, login, logout, getAccessToken } = usePrivy();
  const roleMeta = SAAS_ROLE_MAP[props.role];

  useEffect(() => {
    if (authenticated) {
      setSaasAuthTokenProvider(() => getAccessToken());
    } else {
      setSaasAuthTokenProvider(null);
    }
    return () => {
      setSaasAuthTokenProvider(null);
    };
  }, [authenticated, getAccessToken]);

  const solanaWallet = getPrivySolanaAddress(user);
  const displayLabel = getPrivyDisplayLabel(user);
  const ownerKey = getPrivyOwnerKey(user);
  const email = user?.email?.address || "";

  const openLogin = useCallback(() => {
    saveSaasRole(props.role);
    login();
  }, [props.role, login]);

  const handleLogout = useCallback(() => {
    setSaasAuthTokenProvider(null);
    clearSaasSessionUi();
    void logout().catch(() => {});
  }, [logout]);

  if (!ready) {
    return (
      <div
        style={{
          border: "1px solid #4f3b84",
          borderRadius: 14,
          background: "rgba(35, 18, 83, 0.85)",
          padding: 28,
          textAlign: "center",
          color: "#d8ccec",
        }}
      >
        Loading your {roleMeta.label} workspace…
      </div>
    );
  }

  return (
    <WorkspaceBody
      {...props}
      authenticated={authenticated}
      authConfigured
      displayLabel={displayLabel}
      email={email}
      solanaWallet={solanaWallet}
      ownerKey={ownerKey}
      openLogin={openLogin}
      onLogout={handleLogout}
    />
  );
}

function GuestPreviewWorkspace(props: WorkspaceShellProps) {
  useEffect(() => {
    setSaasAuthTokenProvider(null);
  }, []);

  const noopLogin = useCallback(() => {}, []);

  return (
    <WorkspaceBody
      {...props}
      authenticated={false}
      authConfigured={false}
      displayLabel="Guest"
      email=""
      solanaWallet=""
      ownerKey="anon"
      openLogin={noopLogin}
    />
  );
}

export function WorkspaceShell(props: WorkspaceShellProps) {
  const privyConfigured = usePrivyConfigured();

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <Header activeRole={props.role} />
      <main className="saas-dashboard-container" style={{ flex: 1, paddingTop: 26, paddingBottom: 32 }}>
        {privyConfigured ? (
          <AuthenticatedWorkspace {...props} />
        ) : (
          <GuestPreviewWorkspace {...props} />
        )}
      </main>
      <Footer />
    </div>
  );
}
