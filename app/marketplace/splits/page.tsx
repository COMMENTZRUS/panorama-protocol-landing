"use client";

import Link from "next/link";
import RevenueSplitsConsole from "@/components/marketplace/RevenueSplitsConsole";

export default function MarketplaceSplitsPage() {
  return (
    <main className="min-h-screen w-full min-w-0 max-w-full overflow-x-hidden bg-main_background text-slate-100 p-4 sm:p-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex gap-3 flex-wrap">
          <Link
            href="/marketplace"
            className="border border-violet-400/40 text-slate-200 rounded px-3 py-2 text-sm"
          >
            Marketplace
          </Link>
          <Link
            href="/marketplace/protocol-status"
            className="border border-violet-400/40 text-slate-200 rounded px-3 py-2 text-sm"
          >
            Protocol Status
          </Link>
          <Link
            href="/marketplace/splits"
            className="bg-violet-600 text-white rounded px-3 py-2 text-sm font-medium"
          >
            Revenue Splits &amp; Data Unions
          </Link>
          <Link
            href="/demo"
            className="border border-violet-400/40 text-slate-200 rounded px-3 py-2 text-sm"
          >
            Live Demo
          </Link>
        </div>

        <RevenueSplitsConsole />
      </div>
    </main>
  );
}
