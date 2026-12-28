"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Copy,
  FlaskConical,
  Image as ImageIcon,
  Layers,
  Plus,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Trash2,
  Trophy,
  Upload,
  Wand2,
} from "lucide-react";
import type { WorkspaceUserContext } from "@/components/saas/WorkspaceShell";
import { CatalogExperimentsPanel } from "@/components/saas/CatalogExperimentsPanel";
import {
  SAAS_FORM_CARD_STYLE,
  SAAS_INPUT_STYLE,
  SAAS_LABEL_STYLE,
  SAAS_SUBCARD_STYLE,
  SaasBanner,
  SaasButton,
  SaasCard,
  SaasFilterPill,
  SaasStatusBadge,
} from "@/components/saas/saasUi";
import { resolveCdnAssetUrl } from "@/lib/cdnAssets";
import { getErrorMessage, saasFetchJson } from "@/lib/saasApi";
import {
  ALLOWED_CREATIVE_IMAGE_MIMES,
  ALLOWED_CREATOR_VIDEO_MIMES,
  sanitizeExternalUrl,
  sanitizeMediaUrl,
} from "@/lib/security";

const ALLOWED_IMAGE_MIME_SET = new Set<string>(ALLOWED_CREATIVE_IMAGE_MIMES);
const ALLOWED_VIDEO_MIME_SET = new Set<string>(ALLOWED_CREATOR_VIDEO_MIMES);

interface CreativeAssetRecord {
  id: string;
  source: string;
  name: string;
  mediaType: "image" | "video" | "ai_card" | string;
  aspectTag: string;
  assetUrl: string;
  headline?: string;
  description?: string;
  ctaLabel?: string;
  width?: number;
  height?: number;
  createdAt?: string | null;
}

interface BanditVariant {
  id: string;
  campaignId: string;
  title: string;
  assetUrl: string;
  source: string;
  status: string;
  impressions: number;
  clicks: number;
  ctrPct?: number;
  pausedReason?: string;
  createdAt?: string;
}

interface BanditEvaluation {
  ranked: BanditVariant[];
  winner: BanditVariant | null;
  losers: BanditVariant[];
}

interface CampaignOption {
  campaignId: string;
  title: string;
}

interface CreativeLibraryBanditPanelProps {
  ctx: WorkspaceUserContext;
  apiUrl: string;
  ownerHeaders?: Record<string, string>;
  campaigns: CampaignOption[];
  onDataMutated?: () => void;
}

const ASPECT_FILTERS = ["all", "300x250", "728x90", "9:16", "16:9", "ai-card"] as const;

const PRESET_ASSETS = [
  { label: "Panorama Spotlight Card", url: resolveCdnAssetUrl("/demo/adexample.webp"), aspect: "300x250", w: 300, h: 250 },
  { label: "Crypto Display Banner", url: resolveCdnAssetUrl("/demo/crypto-display-ad-demo.webp"), aspect: "728x90", w: 728, h: 90 },
];

