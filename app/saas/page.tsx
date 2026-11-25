"use client";

import { Header } from "@/components/saas/Header";
import { Footer } from "@/components/saas/Footer";
import Link from "next/link";
import { usePrivy } from "@privy-io/react-auth";
import { usePrivyConfigured } from "@/providers/PrivyProvider";

function SaasConsoleStatus() {
  const { ready, authenticated, user, logout } = usePrivy();

  if (!ready) {
    return <p style={{ color: "#d8ccec" }}>Checking operator session…</p>;
  }

  if (!authenticated) {
    return (
      <div style={{ display: "grid", gap: 12 }}>
        <p style={{ margin: 0, color: "#d8ccec" }}>
          Sign in to access your Panorama SaaS operator workspace. Internal service endpoints are not displayed to
          unauthenticated visitors.
        </p>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link
            href="/saas/login"
            style={{
              border: "1px solid #6d58a8",
              borderRadius: 8,
              padding: "8px 13px",
              color: "#f4ecd8",
              textDecoration: "none",
              fontWeight: 600,
            }}
          >
            Login
          </Link>
          <Link
            href="/saas/signup"
            style={{
              borderRadius: 8,
              padding: "8px 13px",
              background: "#f4ecd8",
              color: "#231253",
              textDecoration: "none",
              fontWeight: 700,
            }}
          >
            Sign up
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: "grid", gap: 12 }}>
      <p style={{ margin: 0, color: "#f4ecd8" }}>
        Signed in as <strong>{user?.email?.address || user?.wallet?.address || "authenticated operator"}</strong>.
      </p>
      <p style={{ margin: 0, color: "#d8ccec", fontSize: 14 }}>
        Operator console shell is active. Backend actions require a server-verified session token.
      </p>
      <div>
        <button
          type="button"
          onClick={() => void logout()}
          style={{
            border: "1px solid #6d58a8",
            borderRadius: 8,
            padding: "8px 13px",
            background: "transparent",
            color: "#f4ecd8",
            cursor: "pointer",
            fontWeight: 600,
          }}
        >
          Log out
        </button>
      </div>
    </div>
  );
}

export default function SaasHome() {
  const privyConfigured = usePrivyConfigured();

  return (
    <main
      style={{
        padding: 0,
        maxWidth: 980,
        width: "100%",
        minWidth: 0,
        margin: "0 auto",
        minHeight: "100vh",
        boxSizing: "border-box",
      }}
    >
      <Header />
      <section style={{ padding: "clamp(16px, 4vw, 24px)", overflowWrap: "anywhere" }}>
        <h1 style={{ fontSize: 28, marginBottom: 8, color: "#f4ecd8" }}>Panorama Protocol SaaS</h1>
        {privyConfigured ? (
          <SaasConsoleStatus />
        ) : (
          <p style={{ color: "#d8ccec" }}>
            Authentication provider is not configured for this environment. Set{" "}
            <code>NEXT_PUBLIC_PRIVY_APP_ID</code> to enable operator sign-in.
          </p>
        )}
      </section>
      <Footer />
    </main>
  );
}
