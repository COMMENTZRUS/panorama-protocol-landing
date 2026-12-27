# Panorama Protocol — Web App & Developer Portal (Vercel)

Unified Next.js app serving `https://panoramaprotocol.com`:

- `/` — marketing site, `/docs` (developer docs + live API playground), `/ftdp`, `/agentic-ad-commerce`, `/roadmap`, `/demo`, `/terms`, `/privacy`
- `/marketplace` — ad & Data Union exchange, Click Bounties, Split Hub (`/marketplace/splits`), Self-Serve portal (`/marketplace/self-serve`), protocol status, and SDK demo
- `/saas` — live **Publisher Studio**, **Advertiser Studio**, and **Creator Studio** (Click Bounties, 1-snippet FTDP toggle, AI Campaign Agents, Generative AI Studio, Creator AI Twins, Privy email/wallet auth)

Live API base URL: `https://panorama-market-api-production.up.railway.app`

## Local development

```bash
npm install
npm run dev
```

## Tests & production build

```bash
npm run test:security   # 21 automated security & regression checks (tests/security.test.mjs)
npx tsc --noEmit
npm run lint
npm run build
npm run start
```

## Deploy

Use Vercel CLI from this directory (project root = this repo):

```bash
vercel
vercel --prod
```

## Environment variables

Copy `.env.example` to `.env.local` for local dev. Note: `web3/config.ts` refuses Devnet program IDs when `NEXT_PUBLIC_SOLANA_CLUSTER=mainnet-beta`.

> **Security — Helius / RPC API Keys:** Always configure your Helius RPC URL in the **server-only** `SOLANA_RPC_URL` environment variable. Browser connections default to the same-origin server proxy (`/api/solana/rpc`) and cached program-account indexer (`/api/onchain/market`), using HTTP `getSignatureStatuses` polling (no browser WebSockets required). **NEVER** put Helius or other provider API keys in `NEXT_PUBLIC_SOLANA_RPC_URL` (client env vars are baked into the public JS bundle; `web3/config.ts` also ignores URLs with embedded `?api-key=` query params).

| Variable | Production (Mainnet-Beta) | Local / Devnet |
| --- | --- | --- |
| `SOLANA_RPC_URL` *(server-only)* | Helius Mainnet RPC URL (`https://mainnet.helius-rpc.com/?api-key=...`) | `https://api.devnet.solana.com` |
| `SOLANA_RPC_PROXY_RATE_MAX` *(server-only)* | Optional per-IP req/min cap (default `120`) | Optional (`120`) |
| `NEXT_PUBLIC_API_URL` | `https://panorama-market-api-production.up.railway.app` | `http://localhost:4010` |
| `NEXT_PUBLIC_PRIVY_APP_ID` | Your Privy prod app ID | Your Privy dev app ID |
| `NEXT_PUBLIC_SOLANA_CLUSTER` | `mainnet-beta` | `devnet` |
| `NEXT_PUBLIC_SOLANA_RPC_URL` *(optional, keyless only)* | Leave unset (uses `/api/solana/rpc` proxy) | Leave unset (uses `/api/solana/rpc` proxy) |
| `NEXT_PUBLIC_PANORAMA_MARKET_PROGRAM_ID` | `ANaRsxFPsw6CSfsHw9iAb9qa85fCswDwy2gntK5qEpzA` | `6NSU4y7nZggS6xSj9k6ChFgyU2DyTBZpVCq74wjg2hKY` |
| `NEXT_PUBLIC_PANORAMA_SPLITTER_PROGRAM_ID` | `BraVN2Vj4poPhZubdhdfdh9WykVZKuwXz4pHFboAjkXZ` | `E9q52F6RRPGMb4yatWW1AzyNEiMuB9FhMpDcWvwrQuJf` |
| `NEXT_PUBLIC_PANORAMA_MARKET_CONFIG_ID` | Optional config slug/PDA override | Optional config slug/PDA override |
| `NEXT_PUBLIC_DEV_BYPASS_AUTH` | Ignored in production | Optional `true` for local demos without API |
