const enc = new TextEncoder();

export async function sha256Hex(input: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", enc.encode(input));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** Deterministic mock secp-style signature field for demos (not a real ECDSA sig). */
export async function mockSignatureHex(canonicalPayload: string): Promise<`0x${string}`> {
  const h = await sha256Hex(`panorama:mock-sig:v1:${canonicalPayload}`);
  return `0x${h}${h}`.slice(0, 130) as `0x${string}`;
}
