"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Check,
  Copy,
  ExternalLink,
  Link2,
  MousePointerClick,
  Plus,
  RefreshCw,
  ShieldCheck,
  Users,
} from "lucide-react";
import type { WorkspaceUserContext } from "@/components/saas/WorkspaceShell";
import {
  SAAS_FORM_CARD_STYLE,
  SAAS_INPUT_STYLE,
  SAAS_LABEL_STYLE,
  SAAS_SUBCARD_STYLE,
  SaasBanner,
  SaasButton,
  SaasCard,
  SaasStatusBadge,
} from "@/components/saas/saasUi";
import {
  buildOwnerBody,
  buildOwnerQuery,
  getErrorMessage,
  saasFetchJson,
  useClipboardCopy,
} from "@/lib/saasApi";
import { sanitizeExternalUrl } from "@/lib/security";

interface BountyTeamMember {
  handle: string;
  role: "creator" | "agent" | "publisher";
  shareBps: number;
  earnedUsdc: number;
}

interface BountyLeader {
  linkCode: string;
  trackingUrl: string;
  handle: string;
  role: string;
  verifiedClicks: number;
  blockedBotClicks: number;
  earnedUsdc: number;
  teamMembers: BountyTeamMember[];
}

interface ClickBountyItem {
  id: string;
  brandName: string;
  title: string;
  description: string;
  targetUrl: string;
  category: string;
  targetClicks: number;
  totalBountyUsdc: number;
  payoutPerClickUsdc: number;
  payoutMode: string;
  botShieldMode: string;
  allowTeamSplits: boolean;
  verifiedClicks: number;
  blockedBotClicks: number;
  duplicateClicks: number;
  paidOutUsdc: number;
  remainingUsdc: number;
  progressPct: number;
  status: string;
  deadline: string;
  participantsCount: number;
  leaderboard: BountyLeader[];
}

interface ClaimedLinkResult {
  bountyId: string;
  bountyTitle: string;
  linkCode: string;
  trackingUrl: string;
  payoutPerClickUsdc: number;
  teamMembers: BountyTeamMember[];
}

