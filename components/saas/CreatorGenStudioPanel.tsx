"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Copy,
  ExternalLink,
  Film,
  Image as ImageIcon,
  KeyRound,
  Loader2,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Video,
  Wand2,
  X,
} from "lucide-react";
import type { WorkspaceUserContext } from "@/components/saas/WorkspaceShell";
import {
  SAAS_FORM_CARD_STYLE,
  SAAS_INPUT_LG_STYLE,
  SAAS_LABEL_STYLE,
  SAAS_SUBCARD_STYLE,
  SaasBanner,
  SaasButton,
  SaasCard,
  SaasFilterPill,
  SaasStatusBadge,
  saasDrawerStyle,
} from "@/components/saas/saasUi";
import {
  RfvRequestItem,
  buildOwnerBody,
  buildOwnerQuery,
  getErrorMessage,
  getRfvBountyUsd,
  getRfvBrief,
  getRfvFormat,
  saasFetchJson,
  useClipboardCopy,
} from "@/lib/saasApi";
import { sanitizeExternalUrl } from "@/lib/security";

interface GenModelOption {
  id: string;
  label: string;
  default?: boolean;
}

interface GenProviderMeta {
  id: string;
  name: string;
  badge: string;
  supportsImage: boolean;
  supportsVideo: boolean;
  supportsImageToVideo: boolean;
  supportsCustomBaseUrl: boolean;
  apiKeyLabel: string;
  docsUrl: string;
  description: string;
  imageModels: GenModelOption[];
  videoModels: GenModelOption[];
}

interface GenConnection {
  id: string;
  ownerKey: string;
  provider: string;
  providerName: string;
  label: string;
  defaultImageModel: string;
  defaultVideoModel: string;
  customBaseUrl: string;
  hasStoredApiKey: boolean;
  apiKeyHint: string;
  supportsImage: boolean;
  supportsVideo: boolean;
  createdAt: string;
  updatedAt: string;
  lastUsedAt: string | null;
}

