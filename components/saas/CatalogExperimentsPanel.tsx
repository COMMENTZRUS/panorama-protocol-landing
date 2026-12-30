"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  BarChart3,
  CheckCircle2,
  FlaskConical,
  Plus,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import type { WorkspaceUserContext } from "@/components/saas/WorkspaceShell";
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

interface CatalogItem {
  sku: string;
  title: string;
  priceUsdc: number;
  category: string;
  imageUrl: string;
  productUrl: string;
  inStock: boolean;
}

interface CatalogRecord {
  id: string;
  name: string;
  platform: string;
  feedUrl?: string | null;
  warmAbandonmentCategory?: string | null;
  itemCount: number;
  inStockCount: number;
  items: CatalogItem[];
  lastSyncedAt?: string;
}

interface ExperimentStats {
  impressionsA: number;
  conversionsA: number;
  impressionsB: number;
  conversionsB: number;
  rateAPct: number;
  rateBPct: number;
  liftPct: number;
  zScore: number;
  pValue: number;
  confidencePct: number;
  sampleSufficient: boolean;
  statisticallySignificant: boolean;
  winner: "A" | "B" | "inconclusive";
}

interface ExperimentRecord {
  id: string;
  name: string;
  experimentType: string;
  primaryMetric: string;
  splitRatioPct: number;
  minSamplePerCell: number;
  controlLabel: string;
  variantLabel: string;
  controlCampaignId?: string | null;
  variantCampaignId?: string | null;
  status: string;
  stats: ExperimentStats;
}

interface CatalogExperimentsPanelProps {
  mode: "catalogs" | "experiments";
  ctx: WorkspaceUserContext;
  apiUrl: string;
  ownerHeaders?: Record<string, string>;
  campaigns?: Array<{ campaignId: string; title: string }>;
  onDataMutated?: () => void;
}

const SAMPLE_SHOPIFY_CSV = `Title,Variant Price,Image Src,URL,Type,Variant Inventory Qty,Variant SKU
Carbon Pace Runner,165.00,/demo/adexample.webp,https://panoramaprotocol.com,running-shoes,18,RUN-001
Trail Shield Jacket,129.50,/demo/crypto-display-ad-demo.webp,https://panoramaprotocol.com,outerwear,9,JKT-002`;

