"use client";

import RevenueSplitsConsole from "@/components/marketplace/RevenueSplitsConsole";

export default function MarketplaceSplitsPage() {
  return (
    <main className="min-h-screen w-full min-w-0 max-w-full overflow-x-hidden bg-main_background text-slate-100 p-4 sm:p-8">
      <div className="mx-auto max-w-6xl">
        <RevenueSplitsConsole />
      </div>
    </main>
  );
}
