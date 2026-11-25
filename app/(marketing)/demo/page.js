import DemoLivePage from "./DemoLivePage";

export const metadata = {
  title: "Live Demo — Panorama Protocol",
  description:
    "Watch a live display ad on Panorama's Solana ad network: real ad decision, viewability-gated impression, RISC Zero receipt preview, and live partner analytics.",
};

export default function DemoPage() {
  return (
    <>
      <link rel="preload" href="/demo/adexample.png" as="image" />
      <DemoLivePage />
    </>
  );
}
