import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "Panorama Protocol — Verifiable Advertising on Solana";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: "linear-gradient(135deg, #0b0420 0%, #1d0c4c 52%, #0a1931 100%)",
          color: "#f5efff",
          fontFamily: "system-ui, -apple-system, Segoe UI, sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "16px",
            fontSize: "24px",
            fontWeight: 700,
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            color: "#c4b5fd",
          }}
        >
          <span>PANORAMA PROTOCOL</span>
          <span style={{ color: "#6d28d9" }}>•</span>
          <span style={{ color: "#6ee7b7" }}>SOLANA</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "22px", maxWidth: "980px" }}>
          <div style={{ fontSize: "64px", fontWeight: 800, lineHeight: 1.08, color: "#ffffff" }}>
            Every ad view checked before anyone gets paid.
          </div>
          <div style={{ fontSize: "28px", lineHeight: 1.38, color: "#d8ccfa" }}>
            Viewability-gated delivery, RISC Zero Proof of Impression, zero-PII receipts, and direct Solana settlement.
          </div>
        </div>

        <div style={{ display: "flex", gap: "16px", fontSize: "20px", fontWeight: 600 }}>
          {["Proof of Impression", "RISC Zero Verified", "Zero PII Stored", "Solana Settlement"].map((tag) => (
            <div
              key={tag}
              style={{
                padding: "10px 18px",
                borderRadius: "999px",
                border: "1px solid rgba(196, 181, 253, 0.35)",
                background: "rgba(124, 58, 237, 0.2)",
                color: "#ede9fe",
              }}
            >
              {tag}
            </div>
          ))}
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
