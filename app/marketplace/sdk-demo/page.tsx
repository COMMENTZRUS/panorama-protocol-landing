"use client";

import { useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4010";
const SIGNING_SECRET = "panorama-ingestion-secret";

async function hmacSha256Hex(secret: string, payload: string) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(payload));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function emitEvent(type: "impression" | "click") {
  const event = {
    type,
    slotId: "sdk-demo-slot",
    publisherId: "sdk-demo-publisher",
    timestamp: new Date().toISOString(),
    campaignId: "campaign-demo-1",
    context: { page: "/sdk-demo" },
  };
  const body = JSON.stringify(event);
  const signature = await hmacSha256Hex(SIGNING_SECRET, body);
  const res = await fetch(`${API_URL}/ingestion/events`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-panorama-signature": signature,
    },
    body,
  });
  if (!res.ok) {
    throw new Error(await res.text());
  }
  return res.json();
}

export default function SdkDemoPage() {
  const [status, setStatus] = useState<string>("Idle");

  return (
    <main className="min-h-screen w-full min-w-0 max-w-full overflow-x-hidden bg-main_background text-slate-100 p-4 sm:p-8">
      <h1 className="text-2xl font-semibold mb-2">Panorama SDK Demo</h1>
      <p className="text-slate-300 mb-6">
        Emit signed PoI events directly to the local ingestion API.
      </p>

      <div className="flex gap-3">
        <button
          className="bg-violet-600 hover:bg-violet-500 px-4 py-2 rounded"
          onClick={async () => {
            try {
              setStatus("Sending impression...");
              const result = await emitEvent("impression");
              setStatus(`Impression sent: ${result?.data?.id || "ok"}`);
            } catch (err: any) {
              setStatus(`Error: ${err?.message || String(err)}`);
            }
          }}
        >
          Send Impression
        </button>
        <button
          className="bg-violet-700 hover:bg-violet-600 px-4 py-2 rounded"
          onClick={async () => {
            try {
              setStatus("Sending click...");
              const result = await emitEvent("click");
              setStatus(`Click sent: ${result?.data?.id || "ok"}`);
            } catch (err: any) {
              setStatus(`Error: ${err?.message || String(err)}`);
            }
          }}
        >
          Send Click
        </button>
      </div>

      <div className="mt-6 text-sm text-slate-300">Status: {status}</div>
    </main>
  );
}

