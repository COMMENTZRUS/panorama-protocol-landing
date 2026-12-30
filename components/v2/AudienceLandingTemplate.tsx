import React from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, CheckCircle2, ShieldCheck } from "lucide-react";

export interface AudienceFeature {
  eyebrow: string;
  title: string;
  body: string;
  accent: string;
}

export interface AudienceStep {
  num: string;
  title: string;
  desc: string;
}

export interface AudienceStat {
  label: string;
  value: string;
  sub: string;
}

export interface AudiencePageSpec {
  badge: string;
  accent: string;
  headline: string;
  gradientHighlight: string;
  subtitle: string;
  primaryCta: { label: string; href: string };
  secondaryCta: { label: string; href: string };
  stats: AudienceStat[];
  featuresHeading: string;
  featuresSub: string;
  features: AudienceFeature[];
  stepsHeading: string;
  steps: AudienceStep[];
  proofBanner?: {
    eyebrow: string;
    title: string;
    body: string;
    linkLabel: string;
    linkHref: string;
    external?: boolean;
  };
  closingTitle: string;
  closingBody: string;
  closingSecondaryCta?: { label: string; href: string };
}

export function AudienceLandingTemplate({ spec }: { spec: AudiencePageSpec }) {
  return (
    <div style={{ paddingTop: 56 }}>
      <div className="v2-container" style={{ display: "grid", gap: 56 }}>
        {/* HERO */}
        <section style={{ display: "grid", gap: 20, maxWidth: 860 }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <span className="v2-pill v2-pill--emerald">
              <span className="v2-live-dot" />
              {spec.badge}
            </span>
            <span className="v2-pill">
              <ShieldCheck className="w-3.5 h-3.5 text-violet-300" />
              ⚡ Live on Solana · 🛡️ Verified Real Views (Proof of Impression)
            </span>
          </div>

          <h1 className="v2-display" style={{ fontSize: "clamp(2.2rem, 4.6vw, 3.85rem)" }}>
            {spec.headline} <span className="v2-gradient-text">{spec.gradientHighlight}</span>
          </h1>

          <p style={{ margin: 0, fontSize: 17, lineHeight: 1.65, color: "var(--v2-text-muted)", maxWidth: 700 }}>
            {spec.subtitle}
          </p>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, paddingTop: 4 }}>
            <Link href={spec.primaryCta.href} className="v2-btn-emerald">
              {spec.primaryCta.label}
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link href={spec.secondaryCta.href} className="v2-btn-secondary">
              {spec.secondaryCta.label}
              <ArrowUpRight className="w-4 h-4 text-violet-300" />
            </Link>
          </div>
        </section>

        {/* KEY METRICS STRIP */}
        <section
          className="v2-card"
          style={{
            padding: "20px 24px",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: 20,
          }}
        >
          {spec.stats.map((s) => (
            <div key={s.label}>
              <div className="v2-eyebrow" style={{ color: spec.accent }}>{s.label}</div>
              <div style={{ fontSize: 24, fontWeight: 800, color: "#ffffff", marginTop: 6 }}>{s.value}</div>
              <div className="v2-mono" style={{ fontSize: 11.5, color: "var(--v2-text-dim)", marginTop: 3 }}>{s.sub}</div>
            </div>
          ))}
        </section>

        {/* FEATURE BENTO GRID */}
        <section style={{ display: "grid", gap: 22 }}>
          <div style={{ maxWidth: 680 }}>
            <div className="v2-eyebrow" style={{ color: spec.accent }}>Core Capabilities</div>
            <h2 style={{ fontSize: "clamp(1.65rem, 3vw, 2.35rem)", fontWeight: 800, marginTop: 6 }}>
              {spec.featuresHeading}
            </h2>
            <p style={{ margin: "8px 0 0", fontSize: 15, lineHeight: 1.6, color: "var(--v2-text-muted)" }}>
              {spec.featuresSub}
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 290px), 1fr))", gap: 16 }}>
            {spec.features.map((f) => (
              <div key={f.title} className="v2-card v2-card--interactive" style={{ padding: 24, display: "grid", gap: 10, alignContent: "start" }}>
                <div className="v2-eyebrow" style={{ color: f.accent }}>{f.eyebrow}</div>
                <h3 style={{ fontSize: 18.5, fontWeight: 800, color: "#ffffff" }}>{f.title}</h3>
                <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: "var(--v2-text-muted)" }}>{f.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* HOW IT WORKS STEPS */}
        <section style={{ display: "grid", gap: 20 }}>
          <div className="v2-eyebrow">Step-by-Step Workflow</div>
          <h2 style={{ fontSize: "clamp(1.6rem, 2.8vw, 2.2rem)", fontWeight: 800 }}>{spec.stepsHeading}</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 14 }}>
            {spec.steps.map((st) => (
              <div key={st.num} className="v2-card" style={{ padding: 20, display: "grid", gap: 8, alignContent: "start" }}>
                <span className="v2-mono" style={{ fontSize: 12, fontWeight: 700, color: spec.accent }}>STEP {st.num}</span>
                <div style={{ fontSize: 16, fontWeight: 800, color: "#ffffff" }}>{st.title}</div>
                <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6, color: "var(--v2-text-muted)" }}>{st.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* LIVE PRODUCTION PROOF */}
        {spec.proofBanner ? (
          <section
            className="v2-card"
            style={{
              padding: "26px 28px",
              borderColor: "rgba(52, 211, 153, 0.34)",
              background: "linear-gradient(135deg, rgba(16, 185, 129, 0.12), rgba(18, 10, 48, 0.88))",
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 20,
            }}
          >
            <div style={{ maxWidth: 680, display: "grid", gap: 6 }}>
              <div className="v2-eyebrow" style={{ color: "#6ee7b7", display: "inline-flex", alignItems: "center", gap: 6 }}>
                <CheckCircle2 className="w-3.5 h-3.5" /> {spec.proofBanner.eyebrow}
              </div>
              <h3 style={{ fontSize: 20, fontWeight: 800, color: "#ffffff" }}>{spec.proofBanner.title}</h3>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: "#dcd4f4" }}>{spec.proofBanner.body}</p>
            </div>
            {spec.proofBanner.external ? (
              <a
                href={spec.proofBanner.linkHref}
                target="_blank"
                rel="noopener noreferrer"
                className="v2-btn-secondary"
              >
                {spec.proofBanner.linkLabel}
                <ArrowUpRight className="w-4 h-4 text-emerald-300" />
              </a>
            ) : (
              <Link href={spec.proofBanner.linkHref} className="v2-btn-secondary">
                {spec.proofBanner.linkLabel}
                <ArrowRight className="w-4 h-4 text-emerald-300" />
              </Link>
            )}
          </section>
        ) : null}

        {/* CLOSING CTA */}
        <section
          className="v2-card"
          style={{
            padding: "36px 28px",
            textAlign: "center",
            justifyItems: "center",
            display: "grid",
            gap: 16,
            background: "radial-gradient(ellipse 75% 90% at 50% 0%, rgba(124, 92, 255, 0.26), rgba(14, 7, 41, 0.92) 70%)",
            borderColor: "rgba(167, 139, 250, 0.35)",
          }}
        >
          <h2 style={{ fontSize: "clamp(1.7rem, 3.2vw, 2.4rem)", fontWeight: 800, maxWidth: 680 }}>{spec.closingTitle}</h2>
          <p style={{ margin: 0, fontSize: 15.5, color: "var(--v2-text-muted)", maxWidth: 580, lineHeight: 1.6 }}>
            {spec.closingBody}
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, justifyContent: "center", paddingTop: 4 }}>
            <Link href={spec.primaryCta.href} className="v2-btn-primary">
              {spec.primaryCta.label}
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link href={spec.closingSecondaryCta?.href || "/docs"} className="v2-btn-secondary">
              {spec.closingSecondaryCta?.label || "Read Developer Docs"}
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
