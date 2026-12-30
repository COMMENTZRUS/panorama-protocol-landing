"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSelector } from "react-redux";
import { StoreStateType } from "@/types/store";
import {
  fetchCampaigns,
  fetchCreatives,
  fetchLineItems,
  fetchOffers,
  fetchPlacements,
  createLineItem,
  createPlacement,
  patchCampaign,
  patchLineItem,
  patchPlacement,
  type CampaignRecord,
  type CreateLineItemInput,
  type CreatePlacementInput,
  type CreativeRecord,
  type LineItemRecord,
  type OfferRecord,
  type PlacementRecord,
} from "@/lib/marketAnalytics";
import OperatorCreativesSection from "./OperatorCreativesSection";
import OperatorCreatorBindingsSection from "./OperatorCreatorBindingsSection";

const AD_TYPES = ["static", "video", "dynamic"] as const;

export default function OperatorContent() {
  const { isConnected, isAuth } = useSelector((s: StoreStateType) => s.auth);
  const [placements, setPlacements] = useState<PlacementRecord[]>([]);
  const [campaigns, setCampaigns] = useState<CampaignRecord[]>([]);
  const [creatives, setCreatives] = useState<CreativeRecord[]>([]);
  const [lineItems, setLineItems] = useState<LineItemRecord[]>([]);
  const [offers, setOffers] = useState<OfferRecord[]>([]);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadedOnce, setLoadedOnce] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [showCreateLineItem, setShowCreateLineItem] = useState(false);
  const [lineItemForm, setLineItemForm] = useState<CreateLineItemInput>({
    id: "",
    placementId: "",
    campaignId: "",
    creativeId: "",
    bid: 2.5,
    status: "active",
    publisherId: "",
  });
  const [createForm, setCreateForm] = useState<CreatePlacementInput>({
    id: "",
    name: "",
    publisherId: "",
    format: "display",
    acceptedAdTypes: ["static"],
    lifecycleStatus: "draft",
    floorOverride: 0,
    allowlistCampaignIds: [],
    blocklistCampaignIds: [],
  });

  const load = useCallback(async () => {
    if (!isConnected || !isAuth) return;
    setLoading(true);
    setError("");
    try {
      const [p, c, cr, li, o] = await Promise.all([
        fetchPlacements(),
        fetchCampaigns(),
        fetchCreatives(),
        fetchLineItems(),
        fetchOffers(),
      ]);
      setPlacements(p);
      setCampaigns(c);
      setCreatives(cr);
      setLineItems(li);
      setOffers(o);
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

  if (!isConnected || !isAuth) {
    return (
      <div className="max-w-2xl mx-auto rounded border border-amber-500/40 bg-amber-950/30 p-6 text-center text-slate-200">
        Connect wallet and complete sign-in to manage placements and campaigns.
        <div className="mt-4">
          <Link href="/marketplace" className="text-sky-400 hover:underline">
            Home
          </Link>
        </div>
      </div>
    );
  }

  const submitCreateLineItem = async () => {
    setBusyId("create-li");
    setError("");
    try {
      const created = await createLineItem({
        ...lineItemForm,
        id: lineItemForm.id?.trim() || undefined,
        publisherId: lineItemForm.publisherId?.trim() || null,
      });
      setLineItems((prev) => [...prev, created]);
      setShowCreateLineItem(false);
      setLineItemForm({
        id: "",
        placementId: "",
        campaignId: "",
        creativeId: "",
        bid: 2.5,
        status: "active",
        publisherId: "",
      });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusyId(null);
    }
  };

  const submitCreate = async () => {
    setBusyId("create");
    setError("");
    try {
      const created = await createPlacement({
        ...createForm,
        id: (createForm.id ?? "").trim() || undefined,
        publisherId: (createForm.publisherId ?? "").trim() || null,
        allowlistCampaignIds: (createForm.allowlistCampaignIds ?? []).filter(Boolean),
        blocklistCampaignIds: (createForm.blocklistCampaignIds ?? []).filter(Boolean),
      });
      setPlacements((prev) => [...prev, created]);
      setShowCreate(false);
      setCreateForm({
        id: "",
        name: "",
        publisherId: "",
        format: "display",
        acceptedAdTypes: ["static"],
        lifecycleStatus: "draft",
        floorOverride: 0,
        allowlistCampaignIds: [],
        blocklistCampaignIds: [],
      });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-100">Operator</h1>
          <p className="text-slate-400 text-sm mt-1">
            Placement lifecycle, line items (creative → placement), floors, allowlists, and campaign book.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="bg-slate-700 hover:bg-slate-600 px-4 py-2 rounded text-sm text-white"
          >
            {showCreate ? "Cancel" : "New placement"}
          </button>
          <button
            type="button"
            onClick={() => load()}
            className="bg-violet-600 hover:bg-violet-500 px-4 py-2 rounded text-sm text-white"
          >
            Refresh
          </button>
        </div>
      </div>
      {error ? <div className="text-red-300 text-sm">{error}</div> : null}

      {showCreate ? (
        <section className="rounded border border-violet-400/30 bg-violet-950/25 p-4 space-y-3">
          <h2 className="text-sm font-semibold text-slate-200">Create placement</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs text-slate-400">
              ID (optional — server generates if empty)
              <input
                className="mt-1 w-full bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm text-slate-100"
                value={createForm.id ?? ""}
                onChange={(e) => setCreateForm((f) => ({ ...f, id: e.target.value }))}
              />
            </label>
            <label className="text-xs text-slate-400">
              Name
              <input
                className="mt-1 w-full bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm text-slate-100"
                value={createForm.name}
                onChange={(e) => setCreateForm((f) => ({ ...f, name: e.target.value }))}
              />
            </label>
            <label className="text-xs text-slate-400">
              Publisher ID
              <input
                className="mt-1 w-full bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm text-slate-100 font-mono"
                value={createForm.publisherId ?? ""}
                onChange={(e) => setCreateForm((f) => ({ ...f, publisherId: e.target.value }))}
              />
            </label>
            <label className="text-xs text-slate-400">
              Floor override (bid min)
              <input
                type="number"
                min={0}
                step={0.01}
                className="mt-1 w-full bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm text-slate-100"
                value={createForm.floorOverride ?? 0}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  if (!Number.isFinite(n) || n < 0) return;
                  setCreateForm((f) => ({ ...f, floorOverride: n }));
                }}
              />
            </label>
          </div>
          <div className="flex flex-wrap gap-3 text-xs text-slate-300">
            {AD_TYPES.map((t) => {
              const accepted = createForm.acceptedAdTypes ?? [];
              return (
                <label key={t} className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={accepted.includes(t)}
                    onChange={(e) =>
                      setCreateForm((f) => {
                        const prev = f.acceptedAdTypes ?? [];
                        return {
                          ...f,
                          acceptedAdTypes: e.target.checked
                            ? Array.from(new Set([...prev, t]))
                            : prev.filter((x) => x !== t),
                        };
                      })
                    }
                  />
                  {t}
                </label>
              );
            })}
          </div>
          <label className="block text-xs text-slate-400">
            Allowlist campaign IDs (comma-separated)
            <input
              className="mt-1 w-full bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm text-slate-100 font-mono"
              value={(createForm.allowlistCampaignIds ?? []).join(", ")}
              onChange={(e) =>
                setCreateForm((f) => ({
                  ...f,
                  allowlistCampaignIds: e.target.value.split(",").map((s) => s.trim()).filter(Boolean),
                }))
              }
            />
          </label>
          <button
            type="button"
            disabled={busyId === "create" || !createForm.name.trim()}
            onClick={() => void submitCreate()}
            className="text-sm px-3 py-1.5 rounded bg-violet-600 text-white hover:bg-violet-500 disabled:opacity-50"
          >
            {busyId === "create" ? "Creating…" : "Create placement"}
          </button>
        </section>
      ) : null}

      <OperatorCreativesSection
        creatives={creatives}
        campaigns={campaigns}
        busyId={busyId}
        onBusy={setBusyId}
        onError={setError}
        onCreated={(created) => setCreatives((prev) => [...prev, created])}
      />

      <OperatorCreatorBindingsSection />

      <section>
        <h2 className="text-lg font-medium text-slate-200 mb-3">Placements</h2>
        <div className="overflow-x-auto rounded border border-violet-400/25 bg-violet-950/20">
          <table className="min-w-full text-left text-sm text-slate-200">
            <caption className="sr-only">Operator placements lifecycle, floor, ad types, and allowlists</caption>
            <thead className="border-b border-violet-400/20 text-slate-300 text-xs uppercase">
              <tr>
                <th scope="col" className="px-3 py-2">Placement</th>
                <th scope="col" className="px-3 py-2">Lifecycle</th>
                <th scope="col" className="px-3 py-2">Floor</th>
                <th scope="col" className="px-3 py-2">Ad types</th>
                <th scope="col" className="px-3 py-2">Allowlist</th>
              </tr>
            </thead>
            <tbody>
              {loading && !loadedOnce ? (
                <tr>
                  <td colSpan={5} className="px-3 py-4 text-center text-slate-400">
                    Loading placements…
                  </td>
                </tr>
              ) : placements.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-3 py-4 text-center text-slate-400">
                    No placements yet.
                  </td>
                </tr>
              ) : (
                placements.map((p) => (
                  <PlacementRow
                    key={p.id}
                    placement={p}
                    busy={busyId === p.id}
                    onBusy={setBusyId}
                    onError={setError}
                    onUpdated={(next) => setPlacements((prev) => prev.map((x) => (x.id === p.id ? next : x)))}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <h2 className="text-lg font-medium text-slate-200">Line items</h2>
          <button
            type="button"
            onClick={() => setShowCreateLineItem((v) => !v)}
            className="text-sm px-3 py-1.5 rounded bg-slate-700 text-white hover:bg-slate-600"
          >
            {showCreateLineItem ? "Cancel" : "New line item"}
          </button>
        </div>
        {showCreateLineItem ? (
          <section className="rounded border border-violet-400/30 bg-violet-950/25 p-4 space-y-3 mb-4">
            <h3 className="text-sm font-semibold text-slate-200">Associate creative with placement</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs text-slate-400">
                ID (optional)
                <input
                  className="mt-1 w-full bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm text-slate-100 font-mono"
                  value={lineItemForm.id}
                  onChange={(e) => setLineItemForm((f) => ({ ...f, id: e.target.value }))}
                />
              </label>
              <label className="text-xs text-slate-400">
                Bid (CPM)
                <input
                  type="number"
                  min={0}
                  step={0.01}
                  className="mt-1 w-full bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm text-slate-100"
                  value={lineItemForm.bid}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    if (!Number.isFinite(n) || n < 0) return;
                    setLineItemForm((f) => ({ ...f, bid: n }));
                  }}
                />
              </label>
              <label className="text-xs text-slate-400 sm:col-span-2">
                Placement
                <select
                  className="mt-1 w-full bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm text-slate-100"
                  value={lineItemForm.placementId}
                  onChange={(e) => setLineItemForm((f) => ({ ...f, placementId: e.target.value }))}
                >
                  <option value="">Select placement…</option>
                  {placements.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.id})
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs text-slate-400">
                Campaign
                <select
                  className="mt-1 w-full bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm text-slate-100"
                  value={lineItemForm.campaignId}
                  onChange={(e) => setLineItemForm((f) => ({ ...f, campaignId: e.target.value }))}
                >
                  <option value="">Select campaign…</option>
                  {campaigns.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.id})
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs text-slate-400">
                Creative
                <select
                  className="mt-1 w-full bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm text-slate-100"
                  value={lineItemForm.creativeId}
                  onChange={(e) => setLineItemForm((f) => ({ ...f, creativeId: e.target.value }))}
                >
                  <option value="">Select creative…</option>
                  {creatives.map((cr) => (
                    <option key={cr.id} value={cr.id}>
                      {cr.title || cr.id} ({cr.adType || "static"})
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs text-slate-400">
                Publisher ID (optional scope)
                <input
                  className="mt-1 w-full bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm text-slate-100 font-mono"
                  value={lineItemForm.publisherId || ""}
                  onChange={(e) => setLineItemForm((f) => ({ ...f, publisherId: e.target.value }))}
                />
              </label>
            </div>
            <button
              type="button"
              disabled={
                busyId === "create-li" ||
                !lineItemForm.placementId ||
                !lineItemForm.campaignId ||
                !lineItemForm.creativeId
              }
              onClick={() => void submitCreateLineItem()}
              className="text-sm px-3 py-1.5 rounded bg-violet-600 text-white hover:bg-violet-500 disabled:opacity-50"
            >
              {busyId === "create-li" ? "Creating…" : "Create line item"}
            </button>
          </section>
        ) : null}
        <div className="overflow-x-auto rounded border border-violet-400/25 bg-violet-950/20">
          <table className="min-w-full text-left text-sm text-slate-200">
            <caption className="sr-only">Operator line items linking creatives to placements and offers</caption>
            <thead className="border-b border-violet-400/20 text-slate-300 text-xs uppercase">
              <tr>
                <th scope="col" className="px-3 py-2">Line item</th>
                <th scope="col" className="px-3 py-2">Placement</th>
                <th scope="col" className="px-3 py-2">Campaign / creative</th>
                <th scope="col" className="px-3 py-2">Bid</th>
                <th scope="col" className="px-3 py-2">Status</th>
                <th scope="col" className="px-3 py-2">Offer</th>
              </tr>
            </thead>
            <tbody>
              {loading && !loadedOnce ? (
                <tr>
                  <td colSpan={6} className="px-3 py-4 text-center text-slate-400">
                    Loading line items…
                  </td>
                </tr>
              ) : lineItems.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-3 py-4 text-center text-slate-400">
                    No line items yet.
                  </td>
                </tr>
              ) : (
                lineItems.map((li) => (
                  <LineItemRow
                    key={li.id}
                    lineItem={li}
                    placements={placements}
                    campaigns={campaigns}
                    creatives={creatives}
                    offers={offers}
                    busy={busyId === li.id}
                    onBusy={setBusyId}
                    onError={setError}
                    onUpdated={(next) => setLineItems((prev) => prev.map((x) => (x.id === li.id ? next : x)))}
                    onOffersChanged={setOffers}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="text-lg font-medium text-slate-200 mb-3">Campaigns</h2>
        <div className="overflow-x-auto rounded border border-violet-400/25 bg-violet-950/20">
          <table className="min-w-full text-left text-sm text-slate-200">
            <caption className="sr-only">Operator campaign book with budget, spend, and target CPA</caption>
            <thead className="border-b border-violet-400/20 text-slate-300 text-xs uppercase">
              <tr>
                <th scope="col" className="px-3 py-2">Campaign</th>
                <th scope="col" className="px-3 py-2">Status</th>
                <th scope="col" className="px-3 py-2 text-right">Budget</th>
                <th scope="col" className="px-3 py-2 text-right">Spend</th>
                <th scope="col" className="px-3 py-2 text-right">Target CPA</th>
                <th scope="col" className="px-3 py-2">Save</th>
              </tr>
            </thead>
            <tbody>
              {loading && !loadedOnce ? (
                <tr>
                  <td colSpan={6} className="px-3 py-4 text-center text-slate-400">
                    Loading campaigns…
                  </td>
                </tr>
              ) : campaigns.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-3 py-4 text-center text-slate-400">
                    No campaigns yet.
                  </td>
                </tr>
              ) : (
                campaigns.map((c) => (
                  <CampaignRow key={c.id} initial={c} onError={setError} onSaved={(u) => setCampaigns((prev) => prev.map((x) => (x.id === u.id ? u : x)))} />
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <p className="text-xs text-slate-400">
        Analytics:{" "}
        <Link href="/marketplace/analytics" className="text-sky-400 hover:underline">
          /marketplace/analytics
        </Link>
      </p>
    </div>
  );
}

function PlacementRow({
  placement,
  busy,
  onBusy,
  onError,
  onUpdated,
}: {
  placement: PlacementRecord;
  busy: boolean;
  onBusy: (id: string | null) => void;
  onError: (m: string) => void;
  onUpdated: (p: PlacementRecord) => void;
}) {
  const [floor, setFloor] = useState(String(placement.floorOverride ?? 0));
  const [allowlist, setAllowlist] = useState((placement.allowlistCampaignIds || []).join(", "));

  useEffect(() => {
    setFloor(String(placement.floorOverride ?? 0));
    setAllowlist((placement.allowlistCampaignIds || []).join(", "));
  }, [placement]);

  const savePolicy = async () => {
    onBusy(placement.id);
    onError("");
    try {
      const floorVal = Number(floor);
      if (!Number.isFinite(floorVal) || floorVal < 0) {
        throw new Error("Floor override must be a non-negative number.");
      }
      const next = await patchPlacement(placement.id, {
        floorOverride: floorVal,
        allowlistCampaignIds: allowlist.split(",").map((s) => s.trim()).filter(Boolean),
      });
      onUpdated(next);
    } catch (e: unknown) {
      onError(e instanceof Error ? e.message : String(e));
    } finally {
      onBusy(null);
    }
  };

  return (
    <tr className="border-b border-violet-400/10 align-top">
      <td className="px-3 py-2">
        <div className="font-medium">{placement.name}</div>
        <div className="text-xs font-mono text-slate-400">{placement.id}</div>
        <div className="text-xs text-slate-400">{placement.publisherId || "—"}</div>
      </td>
      <td className="px-3 py-2">
        <select
          className="bg-slate-900 border border-slate-600 rounded px-2 py-1 text-xs"
          value={placement.lifecycleStatus}
          disabled={busy}
          onChange={async (ev) => {
            onBusy(placement.id);
            try {
              const next = await patchPlacement(placement.id, { lifecycleStatus: ev.target.value });
              onUpdated(next);
            } catch (err: unknown) {
              onError(err instanceof Error ? err.message : String(err));
            } finally {
              onBusy(null);
            }
          }}
        >
          {["draft", "active", "suspended"].map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </td>
      <td className="px-3 py-2">
        <input
          className="w-20 bg-slate-900 border border-slate-600 rounded px-2 py-1 text-xs text-right tabular-nums"
          value={floor}
          onChange={(e) => setFloor(e.target.value)}
        />
        <button type="button" disabled={busy} onClick={() => void savePolicy()} className="ml-1 text-[10px] text-violet-300 hover:underline">
          save
        </button>
      </td>
      <td className="px-3 py-2 text-xs font-mono text-slate-400">
        {(placement.acceptedAdTypes || []).join(", ") || placement.format}
      </td>
      <td className="px-3 py-2">
        <input
          className="w-full min-w-[140px] bg-slate-900 border border-slate-600 rounded px-2 py-1 text-xs font-mono"
          value={allowlist}
          onChange={(e) => setAllowlist(e.target.value)}
          placeholder="cmp_1, cmp_2"
        />
      </td>
    </tr>
  );
}

function LineItemRow({
  lineItem,
  placements,
  campaigns,
  creatives,
  offers,
  busy,
  onBusy,
  onError,
  onUpdated,
  onOffersChanged,
}: {
  lineItem: LineItemRecord;
  placements: PlacementRecord[];
  campaigns: CampaignRecord[];
  creatives: CreativeRecord[];
  offers: OfferRecord[];
  busy: boolean;
  onBusy: (id: string | null) => void;
  onError: (m: string) => void;
  onUpdated: (li: LineItemRecord) => void;
  onOffersChanged: (offers: OfferRecord[]) => void;
}) {
  const [bid, setBid] = useState(String(lineItem.bid ?? 1));
  const [status, setStatus] = useState(lineItem.status || "active");
  const [offerId, setOfferId] = useState(lineItem.offerId || "");

  useEffect(() => {
    setBid(String(lineItem.bid ?? 1));
    setStatus(lineItem.status || "active");
    setOfferId(lineItem.offerId || "");
  }, [lineItem]);

  const placementName = placements.find((p) => p.id === lineItem.placementId)?.name || lineItem.placementId;
  const campaignName = campaigns.find((c) => c.id === lineItem.campaignId)?.name || lineItem.campaignId;
  const creativeTitle = creatives.find((c) => c.id === lineItem.creativeId)?.title || lineItem.creativeId;
  const linkedOffer = offers.find((o) => o.id === lineItem.offerId || o.lineItemId === lineItem.id);

  const save = async () => {
    onBusy(lineItem.id);
    onError("");
    try {
      const bidVal = Number(bid);
      if (!Number.isFinite(bidVal) || bidVal < 0) {
        throw new Error("Bid must be a non-negative number.");
      }
      const next = await patchLineItem(lineItem.id, {
        bid: bidVal,
        status,
        offerId: offerId.trim() || null,
      });
      onUpdated(next);
      const refreshed = await fetchOffers();
      onOffersChanged(refreshed);
    } catch (e: unknown) {
      onError(e instanceof Error ? e.message : String(e));
    } finally {
      onBusy(null);
    }
  };

  return (
    <tr className="border-b border-violet-400/10 align-top">
      <td className="px-3 py-2">
        <div className="font-mono text-xs text-slate-300">{lineItem.id}</div>
        {lineItem.publisherId ? (
          <div className="text-[10px] text-slate-400">pub: {lineItem.publisherId}</div>
        ) : null}
      </td>
      <td className="px-3 py-2">
        <div className="text-sm">{placementName}</div>
        <div className="text-xs font-mono text-slate-400">{lineItem.placementId}</div>
      </td>
      <td className="px-3 py-2 text-xs">
        <div>{campaignName}</div>
        <div className="text-slate-400 font-mono">{lineItem.campaignId}</div>
        <div className="mt-1">{creativeTitle}</div>
        <div className="text-slate-400 font-mono">{lineItem.creativeId}</div>
      </td>
      <td className="px-3 py-2">
        <input
          className="w-20 bg-slate-900 border border-slate-600 rounded px-2 py-1 text-xs text-right tabular-nums"
          value={bid}
          onChange={(e) => setBid(e.target.value)}
        />
      </td>
      <td className="px-3 py-2">
        <select
          className="bg-slate-900 border border-slate-600 rounded px-2 py-1 text-xs"
          value={status}
          disabled={busy}
          onChange={(e) => setStatus(e.target.value)}
        >
          {["active", "paused"].map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={busy}
          onClick={() => void save()}
          className="ml-1 text-[10px] text-violet-300 hover:underline"
        >
          save
        </button>
      </td>
      <td className="px-3 py-2">
        {linkedOffer ? (
          <div className="text-[10px] font-mono text-emerald-300/90 truncate max-w-[120px]" title={linkedOffer.id}>
            {linkedOffer.title || linkedOffer.id.slice(0, 10)}
          </div>
        ) : null}
        <select
          className="mt-1 w-full min-w-[120px] bg-slate-900 border border-slate-600 rounded px-1 py-0.5 text-[10px] font-mono"
          value={offerId}
          disabled={busy}
          onChange={(e) => setOfferId(e.target.value)}
        >
          <option value="">— none —</option>
          {offers.map((o) => (
            <option key={o.id} value={o.id}>
              {(o.title || o.id).slice(0, 24)}
            </option>
          ))}
        </select>
      </td>
    </tr>
  );
}

function CampaignRow({
  initial,
  onError,
  onSaved,
}: {
  initial: CampaignRecord;
  onError: (m: string) => void;
  onSaved: (c: CampaignRecord) => void;
}) {
  const [budget, setBudget] = useState(String(initial.budget));
  const [spend, setSpend] = useState(String(initial.spend));
  const [targetCpa, setTargetCpa] = useState(String(initial.targetCpa));
  const [status, setStatus] = useState(initial.status);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setBudget(String(initial.budget));
    setSpend(String(initial.spend));
    setTargetCpa(String(initial.targetCpa));
    setStatus(initial.status);
  }, [initial]);

  const save = async () => {
    setSaving(true);
    onError("");
    try {
      const budgetVal = Number(budget);
      const spendVal = Number(spend);
      const targetCpaVal = Number(targetCpa);
      if (
        !Number.isFinite(budgetVal) || budgetVal < 0 ||
        !Number.isFinite(spendVal) || spendVal < 0 ||
        !Number.isFinite(targetCpaVal) || targetCpaVal < 0
      ) {
        throw new Error("Budget, spend, and target CPA must be non-negative numbers.");
      }
      const updated = await patchCampaign(initial.id, {
        budget: budgetVal,
        spend: spendVal,
        targetCpa: targetCpaVal,
        status,
      });
      onSaved(updated);
    } catch (e: unknown) {
      onError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <tr className="border-b border-violet-400/10">
      <td className="px-3 py-2">
        <div className="font-medium">{initial.name}</div>
        <div className="text-xs font-mono text-slate-400">{initial.id}</div>
      </td>
      <td className="px-3 py-2">
        <select
          className="bg-slate-900 border border-slate-600 rounded px-2 py-1 text-xs w-full max-w-[120px]"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          {["active", "paused"].map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </td>
      <td className="px-3 py-2 text-right">
        <input
          className="w-24 bg-slate-900 border border-slate-600 rounded px-2 py-1 text-xs text-right tabular-nums"
          value={budget}
          onChange={(e) => setBudget(e.target.value)}
        />
      </td>
      <td className="px-3 py-2 text-right">
        <input
          className="w-24 bg-slate-900 border border-slate-600 rounded px-2 py-1 text-xs text-right tabular-nums"
          value={spend}
          onChange={(e) => setSpend(e.target.value)}
        />
      </td>
      <td className="px-3 py-2 text-right">
        <input
          className="w-24 bg-slate-900 border border-slate-600 rounded px-2 py-1 text-xs text-right tabular-nums"
          value={targetCpa}
          onChange={(e) => setTargetCpa(e.target.value)}
        />
      </td>
      <td className="px-3 py-2">
        <button
          type="button"
          disabled={saving}
          onClick={save}
          className="text-xs px-2 py-1 rounded bg-violet-600 text-white hover:bg-violet-500 disabled:opacity-50"
        >
          {saving ? "…" : "Save"}
        </button>
      </td>
    </tr>
  );
}
