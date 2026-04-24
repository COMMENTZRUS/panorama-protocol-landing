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

Set at least `NEXT_PUBLIC_API_URL` (Railway `market-api` URL) for marketplace auth/offers and for the SaaS env panel. Optional: `NEXT_PUBLIC_DEV_BYPASS_AUTH=true` only for demos without a live API.
