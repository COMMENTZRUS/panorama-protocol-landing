"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePrivy } from "@privy-io/react-auth";
import { Header } from "@/components/saas/Header";
import { Footer } from "@/components/saas/Footer";
import { AuthForm } from "@/components/saas/AuthForm";
import { usePrivyConfigured } from "@/providers/PrivyProvider";
import {
  SAAS_ROLES,
  SAAS_ROLE_MAP,
  clearSaasSessionUi,
  getPrivyDisplayLabel,
  getSavedSaasRole,
  saveSaasRole,
} from "@/lib/saasRoles";

function SaasRouterContent() {
  const router = useRouter();
  const { ready, authenticated, user, logout } = usePrivy();

  useEffect(() => {
    if (!ready || !authenticated) return;
    const saved = getSavedSaasRole();
    if (saved) {
      router.replace(SAAS_ROLE_MAP[saved].href);
    }
  }, [ready, authenticated, router]);

  if (!ready) {
    return (
      <div style={{ maxWidth: 960, margin: "0 auto", padding: 24, color: "#d8ccec" }}>
        Checking your Panorama session…
      </div>
    );
  }

  if (!authenticated) {
    return <AuthForm mode="signup" />;
  }

  return (
    <section style={{ maxWidth: 960, margin: "0 auto", padding: "clamp(18px, 4vw, 28px)" }}>
      <h1 style={{ fontSize: 28, margin: "0 0 8px 0", color: "#f4ecd8" }}>Choose your Panorama Dashboard</h1>
      <p style={{ margin: "0 0 20px 0", color: "#d8ccec" }}>
        Signed in as <strong>{getPrivyDisplayLabel(user)}</strong>. Pick which workspace you want to open:
      </p>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
          gap: 14,
          marginBottom: 20,
        }}
      >
        {SAAS_ROLES.map((role) => (
          <Link
            key={role.id}
            href={role.href}
            onClick={() => saveSaasRole(role.id)}
            style={{
              display: "grid",
              gap: 8,
              padding: 18,
              borderRadius: 14,
              border: `1px solid ${role.accent}`,
              background: "rgba(35, 18, 83, 0.9)",
              textDecoration: "none",
              color: "#f4ecd8",
            }}
          >
            <span style={{ fontSize: 18, fontWeight: 800, color: "#ffffff" }}>{role.label} Studio →</span>
            <span style={{ fontSize: 13, fontWeight: 600, color: role.badgeText }}>{role.tagline}</span>
            <span style={{ fontSize: 13, color: "#d8ccec", lineHeight: 1.45 }}>{role.description}</span>
          </Link>
        ))}
      </div>
      <button
        type="button"
        onClick={() => {
          clearSaasSessionUi();
          void logout().catch(() => {});
        }}
        style={{
          border: "1px solid #6d58a8",
          borderRadius: 8,
          padding: "8px 14px",
          background: "transparent",
          color: "#f4ecd8",
          cursor: "pointer",
          fontWeight: 600,
        }}
      >
        Log out
      </button>
    </section>
  );
}

export default function SaasHome() {
  const privyConfigured = usePrivyConfigured();

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <Header />
      <main className="v2-container" style={{ flex: 1, paddingTop: 24 }}>
        {privyConfigured ? (
          <SaasRouterContent />
        ) : (
          <section style={{ maxWidth: 960, margin: "0 auto", padding: 24 }}>
            <h1 style={{ fontSize: 28, marginBottom: 8, color: "#f4ecd8" }}>Panorama Protocol</h1>
            <p style={{ color: "#d8ccec" }}>
              Sign-in is temporarily unavailable in this environment. Please try again shortly or browse the{" "}
              <Link href="/marketplace" style={{ color: "#c4b5fd", textDecoration: "underline" }}>
                live Marketplace
              </Link>
              .
            </p>
          </section>
        )}
      </main>
      <Footer />
    </div>
  );
}
