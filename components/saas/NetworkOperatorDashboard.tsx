"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Globe,
  Layers,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sliders,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import { WorkspaceShell, WorkspaceUserContext } from "@/components/saas/WorkspaceShell";
import {
  SAAS_CARD_STYLE,
  SAAS_FORM_CARD_STYLE,
  SAAS_INPUT_STYLE,
  SAAS_KPI_GRID_STYLE,
  SAAS_LABEL_STYLE,
  SAAS_PAGE_MAIN_STYLE,
  SAAS_SUBCARD_STYLE,
  SAAS_TABLE_STYLE,
  SAAS_TD_STYLE,
  SAAS_TH_STYLE,
  SAAS_THEAD_ROW_STYLE,
  SAAS_TR_STYLE,
  SAAS_TWO_COL_GRID_STYLE,
  SaasBanner,
} from "@/components/saas/saasUi";

function NetworkKpiCard({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: string;
  sub: string;
  accent: string;
}) {
  return (
    <div style={{ ...SAAS_CARD_STYLE, padding: 18, borderColor: `${accent}44`, display: "grid", gap: 6 }}>
      <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: accent }}>
        {label}
      </div>
      <div style={{ fontSize: 24, fontWeight: 900, color: "#ffffff" }}>{value}</div>
      <div style={{ fontSize: 12, color: "#c9bce9" }}>{sub}</div>
    </div>
  );
}
import { saasFetchJson, useClipboardCopy } from "@/lib/saasApi";
import { isValidSolanaAddress } from "@/lib/security";

interface AdNetworkItem {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  logoUrl: string | null;
  accentColor: string;
  customDomain: string | null;
  operatorWallet: string | null;
  operatorFeeBps: number;
  protocolFeeBps: number;
  publisherShareBps: number;
  backfillEnabled: boolean;
  backfillSyndicationBps: number;
  backfillPublisherShareBps: number;
  moderationMode: "auto" | "manual";
  allowedCategories: string[];
  blockedDomains?: string[];
  status: "active" | "paused";
  isPublic: boolean;
  isFlagship: boolean;
  isOwner: boolean;
  counts: {
    activePublishers: number;
    pendingMembers?: number;
    activeAdvertisers: number;
    activePlacements: number;
    activeCampaigns: number;
  };
  stats: {
    directImpressions: number;
    backfillImpressions: number;
    grossUsdc: number;
    publisherUsdc: number;
    operatorCommissionUsdc: number;
    protocolFeeUsdc: number;
  };
  embedSnippet: string;
  joinPath: string;
}

interface NetworkMember {
  id: string;
  networkId: string;
  role: "publisher" | "advertiser";
  displayName: string;
  siteDomain: string | null;
  payoutWallet: string | null;
  placementId: string | null;
  acceptedOperatorFeeBps: number;
  acceptedPublisherShareBps: number;
  status: "pending" | "approved" | "rejected" | "suspended";
  moderationReason: string | null;
  createdAt: string;
}

interface LedgerEntry {
  id: string;
  fillSource: "network_direct" | "panorama_backfill";
  eventCount: number;
  grossUsdc: number;
  publisherUsdc: number;
  operatorCommissionUsdc: number;
  protocolFeeUsdc: number;
  createdAt: string;
}

