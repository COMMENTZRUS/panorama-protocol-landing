"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Calculator, Check, Copy, Mail, Sparkles, Upload } from "lucide-react";
import { PanoramaAdProvider, PanoramaDisplayAd } from "@/components/ad-network";
import type { ViewabilityMetrics } from "@/components/ad-network/PanoramaDisplayAd";
import type { PanoramaAdProviderConfig } from "@/lib/ad-network/types";
import { getApiBaseUrl, sanitizeExternalUrl } from "@/lib/security";

function formatUsd(n: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);
}

/** Compact live Proof of Impression banner right on the homepage. */
export function HomeLiveMiniDemo({ compact = false }: { compact?: boolean } = {}) {
  const apiUrl = useMemo(() => getApiBaseUrl(), []);
  const [correlationId, setCorrelationId] = useState("");
  useEffect(() => {
    setCorrelationId(
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `home_${Date.now().toString(36)}`
    );
  }, []);
  const [metrics, setMetrics] = useState<ViewabilityMetrics | null>(null);

  const config: PanoramaAdProviderConfig = useMemo(
    () => ({
      apiUrl,
      campaignId: "cmp_panorama_display_network_seed",
      publisherId: "pub_panorama_homepage_preview",
      placementDisplay: "demo-page-crypto-display-ostium",
      placementVideo: "demo-page-video-unused",
      correlationId,
      consentGranted: true,
      riscZeroMode: "sim",
      useAdDecision: true,
    }),
    [apiUrl, correlationId]
  );

  return (
    <PanoramaAdProvider config={config}>
      <section
        className={compact ? "v2-card p-5" : "copy"}
        style={compact ? { margin: 0, borderColor: "rgba(167, 139, 250, 0.28)" } : undefined}
        aria-label="Live Proof of Impression preview"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-violet-300 flex items-center gap-1.5 m-0">
              <Sparkles size={13} aria-hidden /> Live on this page
            </p>
            <h3 className="mt-0.5 text-base font-bold text-white" style={{ marginBottom: 0 }}>
              Watch Proof of Impression check your screen
            </h3>
          </div>
          <Link
            href="/demo"
            className="inline-flex items-center gap-1.5 rounded-lg bg-violet-400 px-3 py-1.5 text-xs font-bold text-[#14072c] no-underline hover:bg-violet-300 transition"
          >
            <Upload size={13} aria-hidden />
            Upload your ad →
          </Link>
        </div>

        <div
          className={compact ? "flex flex-col gap-3.5" : "grid gap-5 md:grid-cols-5 items-center"}
          style={compact ? { display: "flex", flexDirection: "column", gap: 14 } : undefined}
        >
          <div className={compact ? "w-full" : "md:col-span-3"}>
            <PanoramaDisplayAd
              label="Homepage live Proof of Impression preview banner"
              viewabilityThreshold={0.45}
              dwellMs={750}
              onEmitComplete={setMetrics}
            >
              <a
                href="https://topnews.network/crypto"
                target="_blank"
                rel="noreferrer noopener sponsored"
                className="mx-auto block w-full"
              >
                <img
                  src="/demo/adexample.png"
                  alt="Live Panorama display ad preview"
                  width={300}
                  height={250}
                  loading="lazy"
                  decoding="async"
                  className="mx-auto block w-full max-h-[340px] rounded-lg object-contain shadow-sm"
                />
              </a>
            </PanoramaDisplayAd>
          </div>

          <div className={compact ? "w-full space-y-2 text-xs text-violet-100/90" : "md:col-span-2 space-y-2.5 text-xs text-violet-100/90"}>
            {!compact ? (
              <p className="leading-relaxed">
                Unlike a blind tracking pixel, this banner waits until at least <strong>45%</strong> of the frame stays
                visible for <strong>750 ms</strong> before issuing a signed impression tied to a{" "}
                <code>decisionToken</code>.
              </p>
            ) : null}
            <div
              className={
                compact
                  ? "w-full rounded-lg border border-violet-400/25 bg-[#0c0524]/85 px-3.5 py-2.5 font-mono text-[11px] flex flex-wrap items-center justify-between gap-x-4 gap-y-1"
                  : "rounded-lg border border-white/10 bg-black/30 p-3 font-mono text-[11px] space-y-1"
              }
            >
              <div>
                Status:{" "}
                <strong className={metrics ? "text-emerald-300" : "text-violet-200"}>
                  {metrics ? `VERIFIED (${metrics.visiblePercent}% · ${metrics.dwellMs}ms)` : "Hold in view…"}
                </strong>
              </div>
              <div>PII: 0 fields</div>
              <div>Guest: VIEWABILITY_V1</div>
            </div>
            {!compact ? (
              <p className="text-[11px] text-violet-300/80">
                Want to test your own banner, simulate a hidden bot pixel getting rejected, or inspect the raw JSON proof?{" "}
                <Link href="/demo" className="underline text-violet-200">
                  Open the full interactive sandbox →
                </Link>
              </p>
            ) : null}
          </div>
        </div>
      </section>
    </PanoramaAdProvider>
  );
}