export function ClickBountiesPanel({
  ctx,
  role,
  apiUrl,
  ownerHeaders,
  accent = "#34d399",
}: {
  ctx: WorkspaceUserContext;
  role: "advertiser" | "publisher" | "creator";
  apiUrl: string;
  ownerHeaders?: Record<string, string>;
  accent?: string;
}) {
  const [bounties, setBounties] = useState<ClickBountyItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [claimedLink, setClaimedLink] = useState<ClaimedLinkResult | null>(null);
  const { copiedKey, copy } = useClipboardCopy();

  // Brand Click Bounty Launcher Form
  const [brandName, setBrandName] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [targetUrl, setTargetUrl] = useState("https://");
  const [targetClicks, setTargetClicks] = useState("500");
  const [totalBountyUsdc, setTotalBountyUsdc] = useState("250");
  const [botShieldMode, setBotShieldMode] = useState<"standard" | "strict">("standard");
  const [allowTeamSplits, setAllowTeamSplits] = useState(true);

  // Join / Team Split options
  const [partnerHandle, setPartnerHandle] = useState("");
  const [enableTeamSplit, setEnableTeamSplit] = useState(false);

  const loadBounties = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await saasFetchJson<{ data?: ClickBountyItem[] }>(`${apiUrl}/v1/bounties`, {
        headers: ownerHeaders,
      });
      setBounties(Array.isArray(res?.data) ? res.data : []);
    } catch (err) {
      setError(getErrorMessage(err, "Could not load Click Bounties"));
    } finally {
      setLoading(false);
    }
  }, [apiUrl, ownerHeaders]);

  useEffect(() => {
    void loadBounties();
  }, [loadBounties]);

  const rawClicks = Number(targetClicks);
  const parsedClicks =
    targetClicks.trim() !== "" && Number.isFinite(rawClicks)
      ? Math.max(10, Math.round(rawClicks))
      : 500;
  const rawUsdc = Number(totalBountyUsdc);
  const parsedUsdc =
    totalBountyUsdc.trim() !== "" && Number.isFinite(rawUsdc)
      ? Math.max(1, rawUsdc)
      : 250;
  const estPerClickNet = ((parsedUsdc * 0.965) / parsedClicks).toFixed(4);
  const hasAnySplitBounty = bounties.length === 0 || bounties.some((b) => b.allowTeamSplits !== false);

  const handleCreateBounty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ctx.isAuthenticated) {
      setError("Sign in first to launch a Click Bounty.");
      ctx.openLogin();
      return;
    }
    const safeTarget = sanitizeExternalUrl(targetUrl.trim());
    if (!safeTarget) {
      setError("Destination URL must be a valid https:// URL.");
      return;
    }
    setBusy("create");
    setError(null);
    setNotice(null);
    try {
      const qs = buildOwnerQuery(ctx.ownerKey, ctx.solanaWallet, ctx.email);
      await saasFetchJson(`${apiUrl}/v1/bounties${qs}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(ownerHeaders || {}) },
        body: JSON.stringify({
          ...buildOwnerBody(ctx.ownerKey, ctx.solanaWallet, ctx.email),
          brandName: brandName.trim() || "Panorama Brand",
          title: title.trim(),
          description: description.trim() || "Drive verified human clicks and earn USDC per click.",
          targetUrl: safeTarget,
          targetClicks: parsedClicks,
          totalBountyUsdc: parsedUsdc,
          botShieldMode,
          allowTeamSplits,
        }),
      });
      setTitle("");
      setDescription("");
      setTargetUrl("https://");
      setNotice("Click Bounty launched! Creators, Publishers & AI Agents can now claim tracking links.");
      await loadBounties();
    } catch (err) {
      setError(getErrorMessage(err, "Could not launch Click Bounty"));
    } finally {
      setBusy(null);
    }
  };

  const handleJoinBounty = async (bounty: ClickBountyItem) => {
    if (role === "advertiser") {
      setError("Switch to Creator or Publisher Studio to claim a Click Bounty tracking link.");
      return;
    }
    if (!ctx.isAuthenticated) {
      setError("Sign in first to claim a Click Bounty tracking link.");
      ctx.openLogin();
      return;
    }
    setBusy(`join:${bounty.id}`);
    setError(null);
    setNotice(null);
    try {
      const myHandle = (ctx.email ? ctx.email.split("@")[0] : ctx.solanaWallet?.slice(0, 8)) || `${role}_partner`;
      const qs = buildOwnerQuery(ctx.ownerKey, ctx.solanaWallet, ctx.email);
      const teamMembers =
        enableTeamSplit && bounty.allowTeamSplits !== false && partnerHandle.trim()
          ? [
              { handle: myHandle, role, shareBps: 6000 },
              {
                handle: partnerHandle.trim(),
                role: role === "creator" ? "agent" : "creator",
                shareBps: 3650,
              },
            ]
          : undefined;

      const res = await saasFetchJson<{ data?: ClaimedLinkResult }>(
        `${apiUrl}/v1/bounties/${encodeURIComponent(bounty.id)}/join${qs}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", ...(ownerHeaders || {}) },
          body: JSON.stringify({
            ...buildOwnerBody(ctx.ownerKey, ctx.solanaWallet, ctx.email),
            handle: myHandle,
            role,
            payoutWallet: ctx.solanaWallet || undefined,
            teamMembers,
          }),
        }
      );
      if (res?.data) {
        setClaimedLink(res.data);
        setNotice(
          teamMembers
            ? `Team Split tracking link created (60% ${myHandle} / 36.5% ${partnerHandle.trim()} / 3.5% protocol)!`
            : "Your unique anti-bot Click Bounty tracking link is ready — share it to earn USDC!"
        );
      }
      await loadBounties();
    } catch (err) {
      setError(getErrorMessage(err, "Could not claim Click Bounty link"));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <SaasBanner variant="success" message={notice} />
      <SaasBanner variant="error" message={error} />

      {/* Brand / Advertiser Click Bounty Launcher */}
      {role === "advertiser" ? (
        <SaasCard style={{ display: "grid", gap: 14, borderColor: "rgba(52, 211, 153, 0.4)" }}>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
            <div style={{ display: "grid", gap: 4 }}>
              <span style={{ fontSize: 11, fontWeight: 800, color: "#34d399", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                Performance-Only Acquisition · Zero Bot Drain
              </span>
              <h3 style={{ margin: 0, fontSize: 19, fontWeight: 800, color: "#ffffff" }}>
                Start Your First Click Bounty
              </h3>
              <p style={{ margin: 0, fontSize: 13, color: "#cfc3ec" }}>
                Set <strong>X verified clicks</strong> for <strong>Y USDC</strong>. UGC Creators, Publishers, and external AI Agents claim tracked split links and earn only when real humans click.
              </p>
            </div>
            <SaasStatusBadge tone="active">Est. ${estPerClickNet} USDC / verified click (96.5% net)</SaasStatusBadge>
          </div>

          <form onSubmit={handleCreateBounty} style={{ ...SAAS_FORM_CARD_STYLE, display: "grid", gap: 12 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 10 }}>
              <label style={SAAS_LABEL_STYLE}>
                <span>Brand Name</span>
                <input
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder="e.g. Acme Solana Wallet"
                  style={SAAS_INPUT_STYLE}
                />
              </label>
              <label style={SAAS_LABEL_STYLE}>
                <span>Bounty Headline *</span>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Drive 500 Verified Signups to Our Launch Page"
                  style={SAAS_INPUT_STYLE}
                />
              </label>
              <label style={SAAS_LABEL_STYLE}>
                <span>Destination URL (HTTPS) *</span>
                <input
                  required
                  type="url"
                  value={targetUrl}
                  onChange={(e) => setTargetUrl(e.target.value)}
                  placeholder="https://yourbrand.com/launch"
                  style={SAAS_INPUT_STYLE}
                />
              </label>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 10 }}>
              <label style={SAAS_LABEL_STYLE}>
                <span>Target Verified Clicks (X) *</span>
                <input
                  required
                  type="number"
                  min={10}
                  max={10000000}
                  value={targetClicks}
                  onChange={(e) => setTargetClicks(e.target.value)}
                  style={SAAS_INPUT_STYLE}
                />
              </label>
              <label style={SAAS_LABEL_STYLE}>
                <span>Total Bounty Pool (Y USDC) *</span>
                <input
                  required
                  type="number"
                  min={1}
                  max={1000000}
                  step="0.01"
                  value={totalBountyUsdc}
                  onChange={(e) => setTotalBountyUsdc(e.target.value)}
                  style={SAAS_INPUT_STYLE}
                />
              </label>
              <label style={SAAS_LABEL_STYLE}>
                <span>Anti-Bot Shield</span>
                <select
                  value={botShieldMode}
                  onChange={(e) => setBotShieldMode(e.target.value === "strict" ? "strict" : "standard")}
                  style={SAAS_INPUT_STYLE}
                >
                  <option value="standard">Standard (Bot UA + 24h Zero-PII Dedupe + Burst Cap)</option>
                  <option value="strict">Strict (+ Verified Dwell / DecisionToken)</option>
                </select>
              </label>
            </div>

            <label style={SAAS_LABEL_STYLE}>
              <span>Brief for Creators &amp; AI Agents</span>
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Key talking points, audience angle, or product hook..."
                style={SAAS_INPUT_STYLE}
              />
            </label>

            <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
              <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 12.5, color: "#d8ccec", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={allowTeamSplits}
                  onChange={(e) => setAllowTeamSplits(e.target.checked)}
                  style={{ accentColor: "#34d399" }}
                />
                Allow Creator + AI Agent Team Splits (auto-split 96.5% reward via Solana)
              </label>

              <SaasButton
                type="submit"
                variant="primary"
                size="md"
                accentBg="#34d399"
                accentColor="#092119"
                disabled={busy === "create"}
              >
                <Plus className="w-4 h-4" /> Launch Click Bounty (${parsedUsdc} USDC)
              </SaasButton>
            </div>
          </form>
        </SaasCard>
      ) : null}

      {/* Claimed Tracking Link Banner */}
      {claimedLink ? (
        <SaasCard style={{ borderColor: "#34d399", background: "rgba(16, 185, 129, 0.1)", display: "grid", gap: 10 }}>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
            <strong style={{ color: "#6ee7b7", fontSize: 14, display: "inline-flex", alignItems: "center", gap: 6 }}>
              <Link2 className="w-4 h-4" /> Your Live Tracking Link ({claimedLink.bountyTitle})
            </strong>
            <SaasStatusBadge tone="active">${claimedLink.payoutPerClickUsdc.toFixed(4)} USDC / verified click</SaasStatusBadge>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
            <code
              style={{
                flex: "1 1 280px",
                padding: "9px 12px",
                borderRadius: 8,
                background: "rgba(9, 4, 24, 0.85)",
                color: "#ffffff",
                fontSize: 12.5,
                wordBreak: "break-all",
              }}
            >
              {claimedLink.trackingUrl}
            </code>
            <SaasButton
              variant="primary"
              size="md"
              accentBg="#34d399"
              accentColor="#092119"
              onClick={() => copy(claimedLink.trackingUrl, "claimed-bounty-url")}
            >
              {copiedKey === "claimed-bounty-url" ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copiedKey === "claimed-bounty-url" ? "Copied!" : "Copy Link"}
            </SaasButton>
          </div>
          {claimedLink.teamMembers.length > 1 ? (
            <div style={{ fontSize: 12, color: "#d8ccec" }}>
              Team Split:{" "}
              {claimedLink.teamMembers.map((m) => `${m.handle} (${(m.shareBps / 100).toFixed(1)}%)`).join(" + ")} + Protocol (3.5%)
            </div>
          ) : null}
        </SaasCard>
      ) : null}

      {/* Open Click Bounties Board */}
      <SaasCard style={{ display: "grid", gap: 14 }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
          <div style={{ display: "grid", gap: 3 }}>
            <strong style={{ fontSize: 16, color: "#ffffff", display: "inline-flex", alignItems: "center", gap: 8 }}>
              <MousePointerClick className="w-4 h-4" style={{ color: accent }} /> Live Click Bounties Marketplace ({bounties.length})
            </strong>
            <span style={{ fontSize: 12.5, color: "#cfc3ec" }}>
              Claim a link solo or team up with an AI Agent / UGC Creator to split verified click rewards automatically.
            </span>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
            {role !== "advertiser" && hasAnySplitBounty ? (
              <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: "#d8ccec" }}>
                <input
                  type="checkbox"
                  checked={enableTeamSplit}
                  onChange={(e) => setEnableTeamSplit(e.target.checked)}
                  style={{ accentColor: accent }}
                />
                <Users className="w-3.5 h-3.5" /> Pair Team Split (60/36.5%)
              </label>
            ) : null}
            {enableTeamSplit && role !== "advertiser" && hasAnySplitBounty ? (
              <input
                value={partnerHandle}
                onChange={(e) => setPartnerHandle(e.target.value)}
                placeholder={role === "creator" ? "AI Agent handle (e.g. @growth_bot)" : "Creator handle"}
                style={{ ...SAAS_INPUT_STYLE, width: 210, padding: "6px 10px", fontSize: 12 }}
              />
            ) : null}
            <SaasButton variant="ghost" size="sm" onClick={loadBounties} disabled={loading}>
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </SaasButton>
          </div>
        </div>

        {bounties.length === 0 ? (
          <div style={{ ...SAAS_SUBCARD_STYLE, fontSize: 13, color: "#b4a5dc" }}>
            No Click Bounties posted yet. Launch the first one above!
          </div>
        ) : (
          <div style={{ display: "grid", gap: 12 }}>
            {bounties.map((b) => {
              const safeTargetUrl = sanitizeExternalUrl(b.targetUrl);
              const supportsTeamSplit = b.allowTeamSplits !== false;
              const useTeamSplit = supportsTeamSplit && enableTeamSplit && Boolean(partnerHandle.trim());
              return (
                <div key={b.id} style={{ ...SAAS_SUBCARD_STYLE, display: "grid", gap: 10 }}>
                  <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
                    <div style={{ display: "grid", gap: 4, maxWidth: 680 }}>
                      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
                        <strong style={{ color: "#ffffff", fontSize: 15 }}>{b.title}</strong>
                        <SaasStatusBadge tone={b.status === "active" ? "active" : b.status === "completed" ? "info" : "paused"}>
                          {b.status.toUpperCase()}
                        </SaasStatusBadge>
                        {!supportsTeamSplit ? (
                          <SaasStatusBadge tone="info">SOLO ONLY</SaasStatusBadge>
                        ) : null}
                        <span style={{ fontSize: 11.5, color: "#a594d4" }}>by {b.brandName}</span>
                      </div>
                      <p style={{ margin: 0, fontSize: 12.5, color: "#cfc3ec", lineHeight: 1.48 }}>{b.description}</p>
                      {safeTargetUrl ? (
                        <a
                          href={safeTargetUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ fontSize: 11.8, color: "#93c5fd", display: "inline-flex", alignItems: "center", gap: 4, textDecoration: "none" }}
                        >
                          Target: {safeTargetUrl} <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span style={{ fontSize: 11.8, color: "#a594d4" }}>
                          Target URL unavailable
                        </span>
                      )}
                    </div>

                    <div style={{ display: "grid", gap: 4, textAlign: "right" }}>
                      <strong style={{ fontSize: 17, color: "#6ee7b7" }}>${b.totalBountyUsdc.toLocaleString()} USDC</strong>
                      <span style={{ fontSize: 12, color: "#fde68a", fontWeight: 700 }}>
                        ${b.payoutPerClickUsdc.toFixed(4)} / verified click
                      </span>
                      <span style={{ fontSize: 11.2, color: "#a594d4" }}>
                        {b.verifiedClicks.toLocaleString()} / {b.targetClicks.toLocaleString()} clicks ({b.progressPct}%)
                      </span>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div style={{ height: 6, borderRadius: 999, background: "rgba(255,255,255,0.08)", overflow: "hidden" }}>
                    <div
                      style={{
                        width: `${b.progressPct}%`,
                        height: "100%",
                        background: "linear-gradient(90deg, #34d399, #60a5fa)",
                      }}
                    />
                  </div>

                  <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: 11.5, color: "#b4a5dc", display: "inline-flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                      <ShieldCheck className="w-3.5 h-3.5" style={{ color: "#34d399" }} />
                      Bot Shield: {b.blockedBotClicks} bots blocked · {b.duplicateClicks} dupes filtered · {b.participantsCount} link(s) active
                    </span>

                    {b.status === "active" ? (
                      role === "advertiser" ? (
                        <span style={{ fontSize: 11.5, color: "#93c5fd" }}>
                          Join from Creator or Publisher Studio to claim tracking links
                        </span>
                      ) : (
                        <SaasButton
                          variant="primary"
                          size="sm"
                          accentBg={accent}
                          accentColor="#0b0522"
                          disabled={busy === `join:${b.id}`}
                          onClick={() => void handleJoinBounty(b)}
                        >
                          <Link2 className="w-3.5 h-3.5" />
                          {!supportsTeamSplit
                            ? "Claim Solo Link"
                            : useTeamSplit
                              ? "Claim Team Split Link"
                              : "Claim Tracking Link & Earn"}
                        </SaasButton>
                      )
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </SaasCard>
    </div>
  );
}
