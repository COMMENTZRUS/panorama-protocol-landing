"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePrivy } from "@privy-io/react-auth";
import { Check, Clapperboard, Globe, Megaphone, Sparkles } from "lucide-react";
import { usePrivyConfigured } from "@/providers/PrivyProvider";
import {
  SAAS_ROLES,
  SAAS_ROLE_MAP,
  SaasRole,
  clearSaasSessionUi,
  getPrivyDisplayLabel,
  getSavedSaasRole,
  isSaasRole,
  saveSaasRole,
} from "@/lib/saasRoles";

type Mode = "login" | "signup";

interface Props {
  mode: Mode;
  initialRole?: SaasRole;
}

function RoleIcon({ role }: { role: SaasRole }) {
  if (role === "publisher") return <Globe className="w-5 h-5" />;
  if (role === "advertiser") return <Megaphone className="w-5 h-5" />;
  return <Clapperboard className="w-5 h-5" />;
}

function PrivyRoleAuthCard({ mode, selectedRole, onSelectRole }: {
  mode: Mode;
  selectedRole: SaasRole;
  onSelectRole: (r: SaasRole) => void;
}) {
  const router = useRouter();
  const isSignup = mode === "signup";
  const { ready, authenticated, user, login, logout } = usePrivy();
  const roleMeta = SAAS_ROLE_MAP[selectedRole];

  useEffect(() => {
    if (ready && authenticated) {
      saveSaasRole(selectedRole);
      router.replace(SAAS_ROLE_MAP[selectedRole].href);
    }
  }, [ready, authenticated, selectedRole, router]);

  const handleContinue = () => {
    saveSaasRole(selectedRole);
    login();
  };

  if (ready && authenticated) {
    return (
      <div
        style={{
          display: "grid",
          gap: 14,
          border: `1px solid ${roleMeta.accent}`,
          borderRadius: 16,
          background: "rgba(26, 12, 66, 0.94)",
          padding: 24,
        }}
      >
        <div style={{ fontSize: 13, color: roleMeta.badgeText, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em" }}>
          Signed in with Privy
        </div>
        <h2 style={{ margin: 0, color: "#ffffff", fontSize: 22 }}>
          Welcome back, {getPrivyDisplayLabel(user)}
        </h2>
        <p style={{ margin: 0, color: "#d8ccec", fontSize: 14 }}>
          Opening your <strong>{roleMeta.label} Dashboard</strong>… Or jump straight into any workspace below:
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          {SAAS_ROLES.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              onClick={() => saveSaasRole(item.id)}
              style={{
                borderRadius: 9,
                padding: "9px 15px",
                background: item.id === selectedRole ? item.accent : "rgba(255,255,255,0.08)",
                color: item.id === selectedRole ? "#120829" : "#f4ecd8",
                fontWeight: 800,
                fontSize: 13.5,
                textDecoration: "none",
              }}
            >
              Open {item.label} Dashboard →
            </Link>
          ))}
          <button
            type="button"
            onClick={() => {
              clearSaasSessionUi();
              void logout();
            }}
            style={{
              borderRadius: 9,
              border: "1px solid #6a56a4",
              padding: "9px 14px",
              background: "transparent",
              color: "#f4ecd8",
              cursor: "pointer",
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            Log out
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: "grid", gap: 18 }}>
      {/* Step 1: 3 Simple Role Cards */}
      <div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 8,
            marginBottom: 10,
          }}
        >
          <span
            style={{
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: "#b8a8e8",
            }}
          >
            Step 1 of 2 · Pick your workspace
          </span>
          <span style={{ fontSize: 12, color: "#c9bce9" }}>
            You can switch workspaces anytime after signing in
          </span>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
            gap: 12,
          }}
        >
          {SAAS_ROLES.map((role) => {
            const active = selectedRole === role.id;
            return (
              <button
                key={role.id}
                type="button"
                onClick={() => {
                  onSelectRole(role.id);
                  saveSaasRole(role.id);
                }}
                aria-pressed={active}
                style={{
                  textAlign: "left",
                  display: "grid",
                  gap: 10,
                  padding: 16,
                  borderRadius: 14,
                  cursor: "pointer",
                  border: active ? `2px solid ${role.accent}` : "1px solid #4f3b84",
                  background: active
                    ? "linear-gradient(155deg, rgba(64, 33, 148, 0.92), rgba(29, 14, 74, 0.96))"
                    : "rgba(35, 18, 83, 0.85)",
                  boxShadow: active ? `0 0 0 3px ${role.badgeBg}` : "none",
                  transition: "border-color 0.15s ease, transform 0.15s ease",
                  color: "#f4ecd8",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                  <div
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 8,
                      color: role.accent,
                      fontWeight: 700,
                      fontSize: 16,
                    }}
                  >
                    <RoleIcon role={role.id} />
                    <span style={{ color: "#ffffff" }}>{role.label}</span>
                  </div>
                  <span
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: "999px",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      background: active ? role.accent : "rgba(255,255,255,0.08)",
                      color: active ? "#120829" : "transparent",
                    }}
                  >
                    <Check className="w-3.5 h-3.5" />
                  </span>
                </div>

                <div style={{ fontSize: 13.5, fontWeight: 600, color: role.badgeText }}>{role.tagline}</div>
                <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.45, color: "#d8ccec" }}>
                  {role.description}
                </p>

                <ul
                  style={{
                    margin: "2px 0 0",
                    padding: 0,
                    listStyle: "none",
                    display: "grid",
                    gap: 5,
                    fontSize: 12,
                    color: "#e8dff7",
                  }}
                >
                  {role.highlights.map((h) => (
                    <li key={h} style={{ display: "flex", alignItems: "flex-start", gap: 6 }}>
                      <span style={{ color: role.accent, fontWeight: 700 }}>•</span>
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 2: Single-Click Privy Button */}
      <div
        style={{
          display: "grid",
          gap: 12,
          border: "1px solid #594496",
          borderRadius: 14,
          background: "rgba(26, 12, 66, 0.92)",
          padding: 20,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
          <span
            style={{
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: "#b8a8e8",
            }}
          >
            Step 2 of 2 · Sign in with email or wallet
          </span>
          <span
            style={{
              fontSize: 12,
              padding: "3px 10px",
              borderRadius: 999,
              background: roleMeta.badgeBg,
              color: roleMeta.badgeText,
              fontWeight: 600,
            }}
          >
            Selected: {roleMeta.label} Dashboard
          </span>
        </div>

        <button
          type="button"
          disabled={!ready}
          onClick={handleContinue}
          style={{
            borderRadius: 10,
            border: "none",
            padding: "13px 18px",
            background: ready ? "#f4ecd8" : "#9c91b8",
            color: "#1b0d42",
            fontWeight: 800,
            fontSize: 15,
            cursor: ready ? "pointer" : "not-allowed",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
          }}
        >
          <Sparkles className="w-4 h-4" />
          {!ready
            ? "Loading Privy sign-in…"
            : isSignup
              ? `Create ${roleMeta.label} Account with Email or Wallet →`
              : `Log in to ${roleMeta.label} Dashboard →`}
        </button>

        {ready && authenticated ? (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
            <p style={{ margin: 0, color: "#d8ccec", fontSize: 13.5 }}>
              Signed in as <strong>{getPrivyDisplayLabel(user)}</strong> — opening your {roleMeta.label} dashboard…
            </p>
            <div style={{ display: "flex", gap: 8 }}>
              <Link
                href={roleMeta.href}
                style={{
                  borderRadius: 8,
                  padding: "7px 12px",
                  background: roleMeta.accent,
                  color: "#120829",
                  fontWeight: 700,
                  fontSize: 13,
                  textDecoration: "none",
                }}
              >
                Open Dashboard
              </Link>
              <button
                type="button"
                onClick={() => void logout()}
                style={{
                  borderRadius: 8,
                  border: "1px solid #6a56a4",
                  padding: "7px 12px",
                  background: "transparent",
                  color: "#f4ecd8",
                  cursor: "pointer",
                  fontSize: 13,
                }}
              >
                Log out
              </button>
            </div>
          </div>
        ) : (
          <p style={{ margin: 0, color: "#c9bce9", fontSize: 13, lineHeight: 1.45 }}>
            No crypto wallet required — sign up with your email and Privy automatically sets up a secure Solana payout
            wallet in the background. Already have Phantom or Solflare? You can connect that too.
          </p>
        )}
      </div>
    </div>
  );
}

export function AuthForm({ mode, initialRole }: Props) {
  const isSignup = mode === "signup";
  const privyConfigured = usePrivyConfigured();
  const [selectedRole, setSelectedRole] = useState<SaasRole>(initialRole || "publisher");

  useEffect(() => {
    if (initialRole) {
      setSelectedRole(initialRole);
      return;
    }
    if (typeof window !== "undefined") {
      const param = new URLSearchParams(window.location.search).get("role");
      if (isSaasRole(param)) {
        setSelectedRole(param);
        return;
      }
    }
    const saved = getSavedSaasRole();
    if (saved) setSelectedRole(saved);
  }, [initialRole]);

  const title = useMemo(
    () => (isSignup ? "Start on Panorama in 30 seconds" : "Welcome back to Panorama"),
    [isSignup]
  );

  return (
    <div
      style={{
        maxWidth: 960,
        width: "100%",
        minWidth: 0,
        margin: "0 auto",
        padding: "clamp(20px, 4vw, 34px) clamp(14px, 4vw, 24px) 16px",
        boxSizing: "border-box",
      }}
    >
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ color: "#f4ecd8", fontSize: "clamp(24px, 4vw, 34px)", margin: "0 0 8px 0" }}>{title}</h1>
        <p style={{ color: "#d8ccec", margin: 0, fontSize: 15 }}>
          {isSignup
            ? "Choose whether you are a Publisher, Advertiser, or UGC Creator — then sign up with just your email or Solana wallet."
            : "Choose the dashboard you want to open and sign in with Privy."}
        </p>
      </div>

      {privyConfigured ? (
        <PrivyRoleAuthCard
          mode={mode}
          selectedRole={selectedRole}
          onSelectRole={setSelectedRole}
        />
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

      <div
        style={{
          marginTop: 16,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 10,
          fontSize: 13.5,
          color: "#c9bce9",
        }}
      >
        {isSignup ? (
          <span>
            Already have an account?{" "}
            <Link href={`/saas/login?role=${selectedRole}`} style={{ color: "#f4ecd8", fontWeight: 700 }}>
              Log in here
            </Link>
          </span>
        ) : (
          <span>
            New to Panorama?{" "}
            <Link href={`/saas/signup?role=${selectedRole}`} style={{ color: "#f4ecd8", fontWeight: 700 }}>
              Create a free account
            </Link>
          </span>
        )}
        <Link href="/marketplace/self-serve" style={{ color: "#b8a8e8", textDecoration: "underline" }}>
          Or open Direct Solana Wallet Self-Serve →
        </Link>
      </div>
    </div>
  );
}
