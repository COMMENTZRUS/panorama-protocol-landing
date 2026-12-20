"use client";

import { useState } from "react";
import Link from "next/link";
import { getApiBaseUrl } from "@/lib/security";

export default function SdkDemoPage() {
  const [selectedType, setSelectedType] = useState<"impression" | "click">("impression");
  const apiBase = getApiBaseUrl();

  const samplePayload = {
    type: selectedType,
    slotId: "sdk-demo-slot",
    publisherId: "sdk-demo-publisher",
    adType: "static",
    correlationId: "<optional-uuid>",
    timestamp: "<ISO-8601-UTC within 5m past / 60s future>",
    campaignId: "campaign-demo-1",
    context: { page: "/sdk-demo" },
  };

  const signingSnippet = `import crypto from "node:crypto";

// Sign the exact JSON.stringify(payload) string with your server-only HMAC key
const body = JSON.stringify(payload);
const signature = crypto
  .createHmac("sha256", process.env.PANORAMA_SERVER_HMAC_KEY!)
  .update(body)
  .digest("hex");

await fetch("${apiBase || "https://panorama-market-api-production.up.railway.app"}/ingestion/events", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "x-panorama-signature": signature,
  },
  body,
});`;

  return (
    <main className="min-h-screen w-full min-w-0 max-w-full overflow-x-hidden bg-main_background text-slate-100 p-4 sm:p-8">
      <h1 className="text-2xl font-semibold mb-2">Panorama SDK Demo</h1>
      <p className="text-slate-300 mb-3 max-w-2xl">
        For server-to-server Proof of Impression events (<code>POST /ingestion/events</code>), your backend signs each
        request body (<code>JSON.stringify(payload)</code>) with HMAC-SHA256 in <code>x-panorama-signature</code>.
        Timestamps must be within <strong>5 minutes in the past or 60 seconds in the future</strong> (otherwise{" "}
        <code>401 stale_or_invalid_timestamp</code>), and <code>context</code> is capped at <strong>4,096 bytes</strong>.
        Never put signing secrets inside browser code.
      </p>
      <p className="text-sm text-amber-200 mb-6 max-w-2xl">
        For browser-side ad slots, use <code>POST /ingest/impression</code> &amp; <code>POST /ingest/click</code> with
        a server-issued <code>decisionToken</code> — or grab your 1-line snippet from{" "}
        <Link href="/saas/publisher" className="underline text-violet-300">
          Publisher Studio
        </Link>{" "}
        and see{" "}
        <Link href="/demo" className="underline text-violet-300">
          /demo
        </Link>{" "}
        /{" "}
        <Link href="/docs#embed-sdk" className="underline text-violet-300">
          /docs
        </Link>
        .
      </p>

      <div className="flex gap-3 mb-6">
        <button
          type="button"
          className={`px-4 py-2 rounded ${
            selectedType === "impression" ? "bg-violet-600" : "bg-slate-700 hover:bg-slate-600"
          }`}
          onClick={() => setSelectedType("impression")}
        >
          Preview Impression Payload
        </button>
        <button
          type="button"
          className={`px-4 py-2 rounded ${
            selectedType === "click" ? "bg-violet-600" : "bg-slate-700 hover:bg-slate-600"
          }`}
          onClick={() => setSelectedType("click")}
        >
          Preview Click Payload
        </button>
      </div>

      <section className="rounded border border-violet-400/30 bg-violet-900/20 p-4 max-w-2xl space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-violet-200 mb-2">
            Server-Signed Ingestion Request Preview ({apiBase || "configure NEXT_PUBLIC_API_URL"}/ingestion/events)
          </h2>
          <pre className="text-xs text-slate-200 bg-black/30 rounded p-3 overflow-x-auto">
            {JSON.stringify(samplePayload, null, 2)}
          </pre>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-violet-200 mb-2">Node.js HMAC-SHA256 Signing Example</h2>
          <pre className="text-xs text-emerald-100 bg-black/30 rounded p-3 overflow-x-auto">{signingSnippet}</pre>
        </div>
      </section>
    </main>
  );
}
