"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Activity,
  Calculator,
  CheckCircle2,
  Clock,
  DollarSign,
  ExternalLink,
  Film,
  MousePointerClick,
  Save,
  Scale,
  Search,
  Send,
  Sparkles,
  Split,
  Trash2,
  UserCheck,
  Video,
} from "lucide-react";
import { WorkspaceShell, WorkspaceUserContext } from "@/components/saas/WorkspaceShell";
import { AgentManagerPanel } from "@/components/saas/AgentManagerPanel";
import { ClickBountiesPanel } from "@/components/saas/ClickBountiesPanel";
import { CreatorAttributionPanel } from "@/components/saas/CreatorAttributionPanel";
import { CreatorGenStudioPanel, GenOutputItem } from "@/components/saas/CreatorGenStudioPanel";
import {
  AspectRatioFrameBadge,
  DonutBreakdownChart,
  KpiGlowCard,
} from "@/components/saas/DashboardCharts";
import {
  SAAS_FORM_CARD_STYLE,
  SAAS_INPUT_LG_STYLE,
  SAAS_KPI_GRID_STYLE,
  SAAS_LABEL_STYLE,
  SAAS_SUBCARD_STYLE,
  SAAS_TWO_COL_GRID_STYLE,
  SaasBanner,
  SaasButton,
  SaasCard,
  SaasFilterPill,
  SaasRangeControl,
  SaasRefreshButton,
  SaasSidebarLayout,
  SaasSidebarNavGroup,
  SaasStatusBadge,
  saasDrawerStyle,
} from "@/components/saas/saasUi";
import {
  AccountProfile,
  CreatorAttributionCampaign,
  RfvRequestItem,
  RfvSubmissionItem,
  buildOwnerBody,
  buildOwnerQuery,
  getErrorMessage,
  getRfvBountyUsd,
  getRfvBrief,
  getRfvFormat,
  saasFetchJson,
} from "@/lib/saasApi";
import { resolveSaasApiUrl } from "@/lib/saasRoles";
import { isNonZeroSolanaAddress, sanitizeExternalUrl } from "@/lib/security";

export type { RfvRequestItem, RfvSubmissionItem };

const CATEGORIES = [
  "All",
  "Fintech & Crypto",
  "Beauty & Ecommerce",
  "Media & News",
  "Food & Beverage",
  "Ecommerce & Brand",
];

const FORMAT_FILTERS = ["All", "9:16 Vertical", "16:9 Landscape", "1:1 Square"];
const CREATOR_DONUT_COLORS = ["#f472b6", "#34d399", "#60a5fa", "#fbbf24", "#a78bfa"];

const CREATOR_TOOL_LINKS = [
  { href: "/marketplace/splits", label: "Claim Creator Solana Splits", color: "#6ee7b7", icon: <Split className="w-3.5 h-3.5" /> },
  { href: "/ad-network", label: "UGC Ad Network Overview", color: "#f9a8d4" },
  { href: "/demo", label: "Live Video & Display Demo", color: "#93c5fd", icon: <Activity className="w-3.5 h-3.5" /> },
];

function statusMeta(status: string): { bg: string; color: string; label: string; step: number } {
  if (status === "approved") {
    return { bg: "rgba(16, 185, 129, 0.18)", color: "#6ee7b7", label: "Approved · Payout Queued", step: 3 };
  }
  if (status === "revision_requested") {
    return { bg: "rgba(245, 158, 11, 0.18)", color: "#fcd34d", label: "Revision Requested", step: 2 };
  }
  if (status === "rejected") {
    return { bg: "rgba(239, 68, 68, 0.18)", color: "#fca5a5", label: "Not Selected", step: 2 };
  }
  return { bg: "rgba(96, 165, 250, 0.18)", color: "#93c5fd", label: "Pending Brand Review", step: 1 };
}

