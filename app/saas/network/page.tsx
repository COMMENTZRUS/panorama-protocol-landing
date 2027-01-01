"use client";

import dynamic from "next/dynamic";

const NetworkOperatorDashboard = dynamic(
  () => import("@/components/saas/NetworkOperatorDashboard").then((m) => m.NetworkOperatorDashboard),
  { ssr: false }
);

export default function NetworkOperatorSaasPage() {
  return <NetworkOperatorDashboard />;
}
