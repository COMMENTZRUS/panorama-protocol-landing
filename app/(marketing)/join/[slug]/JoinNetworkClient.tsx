"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Check, CheckCircle2, Copy, ShieldCheck, Sparkles } from "lucide-react";
import { getApiBaseUrl, isValidSolanaAddress } from "@/lib/security";
import { saasFetchJson, useClipboardCopy } from "@/lib/saasApi";

interface PublicAdNetwork {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  accentColor: string;
  operatorFeeBps: number;
  protocolFeeBps: number;
  publisherShareBps: number;
  backfillEnabled: boolean;
  backfillSyndicationBps: number;
  backfillPublisherShareBps: number;
  moderationMode: "auto" | "manual";
  isFlagship: boolean;
  counts: {
    activePublishers: number;
    activePlacements: number;
    activeCampaigns: number;
  };
  embedSnippet: string;
}

const SAFE_HEX_RE = /^#[0-9a-fA-F]{6}$/;

function pct(bps: number): string {
  return `${(Number(bps || 0) / 100).toFixed(bps % 100 === 0 ? 0 : 1)}%`;
}

export function JoinNetworkClient({ slug }: { slug: string }) {
  const [network, setNetwork] = useState<PublicAdNetwork | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [role, setRole] = useState<"publisher" | "advertiser">("publisher");
  const [displayName, setDisplayName] = useState("");
  const [siteDomain, setSiteDomain] = useState("");
  const [payoutWallet, setPayoutWallet] = useState("");
  const [acceptedFee, setAcceptedFee] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [joinedResult, setJoinedResult] = useState<{
    status: string;
    embedSnippet: string | null;
    placementId: string | null;
  } | null>(null);
  const { isCopied, copy } = useClipboardCopy();

  useEffect(() => {
    let alive = true;
    const cleanSlug = String(slug || "").trim().toLowerCase();
    if (!/^[a-z0-9][a-z0-9-]{2,47}$/.test(cleanSlug)) {
      setError("Invalid network invite slug.");
      setLoading(false);
      return;
    }
    void (async () => {
      try {
        const res = await fetch(`${getApiBaseUrl()}/v1/networks/${encodeURIComponent(cleanSlug)}`);
        if (!res.ok) {
          throw new Error(res.status === 404 ? "Ad network not found." : `Failed to load network (${res.status})`);
        }
        const json = await res.json();
        if (!alive) return;
        setNetwork(json?.data || null);
      } catch (err) {
        if (!alive) return;
        setError(err instanceof Error ? err.message : "Could not load network details.");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [slug]);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!network) return;
    if (!acceptedFee) {
      setError("Please review and acknowledge the transparent fee split before joining.");
      return;
    }
    const cleanWallet = payoutWallet.trim();
    if (cleanWallet && !isValidSolanaAddress(cleanWallet)) {
      setError("Please enter a valid Solana payout wallet address (or leave blank to add later).");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await saasFetchJson<{
        data?: {
          member?: { status?: string };
          placement?: { id?: string } | null;
          embedSnippet?: string | null;
        };
      }>(`/v1/networks/${encodeURIComponent(network.slug)}/join`, {
        method: "POST",
        body: JSON.stringify({
          role,
          displayName: displayName.trim(),
          siteDomain: siteDomain.trim() || undefined,
          payoutWallet: cleanWallet || undefined,
          acceptedFeeDisclosure: true,
          expectedOperatorFeeBps: network.operatorFeeBps,
        }),
      });
      setJoinedResult({
        status: res?.data?.member?.status || "approved",
        embedSnippet: res?.data?.embedSnippet || network.embedSnippet,
        placementId: res?.data?.placement?.id || null,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not join network.";
      setError(
        msg.includes("401") || msg.toLowerCase().includes("authentication")
          ? "Sign in via Panorama Studio (/saas/login) first, then click Join to bind your site or brand account."
          : msg
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="v2-card" style={{ padding: 28, color: "#d8ccec" }}>
        Loading verified ad network terms…
      </div>
    );
  }

  if (!network) {
    return (
      <div className="v2-card" style={{ padding: 28, display: "grid", gap: 12 }}>
        <h1 style={{ margin: 0, fontSize: 24, color: "#ffffff" }}>Ad Network Not Found</h1>
        <p style={{ margin: 0, color: "#d8ccec" }}>{error || "This invite link is no longer active."}</p>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <Link href="/ad-networks" className="v2-btn-primary">
            Explore Custom Ad Networks
          </Link>
          <Link href="/saas/network" className="v2-btn-secondary">
            Launch Your Own Ad Network
          </Link>
        </div>
      </div>
    );
  }

  const accent = SAFE_HEX_RE.test(network.accentColor) ? network.accentColor : "#a78bfa";

  return (
    <div style={{ display: "grid", gap: 22, maxWidth: 880, margin: "0 auto" }}>
      <div
        className="v2-card"
        style={{
          padding: "26px 28px",
          borderColor: `${accent}80`,
          background: "linear-gradient(145deg, rgba(30, 14, 78, 0.9), rgba(11, 5, 32, 0.96))",
          display: "grid",
          gap: 14,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <span
            style={{
              padding: "4px 10px",
              borderRadius: 999,
              fontSize: 11.5,
              fontWeight: 800,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              background: `${accent}29`,
              color: "#ffffff",
              border: `1px solid ${accent}`,
            }}
          >
            Verified on Panorama Protocol
          </span>
          <span style={{ fontSize: 12.5, color: "#6ee7b7", fontWeight: 700 }}>
            <ShieldCheck className="w-3.5 h-3.5 inline mr-1" aria-hidden="true" />
            RISC Zero Bot-Free Proofs · Solana USDC Splits · Zero PII
          </span>
        </div>

        <h1 style={{ margin: 0, fontSize: "clamp(26px, 4vw, 36px)", color: "#ffffff" }}>
          Join {network.name}
        </h1>
        <p style={{ margin: 0, fontSize: 15, color: "#e2daf6", lineHeight: 1.55 }}>
          {network.tagline || "Earn instant Solana USDC from verified human impressions with zero personal tracking."}
        </p>

        {/* Transparent Pre-Join 3-Way Split Disclosure */}
        <div
          style={{
            padding: 16,
            borderRadius: 14,
            background: "rgba(9, 4, 28, 0.82)",
            border: "1px solid rgba(255,255,255,0.12)",
            display: "grid",
            gap: 10,
          }}
        >
          <div style={{ fontSize: 12.5, fontWeight: 800, color: "#f3e8ff", textTransform: "uppercase", letterSpacing: "0.05em" }}>
            100% Transparent On-Chain Payout Split (Disclosed Before Joining)
          </div>
          <div
            style={{
              height: 14,
              borderRadius: 999,
              overflow: "hidden",
              display: "flex",
              background: "rgba(255,255,255,0.08)",
            }}
          >
            <div style={{ width: `${network.publisherShareBps / 100}%`, background: "linear-gradient(90deg, #10b981, #34d399)" }} />
            {network.operatorFeeBps > 0 ? <div style={{ width: `${network.operatorFeeBps / 100}%`, background: accent }} /> : null}
            <div style={{ width: `${network.protocolFeeBps / 100}%`, background: "#fbbf24" }} />
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 16, fontSize: 13.5, color: "#ebe4fb" }}>
            <span>
              <strong style={{ color: "#6ee7b7" }}>{pct(network.publisherShareBps)}</strong> Direct to Publishers
            </span>
            <span>
              <strong style={{ color: accent }}>{pct(network.operatorFeeBps)}</strong> {network.name} Operator Fee
            </span>
            <span>
              <strong style={{ color: "#fde047" }}>{pct(network.protocolFeeBps)}</strong> Panorama Protocol Base Fee
            </span>
          </div>
          <div style={{ fontSize: 12.5, color: "#c9bce9" }}>
            {network.backfillEnabled
              ? `Hybrid Backfill Active: Unsold slots automatically fill from Panorama Open Network (publishers keep ${pct(network.backfillPublisherShareBps)} on backfill fills).`
              : "Private-Only Inventory: This network serves direct network campaigns only."}
            {" · "}
            Moderation: <strong>{network.moderationMode === "manual" ? "Operator Review Required" : "Instant Auto-Approve"}</strong>.
          </div>
        </div>
      </div>

      {joinedResult ? (
        <div className="v2-card" style={{ padding: 24, borderColor: "#34d399", display: "grid", gap: 14 }}>
          <h2 style={{ margin: 0, fontSize: 20, color: "#6ee7b7", display: "flex", alignItems: "center", gap: 8 }}>
            <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
            {joinedResult.status === "pending"
              ? `Application Submitted to ${network.name}`
              : `Welcome to ${network.name}!`}
          </h2>
          <p style={{ margin: 0, fontSize: 14, color: "#e2daf6" }}>
            {joinedResult.status === "pending"
              ? "Your site is in the operator's review queue. Once approved, your embed below activates automatically."
              : "Your account is approved and active immediately."}
          </p>
          {joinedResult.embedSnippet ? (
            <>
              <pre
                style={{
                  margin: 0,
                  padding: 14,
                  borderRadius: 10,
                  background: "#08041c",
                  border: "1px solid rgba(167,139,250,0.3)",
                  color: "#e9d5ff",
                  fontSize: 12,
                  whiteSpace: "pre-wrap",
                  wordBreak: "break-all",
                }}
              >
                {joinedResult.embedSnippet}
              </pre>
              <button
                type="button"
                onClick={() => void copy(joinedResult.embedSnippet || "", "joined-embed")}
                className="v2-btn-primary"
                style={{ justifySelf: "start" }}
              >
                {isCopied("joined-embed") ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {isCopied("joined-embed") ? "Copied Embed Snippet" : "Copy 1-Line Embed Snippet"}
              </button>
            </>
          ) : null}
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <Link href={role === "publisher" ? "/saas/publisher" : "/saas/advertiser"} className="v2-btn-secondary">
              Open {role === "publisher" ? "Publisher" : "Advertiser"} Studio →
            </Link>
          </div>
        </div>
      ) : (
        <form
          data-ftdp-ignore="true"
          onSubmit={handleJoin}
          className="v2-card"
          style={{ padding: 24, display: "grid", gap: 16 }}
        >
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => setRole("publisher")}
              className={role === "publisher" ? "v2-btn-primary" : "v2-btn-secondary"}
            >
              Join as Publisher (Earn USDC)
            </button>
            <button
              type="button"
              onClick={() => setRole("advertiser")}
              className={role === "advertiser" ? "v2-btn-primary" : "v2-btn-secondary"}
            >
              Join as Advertiser (Sponsor Sites)
            </button>
          </div>

          {error ? (
            <div
              role="alert"
              style={{
                padding: "10px 14px",
                borderRadius: 10,
                background: "rgba(244, 63, 94, 0.16)",
                border: "1px solid rgba(251, 113, 133, 0.45)",
                color: "#fecdd3",
                fontSize: 13,
              }}
            >
              {error}
            </div>
          ) : null}

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 14 }}>
            <label style={{ display: "grid", gap: 6, fontSize: 13, color: "#e8dff7" }}>
              {role === "publisher" ? "Publication / Site Name *" : "Brand / Agency Name *"}
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={role === "publisher" ? "e.g. Daily Solana Brief" : "e.g. Acme DeFi"}
                style={{
                  padding: "10px 12px",
                  borderRadius: 9,
                  border: "1px solid rgba(167,139,250,0.3)",
                  background: "#08041c",
                  color: "#fff",
                }}
              />
            </label>

            <label style={{ display: "grid", gap: 6, fontSize: 13, color: "#e8dff7" }}>
              {role === "publisher" ? "Website Domain *" : "Brand Domain (optional)"}
              <input
                type="text"
                required={role === "publisher"}
                value={siteDomain}
                onChange={(e) => setSiteDomain(e.target.value)}
                placeholder="yourdomain.com"
                style={{
                  padding: "10px 12px",
                  borderRadius: 9,
                  border: "1px solid rgba(167,139,250,0.3)",
                  background: "#08041c",
                  color: "#fff",
                }}
              />
            </label>
          </div>

          {role === "publisher" ? (
            <label style={{ display: "grid", gap: 6, fontSize: 13, color: "#e8dff7" }}>
              Solana USDC Payout Wallet (optional now, can set in Studio later)
              <input
                type="text"
                value={payoutWallet}
                onChange={(e) => setPayoutWallet(e.target.value)}
                placeholder="Your Solana address for instant USDC splits"
                style={{
                  padding: "10px 12px",
                  borderRadius: 9,
                  border: "1px solid rgba(167,139,250,0.3)",
                  background: "#08041c",
                  color: "#fff",
                }}
              />
            </label>
          ) : null}

          <label style={{ display: "flex", alignItems: "flex-start", gap: 10, fontSize: 13, color: "#e2daf6", cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={acceptedFee}
              onChange={(e) => setAcceptedFee(e.target.checked)}
              style={{ marginTop: 3 }}
            />
            <span>
              I acknowledge the transparent payout split for <strong>{network.name}</strong>:{" "}
              <strong>{pct(network.publisherShareBps)}</strong> to publishers,{" "}
              <strong>{pct(network.operatorFeeBps)}</strong> to {network.name}, and{" "}
              <strong>{pct(network.protocolFeeBps)}</strong> to Panorama Protocol.
            </span>
          </label>

          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <button type="submit" disabled={submitting} className="v2-btn-primary">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              {submitting ? "Joining…" : `Join ${network.name}`}
            </button>
            <Link href="/saas/login" style={{ fontSize: 13, color: "#c4b5fd", textDecoration: "underline" }}>
              Need to sign in first?
            </Link>
          </div>
        </form>
      )}
    </div>
  );
}
