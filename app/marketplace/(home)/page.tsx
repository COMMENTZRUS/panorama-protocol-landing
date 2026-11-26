"use client";

import { Suspense } from "react";
import HomeContent from "./components/HomeContent";
import Link from "next/link";

export default function Home() {
  return (
    <main className="flex w-full min-w-0 max-w-full flex-col items-center justify-between px-4 py-8 sm:px-8 md:px-16 lg:px-24 lg:py-12">
      <div className="w-full min-w-0 max-w-full xl:w-[1200px] mb-6 flex gap-3 flex-wrap">
        <Link
          href="/marketplace"
          className="bg-violet-600 text-white rounded px-3 py-2 text-sm font-medium"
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
          className="border border-violet-400/40 text-slate-200 rounded px-3 py-2 text-sm"
        >
          Revenue Splits &amp; Data Unions
        </Link>
      </div>
      <Suspense fallback={<p className="text-slate-400 text-sm">Loading marketplace…</p>}>
        <HomeContent />
      </Suspense>
    </main>
  );
}
