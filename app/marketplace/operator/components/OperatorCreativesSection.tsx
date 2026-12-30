"use client";

import { useRef, useState } from "react";
import {
  createCreative,
  getMarketApiUrl,
  uploadCreativeAsset,
  type CampaignRecord,
  type CreateCreativeInput,
  type CreativeRecord,
} from "@/lib/marketAnalytics";
import {
  ALLOWED_CREATIVE_IMAGE_MIMES,
  MAX_CREATIVE_IMAGE_BYTES,
  resolveSafePreviewUrl,
  sanitizeUrl,
  validateUploadFile,
} from "@/lib/security";

const AD_TYPES = ["static", "video", "dynamic"] as const;

function resolvePreviewUrl(assetUrl: string): string {
  return resolveSafePreviewUrl(assetUrl, getMarketApiUrl());
}

type OperatorCreativesSectionProps = {
  creatives: CreativeRecord[];
  campaigns: CampaignRecord[];
  busyId: string | null;
  onBusy: (id: string | null) => void;
  onError: (message: string) => void;
  onCreated: (creative: CreativeRecord) => void;
};

export default function OperatorCreativesSection({
  creatives,
  campaigns,
  busyId,
  onBusy,
  onError,
  onCreated,
}: OperatorCreativesSectionProps) {
  const [showCreate, setShowCreate] = useState(false);
  const [uploadName, setUploadName] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [form, setForm] = useState<CreateCreativeInput>({
    id: "",
    campaignId: "",
    adType: "static",
    title: "",
    assetUrl: "",
    clickUrl: "",
    width: 300,
    height: 250,
    renderEndpoint: "",
    sources: [{ src: "", type: "video/mp4" }],
  });

  const onFilePick = async (file: File | null) => {
    if (!file) return;
    onBusy("upload");
    onError("");
    try {
      validateUploadFile(file, {
        maxBytes: MAX_CREATIVE_IMAGE_BYTES,
        allowedMimeTypes: ALLOWED_CREATIVE_IMAGE_MIMES,
        label: "Creative image",
      });
      const uploaded = await uploadCreativeAsset(file);
      setForm((f) => ({ ...f, assetUrl: uploaded.assetUrl }));
      setUploadName(file.name);
    } catch (e: unknown) {
      onError(e instanceof Error ? e.message : String(e));
    } finally {
      onBusy(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const submit = async () => {
    onBusy("create-cr");
    onError("");
    try {
      const clickUrlRaw = form.clickUrl?.trim() || "";
      let safeClickUrl: string | undefined;
      if (clickUrlRaw) {
        const validated = sanitizeUrl(clickUrlRaw);
        if (!validated) {
          throw new Error("Click URL must be a valid https:// URL.");
        }
        safeClickUrl = validated;
      }

      const payload: CreateCreativeInput = {
        ...form,
        id: form.id?.trim() || undefined,
        campaignId: form.campaignId,
        title: form.title?.trim() || undefined,
        clickUrl: safeClickUrl,
      };

      if (form.adType === "static") {
        const assetRaw = form.assetUrl?.trim() || "";
        if (assetRaw) {
          const safeAsset = resolvePreviewUrl(assetRaw);
          if (!safeAsset) {
            throw new Error(
              "Asset URL must be a valid https://, http://, or relative asset path."
            );
          }
          payload.assetUrl = assetRaw;
        }
      }

      if (form.adType === "video") {
        const rawSources = (form.sources || []).filter((s) => s.src.trim());
        payload.sources = rawSources.map((s) => {
          const safeSrc = sanitizeUrl(s.src.trim());
          if (!safeSrc) {
            throw new Error(
              "Video source URL must be a valid https:// URL."
            );
          }
          return { ...s, src: safeSrc };
        });
      }

      if (form.adType === "dynamic") {
        const endpointRaw = form.renderEndpoint?.trim() || "";
        if (endpointRaw) {
          const safeEndpoint = sanitizeUrl(endpointRaw);
          if (!safeEndpoint) {
            throw new Error(
              "Render endpoint must be a valid https:// URL."
            );
          }
          payload.renderEndpoint = safeEndpoint;
        } else {
          payload.renderEndpoint = undefined;
        }
      }

      const created = await createCreative(payload);
      onCreated(created);
      setShowCreate(false);
      setUploadName("");
      setForm({
        id: "",
        campaignId: "",
        adType: "static",
        title: "",
        assetUrl: "",
        clickUrl: "",
        width: 300,
        height: 250,
        renderEndpoint: "",
        sources: [{ src: "", type: "video/mp4" }],
      });
    } catch (e: unknown) {
      onError(e instanceof Error ? e.message : String(e));
    } finally {
      onBusy(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const formPreviewSrc = form.assetUrl ? resolvePreviewUrl(form.assetUrl) : "";

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <h2 className="text-lg font-medium text-slate-200">Creatives</h2>
        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="text-sm px-3 py-1.5 rounded bg-slate-700 text-white hover:bg-slate-600"
        >
          {showCreate ? "Cancel" : "New creative"}
        </button>
      </div>

      {showCreate ? (
        <section className="rounded border border-violet-400/30 bg-violet-950/25 p-4 space-y-3 mb-4">
          <h3 className="text-sm font-semibold text-slate-200">
            Upload or register creative
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs text-slate-400">
              ID (optional)
              <input
                className="mt-1 w-full bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm text-slate-100 font-mono"
                value={form.id ?? ""}
                onChange={(e) => setForm((f) => ({ ...f, id: e.target.value }))}
              />
            </label>
            <label className="text-xs text-slate-400">
              Title
              <input
                className="mt-1 w-full bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm text-slate-100"
                value={form.title ?? ""}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              />
            </label>
            <label className="text-xs text-slate-400">
              Campaign
              <select
                className="mt-1 w-full bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm text-slate-100"
                value={form.campaignId}
                onChange={(e) =>
                  setForm((f) => ({ ...f, campaignId: e.target.value }))
                }
              >
                <option value="">Select campaign...</option>
                {campaigns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs text-slate-400">
              Ad type
              <select
                className="mt-1 w-full bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm text-slate-100"
                value={form.adType}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    adType: e.target.value as CreateCreativeInput["adType"],
                  }))
                }
              >
                {AD_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs text-slate-400 sm:col-span-2">
              Click URL
              <input
                className="mt-1 w-full bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm text-slate-100"
                value={form.clickUrl ?? ""}
                onChange={(e) =>
                  setForm((f) => ({ ...f, clickUrl: e.target.value }))
                }
                placeholder="https://..."
              />
            </label>
          </div>

          {form.adType === "static" ? (
            <div className="space-y-2">
              <label className="block text-xs text-slate-400">
                Image upload (PNG/JPG/GIF/WebP, max 2MB)
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/gif,image/webp"
                  className="mt-1 block w-full text-xs text-slate-300"
                  disabled={busyId === "upload"}
                  onChange={(e) => void onFilePick(e.target.files?.[0] ?? null)}
                />
              </label>
              {uploadName ? (
                <p className="text-xs text-emerald-300/90">
                  Uploaded: {uploadName}
                </p>
              ) : null}
              <label className="block text-xs text-slate-400">
                Asset URL (upload fills this, or paste external URL)
                <input
                  className="mt-1 w-full bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm text-slate-100 font-mono"
                  value={form.assetUrl ?? ""}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, assetUrl: e.target.value }))
                  }
                />
              </label>
              <div className="flex gap-3">
                <label className="text-xs text-slate-400">
                  Width
                  <input
                    type="number"
                    className="mt-1 w-24 bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm text-slate-100"
                    value={form.width ?? 300}
                    onChange={(e) => {
                      const n = Number(e.target.value);
                      if (!Number.isFinite(n) || n < 0) return;
                      setForm((f) => ({ ...f, width: n }));
                    }}
                  />
                </label>
                <label className="text-xs text-slate-400">
                  Height
                  <input
                    type="number"
                    className="mt-1 w-24 bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm text-slate-100"
                    value={form.height ?? 250}
                    onChange={(e) => {
                      const n = Number(e.target.value);
                      if (!Number.isFinite(n) || n < 0) return;
                      setForm((f) => ({ ...f, height: n }));
                    }}
                  />
                </label>
              </div>
              {formPreviewSrc ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={formPreviewSrc}
                  alt="Creative preview"
                  referrerPolicy="no-referrer"
                  className="max-h-24 rounded border border-slate-600"
                />
              ) : null}
            </div>
          ) : null}

          {form.adType === "video" ? (
            <label className="block text-xs text-slate-400">
              Video source URL
              <input
                className="mt-1 w-full bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm text-slate-100 font-mono"
                value={form.sources?.[0]?.src || ""}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    sources: [{ src: e.target.value, type: "video/mp4" }],
                  }))
                }
                placeholder="https://.../video.mp4"
              />
            </label>
          ) : null}

          {form.adType === "dynamic" ? (
            <label className="block text-xs text-slate-400">
              Render endpoint
              <input
                className="mt-1 w-full bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm text-slate-100 font-mono"
                value={form.renderEndpoint ?? ""}
                onChange={(e) =>
                  setForm((f) => ({ ...f, renderEndpoint: e.target.value }))
                }
              />
            </label>
          ) : null}

          <button
            type="button"
            disabled={busyId === "create-cr" || !form.campaignId}
            onClick={() => void submit()}
            className="text-sm px-3 py-1.5 rounded bg-violet-600 text-white hover:bg-violet-500 disabled:opacity-50"
          >
            {busyId === "create-cr" ? "Creating..." : "Create creative"}
          </button>
        </section>
      ) : null}

      <div className="overflow-x-auto rounded border border-violet-400/25 bg-violet-950/20">
        <table className="min-w-full text-left text-sm text-slate-200">
          <caption className="sr-only">Registered ad creatives with type, campaign, and preview</caption>
          <thead className="border-b border-violet-400/20 text-slate-300 text-xs uppercase">
            <tr>
              <th scope="col" className="px-3 py-2">Creative</th>
              <th scope="col" className="px-3 py-2">Type</th>
              <th scope="col" className="px-3 py-2">Campaign</th>
              <th scope="col" className="px-3 py-2">Preview</th>
            </tr>
          </thead>
          <tbody>
            {creatives.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-3 py-4 text-center text-slate-400">
                  No creatives yet.
                </td>
              </tr>
            ) : (
              creatives.map((cr) => {
              const previewSrc =
                cr.adType === "static" && cr.assetUrl
                  ? resolvePreviewUrl(cr.assetUrl)
                  : "";
              return (
                <tr
                  key={cr.id}
                  className="border-b border-violet-400/10 align-top"
                >
                  <td className="px-3 py-2">
                    <div className="font-medium">{cr.title || cr.id}</div>
                    <div className="text-xs font-mono text-slate-400">
                      {cr.id}
                    </div>
                  </td>
                  <td className="px-3 py-2 text-xs font-mono">
                    {cr.adType || "static"}
                  </td>
                  <td className="px-3 py-2 text-xs font-mono text-slate-400">
                    {cr.campaignId || "—"}
                  </td>
                  <td className="px-3 py-2">
                    {previewSrc ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={previewSrc}
                        alt={cr.title || cr.id || "Ad creative preview"}
                        referrerPolicy="no-referrer"
                        className="max-h-12 rounded border border-slate-600"
                      />
                    ) : (
                      <span className="text-xs text-slate-400">—</span>
                    )}
                  </td>
                </tr>
              );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
