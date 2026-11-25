/** @type {import('next').NextConfig} */
const baseCspDirectives = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://auth.privy.io https://challenges.cloudflare.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data: https://fonts.gstatic.com",
  "media-src 'self' blob: https:",
  "connect-src 'self' https: wss:",
  "frame-src 'self' https://auth.privy.io https://verify.walletconnect.com https://verify.walletconnect.org https://challenges.cloudflare.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "upgrade-insecure-requests",
];

const commonSecurityHeaders = [
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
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
    key: "X-Frame-Options",
    value: "DENY",
  },
  {
    key: "Content-Security-Policy",
    value: [...baseCspDirectives, "frame-ancestors 'none'"].join("; "),
  },
];

const embedHeaders = [
  ...commonSecurityHeaders,
  {
    key: "Content-Security-Policy",
    value: [
      ...baseCspDirectives,
      "frame-ancestors 'self' https://commentprotocol.com https://topnews.network https://panoramaprotocol.com",
    ].join("; "),
  },
];

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    remotePatterns: [{ protocol: "https", hostname: "www.w3.org", pathname: "/**" }],
  },
  webpack(config) {
    config.resolve.alias = {
      ...config.resolve.alias,
      "@farcaster/mini-app-solana": false,
      "@abstract-foundation/agw-client": false,
      "@solana-program/memo": false,
      "@solana-program/system": false,
      "@solana-program/token": false,
      "@solana/kit": false,
      permissionless: false,
    };
    return config;
  },
  async headers() {
    return [
      {
        source: "/((?!embed/).*)",
        headers: appHeaders,
      },
      {
        source: "/embed/:path*",
        headers: embedHeaders,
      },
    ];
  },
};

export default nextConfig;
