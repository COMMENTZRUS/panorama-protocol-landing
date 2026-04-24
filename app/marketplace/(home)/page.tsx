"use client";

import HomeContent from "./components/HomeContent";
import Link from "next/link";

export default function Home() {
  return (
    <main className="flex flex-col items-center justify-between px-24 py-12">
      <div className="w-full xl:w-[1200px] mb-6 flex gap-3 flex-wrap">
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
      </div>
      <HomeContent />
    </main>
  );
}