/** Interactive "Where Your Ad Dollar Goes" calculator comparing Web2 vs Panorama on Solana. */
export function AdDollarCalculator() {
  const [perspective, setPerspective] = useState<"advertiser" | "publisher">("advertiser");
  const [monthlyBudget, setMonthlyBudget] = useState(25000);

  // Illustrative programmatic supply-chain ranges (ISBA/ANA studies show ~35-50% intermediary drag + unverified waste)
  const web2Middlemen = Math.round(monthlyBudget * 0.38);
  const web2Unverified = Math.round(monthlyBudget * 0.14);
  const web2NetValue = monthlyBudget - web2Middlemen - web2Unverified;

  const panoramaFee = Math.round(monthlyBudget * 0.025);
  const panoramaNetValue = monthlyBudget - panoramaFee;
  const savings = panoramaNetValue - web2NetValue;

  return (
    <section className="copy" aria-label="Ad spend and publisher payout calculator">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-violet-300 flex items-center gap-1.5">
            <Calculator size={13} aria-hidden /> Economics comparison
          </p>
          <h3 className="mt-0.5">Where does your ad dollar actually go?</h3>
        </div>
        <div className="flex gap-1.5" role="group" aria-label="Calculator perspective">
          <button
            type="button"
            onClick={() => setPerspective("advertiser")}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer transition ${
              perspective === "advertiser"
                ? "bg-violet-400 text-[#14072c]"
                : "border border-violet-400/35 bg-black/25 text-violet-200 hover:bg-violet-500/20"
            }`}
          >
            I&apos;m an Advertiser
          </button>
          <button
            type="button"
            onClick={() => setPerspective("publisher")}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer transition ${
              perspective === "publisher"
                ? "bg-violet-400 text-[#14072c]"
                : "border border-violet-400/35 bg-black/25 text-violet-200 hover:bg-violet-500/20"
            }`}
          >
            I&apos;m a Publisher / Creator
          </button>
        </div>
      </div>

      <div className="mb-5">
        <div className="flex items-center justify-between text-sm mb-2">
          <label htmlFor="panorama-budget-slider" className="text-violet-200 font-medium">
            {perspective === "advertiser" ? "Monthly campaign spend" : "Monthly advertiser spend on your inventory"}
          </label>
          <strong className="text-lg text-white font-mono">{formatUsd(monthlyBudget)}/mo</strong>
        </div>
        <input
          id="panorama-budget-slider"
          type="range"
          min={1000}
          max={100000}
          step={1000}
          value={monthlyBudget}
          onChange={(e) => setMonthlyBudget(Number(e.target.value))}
          className="w-full accent-violet-400 cursor-pointer"
        />
        <div className="flex justify-between text-[11px] text-violet-300/70 font-mono mt-1">
          <span>$1,000</span>
          <span>$25,000</span>
          <span>$50,000</span>
          <span>$100,000</span>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-rose-400/30 bg-rose-950/20 p-4 text-xs">
          <div className="flex items-center justify-between mb-2">
            <strong className="text-sm text-rose-100">Typical Web2 Programmatic</strong>
            <span className="font-mono text-rose-200">~48% effective</span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-white/10 flex mb-3">
            <div className="bg-emerald-400/70" style={{ width: "48%" }} title="Net working media / payout" />
            <div className="bg-amber-400/80" style={{ width: "38%" }} title="DSP / SSP / Ad-tech middlemen" />
            <div className="bg-rose-500/85" style={{ width: "14%" }} title="Unverified / hidden-pixel waste" />
          </div>
          <ul className="space-y-1 text-violet-100/85">
            <li>
              Net {perspective === "advertiser" ? "verified working media" : "publisher take-home"}:{" "}
              <strong>{formatUsd(web2NetValue)}</strong>
            </li>
            <li className="text-amber-200/90">Ad-tech middlemen (~38%): -{formatUsd(web2Middlemen)}</li>
            <li className="text-rose-200/90">Unverified / off-screen waste (~14%): -{formatUsd(web2Unverified)}</li>
            <li className="text-violet-300/75">Payout timing: Net-30 to Net-90 + clawback risk</li>
          </ul>
        </div>

        <div className="rounded-xl border border-emerald-400/35 bg-emerald-950/20 p-4 text-xs">
          <div className="flex items-center justify-between mb-2">
            <strong className="text-sm text-emerald-100">Panorama on Solana</strong>
            <span className="font-mono text-emerald-200">~97.5% effective</span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-white/10 flex mb-3">
            <div className="bg-emerald-400" style={{ width: "97.5%" }} title="Verified working media / payout" />
            <div className="bg-violet-400" style={{ width: "2.5%" }} title="Protocol fee" />
          </div>
          <ul className="space-y-1 text-violet-100/90">
            <li>
              Net {perspective === "advertiser" ? "verified working media" : "publisher / creator payout"}:{" "}
              <strong className="text-emerald-200">{formatUsd(panoramaNetValue)}</strong>
            </li>
            <li className="text-violet-200/90">Transparent protocol fee (2.5% example): -{formatUsd(panoramaFee)}</li>
            <li className="text-emerald-200/90">
              {perspective === "advertiser" ? "Recovered working budget" : "Extra monthly revenue kept"}:{" "}
              <strong>+{formatUsd(savings)}/mo</strong>
            </li>
            <li className="text-violet-300/80">Payout timing: Tied directly to verified Solana settlement</li>
          </ul>
        </div>
      </div>

      <p className="mt-3 text-[11px] text-violet-300/70">
        Illustrative estimate based on published programmatic supply-chain benchmarks (35%–45% intermediary fees +
        unverified impressions) vs. a 2.5% on-chain protocol fee (`MAX_FEE_BPS` cap enforced in `panorama-market`).
      </p>
    </section>
  );
}

