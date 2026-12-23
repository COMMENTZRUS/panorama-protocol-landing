"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSelector } from "react-redux";
import { StoreStateType } from "@/types/store";
import {
  createCreatorVideo,
  fetchCreatorVideoAnalytics,
  fetchCreatorVideos,
  fetchCreatives,
  fetchVideoAdSlots,
  patchCreatorVideo,
  setVideoAdSlots,
  uploadCreatorVideoFile,
  type CreateCreatorVideoInput,
  type CreativeRecord,
  type CreatorVideoAnalyticsPayload,
  type CreatorVideoRecord,
  type VideoAdSlotRecord,
} from "@/lib/marketAnalytics";
import {
  ALLOWED_CREATOR_VIDEO_MIMES,
  MAX_CREATOR_VIDEO_BYTES,
  sanitizeUrl,
  validateUploadFile,
} from "@/lib/security";
import { getStoredCreatorId } from "@/lib/session";

const SLOT_TYPES = ["preroll", "midroll", "postroll"] as const;
const DEMO_VIDEO_SRC = "https://storage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4";

const DEFAULT_FORM: CreateCreatorVideoInput = {
  id: "",
  creatorId: "pub_landing_ad_network",
  title: "",
  sources: [{ src: DEMO_VIDEO_SRC, type: "video/mp4" }],
  poster: "",
  status: "draft",
  placementId: "demo-video-preroll-streamy",
  adPolicy: { skipAfterSec: 5, maxAdDurationSec: 120, defaultMidrollAtPercent: 0.5 },
  allowlistedCampaignIds: ["cmp_panorama_display_network_seed"],
};

function storedCreatorId(): string {
  return getStoredCreatorId() || DEFAULT_FORM.creatorId;
}