function fmtUsdc(val: number): string {
  const n = Number(val || 0);
  return `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function fmtPct(bps: number): string {
  return `${(Number(bps || 0) / 100).toFixed(bps % 100 === 0 ? 0 : 1)}%`;
}

function SplitVisualBar({
  publisherBps,
  operatorBps,
  protocolBps,
  accent,
}: {
  publisherBps: number;
  operatorBps: number;
  protocolBps: number;
  accent: string;
}) {
  const pubPct = Math.max(0, publisherBps / 100);
  const opPct = Math.max(0, operatorBps / 100);
  const protoPct = Math.max(0, protocolBps / 100);
  return (
    <div style={{ display: "grid", gap: 8 }}>
      <div
        role="img"
        aria-label={`Revenue split: ${pubPct.toFixed(1)}% Publisher, ${opPct.toFixed(1)}% Operator, ${protoPct.toFixed(1)}% Panorama Protocol`}
        style={{
          height: 14,
          borderRadius: 999,
          overflow: "hidden",
          display: "flex",
          background: "rgba(255,255,255,0.08)",
          border: "1px solid rgba(255,255,255,0.12)",
        }}
      >
        <div style={{ width: `${pubPct}%`, background: "linear-gradient(90deg, #10b981, #34d399)" }} />
        {opPct > 0 ? <div style={{ width: `${opPct}%`, background: accent || "#a78bfa" }} /> : null}
        <div style={{ width: `${protoPct}%`, background: "#fbbf24" }} />
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 14, fontSize: 12.5, color: "#e5dcf8" }}>
        <span>
          <strong style={{ color: "#6ee7b7" }}>{pubPct.toFixed(1)}%</strong> Publisher
        </span>
        <span>
          <strong style={{ color: accent || "#c4b5fd" }}>{opPct.toFixed(1)}%</strong> Your Network Fee
        </span>
        <span>
          <strong style={{ color: "#fde047" }}>{protoPct.toFixed(1)}%</strong> Panorama Protocol (Flat Base)
        </span>
      </div>
    </div>
  );
}

function NetworkOperatorInner({ ctx }: { ctx: WorkspaceUserContext }) {
  const [tab, setTab] = useState<"overview" | "launch" | "moderation" | "embed">("overview");
  const [networks, setNetworks] = useState<AdNetworkItem[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [members, setMembers] = useState<NetworkMember[]>([]);
  const [ledger, setLedger] = useState<LedgerEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<{ variant: "success" | "error" | "info"; text: string } | null>(null);
  const { isCopied, copy } = useClipboardCopy();

  // Create form state
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [tagline, setTagline] = useState("");
  const [operatorWallet, setOperatorWallet] = useState(ctx.solanaWallet || "");
  const [operatorFeeBps, setOperatorFeeBps] = useState(1000); // 10%
  const [backfillEnabled, setBackfillEnabled] = useState(true);
  const [backfillSyndicationBps, setBackfillSyndicationBps] = useState(150); // 1.5%
  const [moderationMode, setModerationMode] = useState<"auto" | "manual">("manual");
  const [accentColor, setAccentColor] = useState("#a78bfa");
  const [customDomain, setCustomDomain] = useState("");
  const [blockedDomainsText, setBlockedDomainsText] = useState("");

  // Edit settings state for selected owned network
  const [editFeeBps, setEditFeeBps] = useState(1000);
  const [editBackfillEnabled, setEditBackfillEnabled] = useState(true);
  const [editBackfillBps, setEditBackfillBps] = useState(150);
  const [editModMode, setEditModMode] = useState<"auto" | "manual">("manual");
  const [editBlockedText, setEditBlockedText] = useState("");

  useEffect(() => {
    if (ctx.solanaWallet && !operatorWallet) {
      setOperatorWallet(ctx.solanaWallet);
    }
  }, [ctx.solanaWallet, operatorWallet]);

  const loadNetworks = useCallback(async () => {
    setLoading(true);
    try {
      const res = await saasFetchJson<{ data?: AdNetworkItem[] }>("/v1/networks", { method: "GET" });
      const list = Array.isArray(res?.data) ? res.data : [];
      setNetworks(list);
      setSelectedId((prev) => {
        if (prev && list.some((n) => n.id === prev)) return prev;
        const firstOwned = list.find((n) => n.isOwner && !n.isFlagship);
        return firstOwned ? firstOwned.id : list[0]?.id || "";
      });
    } catch (err) {
      setBanner({
        variant: "error",
        text: err instanceof Error ? err.message : "Could not load ad networks.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadNetworks();
  }, [loadNetworks, ctx.isAuthenticated]);

  const selectedNetwork = useMemo(
    () => networks.find((n) => n.id === selectedId) || networks[0] || null,
    [networks, selectedId]
  );

  useEffect(() => {
    if (!selectedNetwork) return;
    setEditFeeBps(selectedNetwork.operatorFeeBps);
    setEditBackfillEnabled(selectedNetwork.backfillEnabled);
    setEditBackfillBps(selectedNetwork.backfillSyndicationBps);
    setEditModMode(selectedNetwork.moderationMode);
    setEditBlockedText((selectedNetwork.blockedDomains || []).join(", "));

    if (!selectedNetwork.isOwner || selectedNetwork.isFlagship || !ctx.isAuthenticated) {
      setMembers([]);
      setLedger([]);
      return;
    }
    let alive = true;
    void (async () => {
      try {
        const [memRes, earnRes] = await Promise.allSettled([
          saasFetchJson<{ data?: NetworkMember[] }>(`/v1/networks/${encodeURIComponent(selectedNetwork.id)}/members`),
          saasFetchJson<{ data?: { recentLedger?: LedgerEntry[] } }>(
            `/v1/networks/${encodeURIComponent(selectedNetwork.id)}/earnings`
          ),
        ]);
        if (!alive) return;
        setMembers(memRes.status === "fulfilled" && Array.isArray(memRes.value?.data) ? memRes.value.data : []);
        setLedger(
          earnRes.status === "fulfilled" && Array.isArray(earnRes.value?.data?.recentLedger)
            ? earnRes.value.data.recentLedger
            : []
        );
      } catch {
        // non-blocking
      }
    })();
    return () => {
      alive = false;
    };
  }, [selectedNetwork, ctx.isAuthenticated]);

  const handleCreateNetwork = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ctx.isAuthenticated) {
      ctx.openLogin();
      return;
    }
    const cleanWallet = operatorWallet.trim();
    if (!isValidSolanaAddress(cleanWallet)) {
      setBanner({ variant: "error", text: "Enter a valid Solana wallet address to receive your USDC network commissions." });
      return;
    }
    setBusy(true);
    setBanner(null);
    try {
      const blockedDomains = blockedDomainsText
        .split(/[,\n]/)
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await saasFetchJson<{ data?: AdNetworkItem }>("/v1/networks", {
        method: "POST",
        body: JSON.stringify({
          name: name.trim(),
          slug: slug.trim() || undefined,
          tagline: tagline.trim(),
          operatorWallet: cleanWallet,
          operatorFeeBps,
          backfillEnabled,
          backfillSyndicationBps,
          moderationMode,
          accentColor,
          customDomain: customDomain.trim() || undefined,
          blockedDomains,
        }),
      });
      const created = res?.data;
      setBanner({
        variant: "success",
        text: `Ad network "${created?.name || name}" is live! Share /join/${created?.slug || slug} with publishers & advertisers.`,
      });
      setName("");
      setSlug("");
      setTagline("");
      setCustomDomain("");
      setBlockedDomainsText("");
      await loadNetworks();
      if (created?.id) {
        setSelectedId(created.id);
        setTab("overview");
      }
    } catch (err) {
      setBanner({
        variant: "error",
        text: err instanceof Error ? err.message : "Failed to launch ad network.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedNetwork || !selectedNetwork.isOwner || selectedNetwork.isFlagship) return;
    setBusy(true);
    setBanner(null);
    try {
      const blockedDomains = editBlockedText
        .split(/[,\n]/)
        .map((s) => s.trim())
        .filter(Boolean);
      await saasFetchJson(`/v1/networks/${encodeURIComponent(selectedNetwork.id)}`, {
        method: "PATCH",
        body: JSON.stringify({
          operatorFeeBps: editFeeBps,
          backfillEnabled: editBackfillEnabled,
          backfillSyndicationBps: editBackfillBps,
          moderationMode: editModMode,
          blockedDomains,
        }),
      });
      setBanner({ variant: "success", text: "Updated network fee split, backfill, and moderation policy." });
      await loadNetworks();
    } catch (err) {
      setBanner({ variant: "error", text: err instanceof Error ? err.message : "Failed to update settings." });
    } finally {
      setBusy(false);
    }
  };

  const handleModerate = async (memberId: string, action: "approve" | "reject" | "suspend") => {
    if (!selectedNetwork) return;
    setBusy(true);
    setBanner(null);
    try {
      await saasFetchJson(
        `/v1/networks/${encodeURIComponent(selectedNetwork.id)}/moderation/${encodeURIComponent(memberId)}`,
        {
          method: "POST",
          body: JSON.stringify({ action }),
        }
      );
      setBanner({ variant: "success", text: `Member ${action}d successfully.` });
      await loadNetworks();
    } catch (err) {
      setBanner({ variant: "error", text: err instanceof Error ? err.message : "Moderation update failed." });
    } finally {
      setBusy(false);
    }
  };

  const joinFullUrl = selectedNetwork ? `https://panoramaprotocol.com${selectedNetwork.joinPath}` : "";
  const totalImps =
    Number(selectedNetwork?.stats?.directImpressions || 0) +
    Number(selectedNetwork?.stats?.backfillImpressions || 0);
  const directPct =
    totalImps > 0
      ? `${((Number(selectedNetwork?.stats?.directImpressions || 0) / totalImps) * 100).toFixed(0)}% direct`
      : "Ready for traffic";

  return (
    <div style={{ ...SAAS_PAGE_MAIN_STYLE, display: "grid", gap: 20 }}>
      {banner ? <SaasBanner variant={banner.variant}>{banner.text}</SaasBanner> : null}

      {/* Top Network Selector + Action Bar */}
      <div
        style={{
          ...SAAS_CARD_STYLE,
          padding: "16px 20px",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
          <label htmlFor="panorama-network-select" style={{ fontSize: 12.5, fontWeight: 700, color: "#c4b5fd" }}>
            Active Ad Network:
          </label>
          <select
            id="panorama-network-select"
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            style={{ ...SAAS_INPUT_STYLE, width: "auto", minWidth: 240, fontWeight: 700 }}
          >
            {networks.map((n) => (
              <option key={n.id} value={n.id}>
                {n.name} {n.isFlagship ? "(Flagship Open Pool)" : `(${fmtPct(n.operatorFeeBps)} fee)`}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => void loadNetworks()}
            className="v2-btn-secondary"
            style={{ padding: "8px 12px", fontSize: 12.5 }}
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" /> Refresh
          </button>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {(
            [
              { id: "overview", label: "Overview & Fees", icon: Sliders },
              { id: "launch", label: "Launch New Network", icon: Plus },
              { id: "moderation", label: `Moderation (${members.filter((m) => m.status === "pending").length})`, icon: ShieldCheck },
              { id: "embed", label: "Invite & Embed", icon: Globe },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "8px 13px",
                  borderRadius: 10,
                  border: active ? "1px solid #a78bfa" : "1px solid rgba(255,255,255,0.14)",
                  background: active ? "rgba(139, 92, 246, 0.28)" : "rgba(14, 7, 40, 0.72)",
                  color: "#ffffff",
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* KPI Strip */}
      {selectedNetwork ? (
        <div style={SAAS_KPI_GRID_STYLE}>
          <NetworkKpiCard
            label="Gross Network Volume"
            value={fmtUsdc(selectedNetwork.stats.grossUsdc)}
            sub={`${totalImps.toLocaleString()} verified impressions (${directPct})`}
            accent="#a78bfa"
          />
          <NetworkKpiCard
            label="Your Operator Commission"
            value={fmtUsdc(selectedNetwork.stats.operatorCommissionUsdc)}
            sub={`${fmtPct(selectedNetwork.operatorFeeBps)} direct · ${fmtPct(selectedNetwork.backfillSyndicationBps)} backfill`}
            accent="#6ee7b7"
          />
          <NetworkKpiCard
            label="Publisher Direct Payouts"
            value={fmtUsdc(selectedNetwork.stats.publisherUsdc)}
            sub={`Publishers keep ${fmtPct(selectedNetwork.publisherShareBps)} direct / ${fmtPct(selectedNetwork.backfillPublisherShareBps)} backfill`}
            accent="#60a5fa"
          />
          <NetworkKpiCard
            label="Network Inventory"
            value={`${selectedNetwork.counts.activePlacements} slots`}
            sub={`${selectedNetwork.counts.activePublishers} publishers · ${selectedNetwork.counts.activeCampaigns} live campaigns`}
            accent="#fbbf24"
          />
        </div>
      ) : null}

      {/* TAB 1: OVERVIEW & FEE CONTROLS */}
      {tab === "overview" && selectedNetwork ? (
        <div style={SAAS_TWO_COL_GRID_STYLE}>
          <div style={{ ...SAAS_CARD_STYLE, display: "grid", gap: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
              <div>
                <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: "uppercase", color: "#a78bfa", letterSpacing: "0.06em" }}>
                  {selectedNetwork.isFlagship ? "Flagship Shared Backfill Pool" : "Custom White-Label Ad Network"}
                </div>
                <h2 style={{ margin: "4px 0 4px", fontSize: 22, color: "#ffffff" }}>{selectedNetwork.name}</h2>
                <p style={{ margin: 0, fontSize: 13.5, color: "#d8ccec" }}>
                  {selectedNetwork.tagline || "Verified zero-PII ad network running on Panorama + Solana USDC rails."}
                </p>
              </div>
              <Link
                href={selectedNetwork.joinPath}
                className="v2-btn-secondary"
                style={{ padding: "7px 12px", fontSize: 12.5, whiteSpace: "nowrap" }}
              >
                Branded Join Page <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div style={SAAS_SUBCARD_STYLE}>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#e8dff7" }}>
                Direct Network Fill Split (On-Chain Transparent)
              </div>
              <SplitVisualBar
                publisherBps={selectedNetwork.isOwner && !selectedNetwork.isFlagship ? 10000 - 350 - editFeeBps : selectedNetwork.publisherShareBps}
                operatorBps={selectedNetwork.isOwner && !selectedNetwork.isFlagship ? editFeeBps : selectedNetwork.operatorFeeBps}
                protocolBps={selectedNetwork.protocolFeeBps}
                accent={selectedNetwork.accentColor}
              />
            </div>

            <div style={SAAS_SUBCARD_STYLE}>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#e8dff7" }}>
                Panorama Open Backfill Split ({selectedNetwork.backfillEnabled ? "Enabled — Zero Empty Slots" : "Disabled — Private Only"})
              </div>
              <SplitVisualBar
                publisherBps={
                  selectedNetwork.isOwner && !selectedNetwork.isFlagship
                    ? 10000 - 350 - editBackfillBps
                    : selectedNetwork.backfillPublisherShareBps
                }
                operatorBps={
                  selectedNetwork.isOwner && !selectedNetwork.isFlagship
                    ? editBackfillBps
                    : selectedNetwork.backfillSyndicationBps
                }
                protocolBps={selectedNetwork.protocolFeeBps}
                accent="#60a5fa"
              />
            </div>

            {selectedNetwork.isOwner && !selectedNetwork.isFlagship ? (
              <form data-ftdp-ignore="true" onSubmit={handleSaveSettings} style={{ display: "grid", gap: 14 }}>
                <label style={SAAS_LABEL_STYLE}>
                  <span>
                    Your Direct Network Fee: <strong>{(editFeeBps / 100).toFixed(1)}%</strong> (Publisher keeps{" "}
                    <strong style={{ color: "#6ee7b7" }}>{((10000 - 350 - editFeeBps) / 100).toFixed(1)}%</strong>)
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={2500}
                    step={50}
                    value={editFeeBps}
                    onChange={(e) => setEditFeeBps(Number(e.target.value))}
                  />
                </label>

                <label style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13, color: "#e8dff7", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={editBackfillEnabled}
                    onChange={(e) => setEditBackfillEnabled(e.target.checked)}
                  />
                  <span>
                    <strong>Enable Panorama Open Backfill</strong> (automatically fill unsold slots from Panorama&apos;s shared demand pool)
                  </span>
                </label>

                {editBackfillEnabled ? (
                  <label style={SAAS_LABEL_STYLE}>
                    <span>
                      Backfill Syndication Cut: <strong>{(editBackfillBps / 100).toFixed(1)}%</strong> (0%–3%)
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={300}
                      step={25}
                      value={editBackfillBps}
                      onChange={(e) => setEditBackfillBps(Number(e.target.value))}
                    />
                  </label>
                ) : null}

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <label style={SAAS_LABEL_STYLE}>
                    Site Moderation Mode
                    <select
                      value={editModMode}
                      onChange={(e) => setEditModMode(e.target.value === "manual" ? "manual" : "auto")}
                      style={SAAS_INPUT_STYLE}
                    >
                      <option value="manual">Manual Approval (Recommended)</option>
                      <option value="auto">Auto-Approve Sites</option>
                    </select>
                  </label>
                  <label style={SAAS_LABEL_STYLE}>
                    Blocked Domains (comma-separated)
                    <input
                      type="text"
                      value={editBlockedText}
                      onChange={(e) => setEditBlockedText(e.target.value)}
                      placeholder="spam.example, clickfarm.net"
                      style={SAAS_INPUT_STYLE}
                    />
                  </label>
                </div>

                <button type="submit" disabled={busy} className="v2-btn-primary" style={{ justifySelf: "start" }}>
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  {busy ? "Saving…" : "Save Network Policy"}
                </button>
              </form>
            ) : (
              <div style={{ ...SAAS_SUBCARD_STYLE, borderColor: "rgba(167,139,250,0.3)" }}>
                <div style={{ fontSize: 13, color: "#e5dcf8" }}>
                  You&apos;re viewing <strong>{selectedNetwork.name}</strong>. Ready to set your own operator fee on top of
                  Panorama&apos;s 3.5% base?
                </div>
                <button
                  type="button"
                  onClick={() => setTab("launch")}
                  className="v2-btn-primary"
                  style={{ justifySelf: "start", marginTop: 6 }}
                >
                  <Plus className="w-4 h-4" aria-hidden="true" /> Launch Your Own Ad Network
                </button>
              </div>
            )}
          </div>

          {/* Right Column: Live 3-Way Settlement Ledger */}
          <div style={{ ...SAAS_CARD_STYLE, display: "grid", gap: 14, alignContent: "start", overflowX: "auto" }}>
            <h3 style={{ margin: 0, fontSize: 17, color: "#ffffff", display: "flex", alignItems: "center", gap: 8 }}>
              <Wallet className="w-4 h-4 text-emerald-300" aria-hidden="true" /> Live 3-Way USDC Split Ledger
            </h3>
            <p style={{ margin: 0, fontSize: 13, color: "#c9bce9" }}>
              Every verified impression batch splits automatically across Publisher, Network Operator, and Panorama Protocol
              with zero manual invoicing.
            </p>
            {ledger.length === 0 ? (
              <div style={{ ...SAAS_SUBCARD_STYLE, color: "#c4b5fd", fontSize: 13 }}>
                No settled 3-way splits recorded for this network yet. Once publishers embed your tag and verified impressions
                settle, every payout breakdown appears here.
              </div>
            ) : (
              <table style={SAAS_TABLE_STYLE}>
                <caption className="sr-only">Recent 3-way ad network settlement splits</caption>
                <thead>
                  <tr style={SAAS_THEAD_ROW_STYLE}>
                    <th scope="col" style={SAAS_TH_STYLE}>Fill</th>
                    <th scope="col" style={SAAS_TH_STYLE}>Imps</th>
                    <th scope="col" style={SAAS_TH_STYLE}>Gross</th>
                    <th scope="col" style={SAAS_TH_STYLE}>Your Cut</th>
                    <th scope="col" style={SAAS_TH_STYLE}>Publisher</th>
                  </tr>
                </thead>
                <tbody>
                  {ledger.map((row) => (
                    <tr key={row.id} style={SAAS_TR_STYLE}>
                      <td style={SAAS_TD_STYLE}>
                        <span style={{ color: row.fillSource === "network_direct" ? "#6ee7b7" : "#93c5fd", fontWeight: 700 }}>
                          {row.fillSource === "network_direct" ? "Direct" : "Backfill"}
                        </span>
                      </td>
                      <td style={SAAS_TD_STYLE}>{row.eventCount.toLocaleString()}</td>
                      <td style={SAAS_TD_STYLE}>{fmtUsdc(row.grossUsdc)}</td>
                      <td style={{ ...SAAS_TD_STYLE, color: "#d8b4fe", fontWeight: 700 }}>
                        {fmtUsdc(row.operatorCommissionUsdc)}
                      </td>
                      <td style={{ ...SAAS_TD_STYLE, color: "#6ee7b7" }}>{fmtUsdc(row.publisherUsdc)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      ) : null}

      {/* TAB 2: LAUNCH NEW AD NETWORK WIZARD */}
      {tab === "launch" ? (
        <form data-ftdp-ignore="true" onSubmit={handleCreateNetwork} style={SAAS_FORM_CARD_STYLE}>
          <div style={{ display: "grid", gap: 4 }}>
            <div style={{ fontSize: 11.5, fontWeight: 800, color: "#6ee7b7", letterSpacing: "0.06em", textTransform: "uppercase" }}>
              Ad-Network-as-a-Service · Hybrid Model
            </div>
            <h2 style={{ margin: 0, fontSize: 22, color: "#ffffff" }}>Launch Your Own Verified Ad Network</h2>
            <p style={{ margin: 0, fontSize: 13.5, color: "#d8ccec" }}>
              Customize your brand, set your commission on top of Panorama&apos;s 3.5% flat base fee, and optionally turn on
              Panorama Open Backfill so your publishers earn from impression #1.
            </p>
          </div>

          <div style={SAAS_TWO_COL_GRID_STYLE}>
            <label style={SAAS_LABEL_STYLE}>
              Ad Network Name *
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Indie Crypto Media Network"
                style={SAAS_INPUT_STYLE}
              />
            </label>
            <label style={SAAS_LABEL_STYLE}>
              Public URL Slug (for /join/your-slug)
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
                placeholder="indie-crypto-media"
                style={SAAS_INPUT_STYLE}
              />
            </label>
          </div>

          <div style={SAAS_TWO_COL_GRID_STYLE}>
            <label style={SAAS_LABEL_STYLE}>
              Tagline / Pitch to Publishers &amp; Brands
              <input
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="Verified zero-bot ads across top indie crypto newsletters & sites"
                style={SAAS_INPUT_STYLE}
              />
            </label>
            <label style={SAAS_LABEL_STYLE}>
              Operator Solana USDC Payout Wallet *
              <input
                type="text"
                required
                value={operatorWallet}
                onChange={(e) => setOperatorWallet(e.target.value)}
                placeholder="Your Solana address (receives automatic USDC fees)"
                style={SAAS_INPUT_STYLE}
              />
            </label>
          </div>

          <div style={{ ...SAAS_SUBCARD_STYLE, padding: 16, gap: 12 }}>
            <label style={SAAS_LABEL_STYLE}>
              <span>
                <strong>Your Operator Fee on Direct Sales: {(operatorFeeBps / 100).toFixed(1)}%</strong> (0% – 25% cap)
              </span>
              <input
                type="range"
                min={0}
                max={2500}
                step={50}
                value={operatorFeeBps}
                onChange={(e) => setOperatorFeeBps(Number(e.target.value))}
              />
            </label>
            <SplitVisualBar
              publisherBps={10000 - 350 - operatorFeeBps}
              operatorBps={operatorFeeBps}
              protocolBps={350}
              accent={accentColor}
            />
          </div>

          <div style={SAAS_TWO_COL_GRID_STYLE}>
            <div style={{ ...SAAS_SUBCARD_STYLE, padding: 14, gap: 10 }}>
              <label style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13, color: "#fff", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={backfillEnabled}
                  onChange={(e) => setBackfillEnabled(e.target.checked)}
                />
                <span>
                  <strong>Enable Panorama Open Backfill</strong> (recommended)
                </span>
              </label>
              <span style={{ fontSize: 12, color: "#c9bce9" }}>
                When your direct advertisers don&apos;t fill a slot, Panorama automatically serves verified open-network demand so
                publishers never see blank space.
              </span>
              {backfillEnabled ? (
                <label style={SAAS_LABEL_STYLE}>
                  Backfill Syndication Cut: <strong>{(backfillSyndicationBps / 100).toFixed(1)}%</strong>
                  <input
                    type="range"
                    min={0}
                    max={300}
                    step={25}
                    value={backfillSyndicationBps}
                    onChange={(e) => setBackfillSyndicationBps(Number(e.target.value))}
                  />
                </label>
              ) : null}
            </div>

            <div style={{ display: "grid", gap: 12 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 120px", gap: 10 }}>
                <label style={SAAS_LABEL_STYLE}>
                  Moderation Policy
                  <select
                    value={moderationMode}
                    onChange={(e) => setModerationMode(e.target.value === "manual" ? "manual" : "auto")}
                    style={SAAS_INPUT_STYLE}
                  >
                    <option value="manual">Manual Approval</option>
                    <option value="auto">Auto-Approve</option>
                  </select>
                </label>
                <label style={SAAS_LABEL_STYLE}>
                  Brand Color
                  <input
                    type="color"
                    value={accentColor}
                    onChange={(e) => setAccentColor(e.target.value)}
                    style={{ ...SAAS_INPUT_STYLE, height: 39, padding: 4 }}
                  />
                </label>
              </div>
              <label style={SAAS_LABEL_STYLE}>
                Optional Custom Domain
                <input
                  type="text"
                  value={customDomain}
                  onChange={(e) => setCustomDomain(e.target.value)}
                  placeholder="ads.yourdomain.com"
                  style={SAAS_INPUT_STYLE}
                />
              </label>
              <label style={SAAS_LABEL_STYLE}>
                Blocked Domains (optional, comma-separated)
                <input
                  type="text"
                  value={blockedDomainsText}
                  onChange={(e) => setBlockedDomainsText(e.target.value)}
                  placeholder="scam.example, spam.net"
                  style={SAAS_INPUT_STYLE}
                />
              </label>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <button type="submit" disabled={busy} className="v2-btn-primary">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              {busy ? "Launching Network…" : ctx.isAuthenticated ? "Launch My Ad Network" : "Sign In to Launch Network"}
            </button>
            <span style={{ fontSize: 12.5, color: "#c9bce9" }}>
              Zero upfront cost · Panorama charges 3.5% flat only on verified settled spend.
            </span>
          </div>
        </form>
      ) : null}

      {/* TAB 3: MODERATION QUEUE */}
      {tab === "moderation" ? (
        <div style={{ ...SAAS_CARD_STYLE, display: "grid", gap: 14, overflowX: "auto" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <div>
              <h2 style={{ margin: 0, fontSize: 19, color: "#ffffff", display: "flex", alignItems: "center", gap: 8 }}>
                <Users className="w-4 h-4 text-purple-300" aria-hidden="true" /> Network Members &amp; Site Approvals
              </h2>
              <p style={{ margin: "4px 0 0", fontSize: 13, color: "#c9bce9" }}>
                Approve or reject publishers and advertisers joining <strong>{selectedNetwork?.name}</strong>.
              </p>
            </div>
          </div>

          {!selectedNetwork?.isOwner || selectedNetwork.isFlagship ? (
            <div style={{ ...SAAS_SUBCARD_STYLE, color: "#d8ccec", fontSize: 13 }}>
              Switch to one of your custom ad networks (or launch a new one) to moderate member sites and advertisers.
            </div>
          ) : members.length === 0 ? (
            <div style={{ ...SAAS_SUBCARD_STYLE, color: "#d8ccec", fontSize: 13 }}>
              No publishers or advertisers have joined yet. Share{" "}
              <code style={{ color: "#6ee7b7" }}>{joinFullUrl}</code> to invite your first sites!
            </div>
          ) : (
            <table style={SAAS_TABLE_STYLE}>
              <caption className="sr-only">Custom ad network publishers and advertisers moderation queue</caption>
              <thead>
                <tr style={SAAS_THEAD_ROW_STYLE}>
                  <th scope="col" style={SAAS_TH_STYLE}>Member</th>
                  <th scope="col" style={SAAS_TH_STYLE}>Role</th>
                  <th scope="col" style={SAAS_TH_STYLE}>Domain</th>
                  <th scope="col" style={SAAS_TH_STYLE}>Agreed Split</th>
                  <th scope="col" style={SAAS_TH_STYLE}>Status</th>
                  <th scope="col" style={SAAS_TH_STYLE}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {members.map((m) => (
                  <tr key={m.id} style={SAAS_TR_STYLE}>
                    <td style={{ ...SAAS_TD_STYLE, color: "#ffffff", fontWeight: 700 }}>{m.displayName}</td>
                    <td style={SAAS_TD_STYLE}>{m.role}</td>
                    <td style={SAAS_TD_STYLE}>{m.siteDomain || "—"}</td>
                    <td style={SAAS_TD_STYLE}>
                      {fmtPct(m.acceptedPublisherShareBps)} pub / {fmtPct(m.acceptedOperatorFeeBps)} op
                    </td>
                    <td style={SAAS_TD_STYLE}>
                      <span
                        style={{
                          padding: "2px 8px",
                          borderRadius: 999,
                          fontSize: 11.5,
                          fontWeight: 700,
                          background:
                            m.status === "approved"
                              ? "rgba(16,185,129,0.2)"
                              : m.status === "pending"
                                ? "rgba(251,191,36,0.2)"
                                : "rgba(244,63,94,0.2)",
                          color:
                            m.status === "approved"
                              ? "#6ee7b7"
                              : m.status === "pending"
                                ? "#fde047"
                                : "#fda4af",
                        }}
                      >
                        {m.status}
                      </span>
                    </td>
                    <td style={SAAS_TD_STYLE}>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        {m.status !== "approved" ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleModerate(m.id, "approve")}
                            className="v2-btn-primary"
                            style={{ padding: "4px 10px", fontSize: 12 }}
                          >
                            Approve
                          </button>
                        ) : null}
                        {m.status !== "suspended" ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleModerate(m.id, "suspend")}
                            className="v2-btn-secondary"
                            style={{ padding: "4px 10px", fontSize: 12 }}
                          >
                            Suspend
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ) : null}

      {/* TAB 4: BRANDED INVITE LINK & WHITE-LABEL EMBED */}
      {tab === "embed" && selectedNetwork ? (
        <div style={SAAS_TWO_COL_GRID_STYLE}>
          <div style={{ ...SAAS_CARD_STYLE, display: "grid", gap: 14 }}>
            <h2 style={{ margin: 0, fontSize: 18, color: "#ffffff", display: "flex", alignItems: "center", gap: 8 }}>
              <Layers className="w-4 h-4 text-purple-300" aria-hidden="true" /> Branded Onboarding Invite Link
            </h2>
            <p style={{ margin: 0, fontSize: 13, color: "#d8ccec" }}>
              Send this link to publishers and advertisers. It transparently displays your{" "}
              <strong>{fmtPct(selectedNetwork.operatorFeeBps)}</strong> network fee + Panorama&apos;s{" "}
              <strong>3.5%</strong> base fee before they join.
            </p>
            <code
              style={{
                padding: "12px 14px",
                borderRadius: 10,
                background: "#08041c",
                border: "1px solid rgba(167,139,250,0.3)",
                color: "#6ee7b7",
                fontSize: 13,
                wordBreak: "break-all",
              }}
            >
              {joinFullUrl}
            </code>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={() => void copy(joinFullUrl, "join-link")}
                className="v2-btn-primary"
                style={{ padding: "8px 14px", fontSize: 13 }}
              >
                {isCopied("join-link") ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {isCopied("join-link") ? "Copied Invite Link" : "Copy Invite Link"}
              </button>
              <Link href={selectedNetwork.joinPath} className="v2-btn-secondary" style={{ padding: "8px 14px", fontSize: 13 }}>
                Preview Branded Page <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div style={{ ...SAAS_CARD_STYLE, display: "grid", gap: 14 }}>
            <h2 style={{ margin: 0, fontSize: 18, color: "#ffffff" }}>1-Line Network-Scoped Embed Tag</h2>
            <p style={{ margin: 0, fontSize: 13, color: "#d8ccec" }}>
              Publishers drop this single line into their HTML. It routes directly to <strong>{selectedNetwork.name}</strong>{" "}
              and falls back to Panorama Open Backfill automatically when enabled.
            </p>
            <pre
              style={{
                margin: 0,
                padding: "12px 14px",
                borderRadius: 10,
                background: "#08041c",
                border: "1px solid rgba(167,139,250,0.3)",
                color: "#e9d5ff",
                fontSize: 12,
                overflowX: "auto",
                whiteSpace: "pre-wrap",
                wordBreak: "break-all",
              }}
            >
              {selectedNetwork.embedSnippet}
            </pre>
            <button
              type="button"
              onClick={() => void copy(selectedNetwork.embedSnippet, "embed-tag")}
              className="v2-btn-secondary"
              style={{ justifySelf: "start", padding: "8px 14px", fontSize: 13 }}
            >
              {isCopied("embed-tag") ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {isCopied("embed-tag") ? "Copied Embed Tag" : "Copy Embed Snippet"}
            </button>
          </div>
        </div>
      ) : null}

      {loading ? (
        <div style={{ fontSize: 13, color: "#c4b5fd" }}>Loading live ad networks…</div>
      ) : null}
    </div>
  );
}

export function NetworkOperatorDashboard() {
  return (
    <WorkspaceShell
      role="network"
      title="Ad Network Operator Studio"
      subtitle="Launch and customize your own RISC Zero verified ad network, set your operator fee on top of Panorama's 3.5% base, and enable Panorama Open Backfill."
    >
      {(ctx) => <NetworkOperatorInner ctx={ctx} />}
    </WorkspaceShell>
  );
}