export function CreativeLibraryBanditPanel({
  ctx,
  apiUrl,
  ownerHeaders,
  campaigns,
  onDataMutated,
}: CreativeLibraryBanditPanelProps) {
  const [subTab, setSubTab] = useState<"library" | "bandit" | "catalogs">("library");
  const [assets, setAssets] = useState<CreativeAssetRecord[]>([]);
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [aspectFilter, setAspectFilter] = useState<string>("all");
  const [loadingAssets, setLoadingAssets] = useState(false);
  const [showAddAsset, setShowAddAsset] = useState(false);
  const [savingAsset, setSavingAsset] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // New Asset Form
  const [assetName, setAssetName] = useState("");
  const [assetMediaType, setAssetMediaType] = useState<"image" | "video" | "ai_card">("image");
  const [assetAspect, setAssetAspect] = useState("300x250");
  const [assetUrl, setAssetUrl] = useState(() => resolveCdnAssetUrl("/demo/adexample.webp"));
  const [assetHeadline, setAssetHeadline] = useState("");
  const [assetDescription, setAssetDescription] = useState("");
  const [assetCta, setAssetCta] = useState("Learn More");

  // Bandit State
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>("");
  const [variants, setVariants] = useState<BanditVariant[]>([]);
  const [evaluation, setEvaluation] = useState<BanditEvaluation | null>(null);
  const [loadingBandit, setLoadingBandit] = useState(false);
  const [banditBusy, setBanditBusy] = useState(false);
  const [varTitle, setVarTitle] = useState("");
  const [varUrl, setVarUrl] = useState(() => resolveCdnAssetUrl("/demo/adexample.webp"));
  const [varSource, setVarSource] = useState<"manual" | "gen_ai_studio" | "ugc_rfv">("manual");
  const [lastSelection, setLastSelection] = useState<{ title: string; reason: string; sampledCtr: number | null } | null>(null);

  // Fatigue / Self-Heal params
  const [baselineCtr, setBaselineCtr] = useState("2.4");
  const [recentCtr, setRecentCtr] = useState("1.5");
  const [recentImps, setRecentImps] = useState("250");
  const [autoDraftRfv, setAutoDraftRfv] = useState(true);
  const [rfvBountyUsdc, setRfvBountyUsdc] = useState("100");

  useEffect(() => {
    if (!selectedCampaignId && campaigns.length > 0) {
      setSelectedCampaignId(campaigns[0].campaignId);
    }
  }, [campaigns, selectedCampaignId]);

  const loadAssets = useCallback(async () => {
    if (!ctx.isAuthenticated) {
      setAssets([]);
      return;
    }
    setLoadingAssets(true);
    setError(null);
    try {
      const res = await saasFetchJson<{ data?: CreativeAssetRecord[] }>(
        `${apiUrl}/v1/advertiser/assets`,
        { headers: ownerHeaders, fallbackError: "Could not load creative asset library" }
      );
      setAssets(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError(getErrorMessage(err, "Could not load creative asset library"));
    } finally {
      setLoadingAssets(false);
    }
  }, [apiUrl, ctx.isAuthenticated, ownerHeaders]);

  const loadBandit = useCallback(async () => {
    if (!ctx.isAuthenticated || !selectedCampaignId) {
      setVariants([]);
      setEvaluation(null);
      return;
    }
    setLoadingBandit(true);
    setError(null);
    try {
      const res = await saasFetchJson<{
        data?: { variants?: BanditVariant[]; evaluation?: BanditEvaluation };
      }>(`${apiUrl}/v1/campaigns/${encodeURIComponent(selectedCampaignId)}/bandit/variants`, {
        headers: ownerHeaders,
        fallbackError: "Could not load bandit variants",
      });
      setVariants(Array.isArray(res.data?.variants) ? res.data.variants : []);
      setEvaluation(res.data?.evaluation || null);
    } catch (err) {
      setError(getErrorMessage(err, "Could not load bandit variants"));
    } finally {
      setLoadingBandit(false);
    }
  }, [apiUrl, ctx.isAuthenticated, ownerHeaders, selectedCampaignId]);

  useEffect(() => {
    void loadAssets();
  }, [loadAssets]);

  useEffect(() => {
    if (subTab === "bandit") {
      void loadBandit();
    }
  }, [loadBandit, subTab]);

  const handleAddAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ctx.isAuthenticated) {
      ctx.openLogin();
      return;
    }
    const safeAssetUrl = sanitizeMediaUrl(assetUrl.trim()) || sanitizeExternalUrl(assetUrl.trim());
    if (!safeAssetUrl) {
      setError("Asset URL must be a valid relative path or public HTTPS URL.");
      return;
    }
    setSavingAsset(true);
    setError(null);
    setNotice(null);
    const dims =
      assetAspect === "728x90"
        ? { width: 728, height: 90 }
        : assetAspect === "9:16"
          ? { width: 1080, height: 1920 }
          : assetAspect === "16:9"
            ? { width: 1280, height: 720 }
            : { width: 300, height: 250 };
    try {
      await saasFetchJson(`${apiUrl}/v1/advertiser/assets`, {
        method: "POST",
        headers: ownerHeaders,
        body: {
          name: assetName.trim(),
          mediaType: assetMediaType,
          aspectTag: assetAspect,
          assetUrl: safeAssetUrl,
          headline: assetHeadline.trim(),
          description: assetDescription.trim(),
          ctaLabel: assetCta.trim() || "Learn More",
          ...dims,
        },
        fallbackError: "Could not save creative asset",
      });
      setNotice(`Saved "${assetName.trim()}" to your Creative Asset Library.`);
      setAssetName("");
      setAssetHeadline("");
      setAssetDescription("");
      setShowAddAsset(false);
      await loadAssets();
    } catch (err) {
      setError(getErrorMessage(err, "Could not save creative asset"));
    } finally {
      setSavingAsset(false);
    }
  };

  const handleDeleteAsset = async (item: CreativeAssetRecord) => {
    if (!ctx.isAuthenticated) return;
    if (typeof window !== "undefined" && !window.confirm(`Remove "${item.name}" from asset library?`)) return;
    setBusyId(item.id);
    setError(null);
    setNotice(null);
    try {
      await saasFetchJson(`${apiUrl}/v1/advertiser/assets/${encodeURIComponent(item.id)}`, {
        method: "DELETE",
        headers: ownerHeaders,
        fallbackError: "Could not delete asset",
      });
      setNotice(`Removed "${item.name}".`);
      await loadAssets();
    } catch (err) {
      setError(getErrorMessage(err, "Could not delete asset"));
    } finally {
      setBusyId(null);
    }
  };

  const handleAddVariant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ctx.isAuthenticated) {
      ctx.openLogin();
      return;
    }
    if (!selectedCampaignId) {
      setError("Select a campaign first (or create one in Ads Manager).");
      return;
    }
    setBanditBusy(true);
    setError(null);
    setNotice(null);
    try {
      const safeVarUrl = sanitizeMediaUrl(varUrl.trim());
      if (!safeVarUrl) {
        setError("Variant media URL must be a valid relative path or public HTTPS URL.");
        return;
      }
      const normalizedUrl = safeVarUrl.startsWith("/")
        ? `https://panoramaprotocol.com${safeVarUrl}`
        : safeVarUrl;
      await saasFetchJson(
        `${apiUrl}/v1/campaigns/${encodeURIComponent(selectedCampaignId)}/bandit/variants`,
        {
          method: "POST",
          headers: ownerHeaders,
          body: {
            title: varTitle.trim(),
            assetUrl: normalizedUrl,
            source: varSource,
          },
          fallbackError: "Could not register A/B variant",
        }
      );
      setNotice(`Added A/B variant "${varTitle.trim()}" to Thompson Sampling pool.`);
      setVarTitle("");
      await loadBandit();
    } catch (err) {
      setError(getErrorMessage(err, "Could not register A/B variant"));
    } finally {
      setBanditBusy(false);
    }
  };

  const handleBanditSelect = async () => {
    if (!selectedCampaignId) return;
    setBanditBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await saasFetchJson<{
        data?: { selected?: BanditVariant; reason?: string; sampledCtr?: number | null };
      }>(`${apiUrl}/v1/campaigns/${encodeURIComponent(selectedCampaignId)}/bandit/select`, {
        method: "POST",
        headers: ownerHeaders,
        body: { explorationFloor: 0.15, recordImpression: false },
        fallbackError: "Could not sample next bandit variant",
      });
      if (res.data?.selected) {
        setLastSelection({
          title: res.data.selected.title,
          reason: res.data.reason || "thompson_sampling",
          sampledCtr: res.data.sampledCtr ?? null,
        });
        setNotice(`Thompson Sampling selected "${res.data.selected.title}" (${res.data.reason || "posterior draw"}).`);
      }
    } catch (err) {
      setError(getErrorMessage(err, "Could not run Thompson Sampling selection"));
    } finally {
      setBanditBusy(false);
    }
  };

  const handleSelfHeal = async () => {
    if (!ctx.isAuthenticated) {
      ctx.openLogin();
      return;
    }
    if (!selectedCampaignId) return;
    setBanditBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await saasFetchJson<{
        data?: {
          fatigue?: { fatigued: boolean; reason: string };
          winner?: BanditVariant | null;
          pausedVariantIds?: string[];
          spawnedRfv?: { id: string; bountyUsdc: number } | null;
        };
      }>(`${apiUrl}/v1/campaigns/${encodeURIComponent(selectedCampaignId)}/bandit/self-heal`, {
        method: "POST",
        headers: ownerHeaders,
        body: {
          baselineCtrPct: Number(baselineCtr) || 2.0,
          recentCtrPct: Number(recentCtr) || 1.5,
          recentImpressions: Number(recentImps) || 200,
          autoDraftRfv,
          rfvBountyUsdc: Number(rfvBountyUsdc) || 100,
          publishRfvImmediately: false,
        },
        fallbackError: "Self-heal evaluation failed",
      });
      const parts: string[] = [];
      if (res.data?.winner) parts.push(`Promoted winner "${res.data.winner.title}"`);
      if (res.data?.pausedVariantIds?.length) parts.push(`paused ${res.data.pausedVariantIds.length} loser(s)`);
      if (res.data?.spawnedRfv) {
        parts.push(`drafted fresh Creator RFV (${res.data.spawnedRfv.id}, $${res.data.spawnedRfv.bountyUsdc} USDC)`);
      } else if (res.data?.fatigue?.fatigued) {
        parts.push(`fatigue detected (${res.data.fatigue.reason})`);
      } else {
        parts.push("CTR healthy — exploration ongoing");
      }
      setNotice(`Self-Heal Complete: ${parts.join(" · ")}.`);
      await loadBandit();
      onDataMutated?.();
    } catch (err) {
      setError(getErrorMessage(err, "Self-heal evaluation failed"));
    } finally {
      setBanditBusy(false);
    }
  };

  const filteredAssets =
    aspectFilter === "all"
      ? assets
      : assets.filter((a) => String(a.aspectTag || "").toLowerCase() === aspectFilter.toLowerCase());

  const maxCtr = Math.max(
    1,
    ...variants.map((v) => (v.impressions > 0 ? (v.clicks / v.impressions) * 100 : 0.5))
  );

  const handleDirectFilesUpload = async (fileList: FileList | File[]) => {
    if (!ctx.isAuthenticated) {
      ctx.openLogin();
      return;
    }
    const files = Array.from(fileList || []).slice(0, 6);
    if (files.length === 0) return;
    setUploadingFiles(true);
    setError(null);
    setNotice(null);
    let okCount = 0;
    try {
      for (const f of files) {
        const mime = (f.type || "").toLowerCase();
        const isImage = ALLOWED_IMAGE_MIME_SET.has(mime);
        const isVideo = ALLOWED_VIDEO_MIME_SET.has(mime);
        if (!isImage && !isVideo) {
          setError(
            `"${f.name}" has unsupported file type (${mime || "unknown"}). Allowed: PNG, JPEG, GIF, WebP, MP4, WebM, MOV.`
          );
          continue;
        }
        const maxBytes = isVideo ? 3.5 * 1024 * 1024 : 2 * 1024 * 1024;
        if (f.size > maxBytes) {
          setError(`"${f.name}" exceeds max size (${isVideo ? "3.5 MB video" : "2 MB image"}).`);
          continue;
        }
        const b64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
          reader.onerror = () => reject(new Error("file_read_failed"));
          reader.readAsDataURL(f);
        });
        await saasFetchJson(`${apiUrl}/v1/advertiser/assets/upload`, {
          method: "POST",
          headers: ownerHeaders,
          body: {
            name: f.name,
            filename: f.name,
            aspectTag: isVideo ? "9:16" : "300x250",
            dataBase64: b64,
          },
          fallbackError: `Failed to upload ${f.name}`,
        });
        okCount += 1;
      }
      if (okCount > 0) {
        setNotice(`Uploaded ${okCount} creative file(s) directly to your Asset Library (magic-byte verified).`);
        await loadAssets();
      }
    } catch (err) {
      setError(getErrorMessage(err, "File upload failed"));
    } finally {
      setUploadingFiles(false);
    }
  };

  return (
    <div style={{ display: "grid", gap: 14 }}>
      {/* Sub-navigation */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <SaasFilterPill active={subTab === "library"} accent="#60a5fa" onClick={() => setSubTab("library")}>
            <Layers className="w-3.5 h-3.5" style={{ marginRight: 5 }} />
            Media Asset Library ({assets.length})
          </SaasFilterPill>
          <SaasFilterPill active={subTab === "bandit"} accent="#a78bfa" onClick={() => setSubTab("bandit")}>
            <FlaskConical className="w-3.5 h-3.5" style={{ marginRight: 5 }} />
            A/B Creative Split Testing &amp; Bandit
          </SaasFilterPill>
          <SaasFilterPill active={subTab === "catalogs"} accent="#34d399" onClick={() => setSubTab("catalogs")}>
            <ShoppingBag className="w-3.5 h-3.5" style={{ marginRight: 5 }} />
            Product Catalogs &amp; Shopping Ads (DPA)
          </SaasFilterPill>
        </div>

        <div style={{ display: "flex", gap: 8 }}>
          {subTab === "library" ? (
            <SaasButton
              variant="primary"
              size="sm"
              accentBg="#60a5fa"
              accentColor="#0b1936"
              onClick={() => setShowAddAsset((v) => !v)}
            >
              <Plus className="w-3.5 h-3.5" /> {showAddAsset ? "Close Form" : "Add URL Asset"}
            </SaasButton>
          ) : subTab === "bandit" ? (
            <SaasButton variant="ghost" size="sm" onClick={() => void loadBandit()} disabled={loadingBandit}>
              <RefreshCw className="w-3.5 h-3.5" /> Refresh Variants
            </SaasButton>
          ) : null}
        </div>
      </div>

      {error ? <SaasBanner tone="error">{error}</SaasBanner> : null}
      {notice ? <SaasBanner tone="success">{notice}</SaasBanner> : null}

      {subTab === "catalogs" ? (
        <CatalogExperimentsPanel
          mode="catalogs"
          ctx={ctx}
          apiUrl={apiUrl}
          ownerHeaders={ownerHeaders}
          campaigns={campaigns}
          onDataMutated={onDataMutated}
        />
      ) : subTab === "library" ? (
        <>
          {/* Native Direct Multi-File Drag-and-Drop Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              if (e.dataTransfer.files?.length) void handleDirectFilesUpload(e.dataTransfer.files);
            }}
            style={{
              borderRadius: 14,
              border: dragActive ? "2px solid #34d399" : "1.5px dashed rgba(96, 165, 250, 0.5)",
              background: dragActive ? "rgba(16, 185, 129, 0.14)" : "rgba(18, 10, 52, 0.72)",
              padding: "16px 18px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 12,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <Upload className="w-5 h-5 text-sky-400" />
              <div>
                <strong style={{ color: "#ffffff", fontSize: 13.5 }}>
                  {uploadingFiles ? "Uploading & verifying magic bytes…" : "Drag & Drop Images or Videos Here (Up to 6 files at once)"}
                </strong>
                <div style={{ fontSize: 12, color: "#b8a8e8" }}>
                  PNG, JPEG, WebP, GIF (≤ 2 MB) or MP4 / WebM (≤ 3.5 MB) · Magic-byte verified &amp; ready for Ads Manager immediately.
                </div>
              </div>
            </div>
            <label
              style={{
                padding: "7px 13px",
                borderRadius: 9,
                background: "#60a5fa",
                color: "#0b1936",
                fontWeight: 800,
                fontSize: 12.5,
                cursor: "pointer",
              }}
            >
              Browse Files
              <input
                type="file"
                multiple
                accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm"
                disabled={uploadingFiles}
                onChange={(e) => {
                  if (e.target.files?.length) void handleDirectFilesUpload(e.target.files);
                  e.target.value = "";
                }}
                style={{ display: "none" }}
              />
            </label>
          </div>

          {showAddAsset ? (
            <form
              onSubmit={handleAddAsset}
              style={{
                ...SAAS_FORM_CARD_STYLE,
                border: "1px solid rgba(96, 165, 250, 0.45)",
                padding: 18,
                gap: 10,
              }}
            >
              <h3 style={{ margin: 0, fontSize: 16, color: "#ffffff" }}>Add Reusable Creative to Asset Library</h3>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10 }}>
                <label style={SAAS_LABEL_STYLE}>
                  Asset Name *
                  <input
                    required
                    type="text"
                    value={assetName}
                    onChange={(e) => setAssetName(e.target.value)}
                    placeholder="e.g. Q4 Hero Banner 300×250"
                    style={SAAS_INPUT_STYLE}
                  />
                </label>
                <label style={SAAS_LABEL_STYLE}>
                  Media Type
                  <select
                    value={assetMediaType}
                    onChange={(e) => setAssetMediaType(e.target.value as "image" | "video" | "ai_card")}
                    style={SAAS_INPUT_STYLE}
                  >
                    <option value="image">Image Banner</option>
                    <option value="video">Video / Film Reel</option>
                    <option value="ai_card">AI Chat Sponsor Card</option>
                  </select>
                </label>
                <label style={SAAS_LABEL_STYLE}>
                  Aspect Tag
                  <select value={assetAspect} onChange={(e) => setAssetAspect(e.target.value)} style={SAAS_INPUT_STYLE}>
                    <option value="300x250">300×250 Medium Rectangle</option>
                    <option value="728x90">728×90 Leaderboard</option>
                    <option value="9:16">9:16 Vertical Reel</option>
                    <option value="16:9">16:9 Video Preroll</option>
                    <option value="ai-card">AI Chat Card</option>
                  </select>
                </label>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 10 }}>
                <label style={SAAS_LABEL_STYLE}>
                  Media URL (https:// or /demo/...) *
                  <input
                    required
                    type="text"
                    value={assetUrl}
                    onChange={(e) => setAssetUrl(e.target.value)}
                    placeholder="https://... or /demo/adexample.webp"
                    style={SAAS_INPUT_STYLE}
                  />
                </label>
                <label style={SAAS_LABEL_STYLE}>
                  Quick Starter Preset
                  <select
                    value=""
                    onChange={(e) => {
                      const pick = PRESET_ASSETS.find((p) => p.url === e.target.value);
                      if (pick) {
                        setAssetUrl(pick.url);
                        setAssetAspect(pick.aspect);
                        if (!assetName) setAssetName(pick.label);
                      }
                    }}
                    style={SAAS_INPUT_STYLE}
                  >
                    <option value="">Choose starter creative…</option>
                    {PRESET_ASSETS.map((p) => (
                      <option key={p.url} value={p.url}>
                        {p.label} ({p.aspect})
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10 }}>
                <label style={SAAS_LABEL_STYLE}>
                  Default Headline (for DCO)
                  <input
                    type="text"
                    value={assetHeadline}
                    onChange={(e) => setAssetHeadline(e.target.value)}
                    placeholder="Zero-cookie speed for your stack"
                    style={SAAS_INPUT_STYLE}
                  />
                </label>
                <label style={SAAS_LABEL_STYLE}>
                  Default CTA Label
                  <input
                    type="text"
                    value={assetCta}
                    onChange={(e) => setAssetCta(e.target.value)}
                    placeholder="Shop Now"
                    style={SAAS_INPUT_STYLE}
                  />
                </label>
              </div>

              <div style={{ display: "flex", gap: 8 }}>
                <SaasButton type="submit" variant="primary" size="md" accentBg="#60a5fa" accentColor="#0b1936" disabled={savingAsset}>
                  {savingAsset ? "Saving…" : "Save to Library"}
                </SaasButton>
                <SaasButton type="button" variant="ghost" size="md" onClick={() => setShowAddAsset(false)}>
                  Cancel
                </SaasButton>
              </div>
            </form>
          ) : null}

          {/* Aspect Filter Bar */}
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
            {ASPECT_FILTERS.map((tag) => (
              <SaasFilterPill
                key={tag}
                active={aspectFilter === tag}
                accent="#60a5fa"
                onClick={() => setAspectFilter(tag)}
              >
                {tag === "all" ? `All Assets (${assets.length})` : tag}
              </SaasFilterPill>
            ))}
          </div>

          {!ctx.isAuthenticated ? (
            <SaasCard style={{ textAlign: "center", padding: 24 }}>
              <p style={{ margin: 0, color: "#d8ccec", fontSize: 13.5 }}>
                Sign in to manage uploaded banners, approved UGC creator videos, and reusable DCO headlines.
              </p>
            </SaasCard>
          ) : loadingAssets ? (
            <div style={{ color: "#d8ccec", padding: 14 }}>Loading media assets…</div>
          ) : filteredAssets.length === 0 ? (
            <SaasCard style={{ textAlign: "center", padding: 24, display: "grid", gap: 10, justifyItems: "center" }}>
              <ImageIcon className="w-7 h-7 text-sky-400" />
              <div style={{ color: "#e8dff7", fontSize: 14, fontWeight: 700 }}>
                No assets in this aspect bucket yet
              </div>
              <p style={{ margin: 0, color: "#b8a8e8", fontSize: 13, maxWidth: 480 }}>
                Upload reusable banners here or approve incoming Creator RFV video pitches — approved UGC videos appear in your library automatically.
              </p>
              <SaasButton variant="primary" size="sm" accentBg="#60a5fa" accentColor="#0b1936" onClick={() => setShowAddAsset(true)}>
                <Plus className="w-3.5 h-3.5" /> Add First Asset
              </SaasButton>
            </SaasCard>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 260px), 1fr))", gap: 14 }}>
              {filteredAssets.map((item) => {
                const safeImg = sanitizeMediaUrl(item.assetUrl);
                return (
                  <div
                    key={item.id}
                    style={{
                      ...SAAS_SUBCARD_STYLE,
                      padding: 14,
                      display: "grid",
                      gap: 10,
                      alignContent: "space-between",
                    }}
                  >
                    <div style={{ display: "grid", gap: 8 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                        <SaasStatusBadge tone={item.source === "approved_rfv" ? "active" : "info"}>
                          {item.source === "approved_rfv" ? "Approved UGC RFV" : item.mediaType}
                        </SaasStatusBadge>
                        <SaasStatusBadge tone="neutral">{item.aspectTag}</SaasStatusBadge>
                      </div>
                      <div
                        style={{
                          height: 120,
                          borderRadius: 10,
                          background: "rgba(9, 4, 24, 0.85)",
                          border: "1px solid rgba(139, 114, 214, 0.25)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          overflow: "hidden",
                          padding: 6,
                        }}
                      >
                        {item.mediaType === "image" && safeImg ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={safeImg}
                            alt={item.name}
                            style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain", borderRadius: 6 }}
                          />
                        ) : (
                          <div style={{ textAlign: "center", color: "#c4b5fd", fontSize: 12, padding: 8 }}>
                            <Sparkles className="w-5 h-5" style={{ margin: "0 auto 4px" }} />
                            {item.mediaType === "video" ? "Video Creative" : "AI Sponsor Card"}
                          </div>
                        )}
                      </div>
                      <strong style={{ color: "#ffffff", fontSize: 13.5 }}>{item.name}</strong>
                      {item.headline ? (
                        <div style={{ fontSize: 12, color: "#c9bce9" }}>{item.headline}</div>
                      ) : null}
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between", gap: 6 }}>
                      <SaasButton
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          if (typeof navigator !== "undefined" && navigator.clipboard) {
                            void navigator.clipboard.writeText(item.assetUrl);
                            setNotice(`Copied asset URL for "${item.name}".`);
                          }
                        }}
                      >
                        <Copy className="w-3.5 h-3.5" /> Copy URL
                      </SaasButton>
                      {item.source !== "approved_rfv" ? (
                        <SaasButton
                          variant="danger"
                          size="sm"
                          disabled={busyId === item.id}
                          onClick={() => void handleDeleteAsset(item)}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </SaasButton>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      ) : (
        /* TAB 2: A/B Creative Split Testing & Thompson Sampling Bandit */
        <div style={{ display: "grid", gap: 14 }}>
          <SaasCard style={{ background: "rgba(25, 12, 66, 0.94)", display: "grid", gap: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
              <div>
                <h3 style={{ margin: "0 0 3px 0", fontSize: 16.5, color: "#ffffff" }}>
                  Thompson Sampling Creative Bandit &amp; Fatigue Self-Healing
                </h3>
                <p style={{ margin: 0, fontSize: 12.5, color: "#c9bce9" }}>
                  Test 2–5 headlines, banners, or UGC videos per campaign. Panorama automatically shifts traffic to top performers and drafts a fresh Creator RFV brief if CTR drops.
                </p>
              </div>
              <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, color: "#e8dff7" }}>
                Campaign:
                <select
                  value={selectedCampaignId}
                  onChange={(e) => setSelectedCampaignId(e.target.value)}
                  style={{ ...SAAS_INPUT_STYLE, width: "auto", minWidth: 220 }}
                >
                  {campaigns.length === 0 ? (
                    <option value="">No campaigns yet — create one in Ads Manager</option>
                  ) : (
                    campaigns.map((c) => (
                      <option key={c.campaignId} value={c.campaignId}>
                        {c.title}
                      </option>
                    ))
                  )}
                </select>
              </label>
            </div>

            {lastSelection ? (
              <SaasBanner tone="info">
                Next Bandit Draw: <strong>{lastSelection.title}</strong> ({lastSelection.reason}
                {lastSelection.sampledCtr !== null ? ` · sampled ${lastSelection.sampledCtr}% CTR` : ""})
              </SaasBanner>
            ) : null}

            {/* Variants Leaderboard */}
            {loadingBandit ? (
              <div style={{ color: "#d8ccec", fontSize: 13 }}>Loading A/B variants…</div>
            ) : variants.length === 0 ? (
              <div style={{ ...SAAS_SUBCARD_STYLE, textAlign: "center", padding: 18, color: "#c9bce9", fontSize: 13 }}>
                No A/B variants registered on this campaign yet. Add 2+ variants below to activate Thompson Sampling!
              </div>
            ) : (
              <div style={{ display: "grid", gap: 10 }}>
                {variants.map((v) => {
                  const ctr = v.impressions > 0 ? (v.clicks / v.impressions) * 100 : 0;
                  const barWidth = Math.min(100, Math.max(6, Math.round((ctr / maxCtr) * 100)));
                  const isWinner = evaluation?.winner?.id === v.id;
                  return (
                    <div
                      key={v.id}
                      style={{
                        ...SAAS_SUBCARD_STYLE,
                        border: isWinner ? "1px solid rgba(52, 211, 153, 0.55)" : undefined,
                        display: "grid",
                        gap: 8,
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          {isWinner ? <Trophy className="w-4 h-4 text-emerald-400" /> : null}
                          <strong style={{ color: "#ffffff", fontSize: 14 }}>{v.title}</strong>
                          <SaasStatusBadge tone={v.status === "paused" ? "paused" : isWinner ? "active" : "info"}>
                            {isWinner ? "Winner" : v.status}
                          </SaasStatusBadge>
                          <SaasStatusBadge tone="neutral">{v.source}</SaasStatusBadge>
                        </div>
                        <div style={{ fontSize: 12.5, color: "#e8dff7" }}>
                          <strong>{v.impressions.toLocaleString()}</strong> imps ·{" "}
                          <strong>{v.clicks.toLocaleString()}</strong> clicks ·{" "}
                          <strong style={{ color: "#6ee7b7" }}>{ctr.toFixed(2)}% CTR</strong>
                        </div>
                      </div>
                      <div style={{ height: 7, borderRadius: 999, background: "rgba(255,255,255,0.08)", overflow: "hidden" }}>
                        <div
                          style={{
                            width: `${barWidth}%`,
                            height: "100%",
                            borderRadius: 999,
                            background: isWinner
                              ? "linear-gradient(90deg, #34d399, #10b981)"
                              : v.status === "paused"
                                ? "#f59e0b"
                                : "linear-gradient(90deg, #8b5cf6, #60a5fa)",
                          }}
                        />
                      </div>
                      {v.pausedReason ? (
                        <div style={{ fontSize: 11.5, color: "#fcd34d" }}>Paused: {v.pausedReason}</div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <SaasButton
                variant="primary"
                size="md"
                accentBg="#a78bfa"
                accentColor="#120533"
                disabled={banditBusy || variants.length === 0}
                onClick={() => void handleBanditSelect()}
              >
                <Sparkles className="w-4 h-4" /> Sample Next Variant (Thompson Sampling)
              </SaasButton>
            </div>
          </SaasCard>

          {/* Bottom 2-column: Add Variant + Self-Heal Controls */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))", gap: 14 }}>
            <form
              onSubmit={handleAddVariant}
              style={{ ...SAAS_FORM_CARD_STYLE, border: "1px solid rgba(167, 139, 250, 0.45)", padding: 18, gap: 10 }}
            >
              <h4 style={{ margin: 0, fontSize: 15, color: "#ffffff" }}>Add Creative A/B Variant</h4>
              <label style={SAAS_LABEL_STYLE}>
                Variant Label / Headline *
                <input
                  required
                  type="text"
                  value={varTitle}
                  onChange={(e) => setVarTitle(e.target.value)}
                  placeholder="e.g. Variant B — Direct Benefit Hook"
                  style={SAAS_INPUT_STYLE}
                />
              </label>
              <label style={SAAS_LABEL_STYLE}>
                Creative Asset URL *
                <input
                  required
                  type="text"
                  value={varUrl}
                  onChange={(e) => setVarUrl(e.target.value)}
                  placeholder="https://... or /demo/adexample.webp"
                  style={SAAS_INPUT_STYLE}
                />
              </label>
              {assets.length > 0 ? (
                <label style={SAAS_LABEL_STYLE}>
                  Or pick from your Asset Library
                  <select
                    value=""
                    onChange={(e) => {
                      const found = assets.find((a) => a.id === e.target.value);
                      if (found) {
                        setVarUrl(found.assetUrl);
                        if (!varTitle) setVarTitle(found.headline || found.name);
                      }
                    }}
                    style={SAAS_INPUT_STYLE}
                  >
                    <option value="">Select saved asset…</option>
                    {assets.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} ({a.aspectTag})
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
              <label style={SAAS_LABEL_STYLE}>
                Variant Source
                <select
                  value={varSource}
                  onChange={(e) => setVarSource(e.target.value as "manual" | "gen_ai_studio" | "ugc_rfv")}
                  style={SAAS_INPUT_STYLE}
                >
                  <option value="manual">Manual Upload</option>
                  <option value="gen_ai_studio">AI Studio Variant</option>
                  <option value="ugc_rfv">UGC Creator RFV</option>
                </select>
              </label>
              <SaasButton
                type="submit"
                variant="primary"
                size="md"
                accentBg="#a78bfa"
                accentColor="#120533"
                disabled={banditBusy || !selectedCampaignId}
              >
                <Plus className="w-4 h-4" /> Register A/B Variant
              </SaasButton>
            </form>

            <SaasCard style={{ background: "rgba(25, 12, 66, 0.94)", border: "1px solid rgba(52, 211, 153, 0.35)", display: "grid", gap: 10 }}>
              <h4 style={{ margin: 0, fontSize: 15, color: "#ffffff", display: "flex", alignItems: "center", gap: 6 }}>
                <Wand2 className="w-4 h-4 text-emerald-400" /> Auto-Winner &amp; Fatigue Self-Healing
              </h4>
              <p style={{ margin: 0, fontSize: 12.5, color: "#c9bce9" }}>
                Evaluates active variants (pauses statistical underperformers) and checks for &gt;25% CTR drop. If fatigued, drafts a fresh Creator RFV brief automatically.
              </p>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8 }}>
                <label style={SAAS_LABEL_STYLE}>
                  Baseline CTR %
                  <input type="number" step="0.1" value={baselineCtr} onChange={(e) => setBaselineCtr(e.target.value)} style={SAAS_INPUT_STYLE} />
                </label>
                <label style={SAAS_LABEL_STYLE}>
                  Recent CTR %
                  <input type="number" step="0.1" value={recentCtr} onChange={(e) => setRecentCtr(e.target.value)} style={SAAS_INPUT_STYLE} />
                </label>
                <label style={SAAS_LABEL_STYLE}>
                  Sample Imps
                  <input type="number" value={recentImps} onChange={(e) => setRecentImps(e.target.value)} style={SAAS_INPUT_STYLE} />
                </label>
              </div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                <label style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 12.5, color: "#e8dff7", cursor: "pointer" }}>
                  <input type="checkbox" checked={autoDraftRfv} onChange={(e) => setAutoDraftRfv(e.target.checked)} />
                  Auto-draft Creator RFV brief if fatigued
                </label>
                {autoDraftRfv ? (
                  <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "#a7f3d0" }}>
                    RFV Bounty ($):
                    <input
                      type="number"
                      min="25"
                      max="5000"
                      value={rfvBountyUsdc}
                      onChange={(e) => setRfvBountyUsdc(e.target.value)}
                      style={{ ...SAAS_INPUT_STYLE, width: 88, padding: "5px 8px" }}
                    />
                  </label>
                ) : null}
              </div>
              <SaasButton
                variant="primary"
                size="md"
                accentBg="#34d399"
                accentColor="#06281c"
                disabled={banditBusy || !selectedCampaignId}
                onClick={() => void handleSelfHeal()}
              >
                <Wand2 className="w-4 h-4" /> Run Self-Heal Evaluation Now
              </SaasButton>
            </SaasCard>
          </div>
        </div>
      )}
    </div>
  );
}
