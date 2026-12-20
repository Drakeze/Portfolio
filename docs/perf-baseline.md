# Performance baseline

**Date:** 2026-12-20  **Branch:** `perf/baseline-audit` (from `main`)  **Next:** 16.4.3

## Method
`bun run build`, then `next start` on localhost:3100. Lighthouse (latest via `bunx`), mobile form factor, default throttling, performance category only, headless Chrome for Testing. One run per page, so treat TBT and Speed Index as +/- noise.

Not measured: Cloudflare edge behaviour (cache headers, TTFB, real third-party requests), INP (needs field data), the admin routes.

## Results

| Metric | `/` (home) | `/work` |
|---|---|---|
| Performance score | 93 | 99 |
| FCP / LCP | 0.8 s / 0.8 s | 0.8 s / 0.8 s |
| TBT | **320 ms** | 130 ms |
| CLS | 0 | 0 |
| Speed Index | 1.8 s | 0.8 s |
| Requests / transfer | 42 / 585 KB | 37 / 571 KB |
| JS transferred | 433 KB | 420 KB |
| Unused JS (Lighthouse) | ~148 KB | ~147 KB |

Loading is already good: LCP and CLS are fine. The cost is JavaScript, mostly on the main thread.

### Largest scripts (home)
| KB | File | What it is |
|---|---|---|
| 103 | `chunks/1yy9vrdp49huq.js` | shared chunk, 254 ms boot (not yet identified) |
| 71 | `chunks/0gouwbrwwk29v.js` | shared chunk (not yet identified) |
| 68 | `/ingest/.../posthog-recorder.js` | PostHog session replay, 76 ms long task |
| 43 | `chunks/2pp2s8ld0hne8.js` | shared chunk (not yet identified) |
| 37 | `/ingest/.../surveys.js` | PostHog surveys |
| 9 | `/ingest/.../dead-clicks-autocapture.js` | PostHog dead clicks (seen on /work) |
| 12 | `chunks/1srgjsrnp9f3_.js` | canvas globe: 1 s boot, 305 ms long task |

### Assets
- Fonts: 4 woff2 files, ~101 KB, all preloaded.
- Images on the measured pages: none large. `public/anthony-headshot.png` is **2.1 MB** (used on `/about`, not measured).

## Top 10 problems, ranked by load-speed impact

| # | Problem | Where | One-line fix |
|---|---|---|---|
| 1 | Globe canvas is the main-thread hog: 305 ms long task, most of home's 320 ms TBT | `components/hero/SignatureGlobe.tsx` (already `dynamic()` in `components/hero/Hero.tsx`) | Start the first draw on idle or when in view, cap devicePixelRatio, pause `requestAnimationFrame` off-screen. Show a static poster meanwhile |
| 2 | PostHog loads session replay (68 KB), surveys (37 KB) and dead-click autocapture on first load, ~115 KB | `instrumentation-client.ts` (`defaults: "2026-01-30"` turns these on) | Init inside `requestIdleCallback`/after first interaction, and disable replay, surveys and dead clicks unless used |
| 3 | ~148 KB unused JS, and three shared chunks (103/71/43 KB) are unidentified | whole app | Run `@next/bundle-analyzer` once to attribute them before changing anything |
| 4 | `@vercel/analytics` and `@vercel/speed-insights` are mounted but the site deploys to Cloudflare, and PostHog already covers analytics | `app/layout.tsx:3-4, 83-84` | Remove both, or confirm they report on the Cloudflare deploy first |
| 5 | 2.1 MB PNG headshot | `public/anthony-headshot.png`, used in `app/(site)/about/about-tabs.tsx` | Serve through `next/image` with `sizes`, or ship an AVIF/WebP at display size |
| 6 | Instrument Serif loads `normal` and `italic`, but the design system only uses italic | `app/layout.tsx` (font config, `style: ["normal","italic"]`) | Restrict to `style: "italic"` and re-check the preload list (likely saves one file) |
| 7 | `react-zoom-pan-pinch` is only needed on one case-study page | `app/(site)/architecture/[slug]/svg-viewer.tsx` | `dynamic()` import the viewer so it never joins shared chunks |
| 8 | `react-icons` imported in the footer and tech icons | `components/footer.tsx`, `lib/icons/tech-icons.tsx` | Named subpath imports tree-shake already; only act if #3 shows it in a chunk |
| 9 | Static-asset cache headers on Cloudflare unverified | `next.config.mjs` (`/ingest/static` rule exists), `wrangler.jsonc` | Check response headers on the live site, add long-lived `immutable` for `/_next/static` and fonts if missing |
| 10 | Home TBT (320 ms) is 2.5x `/work` (130 ms) | home route | Re-measure after #1 and #2; expect most of the gap to close |

## Client footprint
- 37 files use `"use client"` (`app`, `components`, `lib`).
- Browser dependencies to watch: `posthog-js`, `@vercel/analytics`, `@vercel/speed-insights`, `d3-geo` (globe geometry, `lib/globe/cities.ts`, `lib/types/signature.ts`), `react-icons`, `react-zoom-pan-pinch`.

## Next step
Prompt 2 works from this table, one commit per fix, re-running the same Lighthouse command after each. Do #3 first so later fixes are measured against real attribution.
