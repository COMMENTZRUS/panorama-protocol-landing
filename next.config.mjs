/** @type {import('next').NextConfig} */
const embedFrameAncestors =
  "frame-ancestors 'self' https://commentprotocol.com https://www.commentprotocol.com https://topnews.network https://www.topnews.network https://panoramaprotocol.com https://www.panoramaprotocol.com https://streamytv.xyz https://www.streamytv.xyz https://streamy.rocks https://www.streamy.rocks https://streamy-rocks-react.vercel.app https://ratemy.video https://www.ratemy.video https://ratemyvideo.xyz";

const embedLoaderCacheHeaders = [
  {
    key: "Cache-Control",
    value: "public, max-age=60, s-maxage=300, stale-while-revalidate=3600",
  },
];

function parseConfiguredOrigin(rawUrl, isProd = false) {
  const trimmed = String(rawUrl || "").trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:") return parsed.origin;
    if (!isProd && parsed.protocol === "http:") return parsed.origin;
    return null;
  } catch {
    return null;
  }
}

function buildHeaders() {
  const isProd = process.env.NODE_ENV === "production";
  const connectSources = [
    "'self'",
    "https://api.devnet.solana.com",
    "wss://api.devnet.solana.com",
    "https://api.mainnet-beta.solana.com",
    "wss://api.mainnet-beta.solana.com",
    "https://api.testnet.solana.com",
    "wss://api.testnet.solana.com",
    "https://panorama-market-api-production.up.railway.app",
    "https://ftdp-node-production.up.railway.app",
    "https://auth.privy.io",
    "https://*.privy.io",
    "https://*.rpc.privy.systems",
    "wss://*.rpc.privy.systems",
    "https://explorer-api.walletconnect.com",
    "https://*.walletconnect.com",
    "https://*.walletconnect.org",
    "wss://*.walletconnect.com",
    "wss://*.walletconnect.org",
    "https://api.web3modal.org",
    "https://challenges.cloudflare.com",
  ];
  const configuredApiOrigin = parseConfiguredOrigin(process.env.NEXT_PUBLIC_API_URL, isProd);
  if (configuredApiOrigin && !connectSources.includes(configuredApiOrigin)) {
    connectSources.push(configuredApiOrigin);
  }
  if (!isProd) {
    connectSources.push("http://localhost:*", "http://127.0.0.1:*");
  }

  const baseCspDirectives = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' https://auth.privy.io https://challenges.cloudflare.com https://fairtradedata.org",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data: https://fonts.gstatic.com",
    "media-src 'self' blob: https:",
    `connect-src ${connectSources.join(" ")}`,
    "worker-src 'self' blob:",
    "frame-src 'self' https://auth.privy.io https://*.privy.io https://challenges.cloudflare.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    ...(isProd ? ["upgrade-insecure-requests"] : []),
  ];

  const commonSecurityHeaders = [
    ...(isProd
      ? [
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
        ]
      : []),
    {
      key: "X-Content-Type-Options",
      value: "nosniff",
    },
    {
      key: "Referrer-Policy",
      value: "strict-origin-when-cross-origin",
    },
    {
      key: "Permissions-Policy",
      value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
    },
  ];

  const appHeaders = [
    ...commonSecurityHeaders,
    {
      key: "Cross-Origin-Opener-Policy",
      value: "same-origin-allow-popups",
    },
    {
      key: "Cross-Origin-Resource-Policy",
      value: "same-origin",
    },
    {
      key: "X-Frame-Options",
      value: "DENY",
    },
    {
      key: "Content-Security-Policy",
      value: [...baseCspDirectives, "frame-ancestors 'none'"].join("; "),
    },
  ];

  const publicDiscoveryHeaders = [
    ...commonSecurityHeaders,
    {
      key: "Access-Control-Allow-Origin",
      value: "*",
    },
    {
      key: "Cross-Origin-Resource-Policy",
      value: "cross-origin",
    },
  ];

  const embedHeaders = [
    ...commonSecurityHeaders,
    {
      key: "Access-Control-Allow-Origin",
      value: "*",
    },
    {
      key: "Cross-Origin-Resource-Policy",
      value: "cross-origin",
    },
    {
      key: "Content-Security-Policy",
      value: [...baseCspDirectives, embedFrameAncestors].join("; "),
    },
  ];

  const staticEmbedHeaders = [
    ...commonSecurityHeaders,
    {
      key: "Access-Control-Allow-Origin",
      value: "*",
    },
    {
      key: "Cross-Origin-Resource-Policy",
      value: "cross-origin",
    },
    {
      key: "Content-Security-Policy",
      value: [
        "default-src 'none'",
        "script-src 'none'",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: https:",
        "font-src 'self' data:",
        "object-src 'none'",
        "base-uri 'none'",
        "form-action 'none'",
        ...(isProd ? ["upgrade-insecure-requests"] : []),
        embedFrameAncestors,
      ].join("; "),
    },
  ];

  return [
    {
      source: "/((?!embed/|\\.well-known/|llms\\.txt$).*)",
      headers: appHeaders,
    },
    {
      source: "/.well-known/:path*",
      headers: publicDiscoveryHeaders,
    },
    {
      source: "/llms.txt",
      headers: publicDiscoveryHeaders,
    },
    {
      source: "/embed/:path*",
      headers: embedHeaders,
    },
    {
      source: "/embed/panorama-display-loader.js",
      headers: embedLoaderCacheHeaders,
    },
    {
      source: "/embed/panorama-display-loader.min.js",
      headers: embedLoaderCacheHeaders,
    },
    {
      source: "/embed/commentprotocol-stars-panorama.html",
      headers: staticEmbedHeaders,
    },
  ];
}

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    remotePatterns: [{ protocol: "https", hostname: "www.w3.org", pathname: "/**" }],
  },
  webpack(config) {
    config.resolve.alias = {
      ...(config.resolve.alias || {}),
      "@farcaster/mini-app-solana": false,
      "@solana-program/memo": false,
      porto: false,
      "porto/internal": false,
    };
    return config;
  },
  async headers() {
    return buildHeaders();
  },
  async rewrites() {
    return [
      { source: "/demo/adexample.png", destination: "/demo/adexample.webp" },
      { source: "/demo/crypto-display-ad-demo.png", destination: "/demo/crypto-display-ad-demo.webp" },
      { source: "/demo/topnews-degen.png", destination: "/demo/topnews-degen.webp" },
      { source: "/demo/topnews-denizen.png", destination: "/demo/topnews-denizen.webp" },
      { source: "/media/panorama-creator-deal-poster.png", destination: "/media/panorama-creator-deal-poster.webp" },
      { source: "/media/panorama-master-flow-poster.png", destination: "/media/panorama-master-flow-poster.webp" },
    ];
  },
};

export default nextConfig;