export interface GenOutputItem {
  id: string;
  ownerKey: string;
  connectionId: string | null;
  provider: string;
  model: string;
  mediaType: "image" | "video";
  prompt: string;
  negativePrompt: string;
  aspectRatio: string;
  durationSec: number | null;
  referenceImageUrl: string | null;
  rfvId: string | null;
  rfvTitle: string | null;
  status: "queued" | "processing" | "completed" | "failed";
  outputUrl: string | null;
  outputMimeType: string | null;
  uploadedAssetId: string | null;
  externalJobId: string | null;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

interface CreatorGenStudioPanelProps {
  ctx: WorkspaceUserContext;
  apiUrl: string;
  openRfvs: RfvRequestItem[];
  initialRfv?: RfvRequestItem | null;
  onUseAssetForRfv: (asset: GenOutputItem, preferredRfvId?: string | null) => void;
}

const ASPECT_OPTIONS = [
  { id: "9:16", label: "9:16 Vertical" },
  { id: "16:9", label: "16:9 Landscape" },
  { id: "1:1", label: "1:1 Square" },
  { id: "4:5", label: "4:5 Feed" },
];

const DURATION_OPTIONS = [4, 5, 8, 10];

const STYLE_PRESETS = [
  {
    id: "ugc-selfie",
    label: "📱 Authentic UGC Selfie",
    suffix: "Authentic handheld smartphone creator shot, natural window lighting, energetic hook framing, crisp focus, real-world lifestyle backdrop.",
  },
  {
    id: "product-studio",
    label: "📸 Studio Product Hero",
    suffix: "High-end commercial tabletop product photography, soft diffused rim lighting, subtle depth of field, clean modern minimal aesthetic.",
  },
  {
    id: "cinematic-ad",
    label: "🎬 Cinematic Ad Spot",
    suffix: "Dynamic commercial camera movement, rich contrast, glossy editorial color grade, smooth motion, thumb-stopping opening frame.",
  },
  {
    id: "crypto-motion",
    label: "⚡ Web3 / Neon Motion",
    suffix: "Sleek dark-mode violet and emerald glow accents, crisp UI highlights, modern fintech commercial feel, ultra-sharp motion graphics.",
  },
];

function inferAspectFromRfv(rfv: RfvRequestItem): string {
  const fmt = getRfvFormat(rfv, "9:16").toLowerCase();
  if (fmt.includes("9:16") || fmt.includes("vertical")) return "9:16";
  if (fmt.includes("16:9") || fmt.includes("landscape")) return "16:9";
  if (fmt.includes("1:1") || fmt.includes("square")) return "1:1";
  if (fmt.includes("4:5")) return "4:5";
  return "9:16";
}

function buildPromptFromRfv(rfv: RfvRequestItem, mediaType: "image" | "video"): string {
  const deliverables = Array.isArray(rfv.deliverables) && rfv.deliverables.length
    ? ` Key elements: ${rfv.deliverables.slice(0, 3).join("; ")}.`
    : "";
  const brief = getRfvBrief(rfv);
  const briefSegment = brief ? ` ${brief}` : "";
  const format = getRfvFormat(rfv, "9:16");
  if (mediaType === "video") {
    return `UGC ad video for ${rfv.brandName} — ${rfv.title}.${briefSegment}${deliverables} High-retention opening hook, vibrant lighting, crisp framing for ${format}.`;
  }
  return `High-converting UGC ad creative still for ${rfv.brandName} — ${rfv.title}.${briefSegment}${deliverables} Clean focal point, bold visual clarity, studio lighting.`;
}

export function CreatorGenStudioPanel({
  ctx,
  apiUrl,
  openRfvs,
  initialRfv,
  onUseAssetForRfv,
}: CreatorGenStudioPanelProps) {
  const { isCopied, copy } = useClipboardCopy();
  const [providers, setProviders] = useState<GenProviderMeta[]>([]);
  const [connections, setConnections] = useState<GenConnection[]>([]);
  const [generations, setGenerations] = useState<GenOutputItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Connect Provider Drawer state
  const [showConnectForm, setShowConnectForm] = useState(false);
  const [editingConnId, setEditingConnId] = useState<string | null>(null);
  const [connProvider, setConnProvider] = useState("fal");
  const [connLabel, setConnLabel] = useState("");
  const [connImageModel, setConnImageModel] = useState("");
  const [connVideoModel, setConnVideoModel] = useState("");
  const [connCustomBaseUrl, setConnCustomBaseUrl] = useState("");
  const [connApiKey, setConnApiKey] = useState("");
  const [connSaveApiKey, setConnSaveApiKey] = useState(true);
  const [savingConn, setSavingConn] = useState(false);

  // Generator Workbench state
  const [mediaType, setMediaType] = useState<"image" | "video">(initialRfv ? "video" : "image");
  const [selectedConnId, setSelectedConnId] = useState<string>("");
  const [directProvider, setDirectProvider] = useState<string>("openai");
  const [modelId, setModelId] = useState<string>("gpt-image-1");
  const [customRunBaseUrl, setCustomRunBaseUrl] = useState<string>("");
  const [ephemeralApiKey, setEphemeralApiKey] = useState<string>("");
  const [selectedRfvId, setSelectedRfvId] = useState<string>("");
  const [prompt, setPrompt] = useState<string>("");
  const [negativePrompt, setNegativePrompt] = useState<string>("");
  const [aspectRatio, setAspectRatio] = useState<string>("9:16");
  const [durationSec, setDurationSec] = useState<number>(5);
  const [referenceImageUrl, setReferenceImageUrl] = useState<string>("");
  const [generating, setGenerating] = useState(false);
  const [pollingIds, setPollingIds] = useState<Record<string, boolean>>({});
  const [busyDeleteId, setBusyDeleteId] = useState<string | null>(null);

  // Per-job ephemeral key map + polling lifecycle guards
  const jobEphemeralKeysRef = useRef<Map<string, string>>(new Map());
  const inFlightPollsRef = useRef<Set<string>>(new Set());
  const mountedRef = useRef(true);
  const activeJobsRef = useRef<GenOutputItem[]>([]);

  useEffect(() => {
    mountedRef.current = true;
    const jobKeys = jobEphemeralKeysRef.current;
    const inFlight = inFlightPollsRef.current;
    return () => {
      mountedRef.current = false;
      jobKeys.clear();
      inFlight.clear();
    };
  }, []);

  const hasOwner = ctx.isAuthenticated && Boolean(ctx.ownerKey && ctx.ownerKey !== "anon");

  const providerMap = useMemo(
    () => new Map(providers.map((p) => [p.id, p])),
    [providers]
  );

  const selectedConnection = useMemo(
    () => connections.find((c) => c.id === selectedConnId) || null,
    [connections, selectedConnId]
  );

  const activeProviderId = selectedConnection ? selectedConnection.provider : directProvider;
  const activeProviderMeta = providerMap.get(activeProviderId) || null;

  const availableModelsForMode = useMemo(() => {
    if (!activeProviderMeta) return [];
    return mediaType === "video" ? activeProviderMeta.videoModels : activeProviderMeta.imageModels;
  }, [activeProviderMeta, mediaType]);

  // Apply initialRfv when user clicks "Generate with AI" from an RFV card (default to video mode)
  useEffect(() => {
    if (!initialRfv) return;
    setMediaType("video");
    setSelectedRfvId(initialRfv.id);
    setAspectRatio(inferAspectFromRfv(initialRfv));
    if (initialRfv.durationSec && initialRfv.durationSec <= 10) {
      setDurationSec(Math.max(4, Math.min(10, Math.round(initialRfv.durationSec))));
    }
    setPrompt(buildPromptFromRfv(initialRfv, "video"));
  }, [initialRfv]);

  // Clear sensitive inputs & per-job ephemeral keys whenever authentication or account changes
  useEffect(() => {
    jobEphemeralKeysRef.current.clear();
    inFlightPollsRef.current.clear();
    setEphemeralApiKey("");
    setConnApiKey("");
    if (!hasOwner) {
      setSelectedConnId("");
      setShowConnectForm(false);
      setEditingConnId(null);
      setPrompt("");
      setReferenceImageUrl("");
    }
  }, [hasOwner, ctx.ownerKey]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    const ownerQs = hasOwner ? buildOwnerQuery(ctx.ownerKey, ctx.solanaWallet, ctx.email) : "";
    const [provRes, connRes, genRes] = await Promise.allSettled([
      saasFetchJson<{ data?: { providers?: GenProviderMeta[] } }>(`${apiUrl}/v1/creator/gen/providers`, {
        fallbackError: "Could not load generative AI provider catalog",
      }),
      hasOwner
        ? saasFetchJson<{ data?: GenConnection[] }>(`${apiUrl}/v1/creator/gen/connections${ownerQs}`, {
            fallbackError: "Could not load connected AI models",
          })
        : Promise.resolve(null),
      hasOwner
        ? saasFetchJson<{ data?: GenOutputItem[] }>(`${apiUrl}/v1/creator/gen/generations${ownerQs}`, {
            fallbackError: "Could not load AI media gallery",
          })
        : Promise.resolve(null),
    ]);

    if (provRes.status === "fulfilled") {
      setProviders(provRes.value?.data?.providers || []);
    } else {
      setError(getErrorMessage(provRes.reason, "Failed to load generative AI providers"));
    }

    if (!hasOwner) {
      setConnections([]);
      setGenerations([]);
    } else {
      if (connRes.status === "fulfilled") {
        const list = connRes.value?.data || [];
        setConnections(list);
        setSelectedConnId((prev) => {
          if (prev && list.some((c) => c.id === prev)) return prev;
          return list[0]?.id || "";
        });
      }
      if (genRes.status === "fulfilled") {
        setGenerations(genRes.value?.data || []);
      }
    }
    setLoading(false);
  }, [apiUrl, hasOwner, ctx.ownerKey, ctx.solanaWallet, ctx.email]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  // Keep modelId synced when switching provider/connection or mediaType
  useEffect(() => {
    if (!activeProviderMeta) return;
    if (mediaType === "video" && !activeProviderMeta.supportsVideo) {
      // If active connection doesn't support video, keep model empty so banner prompts switching
      setModelId("");
      return;
    }
    if (mediaType === "image" && !activeProviderMeta.supportsImage) {
      setModelId("");
      return;
    }
    const preferred =
      mediaType === "video"
        ? selectedConnection?.defaultVideoModel || activeProviderMeta.videoModels[0]?.id || ""
        : selectedConnection?.defaultImageModel || activeProviderMeta.imageModels[0]?.id || "";
    setModelId(preferred);
  }, [activeProviderMeta, mediaType, selectedConnection?.id, selectedConnection?.defaultImageModel, selectedConnection?.defaultVideoModel]);

  // Sync connect form default models when changing provider in drawer
  useEffect(() => {
    if (editingConnId) return;
    const meta = providerMap.get(connProvider);
    if (!meta) return;
    setConnLabel(meta.name);
    setConnImageModel(meta.imageModels[0]?.id || "");
    setConnVideoModel(meta.videoModels[0]?.id || "");
  }, [connProvider, providerMap, editingConnId]);

  const handlePollJob = useCallback(
    async (gen: GenOutputItem, silent = false) => {
      if (!hasOwner || !mountedRef.current || inFlightPollsRef.current.has(gen.id)) return;
      inFlightPollsRef.current.add(gen.id);
      setPollingIds((prev) => ({ ...prev, [gen.id]: true }));
      if (!silent) {
        setError(null);
      }
      try {
        const jobKey = jobEphemeralKeysRef.current.get(gen.id);
        const res = await saasFetchJson<{ data?: GenOutputItem }>(
          `${apiUrl}/v1/creator/gen/generations/${encodeURIComponent(gen.id)}/poll`,
          {
            method: "POST",
            body: {
              ...buildOwnerBody(ctx.ownerKey, ctx.solanaWallet, ctx.email),
              ...(jobKey ? { ephemeralApiKey: jobKey } : {}),
            },
            fallbackError: "Could not refresh generation status",
          }
        );
        if (!mountedRef.current) return;
        if (res?.data) {
          if (res.data.status === "completed" || res.data.status === "failed") {
            jobEphemeralKeysRef.current.delete(gen.id);
          }
          setGenerations((prev) => prev.map((item) => (item.id === gen.id ? res.data! : item)));
          if (res.data.status === "completed") {
            setNotice(`Your AI ${res.data.mediaType} finished rendering! Ready to preview or submit to an RFV.`);
          } else if (res.data.status === "failed" && !silent) {
            setError(res.data.errorMessage || "Upstream generation failed.");
          }
        }
      } catch (err) {
        if (mountedRef.current && !silent) setError(getErrorMessage(err, "Status poll failed"));
      } finally {
        inFlightPollsRef.current.delete(gen.id);
        if (mountedRef.current) {
          setPollingIds((prev) => ({ ...prev, [gen.id]: false }));
        }
      }
    },
    [apiUrl, hasOwner, ctx.ownerKey, ctx.solanaWallet, ctx.email]
  );

  const hasActiveJobs = useMemo(
    () => generations.some((g) => g.status === "processing" || g.status === "queued"),
    [generations]
  );

  useEffect(() => {
    activeJobsRef.current = generations.filter((g) => g.status === "processing" || g.status === "queued");
  }, [generations]);

  // Auto-poll active processing jobs every 6 seconds without recreating intervals on keystrokes or poll ticks
  useEffect(() => {
    if (!hasOwner || !hasActiveJobs) return;
    const timer = setInterval(() => {
      for (const job of activeJobsRef.current.slice(0, 3)) {
        void handlePollJob(job, true);
      }
    }, 6000);
    return () => clearInterval(timer);
  }, [hasOwner, hasActiveJobs, handlePollJob]);

  const openNewConnectDrawer = (presetProvider?: string) => {
    if (!ctx.isAuthenticated) {
      ctx.openLogin();
      return;
    }
    setEditingConnId(null);
    const prov = presetProvider || "fal";
    setConnProvider(prov);
    const meta = providerMap.get(prov);
    setConnLabel(meta?.name || prov);
    setConnImageModel(meta?.imageModels[0]?.id || "");
    setConnVideoModel(meta?.videoModels[0]?.id || "");
    setConnCustomBaseUrl("");
    setConnApiKey("");
    setConnSaveApiKey(true);
    setShowConnectForm(true);
    setError(null);
    setNotice(null);
  };

  const openEditConnectDrawer = (conn: GenConnection) => {
    setEditingConnId(conn.id);
    setConnProvider(conn.provider);
    setConnLabel(conn.label);
    setConnImageModel(conn.defaultImageModel);
    setConnVideoModel(conn.defaultVideoModel);
    setConnCustomBaseUrl(conn.customBaseUrl);
    setConnApiKey("");
    setConnSaveApiKey(true);
    setShowConnectForm(true);
    setError(null);
    setNotice(null);
  };

  const handleSaveConnection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ctx.isAuthenticated) {
      ctx.openLogin();
      return;
    }
    setSavingConn(true);
    setError(null);
    setNotice(null);
    try {
      if (editingConnId) {
        await saasFetchJson(`${apiUrl}/v1/creator/gen/connections/${encodeURIComponent(editingConnId)}`, {
          method: "PATCH",
          body: {
            ...buildOwnerBody(ctx.ownerKey, ctx.solanaWallet, ctx.email),
            label: connLabel.trim(),
            defaultImageModel: connImageModel.trim(),
            defaultVideoModel: connVideoModel.trim(),
            ...(connProvider === "custom" ? { customBaseUrl: connCustomBaseUrl.trim() } : {}),
            ...(connApiKey.trim() ? { apiKey: connApiKey.trim() } : {}),
          },
          fallbackError: "Could not update model connection",
        });
        setNotice(`Updated "${connLabel.trim()}".`);
      } else {
        const created = await saasFetchJson<{ data?: GenConnection }>(`${apiUrl}/v1/creator/gen/connections`, {
          method: "POST",
          body: {
            ...buildOwnerBody(ctx.ownerKey, ctx.solanaWallet, ctx.email),
            provider: connProvider,
            label: connLabel.trim(),
            defaultImageModel: connImageModel.trim(),
            defaultVideoModel: connVideoModel.trim(),
            ...(connProvider === "custom" ? { customBaseUrl: connCustomBaseUrl.trim() } : {}),
            apiKey: connApiKey.trim(),
            saveApiKey: connSaveApiKey,
          },
          fallbackError: "Could not connect generative AI model",
        });
        if (created?.data?.id) {
          setSelectedConnId(created.data.id);
        }
        setNotice(
          connSaveApiKey && connApiKey.trim()
            ? `Connected "${connLabel.trim()}"! Your API key is encrypted at rest with AES-256-GCM.`
            : `Connected "${connLabel.trim()}" in ephemeral-key mode (you'll paste a key per run).`
        );
      }
      setShowConnectForm(false);
      setEditingConnId(null);
      setConnApiKey("");
      await loadAll();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to save model connection"));
    } finally {
      setSavingConn(false);
    }
  };

  const handleDeleteConnection = async (conn: GenConnection) => {
    if (!ctx.isAuthenticated) {
      ctx.openLogin();
      return;
    }
    if (typeof window !== "undefined" && !window.confirm(`Disconnect "${conn.label}" and wipe its saved encrypted API key?`)) {
      return;
    }
    setError(null);
    setNotice(null);
    try {
      const qs = buildOwnerQuery(ctx.ownerKey, ctx.solanaWallet, ctx.email);
      await saasFetchJson(`${apiUrl}/v1/creator/gen/connections/${encodeURIComponent(conn.id)}${qs}`, {
        method: "DELETE",
        fallbackError: "Could not disconnect model",
      });
      if (selectedConnId === conn.id) {
        setSelectedConnId("");
        setEphemeralApiKey("");
      }
      setNotice(`Disconnected "${conn.label}".`);
      await loadAll();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to disconnect model"));
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ctx.isAuthenticated) {
      ctx.openLogin();
      return;
    }
    if (prompt.trim().length < 4) {
      setError("Describe the image or video you want to generate (at least 4 characters).");
      return;
    }
    setGenerating(true);
    setError(null);
    setNotice(null);
    const submittedEphemeralKey = ephemeralApiKey.trim();
    try {
      const res = await saasFetchJson<{ data?: GenOutputItem }>(`${apiUrl}/v1/creator/gen/generate`, {
        method: "POST",
        body: {
          ...buildOwnerBody(ctx.ownerKey, ctx.solanaWallet, ctx.email),
          ...(selectedConnId ? { connectionId: selectedConnId } : { provider: directProvider }),
          model: modelId.trim(),
          mediaType,
          prompt: prompt.trim(),
          negativePrompt: negativePrompt.trim() || undefined,
          aspectRatio,
          ...(mediaType === "video" ? { durationSec } : {}),
          ...(mediaType === "video" && referenceImageUrl.trim()
            ? { referenceImageUrl: referenceImageUrl.trim() }
            : {}),
          ...(selectedRfvId ? { rfvId: selectedRfvId } : {}),
          ...(activeProviderId === "custom" && !selectedConnId && customRunBaseUrl.trim()
            ? { customBaseUrl: customRunBaseUrl.trim() }
            : {}),
          ...(submittedEphemeralKey ? { ephemeralApiKey: submittedEphemeralKey } : {}),
        },
        fallbackError: "Generation failed",
      });

      if (res?.data) {
        if (submittedEphemeralKey && (res.data.status === "processing" || res.data.status === "queued")) {
          jobEphemeralKeysRef.current.set(res.data.id, submittedEphemeralKey);
        }
        setGenerations((prev) => [res.data!, ...prev]);
        if (res.data.status === "processing" || res.data.status === "queued") {
          setNotice(
            `Started ${res.data.mediaType} job on ${res.data.provider} (${res.data.model}). Panorama will auto-poll every 6 seconds until your clip is ready!`
          );
        } else {
          setNotice(
            `Generated your AI ${res.data.mediaType} with ${res.data.model}! Preview it below or attach it directly to an RFV pitch.`
          );
        }
      }
    } catch (err) {
      setError(getErrorMessage(err, "Could not generate media"));
    } finally {
      setEphemeralApiKey("");
      setGenerating(false);
    }
  };

  const handleDeleteGeneration = async (gen: GenOutputItem) => {
    if (!hasOwner) return;
    setBusyDeleteId(gen.id);
    setError(null);
    try {
      const qs = buildOwnerQuery(ctx.ownerKey, ctx.solanaWallet, ctx.email);
      await saasFetchJson(`${apiUrl}/v1/creator/gen/generations/${encodeURIComponent(gen.id)}${qs}`, {
        method: "DELETE",
        fallbackError: "Could not delete generated media",
      });
      jobEphemeralKeysRef.current.delete(gen.id);
      setGenerations((prev) => prev.filter((item) => item.id !== gen.id));
    } catch (err) {
      setError(getErrorMessage(err, "Delete failed"));
    } finally {
      setBusyDeleteId(null);
    }
  };

  const handleSelectRfv = (rfvId: string) => {
    setSelectedRfvId(rfvId);
    const rfv = openRfvs.find((r) => r.id === rfvId);
    if (!rfv) return;
    setAspectRatio(inferAspectFromRfv(rfv));
    if (rfv.durationSec && rfv.durationSec <= 10) {
      setDurationSec(Math.max(4, Math.min(10, Math.round(rfv.durationSec))));
    }
    setPrompt(buildPromptFromRfv(rfv, mediaType));
  };

  const handleAnimateImage = (img: GenOutputItem) => {
    if (!img.outputUrl) return;
    setMediaType("video");
    setReferenceImageUrl(img.outputUrl);
    setPrompt(`Smooth cinematic commercial camera motion animating this scene: ${img.prompt}`);
    // Pick an image-to-video-capable connection if current one doesn't support image-to-video
    const i2vConn = connections.find((c) => providerMap.get(c.provider)?.supportsImageToVideo);
    if (i2vConn) {
      if (selectedConnId !== i2vConn.id) setEphemeralApiKey("");
      setSelectedConnId(i2vConn.id);
    } else if (!activeProviderMeta?.supportsImageToVideo) {
      setSelectedConnId("");
      setDirectProvider("fal");
      setEphemeralApiKey("");
    }
    setNotice("Loaded your AI image as the starting frame for Image-to-Video!");
  };

  const connProviderMeta = providerMap.get(connProvider) || null;
  const safeConnDocsUrl = sanitizeExternalUrl(connProviderMeta?.docsUrl);
  const unsupportedModeWarning =
    activeProviderMeta &&
    ((mediaType === "video" && !activeProviderMeta.supportsVideo) ||
      (mediaType === "image" && !activeProviderMeta.supportsImage));

  return (
    <div style={{ display: "grid", gap: 18 }}>
      {/* Top Hero Banner */}
      <div
        style={{
          border: "1px solid rgba(244, 114, 182, 0.42)",
          borderRadius: 16,
          background:
            "linear-gradient(135deg, rgba(48, 16, 94, 0.94), rgba(22, 10, 58, 0.96) 55%, rgba(15, 28, 66, 0.94))",
          padding: 20,
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 14,
        }}
      >
        <div style={{ display: "grid", gap: 5, maxWidth: 680 }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 7, alignItems: "center" }}>
            <SaasStatusBadge tone="pink">✨ BYO Generative AI Studio</SaasStatusBadge>
            <SaasStatusBadge tone="active">
              <ShieldCheck className="w-3 h-3" /> AES-256-GCM Encrypted or Ephemeral Keys
            </SaasStatusBadge>
          </div>
          <h2 style={{ margin: 0, fontSize: 20, color: "#ffffff" }}>
            Connect Your Own AI Image &amp; Video Models Inside UGC Studio
          </h2>
          <p style={{ margin: 0, fontSize: 13.2, color: "#d8ccec", lineHeight: 1.5 }}>
            Plug in OpenAI (GPT Image &amp; Sora), Google (Imagen 3 &amp; Veo), fal.ai (Flux, Kling, Wan, Luma),
            Runway Gen-4, Replicate, Luma Ray 2, Stability AI, xAI, or your own ComfyUI / self-hosted HTTPS endpoint.
            Generate ad stills &amp; UGC video clips straight from any brand RFV brief and submit in one click.
          </p>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          <SaasButton
            variant="primary"
            size="lg"
            accentBg="#f472b6"
            accentColor="#160830"
            onClick={() => openNewConnectDrawer("fal")}
          >
            <Plus className="w-4 h-4" />
            Connect AI Model
          </SaasButton>
          <SaasButton variant="ghost" size="md" onClick={() => void loadAll()}>
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </SaasButton>
        </div>
      </div>

      <SaasBanner variant="success" message={notice} />
      <SaasBanner variant="error" message={error} />

      {!ctx.isAuthenticated ? (
        <SaasCard style={{ display: "grid", gap: 12, justifyItems: "start" }}>
          <h3 style={{ margin: 0, fontSize: 16.5, color: "#ffffff" }}>
            Sign in to your UGC Creator account to connect models &amp; generate media
          </h3>
          <p style={{ margin: 0, fontSize: 13.5, color: "#d8ccec", lineHeight: 1.5 }}>
            Your connected provider keys are isolated to your creator account (encrypted at rest or used strictly
            per-run), and every generated image or video is saved to your private creator gallery for 1-click RFV pitching.
          </p>
          <SaasButton
            variant="primary"
            size="lg"
            accentBg="#f472b6"
            accentColor="#160830"
            onClick={ctx.openLogin}
          >
            <Sparkles className="w-4 h-4" />
            Sign in to Unlock AI Image &amp; Video Studio
          </SaasButton>
        </SaasCard>
      ) : null}

      {/* Connect / Edit Model Drawer */}
      {showConnectForm ? (
        <form
          onSubmit={handleSaveConnection}
          data-ftdp-ignore="true"
          style={{ ...saasDrawerStyle("#f472b6", "rgba(33, 14, 82, 0.98)"), borderRadius: 16, padding: 20 }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
            <div>
              <span style={{ fontSize: 11.5, fontWeight: 700, textTransform: "uppercase", color: "#f9a8d4" }}>
                {editingConnId ? "Update Connected Model" : "Connect Your Own Generative AI Model"}
              </span>
              <h3 style={{ margin: "2px 0 0", fontSize: 18, color: "#ffffff" }}>
                {editingConnId ? connLabel : "Choose an Image or Video Provider"}
              </h3>
            </div>
            <SaasButton
              variant="ghost"
              onClick={() => {
                setShowConnectForm(false);
                setEditingConnId(null);
              }}
            >
              <X className="w-4 h-4" /> Close
            </SaasButton>
          </div>

          {!editingConnId ? (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 8 }}>
              {providers.map((p) => {
                const active = connProvider === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setConnProvider(p.id)}
                    style={{
                      textAlign: "left",
                      padding: 12,
                      borderRadius: 12,
                      border: active ? "1.5px solid #f472b6" : "1px solid rgba(139, 114, 214, 0.32)",
                      background: active ? "rgba(236, 72, 153, 0.18)" : "rgba(16, 7, 44, 0.8)",
                      color: "#ffffff",
                      cursor: "pointer",
                      display: "grid",
                      gap: 4,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                      <strong style={{ fontSize: 13 }}>{p.name}</strong>
                    </div>
                    <div style={{ display: "flex", gap: 5, flexWrap: "wrap", fontSize: 10.5 }}>
                      {p.supportsImage ? (
                        <span style={{ padding: "1px 6px", borderRadius: 999, background: "rgba(96,165,250,0.2)", color: "#bfdbfe" }}>
                          🖼️ Image
                        </span>
                      ) : null}
                      {p.supportsVideo ? (
                        <span style={{ padding: "1px 6px", borderRadius: 999, background: "rgba(52,211,153,0.2)", color: "#a7f3d0" }}>
                          🎬 Video
                        </span>
                      ) : null}
                    </div>
                    <span style={{ fontSize: 11.5, color: "#c9bce9", lineHeight: 1.35 }}>{p.description}</span>
                  </button>
                );
              })}
            </div>
          ) : null}

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
            <label style={SAAS_LABEL_STYLE}>
              Connection Nickname
              <input
                required
                type="text"
                value={connLabel}
                onChange={(e) => setConnLabel(e.target.value)}
                placeholder="e.g. My Kling & Flux Studio"
                style={SAAS_INPUT_LG_STYLE}
              />
            </label>

            {connProviderMeta?.supportsImage ? (
              <label style={SAAS_LABEL_STYLE}>
                Default Image Model
                {connProvider === "custom" ? (
                  <input
                    type="text"
                    value={connImageModel}
                    onChange={(e) => setConnImageModel(e.target.value)}
                    placeholder="e.g. flux-1.1-pro"
                    style={SAAS_INPUT_LG_STYLE}
                  />
                ) : (
                  <select
                    value={connImageModel}
                    onChange={(e) => setConnImageModel(e.target.value)}
                    style={SAAS_INPUT_LG_STYLE}
                  >
                    {connProviderMeta.imageModels.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                )}
              </label>
            ) : null}

            {connProviderMeta?.supportsVideo ? (
              <label style={SAAS_LABEL_STYLE}>
                Default Video Model
                {connProvider === "custom" ? (
                  <input
                    type="text"
                    value={connVideoModel}
                    onChange={(e) => setConnVideoModel(e.target.value)}
                    placeholder="e.g. kling-v2 or wan-2.1"
                    style={SAAS_INPUT_LG_STYLE}
                  />
                ) : (
                  <select
                    value={connVideoModel}
                    onChange={(e) => setConnVideoModel(e.target.value)}
                    style={SAAS_INPUT_LG_STYLE}
                  >
                    {connProviderMeta.videoModels.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                )}
              </label>
            ) : null}
          </div>

          {connProvider === "custom" ? (
            <label style={SAAS_LABEL_STYLE}>
              Custom HTTPS Endpoint Base URL * (e.g. https://your-gpu-gateway.example.com/v1)
              <input
                required
                type="url"
                value={connCustomBaseUrl}
                onChange={(e) => setConnCustomBaseUrl(e.target.value)}
                placeholder="https://api.together.xyz/v1"
                style={SAAS_INPUT_LG_STYLE}
              />
            </label>
          ) : null}

          <div style={{ display: "grid", gap: 8 }}>
            <label style={SAAS_LABEL_STYLE}>
              {connProviderMeta?.apiKeyLabel || "Provider API Key"}{" "}
              {editingConnId ? "(leave blank to keep existing saved key)" : ""}
              <input
                type="password"
                value={connApiKey}
                onChange={(e) => setConnApiKey(e.target.value)}
                placeholder={editingConnId ? "•••••••• (unchanged)" : "Paste your provider API key…"}
                style={{ ...SAAS_INPUT_LG_STYLE, fontFamily: "monospace" }}
                autoComplete="off"
                data-ftdp-ignore="true"
              />
            </label>

            {!editingConnId ? (
              <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, color: "#d8ccec", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={connSaveApiKey}
                  onChange={(e) => setConnSaveApiKey(e.target.checked)}
                />
                <span>
                  Save encrypted at rest (AES-256-GCM) so I don&apos;t have to re-paste my key every generation
                </span>
              </label>
            ) : null}
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
            {safeConnDocsUrl && connProviderMeta ? (
              <a
                href={safeConnDocsUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: "#93c5fd", fontSize: 12.5, display: "inline-flex", alignItems: "center", gap: 4 }}
              >
                Get {connProviderMeta.name} API Key <ExternalLink className="w-3 h-3" />
              </a>
            ) : (
              <span />
            )}

            <SaasButton
              type="submit"
              variant="primary"
              size="lg"
              accentBg="#f472b6"
              accentColor="#160830"
              disabled={savingConn}
            >
              <KeyRound className="w-4 h-4" />
              {savingConn ? "Saving…" : editingConnId ? "Save Changes" : "Save Model Connection"}
            </SaasButton>
          </div>
        </form>
      ) : null}

      {/* Connected Models Strip */}
      <SaasCard style={{ display: "grid", gap: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 16, color: "#ffffff" }}>
              Your Connected Image &amp; Video Models ({connections.length})
            </h3>
            <p style={{ margin: "2px 0 0", fontSize: 12.2, color: "#b8a8e8" }}>
              Connect as many providers as you like — switch freely between Flux, Imagen, GPT Image, Kling, Veo, Runway, Sora, or Luma.
            </p>
          </div>
          <SaasButton variant="cream" size="sm" onClick={() => openNewConnectDrawer("openai")}>
            <Plus className="w-3.5 h-3.5" /> Add Provider
          </SaasButton>
        </div>

        {connections.length === 0 ? (
          <div style={{ ...SAAS_SUBCARD_STYLE, padding: 14, display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
            <span style={{ fontSize: 13, color: "#d8ccec" }}>
              No models saved yet. Connect a provider (encrypted key) or run directly below with an ephemeral per-run API key.
            </span>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {["fal", "openai", "google-gemini", "runway", "replicate", "luma"].map((pid) => {
                const p = providerMap.get(pid);
                if (!p) return null;
                return (
                  <SaasButton key={pid} variant="ghost" size="sm" onClick={() => openNewConnectDrawer(pid)}>
                    + {p.name.split(" ")[0]}
                  </SaasButton>
                );
              })}
            </div>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: 10 }}>
            {connections.map((conn) => {
              const isSelected = selectedConnId === conn.id;
              return (
                <div
                  key={conn.id}
                  style={{
                    ...SAAS_SUBCARD_STYLE,
                    padding: 13,
                    border: isSelected ? "1.5px solid #f472b6" : "1px solid rgba(139, 114, 214, 0.3)",
                    background: isSelected ? "rgba(236, 72, 153, 0.14)" : "rgba(16, 7, 44, 0.72)",
                    gap: 8,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 700, color: "#ffffff" }}>{conn.label}</div>
                      <div style={{ fontSize: 11.5, color: "#b8a8e8" }}>
                        {conn.hasStoredApiKey ? `Key: ${conn.apiKeyHint}` : "Ephemeral key mode"}
                      </div>
                    </div>
                    <SaasStatusBadge tone={isSelected ? "pink" : "info"}>
                      {isSelected ? "Active" : conn.provider}
                    </SaasStatusBadge>
                  </div>

                  <div style={{ display: "grid", gap: 3, fontSize: 11.5, color: "#d8ccec" }}>
                    {conn.defaultImageModel ? <span>🖼️ Image: <code>{conn.defaultImageModel}</code></span> : null}
                    {conn.defaultVideoModel ? <span>🎬 Video: <code>{conn.defaultVideoModel}</code></span> : null}
                    {conn.customBaseUrl ? <span style={{ wordBreak: "break-all" }}>🌐 {conn.customBaseUrl}</span> : null}
                  </div>

                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 2 }}>
                    <SaasButton
                      variant={isSelected ? "primary" : "ghost"}
                      size="sm"
                      accentBg="#f472b6"
                      accentColor="#160830"
                      onClick={() => {
                        if (selectedConnId !== conn.id) setEphemeralApiKey("");
                        setSelectedConnId(conn.id);
                      }}
                    >
                      {isSelected ? "Selected" : "Use Model"}
                    </SaasButton>
                    <SaasButton variant="ghost" size="sm" onClick={() => openEditConnectDrawer(conn)}>
                      Edit
                    </SaasButton>
                    <SaasButton
                      variant="danger"
                      size="sm"
                      aria-label={`Disconnect ${conn.label}`}
                      onClick={() => void handleDeleteConnection(conn)}
                    >
                      <Trash2 className="w-3 h-3" />
                    </SaasButton>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </SaasCard>

      {/* Live Generator Workbench */}
      <form onSubmit={handleGenerate} data-ftdp-ignore="true" style={{ ...SAAS_FORM_CARD_STYLE, padding: 20 }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 17.5, color: "#ffffff", display: "flex", alignItems: "center", gap: 7 }}>
              <Wand2 className="w-4 h-4 text-pink-400" /> AI Creative Generator Workbench
            </h3>
            <p style={{ margin: "2px 0 0", fontSize: 12.5, color: "#b8a8e8" }}>
              Generate fresh images or short-form video ads directly from an open RFV brief or your own creative concept.
            </p>
          </div>

          {/* Image vs Video Switcher */}
          <div style={{ display: "flex", gap: 6 }}>
            <SaasFilterPill
              shape="rect"
              active={mediaType === "image"}
              accent="#60a5fa"
              activeBg="rgba(59, 130, 246, 0.24)"
              activeColor="#bfdbfe"
              onClick={() => setMediaType("image")}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                <ImageIcon className="w-3.5 h-3.5" /> Image Generation
              </span>
            </SaasFilterPill>
            <SaasFilterPill
              shape="rect"
              active={mediaType === "video"}
              accent="#34d399"
              activeBg="rgba(16, 185, 129, 0.24)"
              activeColor="#a7f3d0"
              onClick={() => setMediaType("video")}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                <Video className="w-3.5 h-3.5" /> Video Generation
              </span>
            </SaasFilterPill>
          </div>
        </div>

        {/* Provider / Model / RFV Brief Row */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
          <label style={SAAS_LABEL_STYLE}>
            Connected Model or One-Off Provider
            <select
              value={selectedConnId ? `conn:${selectedConnId}` : `direct:${directProvider}`}
              onChange={(e) => {
                const val = e.target.value;
                setEphemeralApiKey("");
                if (val.startsWith("conn:")) {
                  setSelectedConnId(val.slice(5));
                } else {
                  setSelectedConnId("");
                  setDirectProvider(val.slice(7));
                }
              }}
              style={SAAS_INPUT_LG_STYLE}
            >
              {connections.length > 0 ? (
                <optgroup label="Your Saved Connections">
                  {connections.map((c) => (
                    <option key={c.id} value={`conn:${c.id}`}>
                      {c.label} {c.hasStoredApiKey ? `(${c.apiKeyHint})` : "(ephemeral)"}
                    </option>
                  ))}
                </optgroup>
              ) : null}
              <optgroup label="One-Off BYO Provider (Ephemeral Key)">
                {providers.map((p) => (
                  <option key={p.id} value={`direct:${p.id}`}>
                    {p.name}
                  </option>
                ))}
              </optgroup>
            </select>
          </label>

          <label style={SAAS_LABEL_STYLE}>
            {mediaType === "video" ? "Video Model" : "Image Model"}
            {activeProviderId === "custom" ? (
              <input
                type="text"
                value={modelId}
                onChange={(e) => setModelId(e.target.value)}
                placeholder="Enter custom model ID…"
                style={SAAS_INPUT_LG_STYLE}
              />
            ) : (
              <select
                value={modelId}
                onChange={(e) => setModelId(e.target.value)}
                style={SAAS_INPUT_LG_STYLE}
                disabled={availableModelsForMode.length === 0}
              >
                {availableModelsForMode.length === 0 ? (
                  <option value="">Provider does not support {mediaType}</option>
                ) : (
                  availableModelsForMode.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))
                )}
              </select>
            )}
          </label>

          <label style={SAAS_LABEL_STYLE}>
            Auto-Fill From Open Brand RFV (Optional)
            <select
              value={selectedRfvId}
              onChange={(e) => handleSelectRfv(e.target.value)}
              style={SAAS_INPUT_LG_STYLE}
            >
              <option value="">— Custom prompt (no brief attached) —</option>
              {openRfvs.map((rfv) => (
                <option key={rfv.id} value={rfv.id}>
                  {rfv.brandName} · {rfv.title} (${getRfvBountyUsd(rfv)})
                </option>
              ))}
            </select>
          </label>
        </div>

        {unsupportedModeWarning ? (
          <div style={{ padding: "10px 12px", borderRadius: 10, background: "rgba(245, 158, 11, 0.14)", border: "1px solid rgba(245, 158, 11, 0.45)", color: "#fde68a", fontSize: 12.5 }}>
            <strong>{activeProviderMeta?.name}</strong> doesn&apos;t support {mediaType} generation. Pick a{" "}
            {mediaType}-capable provider above (such as fal.ai, OpenAI, Google Veo/Imagen, Runway, Replicate, or Luma).
          </div>
        ) : null}

        {/* Optional Custom URL (one-off) & Ephemeral Key */}
        {!selectedConnId && activeProviderId === "custom" ? (
          <label style={SAAS_LABEL_STYLE}>
            Custom Endpoint HTTPS Base URL *
            <input
              required
              type="url"
              value={customRunBaseUrl}
              onChange={(e) => setCustomRunBaseUrl(e.target.value)}
              placeholder="https://your-gateway.example.com/v1"
              style={SAAS_INPUT_LG_STYLE}
            />
          </label>
        ) : null}

        {!selectedConnection?.hasStoredApiKey ? (
          <label style={SAAS_LABEL_STYLE}>
            Ephemeral Per-Run API Key (used once, never stored)
            <input
              type="password"
              value={ephemeralApiKey}
              onChange={(e) => setEphemeralApiKey(e.target.value)}
              placeholder={activeProviderMeta?.apiKeyLabel || "Paste API key for this run…"}
              style={{ ...SAAS_INPUT_LG_STYLE, fontFamily: "monospace" }}
              autoComplete="off"
              data-ftdp-ignore="true"
            />
          </label>
        ) : null}

        {/* Prompt + Style Chips */}
        <div style={{ display: "grid", gap: 6 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
            <span style={{ fontSize: 12.5, fontWeight: 700, color: "#e5dcf5" }}>
              Creative Prompt *
            </span>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
              {STYLE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() =>
                    setPrompt((prev) => (prev.trim() ? `${prev.trim()} ${preset.suffix}` : preset.suffix))
                  }
                  style={{
                    border: "1px solid rgba(167, 139, 250, 0.35)",
                    borderRadius: 999,
                    background: "rgba(139, 92, 246, 0.14)",
                    color: "#e9d5ff",
                    fontSize: 11,
                    fontWeight: 600,
                    padding: "3px 9px",
                    cursor: "pointer",
                  }}
                >
                  + {preset.label}
                </button>
              ))}
            </div>
          </div>
          <textarea
            required
            rows={4}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={
              mediaType === "video"
                ? "Describe the scene, subject, camera movement, lighting, and UGC ad hook…"
                : "Describe the ad creative visual, subject, framing, lighting, and brand vibe…"
            }
            style={{ ...SAAS_INPUT_LG_STYLE, resize: "vertical" }}
          />
        </div>

        {/* Aspect Ratio + Duration + Image-to-Video Reference */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
          <div style={{ display: "grid", gap: 5 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#d8ccec" }}>Aspect Ratio</span>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {ASPECT_OPTIONS.map((opt) => (
                <SaasFilterPill
                  key={opt.id}
                  shape="rect"
                  active={aspectRatio === opt.id}
                  accent="#f472b6"
                  activeBg="rgba(236, 72, 153, 0.24)"
                  activeColor="#fbcfe8"
                  onClick={() => setAspectRatio(opt.id)}
                >
                  {opt.label}
                </SaasFilterPill>
              ))}
            </div>
          </div>

          {mediaType === "video" ? (
            <div style={{ display: "grid", gap: 5 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: "#d8ccec" }}>Clip Duration</span>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {DURATION_OPTIONS.map((sec) => (
                  <SaasFilterPill
                    key={sec}
                    shape="rect"
                    active={durationSec === sec}
                    accent="#34d399"
                    activeBg="rgba(16, 185, 129, 0.24)"
                    activeColor="#a7f3d0"
                    onClick={() => setDurationSec(sec)}
                  >
                    {sec}s
                  </SaasFilterPill>
                ))}
              </div>
            </div>
          ) : (
            <label style={SAAS_LABEL_STYLE}>
              Negative Prompt (Optional — what to avoid)
              <input
                type="text"
                value={negativePrompt}
                onChange={(e) => setNegativePrompt(e.target.value)}
                placeholder="blurry, watermark, distorted hands, extra text…"
                style={SAAS_INPUT_LG_STYLE}
              />
            </label>
          )}
        </div>

        {mediaType === "video" ? (
          <label style={SAAS_LABEL_STYLE}>
            Reference Starting Image URL (Optional — for Image-to-Video on Runway, fal.ai Kling, Luma, Replicate)
            <input
              type="url"
              value={referenceImageUrl}
              onChange={(e) => setReferenceImageUrl(e.target.value)}
              placeholder="https://… (or click 'Animate to Video' on any AI image below)"
              style={SAAS_INPUT_LG_STYLE}
            />
          </label>
        ) : null}

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <span style={{ fontSize: 12, color: "#b8a8e8" }}>
            Billed directly to your own provider account · Zero Panorama markup · Outputs saved to your creator gallery.
          </span>
          <SaasButton
            type="submit"
            variant="primary"
            size="lg"
            accentBg={mediaType === "video" ? "#34d399" : "#f472b6"}
            accentColor="#12072b"
            disabled={generating || Boolean(unsupportedModeWarning)}
          >
            {generating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {mediaType === "video" ? "Submitting Video Job…" : "Generating Image…"}
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                {mediaType === "video" ? "Generate AI Video" : "Generate AI Image"}
              </>
            )}
          </SaasButton>
        </div>
      </form>

      {/* Creator AI Media Gallery */}
      <SaasCard style={{ display: "grid", gap: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 17, color: "#ffffff" }}>
              Your AI Media Gallery ({generations.length})
            </h3>
            <p style={{ margin: "2px 0 0", fontSize: 12.2, color: "#b8a8e8" }}>
              Preview generated stills &amp; clips, animate stills into video, or attach directly to any brand RFV pitch.
            </p>
          </div>
        </div>

        {generations.length === 0 ? (
          <div style={{ ...SAAS_SUBCARD_STYLE, padding: 22, textAlign: "center", color: "#c9bce9", fontSize: 13.5 }}>
            No AI images or videos generated yet. Pick a provider above and hit <strong>Generate</strong> to build your first creative!
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))", gap: 14 }}>
            {generations.map((item) => {
              const safeOut = sanitizeExternalUrl(item.outputUrl || "");
              const isPending = item.status === "processing" || item.status === "queued";
              return (
                <article
                  key={item.id}
                  style={{
                    ...SAAS_SUBCARD_STYLE,
                    padding: 14,
                    gap: 10,
                    alignContent: "space-between",
                  }}
                >
                  <div style={{ display: "grid", gap: 8 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                      <div style={{ display: "flex", gap: 5, alignItems: "center", flexWrap: "wrap" }}>
                        <SaasStatusBadge tone={item.mediaType === "video" ? "active" : "info"}>
                          {item.mediaType === "video" ? "🎬 Video" : "🖼️ Image"} · {item.aspectRatio}
                        </SaasStatusBadge>
                        <SaasStatusBadge
                          tone={
                            item.status === "completed"
                              ? "active"
                              : item.status === "failed"
                                ? "danger"
                                : "pink"
                          }
                        >
                          {isPending ? "Rendering…" : item.status}
                        </SaasStatusBadge>
                      </div>
                      <span style={{ fontSize: 11, color: "#a594d4" }}>{item.provider}</span>
                    </div>

                    {/* Visual Preview */}
                    {item.status === "completed" && safeOut ? (
                      item.mediaType === "video" ? (
                        <video
                          src={safeOut}
                          controls
                          playsInline
                          style={{
                            width: "100%",
                            maxHeight: 280,
                            borderRadius: 10,
                            background: "#090418",
                            border: "1px solid rgba(167, 139, 250, 0.28)",
                          }}
                        />
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={safeOut}
                          alt={item.prompt.slice(0, 80)}
                          style={{
                            width: "100%",
                            maxHeight: 280,
                            objectFit: "cover",
                            borderRadius: 10,
                            background: "#090418",
                            border: "1px solid rgba(167, 139, 250, 0.28)",
                          }}
                        />
                      )
                    ) : isPending ? (
                      <div
                        style={{
                          height: 150,
                          borderRadius: 10,
                          border: "1px dashed rgba(244, 114, 182, 0.45)",
                          background: "rgba(24, 10, 58, 0.7)",
                          display: "grid",
                          placeItems: "center",
                          gap: 8,
                          padding: 14,
                          textAlign: "center",
                          color: "#fbcfe8",
                          fontSize: 12.5,
                        }}
                      >
                        <Loader2 className="w-6 h-6 animate-spin" />
                        <div>Rendering on {item.provider} ({item.model})…</div>
                        <SaasButton
                          variant="ghost"
                          size="sm"
                          disabled={Boolean(pollingIds[item.id])}
                          onClick={() => void handlePollJob(item, false)}
                        >
                          <RefreshCw className={`w-3 h-3 ${pollingIds[item.id] ? "animate-spin" : ""}`} />
                          Check Status Now
                        </SaasButton>
                      </div>
                    ) : (
                      <div
                        style={{
                          padding: 12,
                          borderRadius: 10,
                          background: "rgba(239, 68, 68, 0.14)",
                          border: "1px solid rgba(239, 68, 68, 0.4)",
                          color: "#fecaca",
                          fontSize: 12,
                        }}
                      >
                        {item.errorMessage || "Generation failed."}
                      </div>
                    )}

                    <div style={{ fontSize: 12.5, color: "#e5dcf5", lineHeight: 1.4 }}>
                      {item.prompt.length > 140 ? `${item.prompt.slice(0, 140)}…` : item.prompt}
                    </div>

                    <div style={{ fontSize: 11.2, color: "#b8a8e8", display: "flex", flexWrap: "wrap", gap: 8 }}>
                      <span>Model: <code>{item.model}</code></span>
                      {item.rfvTitle ? <span>Brief: {item.rfvTitle}</span> : null}
                    </div>
                  </div>

                  {/* Card Actions */}
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6, paddingTop: 8, borderTop: "1px solid rgba(255,255,255,0.08)" }}>
                    {item.status === "completed" && safeOut ? (
                      <>
                        <SaasButton
                          variant="primary"
                          size="sm"
                          accentBg="#f472b6"
                          accentColor="#160830"
                          onClick={() => onUseAssetForRfv(item, item.rfvId)}
                        >
                          <Send className="w-3 h-3" /> Use in RFV Pitch
                        </SaasButton>
                        {item.mediaType === "image" ? (
                          <SaasButton variant="ghost" size="sm" onClick={() => handleAnimateImage(item)}>
                            <Film className="w-3 h-3" /> Animate to Video
                          </SaasButton>
                        ) : null}
                        <SaasButton variant="ghost" size="sm" onClick={() => void copy(safeOut, item.id)}>
                          {isCopied(item.id) ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                          {isCopied(item.id) ? "Copied" : "Copy URL"}
                        </SaasButton>
                        <a
                          href={safeOut}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            fontSize: 12,
                            color: "#93c5fd",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 3,
                            padding: "5px 8px",
                          }}
                        >
                          Open <ExternalLink className="w-3 h-3" />
                        </a>
                      </>
                    ) : null}

                    <SaasButton
                      variant="danger"
                      size="sm"
                      aria-label={`Delete generated ${item.mediaType}`}
                      disabled={busyDeleteId === item.id}
                      onClick={() => void handleDeleteGeneration(item)}
                    >
                      <Trash2 className="w-3 h-3" />
                    </SaasButton>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </SaasCard>
    </div>
  );
}
