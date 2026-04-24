import DemoLivePage from "./DemoLivePage";

export const metadata = {
  title: "Live demo — Panorama display ad + PoI",
  description:
    "Real display inventory on Panorama market-api: plain-English walkthrough, Web2 vs Web3 comparison, viewability-gated signed impressions, and live partner rollup.",
};

export default function DemoPage() {
  return (
    <>
      <link rel="preload" href="/demo/crypto-display-ad-demo.png" as="image" />
      <DemoLivePage />
    </>
  );
}