export default function CreatorVideosContent() {
  const { isConnected, isAuth } = useSelector((s: StoreStateType) => s.auth);
  const [videos, setVideos] = useState<CreatorVideoRecord[]>([]);
  const [creatives, setCreatives] = useState<CreativeRecord[]>([]);
  const [analytics, setAnalytics] = useState<CreatorVideoAnalyticsPayload | null>(null);
  const [slotsByVideo, setSlotsByVideo] = useState<Record<string, VideoAdSlotRecord[]>>({});
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [editingSlotsVideoId, setEditingSlotsVideoId] = useState<string | null>(null);
  const [creatorId, setCreatorId] = useState(DEFAULT_FORM.creatorId);
  const [slotDraft, setSlotDraft] = useState({
    slotType: "preroll",
    creativeId: "",
    midrollAtPercent: 0.5,
  });
  const [form, setForm] = useState<CreateCreatorVideoInput>(DEFAULT_FORM);
  const [uploadBusy, setUploadBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadedOnce, setLoadedOnce] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const draftSeqRef = useRef(0);

  const videoCreatives = creatives.filter((c) => c.adType === "video");

  useEffect(() => {
    setCreatorId(storedCreatorId());
    setForm((f) => ({ ...f, creatorId: storedCreatorId() }));
  }, [isAuth]);

  const load = useCallback(async () => {
    if (!isConnected || !isAuth) return;
    setLoading(true);
    setError("");
    const cid = storedCreatorId();
    try {
      const [v, cr, an] = await Promise.all([
        fetchCreatorVideos(),
        fetchCreatives(),
        fetchCreatorVideoAnalytics(cid).catch(() => null),
      ]);
      setVideos(v);
      setCreatives(cr);
      setAnalytics(an);
      const slotResults = await Promise.allSettled(
        v.map(async (video) => {
          const slots = await fetchVideoAdSlots(video.id);
          return [video.id, slots] as const;
        })
      );
      const entries: Array<readonly [string, VideoAdSlotRecord[]]> = [];
      for (let i = 0; i < slotResults.length; i += 1) {
        const res = slotResults[i];
        if (res.status === "fulfilled") entries.push(res.value);
        else entries.push([v[i].id, []]);
      }
      setSlotsByVideo(Object.fromEntries(entries));
      setLoadedOnce(true);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, [isConnected, isAuth]);

  useEffect(() => {
    load();
  }, [load]);

  const submitCreate = async () => {
    setBusyId("create-cv");
    setError("");
    try {
      const validatedSources = (form.sources || [])
        .filter((s) => s.src.trim())
        .map((s) => {
          const safeSrc = sanitizeUrl(s.src.trim(), {
            allowRelative: true,
          });
          if (!safeSrc) {
            throw new Error(
              "Video source URL must be a valid https:// or relative URL."
            );
          }
          return { ...s, src: safeSrc };
        });

      if (validatedSources.length === 0) {
        throw new Error("At least one valid video source URL is required.");
      }

      const rawPoster = form.poster?.trim() || "";
      let safePoster: string | undefined;
      if (rawPoster) {
        const validatedPoster = sanitizeUrl(rawPoster, {
          allowRelative: true,
        });
        if (!validatedPoster) {
          throw new Error(
            "Poster URL must be a valid https:// or relative URL."
          );
        }
        safePoster = validatedPoster;
      }

      const created = await createCreatorVideo({
        ...form,
        creatorId: form.creatorId || creatorId,
        id: form.id?.trim() || undefined,
        title: form.title.trim(),
        sources: validatedSources,
        poster: safePoster,
      });
      setVideos((prev) => [...prev, created]);
      setSlotsByVideo((prev) => ({ ...prev, [created.id]: [] }));
      setShowCreate(false);
      setForm({ ...DEFAULT_FORM, creatorId });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusyId(null);
    }
  };

  const handleVideoUpload = async (file: File) => {
    setUploadBusy(true);
    setError("");
    try {
      validateUploadFile(file, {
        maxBytes: MAX_CREATOR_VIDEO_BYTES,
        allowedMimeTypes: ALLOWED_CREATOR_VIDEO_MIMES,
        label: "Creator video",
      });
      const uploaded = await uploadCreatorVideoFile(file);
      setForm((f) => ({
        ...f,
        sources: [uploaded.source],
      }));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setUploadBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const publishVideo = async (video: CreatorVideoRecord) => {
    setBusyId(video.id);
    setError("");
    try {
      const updated = await patchCreatorVideo(video.id, { status: "published" });
      setVideos((prev) => prev.map((v) => (v.id === video.id ? updated : v)));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusyId(null);
    }
  };

  const saveSlots = async (videoId: string, slots: VideoAdSlotRecord[]) => {
    setBusyId(`slots-${videoId}`);
    setError("");
    try {
      const saved = await setVideoAdSlots(
        videoId,
        slots.map(({ slotType, creativeId, campaignId, lineItemId, sortOrder, id, midrollAtPercent }) => ({
          id,
          slotType,
          creativeId,
          campaignId,
          lineItemId,
          sortOrder,
          ...(slotType === "midroll" ? { midrollAtPercent } : {}),
        }))
      );
      setSlotsByVideo((prev) => ({ ...prev, [videoId]: saved }));
      setEditingSlotsVideoId(null);
      await load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusyId(null);
    }
  };

  const addSlotToDraft = (videoId: string) => {
    if (!slotDraft.creativeId) {
      setError("Pick a video creative for the ad slot");
      return;
    }
    const existing = slotsByVideo[videoId] || [];
    const creative = videoCreatives.find((c) => c.id === slotDraft.creativeId);
    const draftId =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? `vas_draft_${crypto.randomUUID()}`
        : `vas_draft_${++draftSeqRef.current}`;
    const next: VideoAdSlotRecord[] = [
      ...existing,
      {
        id: draftId,
        videoId,
        slotType: slotDraft.slotType as VideoAdSlotRecord["slotType"],
        creativeId: slotDraft.creativeId,
        campaignId: creative?.campaignId,
        sortOrder: existing.length,
        ...(slotDraft.slotType === "midroll" ? { midrollAtPercent: slotDraft.midrollAtPercent } : {}),
      },
    ];
    setSlotsByVideo((prev) => ({ ...prev, [videoId]: next }));
  };

  if (!isConnected || !isAuth) {
    return (
      <div className="max-w-2xl mx-auto rounded border border-amber-500/40 bg-amber-950/30 p-6 text-center text-slate-200">
        Connect wallet and sign in to manage creator videos and ad pairings.
        <p className="mt-2 text-xs text-slate-400">
          Creators: sign in with <code className="text-violet-300">requested_role: creator</code> and your publisher id.
        </p>
        <div className="mt-4">
          <Link href="/marketplace" className="text-sky-400 hover:underline">
            Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <header>
        <h1 className="text-2xl font-semibold text-slate-100">Creator videos</h1>
        <p className="mt-2 text-sm text-slate-400 max-w-2xl">
          Host video content and choose which Panorama video creatives play as preroll, midroll, or
          postroll — creator-controlled pairing, not auction-only delivery.
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Publisher scope: <code className="text-violet-300">{creatorId}</code>
        </p>
      </header>

      {error && (
        <div className="rounded border border-red-500/40 bg-red-950/30 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}

      {analytics && (
        <section className="rounded border border-slate-700 bg-slate-900/40 p-4">
          <h2 className="text-lg font-medium text-slate-200 mb-3">Video analytics</h2>
          <div className="flex flex-wrap gap-6 text-sm text-slate-300 mb-4">
            <span>{analytics.totals.videos} videos</span>
            <span>{analytics.totals.impressions} ad impressions</span>
            <span>{analytics.totals.clicks} clicks</span>
          </div>
          <div className="space-y-2">
            {analytics.videos.map((v) => (
              <div key={v.videoId} className="text-xs text-slate-400 border-t border-slate-800 pt-2">
                <strong className="text-slate-200">{v.title}</strong> — {v.impressions} imps
                {v.slots.map((s) => (
                  <span key={s.slotId} className="ml-2 text-amber-300/80">
                    {s.slotType}: {s.impressions}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </section>
      )}

      <section>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <h2 className="text-lg font-medium text-slate-200">Your videos</h2>
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="text-sm px-3 py-1.5 rounded bg-slate-700 text-white hover:bg-slate-600"
          >
            {showCreate ? "Cancel" : "New video"}
          </button>
        </div>

        {showCreate && (
          <div className="mb-6 rounded border border-slate-600 bg-slate-900/50 p-4 space-y-3">
            <input
              className="w-full rounded bg-slate-800 px-3 py-2 text-sm"
              placeholder="Title"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            />
            <input
              className="w-full rounded bg-slate-800 px-3 py-2 text-sm"
              placeholder="Creator / publisher id"
              value={form.creatorId}
              onChange={(e) => setForm((f) => ({ ...f, creatorId: e.target.value }))}
            />
            <input
              className="w-full rounded bg-slate-800 px-3 py-2 text-sm"
              placeholder="Content MP4 URL"
              value={form.sources[0]?.src || ""}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  sources: [{ src: e.target.value, type: "video/mp4" }],
                }))
              }
            />
            <label className="block text-xs text-slate-400">
              Or upload MP4 / WebM (max 3MB)
              <input
                ref={fileInputRef}
                type="file"
                accept="video/mp4,video/webm,video/quicktime"
                disabled={uploadBusy}
                className="block mt-1 w-full text-sm text-slate-300"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleVideoUpload(file);
                }}
              />
              {uploadBusy && <span className="text-amber-300">Uploading…</span>}
            </label>
            <input
              className="w-full rounded bg-slate-800 px-3 py-2 text-sm"
              placeholder="Streamy video id (externalIds.streamy)"
              value={form.externalIds?.streamy || ""}
              onChange={(e) => {
                const streamy = e.target.value.trim();
                setForm((f) => {
                  const nextExternalIds: Record<string, string> = {
                    ...(f.externalIds ?? {}),
                  };
                  if (streamy) {
                    nextExternalIds.streamy = streamy;
                  } else {
                    delete nextExternalIds.streamy;
                  }
                  return {
                    ...f,
                    externalIds:
                      Object.keys(nextExternalIds).length > 0
                        ? nextExternalIds
                        : undefined,
                  };
                });
              }}
            />
            <input
              className="w-full rounded bg-slate-800 px-3 py-2 text-sm"
              placeholder="Placement id (optional fallback)"
              value={form.placementId || ""}
              onChange={(e) => setForm((f) => ({ ...f, placementId: e.target.value }))}
            />
            <div className="grid gap-2 sm:grid-cols-3">
              <label className="text-xs text-slate-400">
                Skip after (sec)
                <input
                  type="number"
                  min={0}
                  className="block mt-1 w-full rounded bg-slate-800 px-2 py-1 text-sm"
                  value={form.adPolicy?.skipAfterSec ?? 5}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    if (!Number.isFinite(n) || n < 0) return;
                    setForm((f) => ({
                      ...f,
                      adPolicy: { ...f.adPolicy!, skipAfterSec: n },
                    }));
                  }}
                />
              </label>
              <label className="text-xs text-slate-400">
                Max ad duration (sec)
                <input
                  type="number"
                  min={0}
                  className="block mt-1 w-full rounded bg-slate-800 px-2 py-1 text-sm"
                  value={form.adPolicy?.maxAdDurationSec ?? 120}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    if (!Number.isFinite(n) || n < 0) return;
                    setForm((f) => ({
                      ...f,
                      adPolicy: { ...f.adPolicy!, maxAdDurationSec: n },
                    }));
                  }}
                />
              </label>
              <label className="text-xs text-slate-400">
                Default midroll %
                <input
                  type="number"
                  min={0}
                  max={100}
                  className="block mt-1 w-full rounded bg-slate-800 px-2 py-1 text-sm"
                  value={Math.round((form.adPolicy?.defaultMidrollAtPercent ?? 0.5) * 100)}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    if (!Number.isFinite(n) || n < 0 || n > 100) return;
                    setForm((f) => ({
                      ...f,
                      adPolicy: {
                        ...f.adPolicy!,
                        defaultMidrollAtPercent: n / 100,
                      },
                    }));
                  }}
                />
              </label>
            </div>
            <button
              type="button"
              disabled={busyId === "create-cv"}
              onClick={() => void submitCreate()}
              className="text-sm px-4 py-2 rounded bg-sky-600 text-white hover:bg-sky-500 disabled:opacity-50"
            >
              {busyId === "create-cv" ? "Creating…" : "Create video"}
            </button>
          </div>
        )}

        <div className="space-y-4">
          {loading && !loadedOnce ? (
            <div className="rounded border border-slate-700 bg-slate-900/40 p-6 text-center text-sm text-slate-400">
              Loading videos…
            </div>
          ) : videos.length === 0 ? (
            <div className="rounded border border-slate-700 bg-slate-900/40 p-6 text-center text-sm text-slate-500">
              No creator videos yet. Click &ldquo;New video&rdquo; to register your first video.
            </div>
          ) : null}
          {videos.map((video) => {
            const slots = slotsByVideo[video.id] || [];
            const isEditing = editingSlotsVideoId === video.id;
            return (
              <article
                key={video.id}
                className="rounded border border-slate-700 bg-slate-900/40 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-medium text-slate-100">{video.title}</h3>
                    <p className="text-xs text-slate-500 font-mono">{video.id}</p>
                    <p className="text-xs text-slate-400 mt-1">
                      Status: <span className="text-sky-300">{video.status}</span> · creator{" "}
                      {video.creatorId}
                    </p>
                    {video.adPolicy && (
                      <p className="text-xs text-slate-500 mt-1">
                        Policy: skip {video.adPolicy.skipAfterSec}s · max ad{" "}
                        {video.adPolicy.maxAdDurationSec}s · midroll @{" "}
                        {Math.round(video.adPolicy.defaultMidrollAtPercent * 100)}%
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {video.status !== "published" && (
                      <button
                        type="button"
                        disabled={busyId === video.id}
                        onClick={() => void publishVideo(video)}
                        className="text-xs px-2 py-1 rounded bg-emerald-700 hover:bg-emerald-600"
                      >
                        Publish
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (isEditing) {
                          setSlotsByVideo((prev) => ({
                            ...prev,
                            [video.id]: (prev[video.id] || []).filter(
                              (s) => !s.id.startsWith("vas_draft_")
                            ),
                          }));
                          setEditingSlotsVideoId(null);
                        } else {
                          setEditingSlotsVideoId(video.id);
                        }
                      }}
                      className="text-xs px-2 py-1 rounded bg-violet-700 hover:bg-violet-600"
                    >
                      {isEditing ? "Close slots" : "Edit ad slots"}
                    </button>
                  </div>
                </div>

                <ul className="text-sm text-slate-300 space-y-1">
                  {slots.length === 0 && <li className="text-slate-500">No ad slots configured</li>}
                  {slots.map((slot) => {
                    const cr = videoCreatives.find((c) => c.id === slot.creativeId);
                    return (
                      <li key={slot.id} className="flex flex-wrap gap-2 items-center">
                        <span className="uppercase text-[10px] tracking-wide text-amber-300">
                          {slot.slotType}
                          {slot.slotType === "midroll" && slot.midrollAtPercent != null
                            ? ` @ ${Math.round(slot.midrollAtPercent * 100)}%`
                            : ""}
                        </span>
                        <span>{cr?.title || slot.creativeId}</span>
                        {isEditing && (
                          <button
                            type="button"
                            className="text-xs text-red-400"
                            onClick={() =>
                              setSlotsByVideo((prev) => ({
                                ...prev,
                                [video.id]: slots.filter((s) => s.id !== slot.id),
                              }))
                            }
                          >
                            Remove
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>

                {isEditing && (
                  <div className="flex flex-wrap items-end gap-2 pt-2 border-t border-slate-700">
                    <label className="text-xs text-slate-400">
                      Slot type
                      <select
                        className="block mt-1 rounded bg-slate-800 px-2 py-1 text-sm"
                        value={slotDraft.slotType}
                        onChange={(e) => setSlotDraft((d) => ({ ...d, slotType: e.target.value }))}
                      >
                        {SLOT_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </label>
                    {slotDraft.slotType === "midroll" && (
                      <label className="text-xs text-slate-400">
                        At % of content
                        <input
                          type="number"
                          min={1}
                          max={99}
                          className="block mt-1 w-20 rounded bg-slate-800 px-2 py-1 text-sm"
                          value={Math.round(slotDraft.midrollAtPercent * 100)}
                          onChange={(e) => {
                            const n = Number(e.target.value);
                            if (!Number.isFinite(n) || n < 0 || n > 100) return;
                            setSlotDraft((d) => ({
                              ...d,
                              midrollAtPercent: n / 100,
                            }));
                          }}
                        />
                      </label>
                    )}
                    <label className="text-xs text-slate-400 flex-1 min-w-[200px]">
                      Video creative
                      <select
                        className="block mt-1 w-full rounded bg-slate-800 px-2 py-1 text-sm"
                        value={slotDraft.creativeId}
                        onChange={(e) => setSlotDraft((d) => ({ ...d, creativeId: e.target.value }))}
                      >
                        <option value="">Select creative…</option>
                        {videoCreatives.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.title || c.id}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button
                      type="button"
                      onClick={() => addSlotToDraft(video.id)}
                      className="text-xs px-3 py-1.5 rounded bg-slate-700 hover:bg-slate-600"
                    >
                      Add slot
                    </button>
                    <button
                      type="button"
                      disabled={busyId === `slots-${video.id}`}
                      onClick={() => void saveSlots(video.id, slots)}
                      className="text-xs px-3 py-1.5 rounded bg-sky-600 hover:bg-sky-500 disabled:opacity-50"
                    >
                      Save slots
                    </button>
                  </div>
                )}

                {video.status === "published" && (
                  <p className="text-xs text-slate-500">
                    Playback:{" "}
                    <code className="text-violet-300">
                      GET /v1/creator-videos/{video.id}/playback
                    </code>
                  </p>
                )}
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
