"use client";

import { Suspense } from "react";
import HomeContent from "./components/HomeContent";

export default function Home() {
  return (
    <main className="v2-container" style={{ paddingTop: 32, paddingBottom: 48 }}>
      <Suspense fallback={<p className="text-violet-200/70 text-sm">Loading marketplace…</p>}>
        <HomeContent />
      </Suspense>
    </main>
  );
}
