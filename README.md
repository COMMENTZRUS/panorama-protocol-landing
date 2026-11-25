# Panorama Protocol — unified demo (Vercel)

This repo now ships **one** Next.js app with:

- `/` — marketing landing (about, docs under the same shell)
- `/marketplace` — full marketplace surface (web3 + MUI + prior `PANORAMA-market-develop` routes, prefixed under `/marketplace`)
- `/saas` — SaaS operator shell (env readout for Railway / backend wiring)

## Panorama Protocol Landing Page

Landing page for Panorama Protocol, styled in the purple launch-poster aesthetic and focused on:

- Autonomous agents
- Permissionless publishing
- Generative ad content
- Verified impressions

## Local development

```bash
npm install
npm run dev
```

## Production build

```bash
npm run build
npm run start
```

## Deploy

Use Vercel CLI from this directory (project root = this repo):

```bash
vercel
vercel --prod
```

Set at least `NEXT_PUBLIC_API_URL` (Railway `market-api` URL) for marketplace auth/offers and Solana RPC configuration (`NEXT_PUBLIC_SOLANA_CLUSTER=devnet`, `NEXT_PUBLIC_SOLANA_RPC_URL=https://api.devnet.solana.com`, `NEXT_PUBLIC_PANORAMA_MARKET_PROGRAM_ID=F4XY8LKGo5QNE27fh7QkKkjMGAv53nF1sCaNtqTKePbw`). Optional: `NEXT_PUBLIC_DEV_BYPASS_AUTH=true` only for local development demos without a live API.
