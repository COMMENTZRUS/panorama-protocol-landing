"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ExternalLink, Layers, ShieldCheck } from "lucide-react";
import { getApiBaseUrl } from "@/lib/security";

interface PublicNetCard {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  accentColor: string;
  operatorFeeBps: number;
  protocolFeeBps: number;
  publisherShareBps: number;
  backfillEnabled: boolean;
  isFlagship: boolean;
  counts?: {
    activePublishers?: number;
    activePlacements?: number;
    activeCampaigns?: number;
  };
  joinPath: string;
}

const SAFE_HEX_RE = /^#[0-9a-fA-F]{6}$/;

function pct(bps: number): string {
  return `${(Number(bps || 0) / 100).toFixed(bps % 100 === 0 ? 0 : 1)}%`;
}

export function LiveNetworksPreview() {
  const [networks, setNetworks] = useState<PublicNetCard[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        const res = await fetch(`${getApiBaseUrl()}/v1/networks`);
        if (!res.ok) return;
        const json = await res.json();
        if (!alive) return;
        setNetworks(Array.isArray(json?.data) ? json.data.slice(0, 6) : []);
      } catch {
        // non-blocking fallback
      } finally {
        if (alive) setReady(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  return (
    <section className="v2-card" style={{ padding: "26px 28px", display: "grid", gap: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div>
          <div className="v2-eyebrow" style={{ color: "#6ee7b7" }}>
            Live on Panorama Rails
          </div>
          <h2 style={{ margin: "4px 0 0", fontSize: 22, color: "#ffffff", display: "flex", alignItems: "center", gap: 8 }}>
            <Layers className="w-5 h-5 text-purple-300" aria-hidden="true" /> Active Ad Networks Directory
          </h2>
        </div>
        <Link href="/saas/network" className="v2-btn-secondary" style={{ padding: "8px 14px", fontSize: 13 }}>
          Add Your Network <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>

      {!ready ? (
        <div style={{ fontSize: 13.5, color: "#c9bce9" }}>Loading active public ad networks…</div>
      ) : networks.length === 0 ? (
        <div style={{ fontSize: 13.5, color: "#c9bce9" }}>
          Panorama Open Network is live today — be among the first vertical operators to launch your branded network in{" "}
          <Link href="/saas/network" style={{ color: "#c4b5fd", textDecoration: "underline" }}>
            Ad Network Studio
          </Link>
          .
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 14 }}>
          {networks.map((net) => {
            const accent = SAFE_HEX_RE.test(net.accentColor) ? net.accentColor : "#a78bfa";
            return (
              <div
                key={net.id}
                style={{
                  padding: 18,
                  borderRadius: 14,
                  background: "rgba(9, 4, 28, 0.78)",
                  border: `1px solid ${accent}55`,
                  display: "grid",
                  gap: 10,
                  alignContent: "space-between",
                }}
              >
                <div style={{ display: "grid", gap: 6 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 800,
                        textTransform: "uppercase",
                        letterSpacing: "0.06em",
                        color: net.isFlagship ? "#6ee7b7" : accent,
                      }}
                    >
                      {net.isFlagship ? "Flagship Open Pool" : "Custom Operator Network"}
                    </span>
                    <span style={{ fontSize: 11.5, color: "#6ee7b7", display: "inline-flex", alignItems: "center", gap: 4 }}>
                      <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" /> Zero PII
                    </span>
                  </div>
                  <strong style={{ fontSize: 16.5, color: "#ffffff" }}>{net.name}</strong>
                  <p style={{ margin: 0, fontSize: 13, color: "#d8ccec", lineHeight: 1.45 }}>
                    {net.tagline || "Verified bot-free ad network powered by Panorama Protocol."}
                  </p>
                </div>

                <div style={{ display: "grid", gap: 8 }}>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 10, fontSize: 12, color: "#e5dcf8" }}>
                    <span>
                      <strong style={{ color: "#6ee7b7" }}>{pct(net.publisherShareBps)}</strong> sites
                    </span>
                    <span>
                      <strong style={{ color: accent }}>{pct(net.operatorFeeBps)}</strong> operator
                    </span>
                    <span>
                      <strong style={{ color: "#fde047" }}>{pct(net.protocolFeeBps)}</strong> base
                    </span>
                  </div>
                  <Link
                    href={net.joinPath || `/join/${net.slug}`}
                    style={{
                      fontSize: 12.5,
                      fontWeight: 700,
                      color: "#c4b5fd",
                      textDecoration: "none",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 5,
                    }}
                  >
                    Inspect Split &amp; Join Page <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