export function CatalogExperimentsPanel({
  mode,
  ctx,
  apiUrl,
  ownerHeaders,
  campaigns = [],
  onDataMutated,
}: CatalogExperimentsPanelProps) {
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Catalog state
  const [catalogs, setCatalogs] = useState<CatalogRecord[]>([]);
  const [catName, setCatName] = useState("");
  const [catPlatform, setCatPlatform] = useState("shopify");
  const [catFeedUrl, setCatFeedUrl] = useState("");
  const [catWarmPool, setCatWarmPool] = useState("running-shoes");
  const [catCsvText, setCatCsvText] = useState("");
  const [dpaBudget, setDpaBudget] = useState("200");
  const [dpaBid, setDpaBid] = useState("4.50");

  // Experiments state
  const [experiments, setExperiments] = useState<ExperimentRecord[]>([]);
  const [expName, setExpName] = useState("");
  const [expType, setExpType] = useState("audience_split");
  const [expMetric, setExpMetric] = useState("conversions");
  const [expSplit, setExpSplit] = useState("50");
  const [expControlLabel, setExpControlLabel] = useState("Cell A (Control)");
  const [expVariantLabel, setExpVariantLabel] = useState("Cell B (Challenger)");
  const [expControlCamp, setExpControlCamp] = useState("");
  const [expVariantCamp, setExpVariantCamp] = useState("");
  const [expImpsA, setExpImpsA] = useState("1000");
  const [expConvA, setExpConvA] = useState("24");
  const [expImpsB, setExpImpsB] = useState("1000");
  const [expConvB, setExpConvB] = useState("42");

  const loadData = useCallback(async () => {
    if (!ctx.isAuthenticated) {
      setCatalogs([]);
      setExperiments([]);
      return;
    }
    setError(null);
    try {
      if (mode === "catalogs") {
        const res = await saasFetchJson<{ data?: CatalogRecord[] }>(`${apiUrl}/v1/advertiser/catalogs`, {
          headers: ownerHeaders,
          fallbackError: "Could not load product catalogs",
        });
        setCatalogs(Array.isArray(res.data) ? res.data : []);
      } else {
        const res = await saasFetchJson<{ data?: ExperimentRecord[] }>(`${apiUrl}/v1/advertiser/experiments`, {
          headers: ownerHeaders,
          fallbackError: "Could not load A/B experiments",
        });
        setExperiments(Array.isArray(res.data) ? res.data : []);
      }
    } catch (err) {
      setError(getErrorMessage(err, "Could not load data"));
    }
  }, [apiUrl, ctx.isAuthenticated, mode, ownerHeaders]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleCsvFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError("CSV feed must be under 2 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setCatCsvText(reader.result);
        if (!catName) setCatName(file.name.replace(/\.csv$/i, ""));
        setNotice(`Loaded CSV file "${file.name}" — ready to import.`);
      }
    };
    reader.readAsText(file);
  };

  const handleCreateCatalog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ctx.isAuthenticated) {
      ctx.openLogin();
      return;
    }
    let safeFeedUrl: string | undefined;
    if (catFeedUrl.trim()) {
      const sanitized = sanitizeExternalUrl(catFeedUrl.trim());
      if (!sanitized) {
        setError("Remote Feed URL must be a valid HTTPS URL.");
        return;
      }
      safeFeedUrl = sanitized;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await saasFetchJson<{ data?: CatalogRecord }>(`${apiUrl}/v1/advertiser/catalogs`, {
        method: "POST",
        headers: ownerHeaders,
        body: {
          name: catName.trim(),
          platform: catPlatform,
          feedUrl: safeFeedUrl,
          warmAbandonmentCategory: catWarmPool.trim() || undefined,
          csvText: catCsvText.trim() || undefined,
        },
        fallbackError: "Could not import catalog",
      });
      setNotice(`Imported catalog "${res.data?.name}" (${res.data?.inStockCount ?? 0} in-stock products).`);
      setCatName("");
      setCatCsvText("");
      setCatFeedUrl("");
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err, "Could not import catalog"));
    } finally {
      setBusy(false);
    }
  };

  const handleSyncCatalog = async (catId: string) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await saasFetchJson<{ data?: CatalogRecord }>(
        `${apiUrl}/v1/advertiser/catalogs/${encodeURIComponent(catId)}/sync`,
        { method: "POST", headers: ownerHeaders, body: {}, fallbackError: "Feed sync failed" }
      );
      setNotice(`Re-synced "${res.data?.name}" (${res.data?.inStockCount ?? 0} in-stock items).`);
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err, "Feed sync failed"));
    } finally {
      setBusy(false);
    }
  };

  const handleGenerateDpa = async (cat: CatalogRecord) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await saasFetchJson<{ data?: { campaignId: string; generatedCount: number } }>(
        `${apiUrl}/v1/advertiser/catalogs/${encodeURIComponent(cat.id)}/generate-ads`,
        {
          method: "POST",
          headers: ownerHeaders,
          body: { budgetUsdc: Number(dpaBudget) || 200, bidCpm: Number(dpaBid) || 4.5, maxProducts: 5 },
          fallbackError: "Could not generate Dynamic Shopping Ads",
        }
      );
      setNotice(
        `Launched Dynamic Shopping Campaign (${res.data?.campaignId}) with ${res.data?.generatedCount} zero-cookie product cards!`
      );
      onDataMutated?.();
    } catch (err) {
      setError(getErrorMessage(err, "Could not generate Dynamic Shopping Ads"));
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteCatalog = async (id: string) => {
    if (typeof window !== "undefined" && !window.confirm("Delete this product catalog?")) return;
    setBusy(true);
    try {
      await saasFetchJson(`${apiUrl}/v1/advertiser/catalogs/${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: ownerHeaders,
        fallbackError: "Delete failed",
      });
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err, "Delete failed"));
    } finally {
      setBusy(false);
    }
  };

  const handleCreateExperiment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ctx.isAuthenticated) {
      ctx.openLogin();
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await saasFetchJson(`${apiUrl}/v1/advertiser/experiments`, {
        method: "POST",
        headers: ownerHeaders,
        body: {
          name: expName.trim(),
          experimentType: expType,
          primaryMetric: expMetric,
          splitRatioPct: Number(expSplit) || 50,
          controlLabel: expControlLabel.trim() || "Cell A (Control)",
          variantLabel: expVariantLabel.trim() || "Cell B (Challenger)",
          controlCampaignId: expControlCamp || undefined,
          variantCampaignId: expVariantCamp || undefined,
          cellA: { impressions: Number(expImpsA) || 0, conversions: Number(expConvA) || 0 },
          cellB: { impressions: Number(expImpsB) || 0, conversions: Number(expConvB) || 0 },
        },
        fallbackError: "Could not create experiment",
      });
      setNotice(`Created formal 50/50 split test "${expName.trim()}" with two-proportion Z-test significance tracking.`);
      setExpName("");
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err, "Could not create experiment"));
    } finally {
      setBusy(false);
    }
  };

  const handleConcludeExperiment = async (exp: ExperimentRecord) => {
    setBusy(true);
    setError(null);
    try {
      await saasFetchJson(`${apiUrl}/v1/advertiser/experiments/${encodeURIComponent(exp.id)}/record`, {
        method: "POST",
        headers: ownerHeaders,
        body: { status: exp.status === "completed" ? "running" : "completed" },
        fallbackError: "Could not update experiment status",
      });
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err, "Could not update experiment status"));
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteExperiment = async (id: string) => {
    if (typeof window !== "undefined" && !window.confirm("Delete this experiment?")) return;
    setBusy(true);
    try {
      await saasFetchJson(`${apiUrl}/v1/advertiser/experiments/${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: ownerHeaders,
        fallbackError: "Could not delete experiment",
      });
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err, "Could not delete experiment"));
    } finally {
      setBusy(false);
    }
  };

  if (mode === "catalogs") {
    return (
      <div style={{ display: "grid", gap: 14 }}>
        <SaasBanner variant="error" message={error} />
        <SaasBanner variant="success" message={notice} />

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 350px), 1fr))", gap: 16, alignItems: "start" }}>
          <form
            onSubmit={handleCreateCatalog}
            style={{ ...SAAS_FORM_CARD_STYLE, border: "1px solid rgba(52, 211, 153, 0.45)", padding: 20, gap: 11 }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
              <h3 style={{ margin: 0, fontSize: 16, color: "#ffffff", display: "flex", alignItems: "center", gap: 6 }}>
                <ShoppingBag className="w-4 h-4 text-emerald-400" /> Import Product Catalog (DPA)
              </h3>
              <SaasStatusBadge tone="active">Zero Spy Pixels</SaasStatusBadge>
            </div>
            <p style={{ margin: 0, fontSize: 12.5, color: "#c9bce9" }}>
              Upload a Shopify or WooCommerce CSV (or connect a feed URL) to auto-generate dynamic shopping cards paired with FTDP Warm Category Abandonment Pools.
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}>
              <label style={SAAS_LABEL_STYLE}>
                Catalog Name *
                <input required type="text" value={catName} onChange={(e) => setCatName(e.target.value)} placeholder="e.g. Spring Storefront Feed" style={SAAS_INPUT_STYLE} />
              </label>
              <label style={SAAS_LABEL_STYLE}>
                Platform
                <select value={catPlatform} onChange={(e) => setCatPlatform(e.target.value)} style={SAAS_INPUT_STYLE}>
                  <option value="shopify">Shopify CSV / Feed</option>
                  <option value="woocommerce">WooCommerce CSV</option>
                  <option value="custom_csv">Custom CSV</option>
                  <option value="json_feed">JSON Product Feed</option>
                </select>
              </label>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}>
              <label style={SAAS_LABEL_STYLE}>
                FTDP Warm Abandonment Pool
                <input type="text" value={catWarmPool} onChange={(e) => setCatWarmPool(e.target.value)} placeholder="running-shoes" style={SAAS_INPUT_STYLE} />
              </label>
              <label style={SAAS_LABEL_STYLE}>
                Remote Feed URL (optional https://)
                <input type="url" value={catFeedUrl} onChange={(e) => setCatFeedUrl(e.target.value)} placeholder="https://store.com/products.csv" style={SAAS_INPUT_STYLE} />
              </label>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <label style={{ fontSize: 12, color: "#93c5fd", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 5 }}>
                <Upload className="w-3.5 h-3.5" /> Upload Shopify/Woo CSV:
                <input type="file" accept=".csv,text/csv" onChange={handleCsvFileUpload} style={{ fontSize: 11.5 }} />
              </label>
              <button
                type="button"
                onClick={() => {
                  setCatCsvText(SAMPLE_SHOPIFY_CSV);
                  if (!catName) setCatName("Demo Running Storefront");
                }}
                style={{ fontSize: 11.5, color: "#6ee7b7", background: "transparent", border: "none", cursor: "pointer", fontWeight: 700 }}
              >
                Load Sample CSV
              </button>
            </div>

            <label style={SAAS_LABEL_STYLE}>
              CSV Products (Title, Variant Price, Image Src, URL, Type, Variant Inventory Qty)
              <textarea
                rows={4}
                value={catCsvText}
                onChange={(e) => setCatCsvText(e.target.value)}
                placeholder="Paste Shopify / WooCommerce CSV rows here…"
                style={{ ...SAAS_INPUT_STYLE, fontFamily: "monospace", fontSize: 11.5 }}
              />
            </label>

            <SaasButton type="submit" variant="primary" size="lg" accentBg="#34d399" accentColor="#06281c" disabled={busy}>
              <Plus className="w-4 h-4" /> Import Product Catalog
            </SaasButton>
          </form>

          <SaasCard style={{ background: "rgba(25, 12, 66, 0.94)", display: "grid", gap: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <h3 style={{ margin: 0, fontSize: 16, color: "#ffffff" }}>Imported Catalogs ({catalogs.length})</h3>
              <div style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 11.5, color: "#c9bce9" }}>
                DPA Budget $:
                <input type="number" min="10" value={dpaBudget} onChange={(e) => setDpaBudget(e.target.value)} style={{ ...SAAS_INPUT_STYLE, width: 72, padding: "4px 6px" }} />
                CPM $:
                <input type="number" step="0.5" min="0.5" value={dpaBid} onChange={(e) => setDpaBid(e.target.value)} style={{ ...SAAS_INPUT_STYLE, width: 64, padding: "4px 6px" }} />
              </div>
            </div>
            {catalogs.length === 0 ? (
              <p style={{ margin: 0, fontSize: 13, color: "#c9bce9" }}>
                No product catalogs imported yet. Click <strong>Load Sample CSV</strong> on the left to test zero-cookie Dynamic Shopping Ads in seconds.
              </p>
            ) : (
              <div style={{ display: "grid", gap: 12 }}>
                {catalogs.map((cat) => (
                  <div key={cat.id} style={{ ...SAAS_SUBCARD_STYLE, display: "grid", gap: 8 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      <div>
                        <strong style={{ color: "#ffffff", fontSize: 14.5 }}>{cat.name}</strong>
                        <div style={{ fontSize: 11.5, color: "#b8a8e8" }}>
                          {cat.platform} · {cat.inStockCount}/{cat.itemCount} in stock
                          {cat.warmAbandonmentCategory ? ` · Warm Pool: #${cat.warmAbandonmentCategory}` : ""}
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: 6 }}>
                        {cat.feedUrl ? (
                          <SaasButton variant="ghost" size="sm" disabled={busy} onClick={() => void handleSyncCatalog(cat.id)}>
                            <RefreshCw className="w-3.5 h-3.5" /> Sync
                          </SaasButton>
                        ) : null}
                        <SaasButton variant="danger" size="sm" disabled={busy} onClick={() => void handleDeleteCatalog(cat.id)}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </SaasButton>
                      </div>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))", gap: 8 }}>
                      {(cat.items || []).slice(0, 4).map((it) => {
                        const safeImg = sanitizeMediaUrl(it.imageUrl);
                        return (
                          <div key={it.sku} style={{ padding: 8, borderRadius: 8, background: "rgba(10, 5, 30, 0.72)", border: "1px solid rgba(139,114,214,0.22)", display: "grid", gap: 4 }}>
                            {safeImg ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={safeImg} alt={it.title} style={{ width: "100%", height: 64, objectFit: "cover", borderRadius: 6 }} />
                            ) : null}
                            <strong style={{ fontSize: 12, color: "#ffffff" }}>{it.title}</strong>
                            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5 }}>
                              <span style={{ color: "#6ee7b7", fontWeight: 700 }}>${it.priceUsdc.toFixed(2)}</span>
                              <SaasStatusBadge tone={it.inStock ? "active" : "paused"}>
                                {it.inStock ? "In Stock" : "Out"}
                              </SaasStatusBadge>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <SaasButton
                      variant="primary"
                      size="sm"
                      accentBg="#34d399"
                      accentColor="#06281c"
                      disabled={busy || cat.inStockCount === 0}
                      onClick={() => void handleGenerateDpa(cat)}
                    >
                      <Sparkles className="w-3.5 h-3.5" /> Generate Dynamic Shopping Ads (${dpaBudget} · ${dpaBid} CPM) →
                    </SaasButton>
                  </div>
                ))}
              </div>
            )}
          </SaasCard>
        </div>
      </div>
    );
  }

  // MODE: FORMAL 50/50 A/B SPLIT TESTS & CONVERSION LIFT EXPERIMENTS
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <SaasBanner variant="error" message={error} />
      <SaasBanner variant="success" message={notice} />

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 350px), 1fr))", gap: 16, alignItems: "start" }}>
        <form
          onSubmit={handleCreateExperiment}
          style={{ ...SAAS_FORM_CARD_STYLE, border: "1px solid rgba(167, 139, 250, 0.45)", padding: 20, gap: 11 }}
        >
          <h3 style={{ margin: 0, fontSize: 16, color: "#ffffff", display: "flex", alignItems: "center", gap: 6 }}>
            <FlaskConical className="w-4 h-4 text-violet-400" /> Launch 50/50 Split Test or Holdout Lift Study
          </h3>
          <p style={{ margin: 0, fontSize: 12.5, color: "#c9bce9" }}>
            Run formal randomized A vs. B Audience, Bid Strategy, or Conversion Lift experiments with exact two-proportion Z-test p-values &amp; confidence intervals.
          </p>
          <label style={SAAS_LABEL_STYLE}>
            Experiment Name *
            <input required type="text" value={expName} onChange={(e) => setExpName(e.target.value)} placeholder="e.g. Deep Readers vs Broad Network Lift" style={SAAS_INPUT_STYLE} />
          </label>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8 }}>
            <label style={SAAS_LABEL_STYLE}>
              Test Type
              <select value={expType} onChange={(e) => setExpType(e.target.value)} style={SAAS_INPUT_STYLE}>
                <option value="audience_split">Audience A vs B</option>
                <option value="bid_split">Bid Strategy A vs B</option>
                <option value="creative_split">Creative A vs B</option>
                <option value="holdout_lift">Holdout Lift Study</option>
              </select>
            </label>
            <label style={SAAS_LABEL_STYLE}>
              Primary KPI
              <select value={expMetric} onChange={(e) => setExpMetric(e.target.value)} style={SAAS_INPUT_STYLE}>
                <option value="conversions">Conversions</option>
                <option value="ctr">Verified CTR</option>
                <option value="cpa">CPA Efficiency</option>
                <option value="roas">Verified ROAS</option>
              </select>
            </label>
            <label style={SAAS_LABEL_STYLE}>
              Split % (A/B)
              <input type="number" min="10" max="90" value={expSplit} onChange={(e) => setExpSplit(e.target.value)} style={SAAS_INPUT_STYLE} />
            </label>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8 }}>
            <label style={SAAS_LABEL_STYLE}>
              Cell A (Control) Label
              <input type="text" value={expControlLabel} onChange={(e) => setExpControlLabel(e.target.value)} style={SAAS_INPUT_STYLE} />
            </label>
            <label style={SAAS_LABEL_STYLE}>
              Cell B (Challenger) Label
              <input type="text" value={expVariantLabel} onChange={(e) => setExpVariantLabel(e.target.value)} style={SAAS_INPUT_STYLE} />
            </label>
          </div>
          {campaigns.length > 0 ? (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8 }}>
              <label style={SAAS_LABEL_STYLE}>
                Link Control Campaign (opt.)
                <select value={expControlCamp} onChange={(e) => setExpControlCamp(e.target.value)} style={SAAS_INPUT_STYLE}>
                  <option value="">Manual / Custom Cell</option>
                  {campaigns.map((c) => (
                    <option key={c.campaignId} value={c.campaignId}>{c.title}</option>
                  ))}
                </select>
              </label>
              <label style={SAAS_LABEL_STYLE}>
                Link Variant Campaign (opt.)
                <select value={expVariantCamp} onChange={(e) => setExpVariantCamp(e.target.value)} style={SAAS_INPUT_STYLE}>
                  <option value="">Manual / Custom Cell</option>
                  {campaigns.map((c) => (
                    <option key={c.campaignId} value={c.campaignId}>{c.title}</option>
                  ))}
                </select>
              </label>
            </div>
          ) : null}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8 }}>
            <div style={{ padding: 8, borderRadius: 8, background: "rgba(10,5,30,0.65)", display: "grid", gap: 6 }}>
              <span style={{ fontSize: 11, fontWeight: 800, color: "#93c5fd" }}>CELL A OBSERVED / SEED</span>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                <label style={SAAS_LABEL_STYLE}>Imps <input type="number" min="0" value={expImpsA} onChange={(e) => setExpImpsA(e.target.value)} style={SAAS_INPUT_STYLE} /></label>
                <label style={SAAS_LABEL_STYLE}>Conv <input type="number" min="0" value={expConvA} onChange={(e) => setExpConvA(e.target.value)} style={SAAS_INPUT_STYLE} /></label>
              </div>
            </div>
            <div style={{ padding: 8, borderRadius: 8, background: "rgba(10,5,30,0.65)", display: "grid", gap: 6 }}>
              <span style={{ fontSize: 11, fontWeight: 800, color: "#6ee7b7" }}>CELL B OBSERVED / SEED</span>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                <label style={SAAS_LABEL_STYLE}>Imps <input type="number" min="0" value={expImpsB} onChange={(e) => setExpImpsB(e.target.value)} style={SAAS_INPUT_STYLE} /></label>
                <label style={SAAS_LABEL_STYLE}>Conv <input type="number" min="0" value={expConvB} onChange={(e) => setExpConvB(e.target.value)} style={SAAS_INPUT_STYLE} /></label>
              </div>
            </div>
          </div>
          <SaasButton type="submit" variant="primary" size="lg" accentBg="#a78bfa" accentColor="#120533" disabled={busy}>
            <Plus className="w-4 h-4" /> Create Split Test Experiment
          </SaasButton>
        </form>

        <SaasCard style={{ background: "rgba(25, 12, 66, 0.94)", display: "grid", gap: 12 }}>
          <h3 style={{ margin: 0, fontSize: 16, color: "#ffffff", display: "flex", alignItems: "center", gap: 6 }}>
            <BarChart3 className="w-4 h-4 text-violet-400" /> Active Split Tests &amp; Significance ({experiments.length})
          </h3>
          {experiments.length === 0 ? (
            <p style={{ margin: 0, fontSize: 13, color: "#c9bce9" }}>
              No formal split tests yet. Create a 50/50 Audience or Lift study on the left to measure statistical significance (`p &lt; 0.05`).
            </p>
          ) : (
            <div style={{ display: "grid", gap: 12 }}>
              {experiments.map((exp) => {
                const st = exp.stats;
                return (
                  <div
                    key={exp.id}
                    style={{
                      ...SAAS_SUBCARD_STYLE,
                      border: st.statisticallySignificant ? "1px solid rgba(52, 211, 153, 0.55)" : undefined,
                      display: "grid",
                      gap: 8,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      <div>
                        <strong style={{ color: "#ffffff", fontSize: 14.5 }}>{exp.name}</strong>
                        <div style={{ fontSize: 11.5, color: "#b8a8e8" }}>
                          {exp.experimentType} · {exp.splitRatioPct}/{100 - exp.splitRatioPct} split · KPI: {exp.primaryMetric}
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: 6 }}>
                        <SaasStatusBadge tone={st.statisticallySignificant ? "active" : "info"}>
                          {st.statisticallySignificant
                            ? `Winner: Cell ${st.winner} (${st.confidencePct}% conf)`
                            : `Inconclusive (${st.confidencePct}% conf)`}
                        </SaasStatusBadge>
                        <SaasStatusBadge tone={exp.status === "completed" ? "neutral" : "active"}>
                          {exp.status}
                        </SaasStatusBadge>
                      </div>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, fontSize: 12 }}>
                      <div style={{ padding: 8, borderRadius: 8, background: "rgba(10,5,30,0.65)" }}>
                        <div style={{ color: "#93c5fd", fontWeight: 700 }}>{exp.controlLabel}</div>
                        <div style={{ color: "#ffffff", fontSize: 16, fontWeight: 800 }}>{st.rateAPct}%</div>
                        <div style={{ color: "#9f92c8" }}>{st.conversionsA} / {st.impressionsA.toLocaleString()}</div>
                      </div>
                      <div style={{ padding: 8, borderRadius: 8, background: "rgba(10,5,30,0.65)" }}>
                        <div style={{ color: "#6ee7b7", fontWeight: 700 }}>{exp.variantLabel}</div>
                        <div style={{ color: "#ffffff", fontSize: 16, fontWeight: 800 }}>{st.rateBPct}%</div>
                        <div style={{ color: "#9f92c8" }}>{st.conversionsB} / {st.impressionsB.toLocaleString()}</div>
                      </div>
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, fontSize: 12, color: "#d8ccec" }}>
                      <span>
                        Lift: <strong style={{ color: st.liftPct >= 0 ? "#6ee7b7" : "#fca5a5" }}>{st.liftPct >= 0 ? "+" : ""}{st.liftPct}%</strong> · Z = {st.zScore} · p = {st.pValue}
                      </span>
                      <div style={{ display: "flex", gap: 6 }}>
                        <SaasButton variant="ghost" size="sm" disabled={busy} onClick={() => void handleConcludeExperiment(exp)}>
                          <CheckCircle2 className="w-3.5 h-3.5" /> {exp.status === "completed" ? "Reopen" : "Conclude"}
                        </SaasButton>
                        <SaasButton variant="danger" size="sm" disabled={busy} onClick={() => void handleDeleteExperiment(exp.id)}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </SaasButton>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </SaasCard>
      </div>
    </div>
  );
}