type PilotRole = "Advertiser" | "Publisher" | "Creator" | "Developer";

/** Lightweight zero-spam pilot onboarding card (generates structured brief + mailto). */
export function PilotRequestCard() {
  const [role, setRole] = useState<PilotRole>("Publisher");
  const [name, setName] = useState("");
  const [siteUrl, setSiteUrl] = useState("");
  const [contact, setContact] = useState("");
  const [notes, setNotes] = useState("");
  const [copied, setCopied] = useState(false);

  const safeSite = sanitizeExternalUrl(siteUrl);
  const siteInvalid = Boolean(siteUrl.trim()) && !safeSite;

  const brief = useMemo(() => {
    const lines = [
      `Panorama Protocol Pilot Inquiry (${role})`,
      `Name / Brand: ${name.trim() || "(not specified)"}`,
      `Website: ${safeSite || "(not specified)"}`,
      `Contact (Email / X / Telegram): ${contact.trim() || "(not specified)"}`,
      `Goals: ${notes.trim() || "Interested in running a pilot on Panorama."}`,
    ];
    return lines.join("\n");
  }, [role, name, safeSite, contact, notes]);

  const mailtoHref = useMemo(() => {
    const subject = encodeURIComponent(`Panorama Protocol Pilot — ${role}${name.trim() ? ` (${name.trim()})` : ""}`);
    const body = encodeURIComponent(brief);
    return `mailto:pm@commentprotocol.com?subject=${subject}&body=${body}`;
  }, [role, name, brief]);

  const copyBrief = async () => {
    try {
      await navigator.clipboard.writeText(brief);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="copy" id="pilot" aria-label="Self-serve launch or enterprise pilot">
      <h3>Start self-serve right now — or request an enterprise pilot</h3>
      <p className="mb-4 text-sm text-violet-200/85">
        <strong>Anyone can onboard permissionlessly today</strong> — connect any Solana wallet on the{" "}
        <Link href="/marketplace/self-serve" className="underline text-violet-100 font-semibold">
          Self-Serve Portal
        </Link>{" "}
        to register a publisher site, launch wallet-owned campaigns, or deploy an O(1) revenue split pool on Solana
        Mainnet-Beta with zero approval wait. Need custom enterprise SLAs or CTV/SSAI integration? Send a 20-second
        brief below.
      </p>

      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Select your role">
        {(["Publisher", "Creator", "Advertiser", "Developer"] as PilotRole[]).map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setRole(r)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer transition ${
              role === r
                ? "bg-violet-400 text-[#14072c]"
                : "border border-violet-400/35 bg-black/25 text-violet-200 hover:bg-violet-500/20"
            }`}
          >
            {r}
          </button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 text-xs mb-4">
        <label className="block">
          <span className="mb-1 block text-violet-200 font-medium">Name or organization</span>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
            placeholder="TopNews / Indie Creator"
            className="w-full rounded-lg border border-violet-400/35 bg-[#120733] px-3 py-2 text-violet-100 placeholder:text-violet-300/40"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-violet-200 font-medium">Website or channel URL (HTTPS)</span>
          <input
            type="url"
            value={siteUrl}
            onChange={(e) => setSiteUrl(e.target.value)}
            placeholder="https://yoursite.com"
            className={`w-full rounded-lg border bg-[#120733] px-3 py-2 text-violet-100 placeholder:text-violet-300/40 ${
              siteInvalid ? "border-rose-400" : "border-violet-400/35"
            }`}
          />
          {siteInvalid ? <span className="mt-1 block text-[11px] text-rose-300">Enter a valid https:// URL.</span> : null}
        </label>
        <label className="block">
          <span className="mb-1 block text-violet-200 font-medium">Best way to reach you</span>
          <input
            type="text"
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            maxLength={100}
            placeholder="you@domain.com or @handle"
            className="w-full rounded-lg border border-violet-400/35 bg-[#120733] px-3 py-2 text-violet-100 placeholder:text-violet-300/40"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-violet-200 font-medium">What do you want to test?</span>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={180}
            placeholder="300x250 sidebar slot, video preroll, $5k pilot..."
            className="w-full rounded-lg border border-violet-400/35 bg-[#120733] px-3 py-2 text-violet-100 placeholder:text-violet-300/40"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <a
          href={mailtoHref}
          className="inline-flex items-center gap-1.5 rounded-lg bg-violet-400 px-4 py-2 text-xs font-bold text-[#14072c] no-underline hover:bg-violet-300 transition"
        >
          <Mail size={14} aria-hidden />
          Send pilot inquiry via email
        </a>
        <button
          type="button"
          onClick={() => void copyBrief()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-violet-400/40 bg-violet-500/15 px-4 py-2 text-xs font-semibold text-violet-100 hover:bg-violet-500/25 transition cursor-pointer"
        >
          {copied ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
          {copied ? "Pilot brief copied!" : "Copy pilot brief"}
        </button>
      </div>
    </section>
  );
}
