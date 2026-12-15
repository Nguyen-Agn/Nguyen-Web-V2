# Portfolio — "Journey through the galaxy"

Astro 7 + Three.js + GSAP/ScrollTrigger + Lenis, static output, bilingual (EN at `/`, VI at `/vi/`).
Design source of truth: `reports/Kiến trúc portfolio WebGL cuộn.md`, content in `content.md`, build log in `docs/PROGRESS.md`.

## Develop

```sh
npm install
npm run dev            # http://localhost:4321
```

Create `.env` (git-ignored):

```
PUBLIC_CONTACT_EMAIL=you@example.com
```

The address is never rendered as text or `mailto:`; it is split into base64 pieces at build time and only assembled when the visitor clicks "Copy email".

## Build and preview

```sh
npm run build          # regenerates public/targets/*.bin from res/logo.png, then astro build -> dist/
npm run preview        # serves dist/
npm test               # node --test: flight map, perf monitor/tier
```

## Deploy to Vercel

1. Import the repo in Vercel (framework preset: Astro; build `npm run build`, output `dist`).
2. Project Settings > Environment Variables: add **`PUBLIC_CONTACT_EMAIL`** for Production (and Preview). Without it the Copy email button has nothing to copy.
3. In `astro.config.mjs` replace the placeholder `site: 'https://nguyen-agn.vercel.app'` with the real production URL. It feeds canonical/hreflang/OG URLs, the sitemap and `robots.txt`.
4. `vercel.json` already sets immutable caching for `/_astro/*`.

## Scripts

| Script | What it does |
|---|---|
| `npm run targets` | Samples `res/logo.png` and the star / `@` shapes into `public/targets/*.bin` (also runs at the start of `build`) |
| `npm run og` | Renders `public/og-en.png` / `og-vi.png` |
| `scripts/verify-*.mjs` | Headless-Chromium checks (need `npm run preview` running; set `BASE=http://localhost:PORT` if not on 4321, output dir as first argument for screenshots): `nav` (ClientRouter loops, one canvas), `flight` (Journey stops), `interactions` (milestone effects), `projects` (cards, case studies, back scroll), `a11y` (axe + keyboard + motion toggle), `perf` (`node scripts/verify-perf.mjs <cpuRate> <seconds>`), `finish` (loader, lazy `.bin`, audio, cursor, cat, Journey keyboard) |

## Notes

- Sound is off by default and nothing audio-related is downloaded until the visitor turns it on. Music credits (Pixabay) are in the footer.
- "Reduce motion" (header) and `prefers-reduced-motion` stop the drifting galaxy, camera flight, custom cursor and the running cat.
- Originals live in `res/`; optimised assets are in `src/assets/` and `public/`.
