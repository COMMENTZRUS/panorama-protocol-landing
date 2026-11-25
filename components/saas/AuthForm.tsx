"use client";

import { useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { usePrivy } from "@privy-io/react-auth";
import { usePrivyConfigured } from "@/providers/PrivyProvider";

type Mode = "login" | "signup";

interface Props {
  mode: Mode;
}

function PrivyAuthCard({ mode }: Props) {
  const router = useRouter();
  const isSignup = mode === "signup";
  const { ready, authenticated, user, login, logout } = usePrivy();

  useEffect(() => {
    if (ready && authenticated) {
      router.push("/saas");
    }
  }, [ready, authenticated, router]);

  return (
    <div
      style={{
        display: "grid",
        gap: 12,
        border: "1px solid #4f3b84",
        borderRadius: 12,
        background: "#231253",
        padding: 18,
      }}
    >
      <button
        type="button"
        disabled={!ready}
        onClick={() => login()}
        style={{
          marginTop: 4,
          borderRadius: 8,
          border: "none",
          padding: "11px 13px",
          background: ready ? "#f4ecd8" : "#9c91b8",
          color: "#21124b",
          fontWeight: 700,
          cursor: ready ? "pointer" : "not-allowed",
        }}
      >
        {!ready
          ? "Loading authentication…"
          : isSignup
            ? "Continue to sign up"
            : "Continue to login"}
      </button>

      {ready && authenticated ? (
        <div style={{ display: "grid", gap: 8 }}>
          <p style={{ margin: 0, color: "#d8ccec", fontSize: 14 }}>
            Logged in as {user?.email?.address || user?.wallet?.address || "authenticated user"}.
          </p>
          <button
            type="button"
            onClick={() => void logout()}
            style={{
              borderRadius: 8,
              border: "1px solid #6a56a4",
              padding: "10px 12px",
              background: "transparent",
              color: "#f4ecd8",
              cursor: "pointer",
            }}
          >
            Log out
          </button>
        </div>
      ) : (
        <p style={{ minHeight: 20, margin: 0, color: "#d8ccec", fontSize: 14 }}>
          Privy modal supports email, wallet, and embedded-wallet flows.
        </p>
      )}
    </div>
  );
}

export function AuthForm({ mode }: Props) {
  const isSignup = mode === "signup";
  const privyConfigured = usePrivyConfigured();
  const title = useMemo(
    () => (isSignup ? "Create your Panorama SaaS account" : "Login to Panorama SaaS"),
    [isSignup]
  );

  return (
    <div
      style={{
        maxWidth: 520,
        width: "100%",
        minWidth: 0,
        margin: "0 auto",
        padding: "clamp(20px, 4vw, 28px) clamp(14px, 4vw, 20px) 8px",
        boxSizing: "border-box",
        overflowWrap: "anywhere",
      }}
    >
      <h1 style={{ color: "#f4ecd8", fontSize: 30, marginBottom: 10 }}>{title}</h1>
      <p style={{ color: "#d8ccec", marginBottom: 18 }}>
        {isSignup
          ? "Create your account with Privy (email or wallet) and continue into your operator workspace."
          : "Authenticate with Privy to access the Panorama SaaS operator console."}
      </p>

      {privyConfigured ? (
        <PrivyAuthCard mode={mode} />
      ) : (
        <div
          style={{
            border: "1px solid #4f3b84",
            borderRadius: 12,
            background: "#231253",
            padding: 18,
            color: "#d8ccec",
            fontSize: 14,
          }}
        >
          Authentication is unavailable because <code>NEXT_PUBLIC_PRIVY_APP_ID</code> is not configured in this
          environment.
        </div>
      )}
    </div>
  );
}
