"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchCreatorBindings, setCreatorBindings } from "@/lib/marketAnalytics";
import { parseCreatorBindingsDraft } from "@/lib/security";

export default function OperatorCreatorBindingsSection() {
  const [bindings, setBindings] = useState<Record<string, string>>({});
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      const data = await fetchCreatorBindings();
      setBindings(data);
      setDraft(
        Object.entries(data)
          .map(([wallet, publisherId]) => `${wallet}:${publisherId}`)
          .join("\n")
      );
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const save = async () => {
    setBusy(true);
    setError("");
    try {
      const { bindings: parsed, errors } = parseCreatorBindingsDraft(draft);
      if (errors.length > 0) {
        setError(errors.join("; "));
        return;
      }
      const saved = await setCreatorBindings(parsed);
      setBindings(saved);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mt-10 rounded border border-slate-700 bg-slate-900/40 p-4">
      <h2 className="text-lg font-medium text-slate-200 mb-2">
        Creator wallet bindings (Solana)
      </h2>
      <p className="text-sm text-slate-400 mb-4 max-w-2xl">
        Map creator Solana Base58 wallets (case-sensitive) to publisher ids for
        JWT sign-in with{" "}
        <code className="text-violet-300">requested_role: creator</code>. One
        per line:
        <code className="block mt-1 text-xs text-slate-500">
          6NSU4y7nZggS6xSj9k6ChFgyU2DyTBZpVCq74wjg2hKY:pub_your_publisher_id
        </code>
      </p>
      {error && (
        <div
          className="mb-3 rounded border border-red-500/40 bg-red-950/30 px-3 py-2 text-sm text-red-200"
          role="alert"
        >
          {error}
        </div>
      )}
      <textarea
        className="w-full min-h-[120px] rounded bg-slate-800 px-3 py-2 text-sm font-mono text-slate-200"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        placeholder="6NSU4y7nZggS6xSj9k6ChFgyU2DyTBZpVCq74wjg2hKY:pub_topnews_network"
      />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={() => void save()}
          className="text-sm px-4 py-2 rounded bg-violet-600 text-white hover:bg-violet-500 disabled:opacity-50"
        >
          {busy ? "Saving..." : "Save bindings"}
        </button>
        <span className="text-xs text-slate-500">
          {Object.keys(bindings).length} bound wallets
        </span>
      </div>
    </section>
  );
}
