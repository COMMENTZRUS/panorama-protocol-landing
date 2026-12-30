"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Bookmark,
  CheckCircle2,
  Clock,
  Globe,
  Mail,
  Send,
  Trash2,
  X,
} from "lucide-react";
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
import { getErrorMessage, saasFetchJson } from "@/lib/saasApi";
import { sanitizeExternalUrl, sanitizeMediaUrl } from "@/lib/security";

const DRAWER_WEEKDAYS = [
  { d: 0, label: "Sun" },
  { d: 1, label: "Mon" },
  { d: 2, label: "Tue" },
  { d: 3, label: "Wed" },
  { d: 4, label: "Thu" },
  { d: 5, label: "Fri" },
  { d: 6, label: "Sat" },
];

function toDateTimeLocalValue(raw: unknown): string {
  if (!raw || typeof raw !== "string") return "";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function resolveScheduleIso(localValue: string, originalIso: string | null): string | null {
  const trimmed = localValue.trim();
  if (!trimmed) return null;
  if (originalIso && trimmed === toDateTimeLocalValue(originalIso)) {
    return originalIso;
  }
  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? originalIso : parsed.toISOString();
}

export interface EditTarget {
  type: "campaign" | "adset" | "ad";
  id: string;
  name: string;
  initial: Record<string, unknown>;
}

export interface StagedDraft {
  id: string;
  entityType: "campaign" | "adset" | "ad";
  entityId: string;
  entityName: string;
  patch: Record<string, unknown>;
  updatedAt: string;
}

export interface SavedReportView {
  id: string;
  name: string;
  days: number;
  breakdown: string;
  preset: string;
  tier: "campaign" | "adset" | "ad";
  statusFilter: "all" | "active" | "paused";
  accountId?: string;
}

interface ReportSchedule {
  id: string;
  name: string;
  cadence: "weekly" | "monthly";
  dayOfWeek: number;
  deliveryChannel: "email" | "slack" | "webhook";
  destination: string;
  format: "csv" | "json";
  sentCount: number;
  lastSentAt?: string | null;
}

const COUNTRY_PRESETS = ["US", "CA", "GB", "DE", "FR", "AU", "SG", "JP", "BR", "IN"];
const LANG_PRESETS = [
  { code: "en", label: "English" },
  { code: "es", label: "Spanish" },
  { code: "fr", label: "French" },
  { code: "de", label: "German" },
  { code: "ja", label: "Japanese" },
  { code: "pt", label: "Portuguese" },
];
const DEVICE_OPTIONS = ["mobile", "desktop", "tablet"] as const;

export function AdsManagerInlineEditDrawer({
  target,
  audiences,
  apiUrl,
  ownerHeaders,
  onClose,
  onSaved,
}: {
  target: EditTarget | null;
  audiences: Array<{ id: string; name: string }>;
  apiUrl: string;
  ownerHeaders?: Record<string, string>;
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // Campaign fields
  const [name, setName] = useState("");
  const [status, setStatus] = useState("active");
  const [objective, setObjective] = useState("awareness");
  const [budgetUsdc, setBudgetUsdc] = useState("250");
  const [cboEnabled, setCboEnabled] = useState(true);
  const [humanOnly, setHumanOnly] = useState(true);

  // Ad Set fields
  const [audienceId, setAudienceId] = useState("");
  const [bidStrategy, setBidStrategy] = useState("cpm_cap");
  const [bidAmountUsdc, setBidAmountUsdc] = useState("4.50");
  const [dailyBudgetUsdc, setDailyBudgetUsdc] = useState("0");
  const [pacing, setPacing] = useState("even");
  const [minAttentionTier, setMinAttentionTier] = useState("any");
  const [freqCap, setFreqCap] = useState("3");
  const [startAt, setStartAt] = useState("");
  const [endAt, setEndAt] = useState("");
  const [originalStartAtIso, setOriginalStartAtIso] = useState<string | null>(null);
  const [originalEndAtIso, setOriginalEndAtIso] = useState<string | null>(null);
  const [daypartEnabled, setDaypartEnabled] = useState(false);
  const [daypartDays, setDaypartDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [startHourUtc, setStartHourUtc] = useState("9");
  const [endHourUtc, setEndHourUtc] = useState("18");
  const [countries, setCountries] = useState<string[]>([]);
  const [languages, setLanguages] = useState<string[]>([]);
  const [devices, setDevices] = useState<string[]>([]);

  // Ad fields
  const [headline, setHeadline] = useState("");
  const [description, setDescription] = useState("");
  const [ctaLabel, setCtaLabel] = useState("Learn More");
  const [assetUrl, setAssetUrl] = useState("");
  const [clickUrl, setClickUrl] = useState("");
  const [utmSource, setUtmSource] = useState("panorama");
  const [utmCampaign, setUtmCampaign] = useState("");

  useEffect(() => {
    if (!target) return;
    setErr(null);
    const init = target.initial || {};
    setName(String(init.name || target.name || ""));
    setStatus(String(init.status || "active"));
    setObjective(String(init.objective || "awareness"));
    setBudgetUsdc(String(init.budgetUsdc ?? 250));
    setCboEnabled(Boolean(init.cboEnabled));
    setHumanOnly(init.humanTrafficRequired !== false);

    setAudienceId(String(init.audienceId || ""));
    setBidStrategy(String(init.bidStrategy || "cpm_cap"));
    setBidAmountUsdc(String(init.bidAmountUsdc ?? init.bidUsdc ?? 4.5));
    setDailyBudgetUsdc(String(init.dailyBudgetUsdc ?? 0));
    setPacing(String(init.pacing || "even"));
    setMinAttentionTier(String(init.minAttentionTier || "any"));
    setFreqCap(String(init.frequencyCapPerWeek ?? 3));
    const rawStart = typeof init.startAt === "string" && init.startAt.trim() ? init.startAt.trim() : null;
    const rawEnd = typeof init.endAt === "string" && init.endAt.trim() ? init.endAt.trim() : null;
    setOriginalStartAtIso(rawStart);
    setOriginalEndAtIso(rawEnd);
    setStartAt(toDateTimeLocalValue(rawStart));
    setEndAt(toDateTimeLocalValue(rawEnd));
    const dp = init.dayparting as {
      enabled?: boolean;
      days?: number[];
      startHourUtc?: number;
      endHourUtc?: number;
    } | null;
    setDaypartEnabled(Boolean(dp?.enabled));
    setDaypartDays(
      Array.isArray(dp?.days) && dp.days.length > 0
        ? dp.days.filter((d): d is number => typeof d === "number" && Number.isInteger(d) && d >= 0 && d <= 6)
        : [1, 2, 3, 4, 5]
    );
    setStartHourUtc(String(dp?.startHourUtc ?? 9));
    setEndHourUtc(String(dp?.endHourUtc ?? 18));
    const tg = init.targeting as { countries?: string[]; languages?: string[]; devices?: string[] } | null;
    setCountries(Array.isArray(tg?.countries) ? tg.countries : []);
    setLanguages(Array.isArray(tg?.languages) ? tg.languages : []);
    setDevices(Array.isArray(tg?.devices) ? tg.devices : []);

    setHeadline(String(init.title || target.name || ""));
    setDescription(String(init.description || ""));
    setCtaLabel(String(init.ctaLabel || "Learn More"));
    setAssetUrl(String(init.assetUrl || ""));
    setClickUrl(String(init.clickUrl || ""));
    const utm = init.utm as { utm_source?: string; utm_campaign?: string } | null;
    setUtmSource(String(utm?.utm_source || "panorama"));
    setUtmCampaign(String(utm?.utm_campaign || ""));
  }, [target]);

  if (!target) return null;

  const toggleItem = (list: string[], setter: React.Dispatch<React.SetStateAction<string[]>>, val: string) => {
    setter(list.includes(val) ? list.filter((x) => x !== val) : [...list, val]);
  };

  const handleSubmit = async (publishImmediately: boolean) => {
    setBusy(true);
    setErr(null);
    const endpoint =
      target.type === "campaign"
        ? `${apiUrl}/v1/advertiser/manager/campaigns/${encodeURIComponent(target.id)}`
        : target.type === "adset"
          ? `${apiUrl}/v1/advertiser/manager/adsets/${encodeURIComponent(target.id)}`
          : `${apiUrl}/v1/advertiser/manager/ads/${encodeURIComponent(target.id)}`;

    let sanitizedAssetUrl: string | undefined;
    let sanitizedClickUrl: string | undefined;
    if (target.type === "ad") {
      if (assetUrl.trim()) {
        const safeAsset = sanitizeMediaUrl(assetUrl.trim());
        if (!safeAsset) {
          setErr("Creative Media URL must be a valid relative path or public HTTPS URL.");
          setBusy(false);
          return;
        }
        sanitizedAssetUrl = safeAsset;
      }
      if (clickUrl.trim()) {
        const safeClick = sanitizeExternalUrl(clickUrl.trim());
        if (!safeClick) {
          setErr("Destination URL must be a valid public HTTPS URL.");
          setBusy(false);
          return;
        }
        sanitizedClickUrl = safeClick;
      }
    }

    const payload =
      target.type === "campaign"
        ? {
            publishImmediately,
            name: name.trim(),
            status,
            objective,
            budgetUsdc: Number(budgetUsdc),
            cboEnabled,
            humanTrafficRequired: humanOnly,
          }
        : target.type === "adset"
          ? {
              publishImmediately,
              name: name.trim(),
              status,
              audienceId: audienceId || null,
              bidStrategy,
              bidAmountUsdc: Number(bidAmountUsdc),
              dailyBudgetUsdc: Number(dailyBudgetUsdc),
              pacing,
              minAttentionTier,
              frequencyCapPerWeek: Number(freqCap),
              startAt: resolveScheduleIso(startAt, originalStartAtIso),
              endAt: resolveScheduleIso(endAt, originalEndAtIso),
              dayparting: {
                enabled: daypartEnabled,
                days: daypartDays.length > 0 ? daypartDays : [1, 2, 3, 4, 5],
                startHourUtc: Number(startHourUtc),
                endHourUtc: Number(endHourUtc),
              },
              targeting: { countries, languages, devices },
            }
          : {
              publishImmediately,
              headline: headline.trim(),
              description: description.trim(),
              ctaLabel: ctaLabel.trim(),
              assetUrl: sanitizedAssetUrl,
              clickUrl: sanitizedClickUrl,
              bidUsdc: Number(bidAmountUsdc),
              status,
              utm: { utm_source: utmSource.trim() || "panorama", utm_campaign: utmCampaign.trim() || undefined },
            };

    try {
      await saasFetchJson(endpoint, {
        method: "PATCH",
        headers: ownerHeaders,
        body: payload,
        fallbackError: "Could not save edits",
      });
      onSaved(
        publishImmediately
          ? `Published changes to ${target.type} "${target.name}".`
          : `Saved edits to "${target.name}" in Draft Queue — click Review & Publish when ready.`
      );
      onClose();
    } catch (e) {
      setErr(getErrorMessage(e, "Could not save edits"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-label={`Edit ${target.type}`}
      className="ads-drawer-backdrop"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 60,
        background: "rgba(4, 2, 16, 0.72)",
        backdropFilter: "blur(8px)",
        display: "flex",
        justifyContent: "flex-end",
      }}
    >
      <div
        className="ads-drawer-panel"
        style={{
          width: "min(520px, 100vw)",
          height: "100%",
          overflowY: "auto",
          background: "linear-gradient(180deg, rgba(28, 13, 72, 0.98) 0%, rgba(11, 5, 32, 0.99) 100%)",
          borderLeft: "1px solid rgba(96, 165, 250, 0.5)",
          padding: 22,
          display: "grid",
          gap: 14,
          alignContent: "start",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
          <div>
            <SaasStatusBadge tone="info">Edit {target.type.toUpperCase()}</SaasStatusBadge>
            <h3 style={{ margin: "4px 0 0", fontSize: 17, color: "#ffffff" }}>{target.name}</h3>
          </div>
          <SaasButton variant="ghost" size="sm" onClick={onClose}>
            <X className="w-4 h-4" /> Close
          </SaasButton>
        </div>

        <SaasBanner variant="error" message={err} />

        {target.type === "campaign" ? (
          <div style={{ display: "grid", gap: 11 }}>
            <label style={SAAS_LABEL_STYLE}>
              Campaign Name
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} style={SAAS_INPUT_STYLE} />
            </label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <label style={SAAS_LABEL_STYLE}>
                Objective
                <select value={objective} onChange={(e) => setObjective(e.target.value)} style={SAAS_INPUT_STYLE}>
                  <option value="awareness">Awareness / Verified Views</option>
                  <option value="traffic">Traffic / Clicks</option>
                  <option value="conversions">Conversions (CPA)</option>
                  <option value="retargeting">Zero-Cookie Retargeting</option>
                  <option value="ugc_video">UGC Video</option>
                  <option value="ai_sponsor">AI Chat Sponsor</option>
                </select>
              </label>
              <label style={SAAS_LABEL_STYLE}>
                Status
                <select value={status} onChange={(e) => setStatus(e.target.value)} style={SAAS_INPUT_STYLE}>
                  <option value="active">Active</option>
                  <option value="paused">Paused</option>
                </select>
              </label>
            </div>
            <label style={SAAS_LABEL_STYLE}>
              Lifetime Budget ($ USDC)
              <input type="number" min="1" value={budgetUsdc} onChange={(e) => setBudgetUsdc(e.target.value)} style={SAAS_INPUT_STYLE} />
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, color: "#e8dff7" }}>
              <input type="checkbox" checked={cboEnabled} onChange={(e) => setCboEnabled(e.target.checked)} />
              Campaign Budget Optimization (CBO)
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, color: "#6ee7b7" }}>
              <input type="checkbox" checked={humanOnly} onChange={(e) => setHumanOnly(e.target.checked)} />
              Verified Real Human Traffic Only (RISC Zero)
            </label>
          </div>
        ) : target.type === "adset" ? (
          <div style={{ display: "grid", gap: 11 }}>
            <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 8 }}>
              <label style={SAAS_LABEL_STYLE}>
                Ad Set Name
                <input type="text" value={name} onChange={(e) => setName(e.target.value)} style={SAAS_INPUT_STYLE} />
              </label>
              <label style={SAAS_LABEL_STYLE}>
                Status
                <select value={status} onChange={(e) => setStatus(e.target.value)} style={SAAS_INPUT_STYLE}>
                  <option value="active">Active</option>
                  <option value="paused">Paused</option>
                </select>
              </label>
            </div>
            <label style={SAAS_LABEL_STYLE}>
              Saved Zero-PII Audience
              <select value={audienceId} onChange={(e) => setAudienceId(e.target.value)} style={SAAS_INPUT_STYLE}>
                <option value="">Broad Zero-PII Network</option>
                {audiences.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
            </label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <label style={SAAS_LABEL_STYLE}>
                Bid Strategy
                <select value={bidStrategy} onChange={(e) => setBidStrategy(e.target.value)} style={SAAS_INPUT_STYLE}>
                  <option value="lowest_cost">Lowest Cost</option>
                  <option value="cpm_cap">CPM Cap</option>
                  <option value="cpc_target">CPC Target</option>
                  <option value="target_cpa">Target CPA</option>
                  <option value="target_roas">Target ROAS</option>
                </select>
              </label>
              <label style={SAAS_LABEL_STYLE}>
                Bid ($ USDC)
                <input type="number" step="0.1" min="0.1" value={bidAmountUsdc} onChange={(e) => setBidAmountUsdc(e.target.value)} style={SAAS_INPUT_STYLE} />
              </label>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 150px), 1fr))", gap: 8 }}>
              <label style={SAAS_LABEL_STYLE}>
                Daily Cap ($)
                <input type="number" min="0" value={dailyBudgetUsdc} onChange={(e) => setDailyBudgetUsdc(e.target.value)} style={SAAS_INPUT_STYLE} />
              </label>
              <label style={SAAS_LABEL_STYLE}>
                Min Attention
                <select value={minAttentionTier} onChange={(e) => setMinAttentionTier(e.target.value)} style={SAAS_INPUT_STYLE}>
                  <option value="any">Any</option>
                  <option value="casual">Casual 1.0×</option>
                  <option value="engaged">Engaged 1.35×</option>
                  <option value="deep">Deep 1.85×</option>
                </select>
              </label>
              <label style={SAAS_LABEL_STYLE}>
                Freq Cap /wk
                <input type="number" min="1" max="50" value={freqCap} onChange={(e) => setFreqCap(e.target.value)} style={SAAS_INPUT_STYLE} />
              </label>
            </div>

            {/* Zero-PII Geo, Language & Device Targeting */}
            <div style={{ padding: 12, borderRadius: 10, background: "rgba(10,5,30,0.7)", border: "1px solid rgba(52,211,153,0.35)", display: "grid", gap: 8 }}>
              <strong style={{ fontSize: 12, color: "#6ee7b7", display: "flex", alignItems: "center", gap: 5 }}>
                <Globe className="w-3.5 h-3.5" /> Zero-PII Geo, Language &amp; Device Targeting (Edge Headers · 0 Cookies)
              </strong>
              <div>
                <div style={{ fontSize: 11, color: "#b8a8e8", marginBottom: 4 }}>Countries (leave empty for Global):</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                  {COUNTRY_PRESETS.map((c) => {
                    const on = countries.includes(c);
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() => toggleItem(countries, setCountries, c)}
                        style={{
                          padding: "3px 8px",
                          borderRadius: 999,
                          fontSize: 11,
                          fontWeight: 700,
                          cursor: "pointer",
                          border: on ? "1px solid #34d399" : "1px solid #4f3b84",
                          background: on ? "rgba(52,211,153,0.22)" : "transparent",
                          color: on ? "#a7f3d0" : "#c9bce9",
                        }}
                      >
                        {c}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <div style={{ fontSize: 11, color: "#b8a8e8", marginBottom: 4 }}>Languages (empty = All):</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                  {LANG_PRESETS.map((l) => {
                    const on = languages.includes(l.code);
                    return (
                      <button
                        key={l.code}
                        type="button"
                        onClick={() => toggleItem(languages, setLanguages, l.code)}
                        style={{
                          padding: "3px 8px",
                          borderRadius: 999,
                          fontSize: 11,
                          fontWeight: 700,
                          cursor: "pointer",
                          border: on ? "1px solid #60a5fa" : "1px solid #4f3b84",
                          background: on ? "rgba(96,165,250,0.22)" : "transparent",
                          color: on ? "#bfdbfe" : "#c9bce9",
                        }}
                      >
                        {l.label}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <div style={{ fontSize: 11, color: "#b8a8e8", marginBottom: 4 }}>Devices (empty = All):</div>
                <div style={{ display: "flex", gap: 6 }}>
                  {DEVICE_OPTIONS.map((dev) => {
                    const on = devices.includes(dev);
                    return (
                      <button
                        key={dev}
                        type="button"
                        onClick={() => toggleItem(devices, setDevices, dev)}
                        style={{
                          padding: "4px 10px",
                          borderRadius: 999,
                          fontSize: 11.5,
                          fontWeight: 700,
                          cursor: "pointer",
                          border: on ? "1px solid #a78bfa" : "1px solid #4f3b84",
                          background: on ? "rgba(167,139,250,0.24)" : "transparent",
                          color: on ? "#ffffff" : "#c9bce9",
                        }}
                      >
                        {dev.charAt(0).toUpperCase() + dev.slice(1)}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <label style={SAAS_LABEL_STYLE}>
                Start Date &amp; Time
                <input type="datetime-local" value={startAt} onChange={(e) => setStartAt(e.target.value)} style={SAAS_INPUT_STYLE} />
              </label>
              <label style={SAAS_LABEL_STYLE}>
                End Date &amp; Time
                <input type="datetime-local" value={endAt} onChange={(e) => setEndAt(e.target.value)} style={SAAS_INPUT_STYLE} />
              </label>
            </div>
            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: "#e8dff7" }}>
              <input type="checkbox" checked={daypartEnabled} onChange={(e) => setDaypartEnabled(e.target.checked)} />
              Enable UTC Dayparting ({daypartDays.length}d/wk · {startHourUtc}:00–{endHourUtc}:00 UTC)
            </label>
            {daypartEnabled ? (
              <div style={{ display: "grid", gap: 8 }}>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                  {DRAWER_WEEKDAYS.map((wd) => {
                    const on = daypartDays.includes(wd.d);
                    return (
                      <button
                        key={wd.d}
                        type="button"
                        onClick={() =>
                          setDaypartDays((prev) =>
                            on ? prev.filter((x) => x !== wd.d) : [...prev, wd.d].sort()
                          )
                        }
                        style={{
                          padding: "3px 8px",
                          borderRadius: 7,
                          fontSize: 11,
                          fontWeight: 700,
                          cursor: "pointer",
                          border: on ? "1px solid #34d399" : "1px solid #4f3b84",
                          background: on ? "rgba(52,211,153,0.22)" : "transparent",
                          color: on ? "#a7f3d0" : "#c9bce9",
                        }}
                      >
                        {wd.label}
                      </button>
                    );
                  })}
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  <label style={SAAS_LABEL_STYLE}>Start Hour (UTC) <input type="number" min="0" max="23" value={startHourUtc} onChange={(e) => setStartHourUtc(e.target.value)} style={SAAS_INPUT_STYLE} /></label>
                  <label style={SAAS_LABEL_STYLE}>End Hour (UTC) <input type="number" min="0" max="23" value={endHourUtc} onChange={(e) => setEndHourUtc(e.target.value)} style={SAAS_INPUT_STYLE} /></label>
                </div>
              </div>
            ) : null}
          </div>
        ) : (
          <div style={{ display: "grid", gap: 11 }}>
            <label style={SAAS_LABEL_STYLE}>
              Headline / Ad Title
              <input type="text" value={headline} onChange={(e) => setHeadline(e.target.value)} style={SAAS_INPUT_STYLE} />
            </label>
            <label style={SAAS_LABEL_STYLE}>
              Description
              <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} style={SAAS_INPUT_STYLE} />
            </label>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 150px), 1fr))", gap: 8 }}>
              <label style={SAAS_LABEL_STYLE}>CTA <input type="text" value={ctaLabel} onChange={(e) => setCtaLabel(e.target.value)} style={SAAS_INPUT_STYLE} /></label>
              <label style={SAAS_LABEL_STYLE}>Bid ($) <input type="number" step="0.1" min="0.1" value={bidAmountUsdc} onChange={(e) => setBidAmountUsdc(e.target.value)} style={SAAS_INPUT_STYLE} /></label>
              <label style={SAAS_LABEL_STYLE}>
                Status
                <select value={status} onChange={(e) => setStatus(e.target.value)} style={SAAS_INPUT_STYLE}>
                  <option value="active">Active</option>
                  <option value="paused">Paused</option>
                </select>
              </label>
            </div>
            <label style={SAAS_LABEL_STYLE}>
              Creative Media URL
              <input type="text" value={assetUrl} onChange={(e) => setAssetUrl(e.target.value)} style={SAAS_INPUT_STYLE} />
            </label>
            <label style={SAAS_LABEL_STYLE}>
              Destination URL (https://)
              <input type="url" value={clickUrl} onChange={(e) => setClickUrl(e.target.value)} style={SAAS_INPUT_STYLE} />
            </label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <label style={SAAS_LABEL_STYLE}>utm_source <input type="text" value={utmSource} onChange={(e) => setUtmSource(e.target.value)} style={SAAS_INPUT_STYLE} /></label>
              <label style={SAAS_LABEL_STYLE}>utm_campaign <input type="text" value={utmCampaign} onChange={(e) => setUtmCampaign(e.target.value)} style={SAAS_INPUT_STYLE} /></label>
            </div>
          </div>
        )}

        <div style={{ display: "flex", gap: 8, paddingTop: 10, borderTop: "1px solid rgba(255,255,255,0.1)" }}>
          <SaasButton
            variant="secondary"
            size="md"
            disabled={busy}
            onClick={() => void handleSubmit(false)}
            style={{ flex: 1 }}
          >
            <Clock className="w-4 h-4" /> Save to Draft Queue
          </SaasButton>
          <SaasButton
            variant="primary"
            size="md"
            accentBg="#34d399"
            accentColor="#06281c"
            disabled={busy}
            onClick={() => void handleSubmit(true)}
            style={{ flex: 1 }}
          >
            <CheckCircle2 className="w-4 h-4" /> Publish Immediately
          </SaasButton>
        </div>
      </div>
    </div>
  );
}

export function SavedViewsAndSchedulesBar({
  apiUrl,
  ownerHeaders,
  currentConfig,
  onApplyView,
  onNotice,
  onError,
}: {
  apiUrl: string;
  ownerHeaders?: Record<string, string>;
  currentConfig: {
    days: number;
    breakdown: string;
    preset: string;
    tier: "campaign" | "adset" | "ad";
    statusFilter: "all" | "active" | "paused";
    accountId: string;
  };
  onApplyView: (v: SavedReportView) => void;
  onNotice: (msg: string) => void;
  onError?: (msg: string) => void;
}) {
  const [views, setViews] = useState<SavedReportView[]>([]);
  const [schedules, setSchedules] = useState<ReportSchedule[]>([]);
  const [showScheduleBox, setShowScheduleBox] = useState(false);
  const [viewName, setViewName] = useState("");
  const [schedName, setSchedName] = useState("");
  const [schedCadence, setSchedCadence] = useState<"weekly" | "monthly">("weekly");
  const [schedChannel, setSchedChannel] = useState<"email" | "slack" | "webhook">("email");
  const [schedDest, setSchedDest] = useState("");
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const reportError = (msg: string) => {
    setLocalError(msg);
    onError?.(msg);
  };

  const load = useCallback(async () => {
    if (!ownerHeaders) return;
    const [vRes, sRes] = await Promise.allSettled([
      saasFetchJson<{ data?: SavedReportView[] }>(`${apiUrl}/v1/advertiser/reports/views`, { headers: ownerHeaders }),
      saasFetchJson<{ data?: ReportSchedule[] }>(`${apiUrl}/v1/advertiser/reports/schedules`, { headers: ownerHeaders }),
    ]);
    if (vRes.status === "fulfilled" && Array.isArray(vRes.value.data)) setViews(vRes.value.data);
    if (sRes.status === "fulfilled" && Array.isArray(sRes.value.data)) setSchedules(sRes.value.data);
  }, [apiUrl, ownerHeaders]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSaveView = async () => {
    const clean = viewName.trim();
    if (clean.length < 2) return;
    setBusy(true);
    setLocalError(null);
    try {
      await saasFetchJson(`${apiUrl}/v1/advertiser/reports/views`, {
        method: "POST",
        headers: ownerHeaders,
        body: { name: clean, ...currentConfig },
        fallbackError: "Could not save report view",
      });
      setViewName("");
      onNotice(`Saved custom report view "${clean}".`);
      await load();
    } catch (e) {
      reportError(getErrorMessage(e, "Could not save report view"));
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setLocalError(null);
    try {
      const dest = schedDest.trim();
      if (schedChannel === "slack" || schedChannel === "webhook") {
        const safeWebhook = sanitizeExternalUrl(dest);
        if (!safeWebhook) {
          reportError("Webhook destination must be a valid HTTPS URL.");
          return;
        }
      }
      await saasFetchJson(`${apiUrl}/v1/advertiser/reports/schedules`, {
        method: "POST",
        headers: ownerHeaders,
        body: {
          name: schedName.trim(),
          cadence: schedCadence,
          dayOfWeek: 1,
          deliveryChannel: schedChannel,
          destination: dest,
          accountId: currentConfig.accountId || undefined,
        },
        fallbackError: "Could not create scheduled report",
      });
      setSchedName("");
      setSchedDest("");
      onNotice("Scheduled automated client report cleanly.");
      await load();
    } catch (err) {
      reportError(getErrorMessage(err, "Could not create scheduled report"));
    } finally {
      setBusy(false);
    }
  };

  const handleSendNow = async (id: string) => {
    setBusy(true);
    setLocalError(null);
    try {
      const res = await saasFetchJson<{ data?: { deliveryStatus: string; campaignsIncluded: number } }>(
        `${apiUrl}/v1/advertiser/reports/schedules/${encodeURIComponent(id)}/send-now`,
        { method: "POST", headers: ownerHeaders, body: {}, fallbackError: "Send failed" }
      );
      onNotice(`Report dispatched (${res.data?.deliveryStatus}, ${res.data?.campaignsIncluded ?? 0} campaigns).`);
      await load();
    } catch (err) {
      reportError(getErrorMessage(err, "Could not dispatch report"));
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteSchedule = async (id: string) => {
    setBusy(true);
    setLocalError(null);
    try {
      await saasFetchJson(`${apiUrl}/v1/advertiser/reports/schedules/${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: ownerHeaders,
        fallbackError: "Could not delete scheduled report",
      });
      onNotice("Deleted scheduled report.");
      await load();
    } catch (err) {
      reportError(getErrorMessage(err, "Could not delete scheduled report"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ display: "grid", gap: 8 }}>
      <SaasBanner variant="error" message={localError} />
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          <Bookmark className="w-3.5 h-3.5 text-sky-400" />
          <select
            value=""
            onChange={(e) => {
              const found = views.find((v) => v.id === e.target.value);
              if (found) onApplyView(found);
            }}
            style={{ ...SAAS_INPUT_STYLE, width: "auto", padding: "5px 8px", fontSize: 12 }}
          >
            <option value="">Saved Report Views ({views.length})…</option>
            {views.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name} ({v.days}d · {v.preset})
              </option>
            ))}
          </select>
          <input
            type="text"
            value={viewName}
            onChange={(e) => setViewName(e.target.value)}
            placeholder="Name current view…"
            style={{ ...SAAS_INPUT_STYLE, width: 155, padding: "5px 8px", fontSize: 12 }}
          />
          <SaasButton variant="ghost" size="sm" disabled={busy || viewName.trim().length < 2} onClick={() => void handleSaveView()}>
            Save View
          </SaasButton>
        </div>

        <SaasButton variant="ghost" size="sm" onClick={() => setShowScheduleBox((v) => !v)}>
          <Mail className="w-3.5 h-3.5" /> Scheduled Client Reports ({schedules.length})
        </SaasButton>
      </div>

      {showScheduleBox ? (
        <SaasCard style={{ ...SAAS_FORM_CARD_STYLE, padding: 14, gap: 10 }}>
          <form onSubmit={handleSaveSchedule} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 8, alignItems: "end" }}>
            <label style={SAAS_LABEL_STYLE}>
              Report Name *
              <input required type="text" value={schedName} onChange={(e) => setSchedName(e.target.value)} placeholder="Monday Executive Summary" style={SAAS_INPUT_STYLE} />
            </label>
            <label style={SAAS_LABEL_STYLE}>
              Cadence
              <select value={schedCadence} onChange={(e) => setSchedCadence(e.target.value as "weekly" | "monthly")} style={SAAS_INPUT_STYLE}>
                <option value="weekly">Weekly (Mondays)</option>
                <option value="monthly">Monthly</option>
              </select>
            </label>
            <label style={SAAS_LABEL_STYLE}>
              Channel
              <select value={schedChannel} onChange={(e) => setSchedChannel(e.target.value as "email" | "slack" | "webhook")} style={SAAS_INPUT_STYLE}>
                <option value="email">Client Email</option>
                <option value="slack">Slack Webhook</option>
                <option value="webhook">JSON Webhook</option>
              </select>
            </label>
            <label style={SAAS_LABEL_STYLE}>
              Destination *
              <input required type="text" value={schedDest} onChange={(e) => setSchedDest(e.target.value)} placeholder={schedChannel === "email" ? "client@brand.com" : "https://hooks.slack.com/..."} style={SAAS_INPUT_STYLE} />
            </label>
            <SaasButton type="submit" variant="primary" size="md" accentBg="#60a5fa" accentColor="#0b1936" disabled={busy}>
              Schedule
            </SaasButton>
          </form>

          {schedules.length > 0 ? (
            <div style={{ display: "grid", gap: 6 }}>
              {schedules.map((s) => (
                <div key={s.id} style={{ ...SAAS_SUBCARD_STYLE, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                  <div style={{ fontSize: 12, color: "#e8dff7" }}>
                    <strong>{s.name}</strong> · {s.cadence} → <code>{s.destination}</code> ({s.sentCount} sent)
                  </div>
                  <div style={{ display: "flex", gap: 6 }}>
                    <SaasButton variant="ghost" size="sm" disabled={busy} onClick={() => void handleSendNow(s.id)}>
                      <Send className="w-3 h-3" /> Send Now
                    </SaasButton>
                    <SaasButton
                      variant="danger"
                      size="sm"
                      disabled={busy}
                      onClick={() => void handleDeleteSchedule(s.id)}
                    >
                      <Trash2 className="w-3 h-3" />
                    </SaasButton>
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </SaasCard>
      ) : null}
    </div>
  );
}