function CreatorWorkspaceBody({ ctx }: { ctx: WorkspaceUserContext }) {
  const apiUrl = useMemo(() => resolveSaasApiUrl(), []);
  const ownerHeaders = useMemo(
    () => (ctx.isAuthenticated && ctx.ownerKey && ctx.ownerKey !== "anon" ? { "x-panorama-owner-key": ctx.ownerKey } : undefined),
    [ctx.isAuthenticated, ctx.ownerKey]
  );
  const [tab, setTab] = useState<"rfv" | "bounties" | "studio" | "submissions" | "attribution" | "profile" | "agents">("rfv");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const requested = new URLSearchParams(window.location.search).get("tab");
    if (
      requested === "bounties" ||
      requested === "rfv" ||
      requested === "studio" ||
      requested === "submissions" ||
      requested === "attribution" ||
      requested === "profile" ||
      requested === "agents"
    ) {
      setTab(requested);
    }
  }, []);
  const [studioTargetRfv, setStudioTargetRfv] = useState<RfvRequestItem | null>(null);
  const [rfvs, setRfvs] = useState<RfvRequestItem[]>([]);
  const [submissions, setSubmissions] = useState<RfvSubmissionItem[]>([]);
  const [attributionCampaigns, setAttributionCampaigns] = useState<CreatorAttributionCampaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [formatFilter, setFormatFilter] = useState("All");

  // Interactive Creator Earnings + Rev-Share Calculator
  const [calcBounty, setCalcBounty] = useState(350);
  const [calcRevPct, setCalcRevPct] = useState(6);
  const [calcViewsK, setCalcViewsK] = useState(50);

  // Saved Creator Profile & Payout Wallet
  const [displayName, setDisplayName] = useState("");
  const [creatorHandle, setCreatorHandle] = useState(() =>
    ctx.email ? `@${ctx.email.split("@")[0]}` : ""
  );
  const [niche, setNiche] = useState("Short-Form UGC & Product Demos");
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [bio, setBio] = useState("");
  const [payoutWallet, setPayoutWallet] = useState(ctx.solanaWallet || "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileNotice, setProfileNotice] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const syncedOwnerRef = useRef<string>("");

  // Active submission drawer state
  const [selectedRfv, setSelectedRfv] = useState<RfvRequestItem | null>(null);
  const [videoUrl, setVideoUrl] = useState("");
  const [pitchNote, setPitchNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [busySubId, setBusySubId] = useState<string | null>(null);
  const submitDrawerRef = useRef<HTMLFormElement | null>(null);

  // Reset auth-only state on logout; initialize payout wallet & handle cleanly on account switch
  useEffect(() => {
    if (!ctx.isAuthenticated) {
      syncedOwnerRef.current = "";
      setTab((prev) => (prev === "profile" ? "rfv" : prev));
      setDisplayName("");
      setCreatorHandle("");
      setPortfolioUrl("");
      setBio("");
      setPayoutWallet("");
      setSelectedRfv(null);
      setStudioTargetRfv(null);
      setVideoUrl("");
      setPitchNote("");
      setSubmissions([]);
      setAttributionCampaigns([]);
      return;
    }
    if (ctx.ownerKey && syncedOwnerRef.current !== ctx.ownerKey) {
      syncedOwnerRef.current = ctx.ownerKey;
      setDisplayName("");
      setPortfolioUrl("");
      setBio("");
      setPayoutWallet(ctx.solanaWallet || "");
      setCreatorHandle(ctx.email ? `@${ctx.email.split("@")[0]}` : "");
    }
  }, [ctx.isAuthenticated, ctx.ownerKey, ctx.solanaWallet, ctx.email]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    const hasOwner = ctx.isAuthenticated && Boolean(ctx.ownerKey && ctx.ownerKey !== "anon");

    const creatorSubParams = new URLSearchParams({ creatorKey: ctx.ownerKey });
    if (ctx.solanaWallet) creatorSubParams.set("wallet", ctx.solanaWallet);

    const [rfvRes, subRes, profRes, attrRes] = await Promise.allSettled([
      saasFetchJson<{ data?: RfvRequestItem[] }>(`${apiUrl}/v1/rfv/requests`, {
        fallbackError: "Failed to load brand video requests",
      }),
      hasOwner
        ? saasFetchJson<{ data?: RfvSubmissionItem[] }>(
            `${apiUrl}/v1/rfv/submissions?${creatorSubParams.toString()}`,
            { fallbackError: "Failed to load your video submissions" }
          )
        : Promise.resolve(null),
      hasOwner
        ? saasFetchJson<{ data?: AccountProfile | null }>(
            `${apiUrl}/v1/account/profile${buildOwnerQuery(ctx.ownerKey, ctx.solanaWallet, ctx.email)}`
          )
        : Promise.resolve(null),
      hasOwner
        ? saasFetchJson<{ data?: CreatorAttributionCampaign[] }>(
            `${apiUrl}/v1/creator-attribution/campaigns`,
            { headers: ownerHeaders }
          )
        : Promise.resolve(null),
    ]);

    const errors: string[] = [];

    if (rfvRes.status === "fulfilled") {
      setRfvs(Array.isArray(rfvRes.value?.data) ? rfvRes.value.data : []);
    } else {
      errors.push(getErrorMessage(rfvRes.reason, "Could not load RFV board"));
    }

    if (!hasOwner) {
      setSubmissions([]);
    } else if (subRes.status === "fulfilled") {
      setSubmissions(Array.isArray(subRes.value?.data) ? subRes.value.data : []);
    } else {
      errors.push(getErrorMessage(subRes.reason, "Could not load your submissions"));
    }

    if (profRes.status === "fulfilled") {
      const p = profRes.value?.data;
      if (p) {
        if (p.displayName) setDisplayName(p.displayName);
        if (p.handle) setCreatorHandle(p.handle);
        if (p.niche) setNiche(p.niche);
        if (p.portfolioUrl) setPortfolioUrl(p.portfolioUrl);
        if (p.bio) setBio(p.bio);
        if (p.payoutWallet) setPayoutWallet(p.payoutWallet);
      }
    }

    if (!hasOwner) {
      setAttributionCampaigns([]);
    } else if (attrRes.status === "fulfilled") {
      setAttributionCampaigns(Array.isArray(attrRes.value?.data) ? attrRes.value.data : []);
    }

    if (errors.length > 0) setError(errors[0]);
    setLoading(false);
  }, [apiUrl, ctx.isAuthenticated, ctx.ownerKey, ctx.solanaWallet, ctx.email, ownerHeaders]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openRfvs = useMemo(
    () => rfvs.filter((r) => r.status === "open" && !String(r.ownerKey || "").startsWith("seed:")),
    [rfvs]
  );

  const filteredRfvs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return openRfvs.filter((item) => {
      const cat = String(item.category || "").toLowerCase();
      const fmt = getRfvFormat(item, "").toLowerCase();
      const brief = getRfvBrief(item).toLowerCase();
      const brand = String(item.brandName || "").toLowerCase();
      const title = String(item.title || "").toLowerCase();
      if (category !== "All" && !cat.includes(category.toLowerCase())) {
        return false;
      }
      if (formatFilter !== "All" && !fmt.includes(formatFilter.toLowerCase())) {
        return false;
      }
      if (!q) return true;
      return (
        brand.includes(q) ||
        title.includes(q) ||
        brief.includes(q) ||
        fmt.includes(q)
      );
    });
  }, [openRfvs, search, category, formatFilter]);

  const totalOpenBounty = useMemo(
    () => openRfvs.reduce((acc, r) => acc + getRfvBountyUsd(r), 0),
    [openRfvs]
  );
  const approvedEarnings = useMemo(
    () =>
      submissions
        .filter((s) => s.status === "approved")
        .reduce((acc, s) => acc + Number(s.bountyUsd || 0), 0),
    [submissions]
  );
  const attributedRoasEarnedUsdc = useMemo(() => {
    const wallet = (ctx.solanaWallet || "").trim();
    if (!wallet) return 0;
    let total = 0;
    for (const c of attributionCampaigns) {
      for (const a of c.allocations || []) {
        if (a.wallet === wallet) {
          total += Number(a.amountUsdc || 0);
        }
      }
    }
    return total;
  }, [attributionCampaigns, ctx.solanaWallet]);

  const categoryDonutSlices = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of openRfvs) {
      const cat = r.category || "Other";
      map.set(cat, (map.get(cat) || 0) + getRfvBountyUsd(r));
    }
    return Array.from(map.entries()).map(([cat, amount], idx) => ({
      id: cat,
      label: cat,
      value: amount,
      color: CREATOR_DONUT_COLORS[idx % CREATOR_DONUT_COLORS.length],
      detail: `$${amount.toLocaleString()}`,
    }));
  }, [openRfvs]);

  const projectedSplitUsd = Math.round(calcViewsK * 10 * (calcRevPct / 100));
  const projectedTotalUsd = calcBounty + projectedSplitUsd;
  const bountyShareBar = projectedTotalUsd > 0 ? Math.round((calcBounty / projectedTotalUsd) * 100) : 100;

  const handleSubmitPitch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ctx.isAuthenticated) {
      ctx.openLogin();
      return;
    }
    if (!selectedRfv) return;
    const trimmedHandle = creatorHandle.trim();
    const trimmedVideo = videoUrl.trim();
    if (trimmedHandle.length < 2) {
      setSubmitError("Creator handle must be at least 2 characters.");
      return;
    }
    const safeVideoUrl = sanitizeExternalUrl(trimmedVideo);
    if (!safeVideoUrl) {
      setSubmitError("Video draft or portfolio link must be a valid https:// URL.");
      return;
    }
    const resolvedPayoutWallet = payoutWallet.trim() || ctx.solanaWallet;
    if (resolvedPayoutWallet && !isNonZeroSolanaAddress(resolvedPayoutWallet)) {
      setSubmitError("Solana payout wallet must be a valid non-zero Base58 Solana address.");
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    setSubmitSuccess(null);
    try {
      await saasFetchJson(
        `${apiUrl}/v1/rfv/requests/${encodeURIComponent(selectedRfv.id)}/submissions`,
        {
          method: "POST",
          body: {
            creatorHandle: trimmedHandle,
            videoUrl: safeVideoUrl,
            pitchNote: pitchNote.trim(),
            payoutWallet: resolvedPayoutWallet,
            creatorKey: ctx.ownerKey,
            ...(ctx.solanaWallet ? { wallet: ctx.solanaWallet } : {}),
          },
          fallbackError: "Submission failed",
        }
      );
      setSubmitSuccess(`Submitted to ${selectedRfv.brandName}! Track review progress under "My Submissions & Pipeline".`);
      setVideoUrl("");
      setPitchNote("");
      setSelectedRfv(null);
      await loadData();
      setTab("submissions");
    } catch (err) {
      setSubmitError(getErrorMessage(err, "Could not submit video"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleWithdrawSubmission = async (sub: RfvSubmissionItem) => {
    if (!ctx.isAuthenticated) {
      ctx.openLogin();
      return;
    }
    if (typeof window !== "undefined" && !window.confirm(`Withdraw your video pitch for "${sub.rfvTitle}"?`)) {
      return;
    }
    setBusySubId(sub.id);
    setSubmitSuccess(null);
    setError(null);
    try {
      const qs = new URLSearchParams({ creatorKey: ctx.ownerKey });
      if (ctx.solanaWallet) qs.set("wallet", ctx.solanaWallet);
      await saasFetchJson(
        `${apiUrl}/v1/rfv/submissions/${encodeURIComponent(sub.id)}?${qs.toString()}`,
        { method: "DELETE", fallbackError: "Could not withdraw submission" }
      );
      setSubmitSuccess(`Withdrew pitch for "${sub.rfvTitle}".`);
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err, "Could not withdraw submission"));
    } finally {
      setBusySubId(null);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ctx.isAuthenticated) {
      ctx.openLogin();
      return;
    }
    const rawPortfolioUrl = portfolioUrl.trim();
    const safePortfolioUrl = rawPortfolioUrl ? sanitizeExternalUrl(rawPortfolioUrl) : undefined;
    if (rawPortfolioUrl && !safePortfolioUrl) {
      setProfileError("Portfolio or reel link must be a valid https:// URL.");
      return;
    }
    const rawWallet = payoutWallet.trim();
    if (rawWallet && !isNonZeroSolanaAddress(rawWallet)) {
      setProfileError("Solana payout wallet must be a valid non-zero Base58 Solana address.");
      return;
    }
    setSavingProfile(true);
    setProfileNotice(null);
    setProfileError(null);
    try {
      await saasFetchJson(`${apiUrl}/v1/account/profile`, {
        method: "PUT",
        body: {
          ...buildOwnerBody(ctx.ownerKey, ctx.solanaWallet, ctx.email),
          role: "creator",
          displayName: displayName.trim(),
          handle: creatorHandle.trim(),
          niche: niche.trim(),
          bio: bio.trim(),
          portfolioUrl: safePortfolioUrl || undefined,
          payoutWallet: rawWallet || undefined,
        },
        fallbackError: "Failed to save profile",
      });
      setProfileNotice("Saved creator profile! Your handle and Solana payout wallet will auto-fill on every RFV pitch.");
    } catch (err) {
      setProfileError(getErrorMessage(err, "Could not save creator profile"));
    } finally {
      setSavingProfile(false);
    }
  };

  const hasActiveFilters = Boolean(search.trim() || category !== "All" || formatFilter !== "All");

  const sidebarGroups: SaasSidebarNavGroup<"rfv" | "bounties" | "studio" | "submissions" | "attribution" | "profile" | "agents">[] = [
    {
      heading: "Create & Earn",
      items: [
        {
          id: "rfv",
          label: "Brand RFV Board",
          hint: "Paid briefs, bounties & estimator",
          badge: openRfvs.length,
          icon: <Film className="w-4 h-4" />,
        },
        {
          id: "bounties",
          label: "Click Bounties",
          hint: "Drive clicks solo or with AI agents",
          badge: "NEW",
          accent: "#34d399",
          icon: <MousePointerClick className="w-4 h-4" />,
        },
        {
          id: "attribution",
          label: "Fair-Trade Attribution",
          hint: "Podcast, YouTube & Substack ROAS",
          badge: "ZK · 0 PII",
          accent: "#34d399",
          icon: <Scale className="w-4 h-4" />,
        },
        {
          id: "studio",
          label: "AI Image & Video Studio",
          hint: "Connect your own gen AI models",
          badge: "BYO",
          accent: "#34d399",
          icon: <Sparkles className="w-4 h-4" />,
        },
        {
          id: "submissions",
          label: "My Submissions",
          hint: "Track brand reviews & payouts",
          badge: submissions.length,
          icon: <Video className="w-4 h-4" />,
        },
      ],
    },
    {
      heading: "Automation & Account",
      items: [
        {
          id: "agents",
          label: "AI Agents",
          hint: "Opportunity scouts & MCP keys",
          badge: "AI",
          accent: "#a78bfa",
          icon: <Activity className="w-4 h-4" />,
        },
        ...(ctx.isAuthenticated
          ? [
              {
                id: "profile" as const,
                label: "Profile & Payouts",
                hint: "Handle, portfolio & Solana wallet",
                icon: <UserCheck className="w-4 h-4" />,
              },
            ]
          : []),
      ],
    },
  ];

  const sectionMeta =
    tab === "bounties"
      ? {
          title: "Click Bounties — Earn USDC Per Verified Click",
          instruction:
            "Claim a tracked bounty link solo or pair up with an AI distribution agent (automatic 60/40 or custom USDC split) and earn on every verified human click.",
        }
      : tab === "attribution"
      ? {
          title: "Fair-Trade Creator, Podcast & Newsletter Attribution",
          instruction:
            "Hash subscriber lists strictly in your browser (0 raw emails sent), prove multi-touch lift via FTDP Data Clean Rooms + RISC Zero, and claim exact USDC splits on Solana.",
        }
      : tab === "studio"
      ? {
          title: "AI Image & Video Studio",
          instruction:
            "Connect your own OpenAI, Google Imagen/Veo, fal.ai, Runway, Replicate, Luma, or custom models to generate visuals and attach them to any RFV pitch.",
        }
      : tab === "submissions"
        ? {
            title: "My Submissions & Review Pipeline",
            instruction:
              "Track every pitch you sent to brands, respond to revision requests, and see approved bounties queued for Solana payout.",
          }
        : tab === "profile"
          ? {
              title: "Creator Profile & Solana Payout Wallet",
              instruction:
                "Save your handle, niche, portfolio link, and payout wallet once so they auto-fill on every brand RFV submission.",
            }
          : tab === "agents"
            ? {
                title: "Creator AI Agents",
                instruction:
                  "Launch autonomous agents that scan new brand briefs, match your niche, and surface top-paying opportunities.",
              }
            : {
                title: "Brand Request for Video (RFV) Board",
                instruction:
                  "Browse active paid video briefs from advertisers, estimate your upfront bounty + Solana rev-share, and pitch directly or generate with AI.",
              };

  return (
    <SaasSidebarLayout
      accent="#f472b6"
      groups={sidebarGroups}
      activeId={tab}
      onSelect={(next) => {
        if (next === "studio") setStudioTargetRfv(null);
        setTab(next);
      }}
      quickGuideTitle="Creator Quick Start"
      quickSteps={[
        {
          title: "Browse paid brand briefs",
          detail: "Filter open RFVs by category, format (9:16, 16:9, 1:1), and bounty.",
          done: openRfvs.length > 0,
          actionLabel: tab === "rfv" ? undefined : "Open RFV Board",
          onAction: tab === "rfv" ? undefined : () => setTab("rfv"),
        },
        {
          title: "Film or generate with AI",
          detail: "Shoot your clip — or connect your own image & video models in Generative AI Studio.",
          done: tab === "studio",
          actionLabel: "Open Generative AI Studio",
          onAction: () => {
            setStudioTargetRfv(null);
            setTab("studio");
          },
        },
        {
          title: "Submit & claim Solana splits",
          detail: "Send your video link to the brand and receive upfront bounty + ongoing splits.",
          done: submissions.length > 0,
          actionLabel: submissions.length > 0 ? "View my pipeline" : undefined,
          onAction: submissions.length > 0 ? () => setTab("submissions") : undefined,
        },
      ]}
      toolLinks={CREATOR_TOOL_LINKS}
      toolsHeading="On-Chain Creator Tools"
      sectionTitle={sectionMeta.title}
      sectionInstruction={sectionMeta.instruction}
      sectionActions={
        <>
          {tab !== "studio" ? (
            <SaasButton
              variant="primary"
              size="md"
              accentBg="#34d399"
              accentColor="#092119"
              onClick={() => {
                setStudioTargetRfv(null);
                setTab("studio");
              }}
            >
              <Sparkles className="w-3.5 h-3.5" /> Open Generative AI Studio
            </SaasButton>
          ) : null}
          <SaasRefreshButton onClick={() => void loadData()} label="Refresh" loading={loading} />
        </>
      }
    >
      <SaasBanner variant="success" message={submitSuccess} />
      <SaasBanner variant="error" message={error} />

      {tab === "rfv" ? (
        <div style={{ display: "grid", gap: 22 }}>
          {/* KPI Glow Strip */}
          <div style={SAAS_KPI_GRID_STYLE}>
            <KpiGlowCard
              icon={<Film className="w-4 h-4" />}
              label="Open Brand RFVs"
              value={`${openRfvs.length}`}
              subtext="Open & ecosystem pilot video briefs ready for pitches"
              accent="#f472b6"
              pill="Open & Pilot Briefs"
            />
            <KpiGlowCard
              icon={<DollarSign className="w-4 h-4" />}
              label="Open Bounty Pool"
              value={`$${totalOpenBounty.toLocaleString()}`}
              subtext="Upfront bounties + ongoing Solana revenue splits"
              accent="#34d399"
              pill="USDC / SOL"
            />
            <KpiGlowCard
              icon={<Video className="w-4 h-4" />}
              label="My Submitted Videos"
              value={`${submissions.length}`}
              subtext={`${submissions.filter((s) => s.status === "submitted").length} currently in brand review`}
              accent="#60a5fa"
              pill="Your Pipeline"
            />
            <KpiGlowCard
              icon={<CheckCircle2 className="w-4 h-4" />}
              label="My Approved Payouts"
              value={`$${approvedEarnings.toLocaleString()}`}
              subtext={
                <Link href="/marketplace/splits" style={{ color: "#93c5fd", textDecoration: "underline" }}>
                  Claim on-chain creator splits →
                </Link>
              }
              accent="#fbbf24"
              pill="Instant Split"
            />
            <KpiGlowCard
              icon={<Scale className="w-4 h-4" />}
              label="Attributed ROAS Earned (USDC)"
              value={`$${attributedRoasEarnedUsdc.toLocaleString(undefined, { maximumFractionDigits: 2 })}`}
              subtext={
                <button
                  type="button"
                  onClick={() => setTab("attribution")}
                  style={{
                    background: "none",
                    border: "none",
                    padding: 0,
                    color: "#6ee7b7",
                    textDecoration: "underline",
                    cursor: "pointer",
                    fontSize: "inherit",
                  }}
                >
                  Open zero-PII attribution →
                </button>
              }
              accent="#34d399"
              pill="ZK · 0 PII"
            />
          </div>

          {/* Visual Row: Bounty Pool Breakdown + Interactive Earnings Estimator */}
          <div style={SAAS_TWO_COL_GRID_STYLE}>
            <SaasCard style={{ display: "grid", gap: 12, alignContent: "start" }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 16.5, color: "#ffffff" }}>Brand Bounty Pool by Category</h3>
                <p style={{ margin: "2px 0 0", fontSize: 12, color: "#b8a8e8" }}>
                  Hover any slice to see where advertisers are offering the highest creator payouts
                </p>
              </div>
              {!loading && categoryDonutSlices.length === 0 ? (
                <div style={{ color: "#c9bce9", fontSize: 13, padding: "18px 0" }}>
                  No open brand bounties right now. Check back soon or refresh the board.
                </div>
              ) : (
                <DonutBreakdownChart
                  slices={categoryDonutSlices}
                  centerValue={`$${totalOpenBounty.toLocaleString()}`}
                  centerLabel="Open Pool"
                />
              )}
            </SaasCard>

            <div
              style={{
                border: "1px solid rgba(244, 114, 182, 0.38)",
                borderRadius: 18,
                background: "linear-gradient(155deg, rgba(46, 16, 86, 0.94), rgba(18, 8, 46, 0.96))",
                padding: 22,
                display: "grid",
                gap: 12,
                alignContent: "space-between",
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: 16.5, color: "#ffffff", display: "flex", alignItems: "center", gap: 7 }}>
                  <Calculator className="w-4 h-4 text-pink-400" /> Creator Payout &amp; Rev-Share Estimator
                </h3>
                <p style={{ margin: "2px 0 0", fontSize: 12, color: "#b8a8e8" }}>
                  Estimate your upfront bounty plus ongoing Solana split royalties
                </p>
              </div>

              <div style={{ display: "grid", gap: 8, fontSize: 12.5, color: "#e5dcf5" }}>
                <SaasRangeControl label="Upfront Video Bounty" valueDisplay={`$${calcBounty}`} valueColor="#f9a8d4" min={100} max={2000} step={25} value={calcBounty} onChange={setCalcBounty} />
                <SaasRangeControl label="Creator Revenue Share" valueDisplay={`${calcRevPct}%`} valueColor="#6ee7b7" min={0} max={25} step={1} value={calcRevPct} onChange={setCalcRevPct} />
                <SaasRangeControl label="Verified Ad Views" valueDisplay={`${calcViewsK.toLocaleString()}k views`} valueColor="#93c5fd" min={10} max={500} step={10} value={calcViewsK} onChange={setCalcViewsK} />
              </div>

              <div style={{ display: "grid", gap: 6 }}>
                <div
                  style={{
                    height: 14,
                    borderRadius: 999,
                    overflow: "hidden",
                    display: "flex",
                    background: "rgba(10, 4, 28, 0.85)",
                    border: "1px solid rgba(255,255,255,0.14)",
                    boxShadow: "inset 0 2px 6px rgba(0,0,0,0.6), 0 4px 12px rgba(0,0,0,0.35)",
                  }}
                >
                  <div
                    style={{
                      width: `${bountyShareBar}%`,
                      background: "linear-gradient(180deg, #f9a8d4 0%, #f472b6 52%, #be185d 100%)",
                      boxShadow: "inset 0 1px 0 rgba(255,255,255,0.45)",
                      transition: "width 180ms ease",
                    }}
                  />
                  <div
                    style={{
                      flex: 1,
                      background: "linear-gradient(180deg, #6ee7b7 0%, #34d399 52%, #047857 100%)",
                      boxShadow: "inset 0 1px 0 rgba(255,255,255,0.4)",
                    }}
                  />
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5 }}>
                  <span style={{ color: "#fbcfe8" }}>Upfront: <strong>${calcBounty}</strong></span>
                  <span style={{ color: "#a7f3d0" }}>Solana Split: <strong>+${projectedSplitUsd}</strong></span>
                  <span style={{ color: "#ffffff", fontWeight: 800 }}>Total: ${projectedTotalUsd.toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>
          {/* Search + Category + Format Filters */}
          <div style={{ display: "grid", gap: 10 }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
              <div style={{ position: "relative", flex: "1 1 240px", maxWidth: 380 }}>
                <Search className="w-4 h-4" style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "#b8a8e8" }} />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search brands, products, or keywords…"
                  style={{
                    width: "100%",
                    padding: "9px 12px 9px 34px",
                    borderRadius: 9,
                    border: "1px solid #594496",
                    background: "rgba(18, 8, 46, 0.85)",
                    color: "#ffffff",
                    fontSize: 13.5,
                  }}
                />
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {FORMAT_FILTERS.map((fmt) => (
                  <SaasFilterPill
                    key={fmt}
                    shape="rect"
                    active={formatFilter === fmt}
                    accent="#60a5fa"
                    activeBg="rgba(59,130,246,0.22)"
                    activeColor="#bfdbfe"
                    onClick={() => setFormatFilter(fmt)}
                  >
                    {fmt}
                  </SaasFilterPill>
                ))}
              </div>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {CATEGORIES.map((cat) => (
                <SaasFilterPill
                  key={cat}
                  active={category === cat}
                  accent="#f472b6"
                  activeBg="rgba(236, 72, 153, 0.22)"
                  activeColor="#fbcfe8"
                  onClick={() => setCategory(cat)}
                >
                  {cat}
                </SaasFilterPill>
              ))}
            </div>
          </div>

          {/* Inline Submission Drawer */}
          {selectedRfv ? (
            <form ref={submitDrawerRef} onSubmit={handleSubmitPitch} style={{ ...saasDrawerStyle("#f472b6", "rgba(38, 16, 94, 0.96)"), borderRadius: 16, padding: 20 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                <div>
                  <span style={{ fontSize: 11.5, fontWeight: 700, textTransform: "uppercase", color: "#f9a8d4" }}>
                    Submit Video for {selectedRfv.brandName} · ${getRfvBountyUsd(selectedRfv)} Bounty
                  </span>
                  <h3 style={{ margin: "2px 0 0", fontSize: 18, color: "#ffffff" }}>{selectedRfv.title}</h3>
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <SaasButton
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setStudioTargetRfv(selectedRfv);
                      setTab("studio");
                    }}
                  >
                    <Sparkles className="w-3.5 h-3.5" /> Generate with AI Studio
                  </SaasButton>
                  <SaasButton
                    variant="ghost"
                    onClick={() => {
                      setSelectedRfv(null);
                      setSubmitError(null);
                    }}
                  >
                    Cancel
                  </SaasButton>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
                <label style={{ ...SAAS_LABEL_STYLE, gap: 5 }}>
                  Your Creator Handle *
                  <input required type="text" value={creatorHandle} onChange={(e) => setCreatorHandle(e.target.value)} placeholder="@yourhandle" style={SAAS_INPUT_LG_STYLE} />
                </label>
                <label style={{ ...SAAS_LABEL_STYLE, gap: 5 }}>
                  Video Draft or Portfolio Link (https://) *
                  <input required type="url" value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="https://vimeo.com/... or https://drive.google.com/..." style={SAAS_INPUT_LG_STYLE} />
                </label>
              </div>

              <label style={{ ...SAAS_LABEL_STYLE, gap: 5 }}>
                Quick Pitch / Filming Notes
                <textarea rows={3} value={pitchNote} onChange={(e) => setPitchNote(e.target.value)} placeholder="Share your hook idea, lighting/audio setup, or delivery timeline…" style={{ ...SAAS_INPUT_LG_STYLE, resize: "vertical" }} />
              </label>

              {submitError ? <div style={{ color: "#fca5a5", fontSize: 13 }}>{submitError}</div> : null}

              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
                <span style={{ fontSize: 12, color: "#c9bce9" }}>
                  Solana Payout Wallet: <code>{payoutWallet || ctx.solanaWallet || "Privy embedded wallet"}</code>
                </span>
                <SaasButton
                  type="submit"
                  variant="primary"
                  size="lg"
                  accentBg="#f472b6"
                  accentColor="#160830"
                  disabled={submitting}
                >
                  <Send className="w-4 h-4" />
                  {submitting ? "Submitting…" : ctx.isAuthenticated ? "Submit Video to Brand" : "Sign in to Submit Video"}
                </SaasButton>
              </div>
            </form>
          ) : null}

          {/* RFV Cards Grid */}
          {loading ? (
            <div style={{ color: "#d8ccec", padding: 18 }}>Loading open brand video requests…</div>
          ) : openRfvs.length === 0 ? (
            <div
              style={{
                border: "1px solid #4f3b84",
                borderRadius: 16,
                background: "rgba(26, 12, 66, 0.85)",
                padding: 28,
                textAlign: "center",
                color: "#d8ccec",
                display: "grid",
                gap: 12,
                justifyItems: "center",
              }}
            >
              <div style={{ fontSize: 16, fontWeight: 700, color: "#ffffff" }}>
                No live brand video requests posted yet
              </div>
              <p style={{ margin: 0, maxWidth: 520, fontSize: 13.5, lineHeight: 1.5, color: "#c9bce9" }}>
                Real brand video briefs posted from Advertiser Studio appear here automatically with live payouts and
                automatic Solana splits. Complete your creator profile so you are ready to submit as soon as new briefs
                drop.
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 10, justifyContent: "center", marginTop: 4 }}>
                {ctx.isAuthenticated ? (
                  <SaasButton
                    variant="primary"
                    size="md"
                    accentBg="#f472b6"
                    accentColor="#160830"
                    onClick={() => setTab("profile")}
                  >
                    <UserCheck className="w-4 h-4" />
                    Set Up Creator Profile &amp; Payout Wallet
                  </SaasButton>
                ) : (
                  <SaasButton
                    variant="primary"
                    size="md"
                    accentBg="#f472b6"
                    accentColor="#160830"
                    onClick={ctx.openLogin}
                  >
                    Sign in to Set Up Creator Profile
                  </SaasButton>
                )}
                <Link
                  href="/saas/advertiser"
                  style={{
                    borderRadius: 9,
                    border: "1px solid #6d58a8",
                    padding: "8px 14px",
                    color: "#f4ecd8",
                    textDecoration: "none",
                    fontSize: 13,
                    fontWeight: 700,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  Post a Brand RFV (Advertiser) →
                </Link>
              </div>
            </div>
          ) : filteredRfvs.length === 0 ? (
            <div style={{ border: "1px solid #4f3b84", borderRadius: 14, padding: 24, textAlign: "center", color: "#d8ccec", display: "grid", gap: 10, justifyItems: "center" }}>
              <span>No brand RFVs match your filters right now. Try selecting &quot;All&quot; categories or formats.</span>
              {hasActiveFilters ? (
                <SaasButton
                  variant="ghost"
                  size="md"
                  onClick={() => {
                    setSearch("");
                    setCategory("All");
                    setFormatFilter("All");
                  }}
                >
                  Reset Filters
                </SaasButton>
              ) : null}
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 320px), 1fr))", gap: 14 }}>
              {filteredRfvs.map((rfv) => {
                const safeRef = sanitizeExternalUrl(rfv.referenceUrl);
                const bountyUsd = getRfvBountyUsd(rfv);
                const rfvFormat = getRfvFormat(rfv, "9:16");
                const rfvBrief = getRfvBrief(rfv);
                const revShareBps = Number(rfv.revShareBps || 0);
                const revSharePct = (revShareBps / 100).toFixed(1).replace(/\.0$/, "");
                const isEcosystemPilot = Boolean(
                  /seed|demo|pilot/i.test(String(rfv.id || "")) ||
                    (safeRef &&
                      /^https:\/\/(?:www\.)?(?:panoramaprotocol\.com|topnews\.network|commentprotocol\.com|streamy\.rocks)(?:\/|$)/i.test(
                        safeRef
                      ))
                );
                return (
                  <article
                    key={rfv.id}
                    style={{
                      border: "1px solid rgba(139, 114, 214, 0.38)",
                      borderRadius: 16,
                      background: "linear-gradient(160deg, rgba(35, 16, 88, 0.92), rgba(18, 8, 48, 0.96))",
                      padding: 18,
                      display: "grid",
                      gap: 10,
                      alignContent: "space-between",
                    }}
                  >
                    <div style={{ display: "grid", gap: 8 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                        <div>
                          <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginBottom: 5 }}>
                            <SaasStatusBadge tone="pink">
                              {rfv.brandName} · {rfv.category || "General"}
                            </SaasStatusBadge>
                            <SaasStatusBadge
                              tone={isEcosystemPilot ? "info" : "active"}
                              style={{ fontSize: 10.5, padding: "2px 7px" }}
                            >
                              {isEcosystemPilot ? "Ecosystem Pilot Brief" : "Open Brand Brief"}
                            </SaasStatusBadge>
                          </div>
                          <h3 style={{ margin: 0, fontSize: 16.5, color: "#ffffff", lineHeight: 1.3 }}>{rfv.title}</h3>
                        </div>
                        <div style={{ textAlign: "right", flexShrink: 0 }}>
                          <div style={{ fontSize: 22, fontWeight: 800, color: "#6ee7b7", lineHeight: 1.1 }}>${bountyUsd}</div>
                          {revShareBps > 0 ? (
                            <div style={{ fontSize: 11, color: "#a7f3d0", fontWeight: 600 }}>+ {revSharePct}% split</div>
                          ) : null}
                        </div>
                      </div>

                      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, fontSize: 12, color: "#c9bce9" }}>
                        <AspectRatioFrameBadge format={rfvFormat} />
                        <span>~{rfv.durationSec || 30}s</span>
                        {rfv.deadline ? (
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                            <Clock className="w-3.5 h-3.5" /> Due {rfv.deadline}
                          </span>
                        ) : null}
                      </div>

                      {rfvBrief ? (
                        <p style={{ margin: 0, fontSize: 13.2, lineHeight: 1.5, color: "#e5dcf5" }}>{rfvBrief}</p>
                      ) : null}

                      {rfv.deliverables?.length ? (
                        <div style={{ borderRadius: 10, background: "rgba(12, 5, 34, 0.72)", padding: "9px 11px", fontSize: 12, color: "#d8ccec" }}>
                          <div style={{ fontWeight: 700, color: "#f4ecd8", marginBottom: 4 }}>Deliverables:</div>
                          <ul style={{ margin: 0, paddingLeft: 16, display: "grid", gap: 3 }}>
                            {rfv.deliverables.map((d) => (
                              <li key={d}>{d}</li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                    </div>

                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8, paddingTop: 8, borderTop: "1px solid rgba(255,255,255,0.08)" }}>
                      <div style={{ fontSize: 12, color: "#b8a8e8", display: "flex", alignItems: "center", gap: 10 }}>
                        <span>{rfv.slotsAvailable ?? 1} slots · {rfv.submissionCount ?? 0} pitches</span>
                        {safeRef ? (
                          <a href={safeRef} target="_blank" rel="noopener noreferrer" style={{ color: "#93c5fd", display: "inline-flex", alignItems: "center", gap: 3 }}>
                            Brief <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : null}
                      </div>

                      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                        <SaasButton
                          variant="ghost"
                          size="md"
                          onClick={() => {
                            setStudioTargetRfv(rfv);
                            setTab("studio");
                          }}
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          Generate with AI
                        </SaasButton>
                        <SaasButton
                          variant="cream"
                          size="md"
                          onClick={() => {
                            setSelectedRfv(rfv);
                            setCalcBounty(bountyUsd || 350);
                            setCalcRevPct(Math.round(revShareBps / 100));
                            setSubmitError(null);
                            setSubmitSuccess(null);
                            setTimeout(() => {
                              submitDrawerRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
                            }, 50);
                          }}
                        >
                          <Send className="w-3.5 h-3.5" />
                          Submit Video →
                        </SaasButton>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : tab === "submissions" ? (
        /* My Submissions Pipeline Tab */
        <SaasCard style={{ display: "grid", gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: 18, color: "#ffffff" }}>Your Video Submission Pipeline</h2>
          {!ctx.isAuthenticated ? (
            <div style={{ display: "grid", gap: 10, justifyItems: "start" }}>
              <p style={{ margin: 0, color: "#d8ccec", fontSize: 14 }}>
                Sign in with your email or Solana wallet to track your video pitches, brand feedback, and payout status.
              </p>
              <SaasButton variant="primary" size="md" accentBg="#f472b6" accentColor="#160830" onClick={ctx.openLogin}>
                <Sparkles className="w-3.5 h-3.5" /> Sign in to View Submissions
              </SaasButton>
            </div>
          ) : submissions.length === 0 ? (
            <div style={{ display: "grid", gap: 10, justifyItems: "start" }}>
              <p style={{ margin: 0, color: "#d8ccec", fontSize: 14 }}>
                You haven&apos;t submitted a video yet. Pick any open brand brief on the RFV Board to submit your first pitch!
              </p>
              <SaasButton variant="cream" size="md" onClick={() => setTab("rfv")}>
                Browse Open Brand RFVs →
              </SaasButton>
            </div>
          ) : (
            <div style={{ display: "grid", gap: 12 }}>
              {submissions.map((sub) => {
                const badge = statusMeta(sub.status);
                const safeVideo = sanitizeExternalUrl(sub.videoUrl);
                return (
                  <div key={sub.id} style={{ ...SAAS_SUBCARD_STYLE, padding: 16, gap: 10 }}>
                    <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                      <div style={{ display: "grid", gap: 3 }}>
                        <div style={{ fontSize: 12, color: "#f9a8d4", fontWeight: 700 }}>
                          {sub.brandName} · ${sub.bountyUsd} Bounty
                        </div>
                        <div style={{ fontSize: 15.5, fontWeight: 700, color: "#ffffff" }}>{sub.rfvTitle}</div>
                        {sub.pitchNote ? <div style={{ fontSize: 12.5, color: "#d8ccec" }}>{sub.pitchNote}</div> : null}
                      </div>
                      <span style={{ padding: "5px 12px", borderRadius: 999, background: badge.bg, color: badge.color, fontSize: 12, fontWeight: 700 }}>
                        {badge.label}
                      </span>
                    </div>

                    {/* Visual 3-Step Pipeline Tracker */}
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 150px), 1fr))", gap: 8, fontSize: 11.5 }}>
                      {["1. Submitted", "2. Brand Review", "3. Approved & Paid"].map((stepLabel, idx) => {
                        const active = badge.step >= idx + 1;
                        return (
                          <div key={stepLabel} style={{ display: "grid", gap: 4 }}>
                            <div style={{ height: 5, borderRadius: 999, background: active ? "#f472b6" : "rgba(255,255,255,0.1)" }} />
                            <span style={{ color: active ? "#fbcfe8" : "#8b7bb8", fontWeight: active ? 700 : 400 }}>{stepLabel}</span>
                          </div>
                        );
                      })}
                    </div>

                    <div style={{ fontSize: 12, color: "#b8a8e8", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
                      <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
                        <span>Handle: {sub.creatorHandle}</span>
                        {safeVideo ? (
                          <a href={safeVideo} target="_blank" rel="noopener noreferrer" style={{ color: "#93c5fd", display: "inline-flex", alignItems: "center", gap: 4 }}>
                            View submitted link <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : null}
                      </div>
                      {sub.status !== "approved" ? (
                        <SaasButton
                          variant="danger"
                          disabled={busySubId === sub.id}
                          onClick={() => void handleWithdrawSubmission(sub)}
                        >
                          <Trash2 className="w-3 h-3" /> Withdraw
                        </SaasButton>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </SaasCard>
      ) : tab === "profile" ? (
        /* Creator Profile & Payout Wallet Tab */
        <form onSubmit={handleSaveProfile} style={{ ...SAAS_FORM_CARD_STYLE, padding: 22, maxWidth: 680 }}>
          <div>
            <h2 style={{ margin: "0 0 4px 0", fontSize: 18, color: "#ffffff" }}>UGC Creator Profile &amp; Payout Wallet</h2>
            <p style={{ margin: 0, fontSize: 13, color: "#d8ccec" }}>
              Save your creator handle, portfolio link, and Solana payout wallet. Your details automatically populate every time you pitch a brand brief.
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))", gap: 10 }}>
            <label style={SAAS_LABEL_STYLE}>
              Display Name
              <input type="text" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="e.g. Maya Chen" style={SAAS_INPUT_LG_STYLE} />
            </label>
            <label style={SAAS_LABEL_STYLE}>
              Creator Handle *
              <input required type="text" value={creatorHandle} onChange={(e) => setCreatorHandle(e.target.value)} placeholder="@yourhandle" style={SAAS_INPUT_LG_STYLE} />
            </label>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))", gap: 10 }}>
            <label style={SAAS_LABEL_STYLE}>
              Specialty / Niche
              <input type="text" value={niche} onChange={(e) => setNiche(e.target.value)} placeholder="e.g. Ecommerce Unboxings & Fintech" style={SAAS_INPUT_LG_STYLE} />
            </label>
            <label style={SAAS_LABEL_STYLE}>
              Portfolio / Reel URL (https://)
              <input type="url" value={portfolioUrl} onChange={(e) => setPortfolioUrl(e.target.value)} placeholder="https://vimeo.com/yourreel" style={SAAS_INPUT_LG_STYLE} />
            </label>
          </div>

          <label style={SAAS_LABEL_STYLE}>
            Creator Bio &amp; Gear Notes
            <textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Tell brands about your filming setup, turnaround time, and niche…" style={SAAS_INPUT_LG_STYLE} />
          </label>

          <label style={SAAS_LABEL_STYLE}>
            Solana Payout Wallet Address
            <input type="text" value={payoutWallet} onChange={(e) => setPayoutWallet(e.target.value)} placeholder={ctx.solanaWallet || "Your Solana wallet address"} style={{ ...SAAS_INPUT_LG_STYLE, fontFamily: "monospace" }} />
          </label>

          {profileNotice ? <div style={{ color: "#6ee7b7", fontSize: 13 }}>{profileNotice}</div> : null}
          {profileError ? <div style={{ color: "#fca5a5", fontSize: 13 }}>{profileError}</div> : null}

          <div>
            <SaasButton
              type="submit"
              variant="primary"
              size="lg"
              accentBg="#f472b6"
              accentColor="#160830"
              disabled={savingProfile}
              style={{ fontSize: 13.5 }}
            >
              <Save className="w-4 h-4" />
              {savingProfile ? "Saving…" : "Save Creator Profile"}
            </SaasButton>
          </div>
        </form>
      ) : null}

      {tab === "studio" ? (
        <CreatorGenStudioPanel
          ctx={ctx}
          apiUrl={apiUrl}
          openRfvs={openRfvs}
          initialRfv={studioTargetRfv}
          onUseAssetForRfv={(asset: GenOutputItem, preferredRfvId?: string | null) => {
            if (!asset.outputUrl) return;
            const target =
              (preferredRfvId && openRfvs.find((r) => r.id === preferredRfvId)) ||
              selectedRfv ||
              openRfvs[0] ||
              null;
            setVideoUrl(asset.outputUrl);
            setPitchNote(
              `Generated with ${asset.provider} (${asset.model}, ${asset.aspectRatio}): ${asset.prompt.slice(0, 260)}`
            );
            if (target) {
              setSelectedRfv(target);
              setCalcBounty(getRfvBountyUsd(target) || 350);
              setCalcRevPct(Math.round((target.revShareBps || 0) / 100));
              setTab("rfv");
              setSubmitError(null);
              setSubmitSuccess(
                `Attached your AI-generated ${asset.mediaType} to "${target.brandName} · ${target.title}". Review and click Submit Video!`
              );
              setTimeout(() => {
                submitDrawerRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
              }, 60);
            } else {
              const outUrl = asset.outputUrl;
              void (async () => {
                let copied = false;
                try {
                  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
                    await navigator.clipboard.writeText(outUrl);
                    copied = true;
                  }
                } catch {
                  copied = false;
                }
                setSubmitSuccess(
                  copied
                    ? "Copied your AI asset URL! Once a brand posts an RFV brief, you can submit it immediately."
                    : "Your AI asset is ready! Once a brand posts an RFV brief, you can paste its URL to submit immediately."
                );
                setTab("rfv");
              })();
            }
          }}
        />
      ) : null}

      {tab === "bounties" ? (
        <ClickBountiesPanel
          role="creator"
          ctx={ctx}
          apiUrl={apiUrl}
          ownerHeaders={ownerHeaders}
          accent="#f472b6"
        />
      ) : null}

      {tab === "attribution" ? (
        <CreatorAttributionPanel
          ctx={ctx}
          apiUrl={apiUrl}
          ownerHeaders={ownerHeaders}
          mode="creator"
          onDataMutated={loadData}
        />
      ) : null}

      {tab === "agents" ? (
        <AgentManagerPanel
          role="creator"
          ctx={ctx}
          apiUrl={apiUrl}
          accent="#f472b6"
          onDataMutated={loadData}
        />
      ) : null}
    </SaasSidebarLayout>
  );
}

export function CreatorDashboard() {
  return (
    <WorkspaceShell
      role="creator"
      title="UGC Creator RFV Board & AI Studio"
      subtitle="Browse paid brand Requests for Video (RFVs), connect your own AI image & video models, estimate upfront bounty + Solana rev-share, and submit pitches."
    >
      {(ctx) => <CreatorWorkspaceBody ctx={ctx} />}
    </WorkspaceShell>
  );
}
