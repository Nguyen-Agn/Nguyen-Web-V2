# Portfolio — "Journey through the galaxy"

Astro 7 + Three.js + GSAP/ScrollTrigger + Lenis. Static, bilingual (EN at `/`, VI at `/vi/`).

Content lives in `src/data/site.ts` and `src/i18n.ts`.

## Develop

```sh
npm install
echo "PUBLIC_CONTACT_EMAIL=you@example.com" > .env   # git-ignored
npm run dev        # http://localhost:4321
```

The email is never rendered as text or `mailto:`; it is split into base64 pieces at build time and assembled only when "Copy email" is clicked.

## Build and test

```sh
npm run build      # regenerates public/targets/*.bin from res/logo.png, then builds to dist/
npm run preview
npm test
npm run og         # regenerates public/og-{en,vi}.png
```

Browser checks: `node scripts/verify-<name>.mjs [screenshot-dir]` with `npm run preview` running (`BASE=http://localhost:PORT` if not 4321). Names: `nav`, `flight`, `interactions`, `projects`, `gallery`, `a11y`, `perf`, `finish`.

## Deploy (Vercel)

1. Import the repo (preset Astro, build `npm run build`, output `dist`).
2. Add env var `PUBLIC_CONTACT_EMAIL` for Production and Preview.
3. Replace the placeholder `site` in `astro.config.mjs` with the real URL (canonical, hreflang, OG, sitemap, robots.txt use it).
