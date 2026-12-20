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
    timestamp: "<ISO-8601-UTC>",
    campaignId: "campaign-demo-1",
    context: { page: "/sdk-demo" },
  };

  return (
    <main className="min-h-screen w-full min-w-0 max-w-full overflow-x-hidden bg-main_background text-slate-100 p-4 sm:p-8">
      <h1 className="text-2xl font-semibold mb-2">Panorama SDK Demo</h1>
      <p className="text-slate-300 mb-4 max-w-2xl">
        For server-to-server Proof of Impression events (<code>POST /ingestion/events</code>), your backend signs each
        request with a private key (HMAC-SHA256 <code>x-panorama-signature</code>) so nobody can fake views. Never put
        signing secrets inside browser code.
      </p>
      <p className="text-sm text-amber-200 mb-6 max-w-2xl">
        Just want to add ads to a website? Grab your 1-line snippet from{" "}
        <Link href="/saas/publisher" className="underline text-violet-300">
          Publisher Studio
        </Link>{" "}
        or explore{" "}
        <Link href="/demo" className="underline text-violet-300">
          /demo
        </Link>{" "}
        and{" "}
        <Link href="/docs" className="underline text-violet-300">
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

      <section className="rounded border border-violet-400/30 bg-violet-900/20 p-4 max-w-2xl">
        <h2 className="text-sm font-semibold text-violet-200 mb-2">
          Server-Signed Ingestion Request Preview ({apiBase || "configure NEXT_PUBLIC_API_URL"}/ingestion/events)
        </h2>
        <pre className="text-xs text-slate-200 bg-black/30 rounded p-3 overflow-x-auto">
          {JSON.stringify(samplePayload, null, 2)}
        </pre>
      </section>
    </main>
  );
}
