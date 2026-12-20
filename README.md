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

| Variable | Production (Mainnet-Beta) | Local / Devnet |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | `https://panorama-market-api-production.up.railway.app` | `http://localhost:4010` |
| `NEXT_PUBLIC_PRIVY_APP_ID` | Your Privy prod app ID | Your Privy dev app ID |
| `NEXT_PUBLIC_SOLANA_CLUSTER` | `mainnet-beta` | `devnet` |
| `NEXT_PUBLIC_SOLANA_RPC_URL` | Mainnet RPC URL | `https://api.devnet.solana.com` |
| `NEXT_PUBLIC_PANORAMA_MARKET_PROGRAM_ID` | `ANaRsxFPsw6CSfsHw9iAb9qa85fCswDwy2gntK5qEpzA` | `6NSU4y7nZggS6xSj9k6ChFgyU2DyTBZpVCq74wjg2hKY` |
| `NEXT_PUBLIC_PANORAMA_SPLITTER_PROGRAM_ID` | `BraVN2Vj4poPhZubdhdfdh9WykVZKuwXz4pHFboAjkXZ` | `E9q52F6RRPGMb4yatWW1AzyNEiMuB9FhMpDcWvwrQuJf` |
| `NEXT_PUBLIC_PANORAMA_MARKET_CONFIG_ID` | Optional config slug/PDA override | Optional config slug/PDA override |
| `NEXT_PUBLIC_DEV_BYPASS_AUTH` | Ignored in production | Optional `true` for local demos without API |
