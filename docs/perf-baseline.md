# Performance baseline

**Date:** 2026-12-20  **Branch:** `perf/baseline-audit` (from `main`)  **Next:** 16.4.3

## Method
`bun run build`, then `next start` on localhost:3100. Lighthouse (latest via `bunx`), mobile form factor, default throttling, performance category only, headless Chrome for Testing. The first pass was one run per page, which turned out to be misleading (see "Correction" below).

## Correction (2026-12-20, clean re-measure)
Five home runs and three `/work` runs on `main`, after a warm-up request, nothing else running:

| Page | Score | LCP | TBT median (runs) | JS |
|---|---|---|---|---|
| `/` | 99 / 100 / 100 / 100 / 100 | 755 ms | **65 ms** (134 / 63 / 65 / 66 / 64) | 432 KB |
| `/work` | 99 / 99 / 99 | 755 ms | 130 ms (140 / 130 / 120) | 420 KB |

The 320 ms home TBT in the table below was a one-off cold-run spike, not the steady state. Warm home TBT is ~65 ms and the longest task is ~155 ms. The "globe is the main-thread hog" finding (#1) is **not supported** by the clean data: swapping the globe for a lighter canvas hero left the median TBT unchanged at 65 ms. Treat #1 as low priority and re-rank the rest by JS weight (PostHog, unused JS, shared chunks) rather than blocking time. `/work` blocking time (~130 ms) is now the higher one.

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
| 1 | ~~Globe canvas is the main-thread hog~~ (disproved by clean runs, see Correction; warm home TBT is 65 ms). Original note: 305 ms long task in the first cold run | `components/hero/SignatureGlobe.tsx` (already `dynamic()` in `components/hero/Hero.tsx`) | Start the first draw on idle or when in view, cap devicePixelRatio, pause `requestAnimationFrame` off-screen. Show a static poster meanwhile |
| 2 | PostHog loads session replay (68 KB), surveys (37 KB) and dead-click autocapture on first load, ~115 KB | `instrumentation-client.ts` (`defaults: "2026-01-30"` turns these on) | Init inside `requestIdleCallback`/after first interaction, and disable replay, surveys and dead clicks unless used |
| 3 | ~148 KB unused JS, and three shared chunks (103/71/43 KB) are unidentified | whole app | Run `@next/bundle-analyzer` once to attribute them before changing anything |
| 4 | `@vercel/analytics` and `@vercel/speed-insights` are mounted but the site deploys to Cloudflare, and PostHog already covers analytics | `app/layout.tsx:3-4, 83-84` | Remove both, or confirm they report on the Cloudflare deploy first |
| 5 | 2.1 MB PNG headshot | `public/anthony-headshot.png`, used in `app/(site)/about/about-tabs.tsx` | Serve through `next/image` with `sizes`, or ship an AVIF/WebP at display size |
| 6 | Instrument Serif loads `normal` and `italic`, but the design system only uses italic | `app/layout.tsx` (font config, `style: ["normal","italic"]`) | Restrict to `style: "italic"` and re-check the preload list (likely saves one file) |
| 7 | `react-zoom-pan-pinch` is only needed on one case-study page | `app/(site)/architecture/[slug]/svg-viewer.tsx` | `dynamic()` import the viewer so it never joins shared chunks |
| 8 | `react-icons` imported in the footer and tech icons | `components/footer.tsx`, `lib/icons/tech-icons.tsx` | Named subpath imports tree-shake already; only act if #3 shows it in a chunk |
| 9 | Static-asset cache headers on Cloudflare unverified | `next.config.mjs` (`/ingest/static` rule exists), `wrangler.jsonc` | Check response headers on the live site, add long-lived `immutable` for `/_next/static` and fonts if missing |
| 10 | ~~Home TBT 2.5x `/work`~~: only true for a cold first run. Warm, `/work` (130 ms) is the slower one | `/work` | Find what `/work` runs on the main thread (`work-grid.tsx` and its imports) |

## Client footprint
- 37 files use `"use client"` (`app`, `components`, `lib`).
- Browser dependencies to watch: `posthog-js`, `@vercel/analytics`, `@vercel/speed-insights`, `d3-geo` (globe geometry, `lib/globe/cities.ts`, `lib/types/signature.ts`), `react-icons`, `react-zoom-pan-pinch`.

## Next step
Prompt 2 works from this table, one commit per fix, re-running the same Lighthouse command after each. Do #3 first so later fixes are measured against real attribution.

## Bundle analysis (Next 16.4 `next analyze`, Turbopack, home route)

Home client JS is 568 KB compressed-reported (≈1.28 MB raw). Largest contributors, raw size:

| Package | KB | Note |
|---|---|---|
| `posthog-js` (`module.mjs`) | 102 | single biggest package, loaded from `instrumentation-client.ts` |
| `next` runtime (all) | 285 | includes `polyfill-nomodule.js` 38.5 KB (legacy-browser only) |
| `react-dom` | 64 | unavoidable |
| `tailwind-merge` | 24.7 | pulled in through `cn()` |
| `@radix-ui/*` | 15.5 | dialog, focus-scope, dismissable-layer |
| `d3-geo` | 9.7 | globe; hatched as async in the treemap |
| `@vercel/*` | ~3.4 | analytics/speed-insights on a Cloudflare deploy |

Next fix order: (1) defer PostHog so it loads after first interaction/idle, (2) drop `@vercel/analytics` + `speed-insights`, (3) check whether `polyfill-nomodule` ships to modern browsers (it should not be executed), (4) look at what pulls Radix dialog onto the home route.

### Fix 1: defer PostHog init (`instrumentation-client.ts`)

PostHog now loads via dynamic `import()` on idle (4 s cap) or first pointer/key/scroll input instead of at hydration. Same protocol as above (warm server, 5 mobile runs, nothing else running):

| | TBT median | TBT runs | LCP median | JS transferred | Score |
|---|---|---|---|---|---|
| before | 67 ms | 266/63/64/67/130 | 756 ms | 432 KB | 95–100 |
| after | 58 ms | 180/58/58/56/66 | 755 ms | 432 KB | 98–100 |

Read this honestly: about 9 ms less blocking, within noise on the median, though the tail runs improved. Transferred JS is unchanged because Lighthouse keeps observing until idle, which is when PostHog now loads. The gain is real-world first-interaction latency, not a lab number. Tradeoff: a visitor who leaves in under ~4 s with no input is no longer tracked.

### Fix 2: remove `@vercel/analytics` + `@vercel/speed-insights`

The site is served from Cloudflare, so both beacons posted to `/_vercel/insights/*`, which does not exist there. Removed from `app/layout.tsx` and `package.json`. 5 mobile runs: TBT median 64 ms (194/64/64/56/90), JS 430 KB (was 432), score 97–100. Effectively no measurable change (TBT is within noise of Fix 1's 58 ms); the win is two dead requests and two dependencies gone, not speed.

### Fix 3: headshot 2.1 MB PNG → 43 KB WebP

`public/anthony-headshot.png` (1086×1448, 2.1 MB) was served as-is by two plain `<img>` tags on `/about` for a 380 px-wide slot. Replaced with a 760×1013 WebP (2× the largest display size, q82): 43 KB, a 98% cut, visually identical at display size. Transfer size is deterministic, so no Lighthouse run; `/about` was not in the measured set. The original PNG stays in git history if a larger master is ever needed.

### Fix 4: Instrument Serif italic only; `react-zoom-pan-pinch` finding withdrawn

- `app/layout.tsx` loaded Instrument Serif `normal` + `italic`. Every use of `font-serif` in the app is italic (`AccentHeading`, hero `<em>`), so the upright face was dead weight. Now `style: "italic"`: one fewer preloaded woff2 (~8 KB) on every page.
- `react-zoom-pan-pinch` was listed as "only needed on one page". Re-checked: it is already imported solely by `architecture/[slug]/svg-viewer.tsx`, so Next already splits it to that route and the home bundle does not contain it. Nothing to fix; a `dynamic()` wrapper would only trade a layout flash for a ~30 KB saving on one rarely visited page. Skipped on purpose.

### Checks 5 and 6: nothing to fix

- **`polyfill-nomodule.js` (38.5 KB in the analyzer):** it ships as `<script noModule>`, which modern browsers do not download or run. The Lighthouse network log for the home page contains no polyfill request. Not a cost for real visitors.
- **Radix on the home route:** the only importer is the mobile menu `Sheet` in `components/navigation.tsx`, which renders on every page (the workshop section's Sheet is route-local). All of Radix on home is 15.5 KB raw (about 5 KB gzipped). Lazy-loading it would mean a custom hamburger button plus a dynamic-imported sheet that mounts on first tap, adding a first-open delay and more code for a ~5 KB gain. Not worth it; revisit only if the nav is rebuilt anyway.

Prompt 2 summary: PostHog deferral, Vercel beacons removed, headshot 2.1 MB → 43 KB, serif italic-only. The home page was already near the ceiling (score 97–100, TBT ~60 ms) so the measurable lab gains are small; the real wins are the headshot and the removal of dead weight.

### Fix 5: `/about` was dynamic; now static (ISR)

Found by the throttled navigation test (Slow 4G, 4x CPU, prod build). `app/(site)/about/page.tsx` awaited `searchParams` for `?tab=workshop`, which silently made the route dynamic: build showed `ƒ /about`, so `revalidate = 3600` did nothing and every visit ran four D1 queries uncached. The tab is now read from `window.location.search` after mount in `AboutTabs` (deep links to `?tab=workshop` still work, with one extra render), and the build shows `○ /about 1h`.

Throttled click-to-heading timings (prefetch settled, 2–3 runs): `/work` ≈ 310 ms, `/about` ≈ 1.0–1.1 s before and after. So the static switch removes the server work but not the client cost; the remaining ~1 s on `/about` under 4x CPU is mostly hydrating the large `AboutTabs` client component (skills, icons, certifications). Next candidate: split the Workshop tab into a lazily loaded component.

Tried and reverted: an `about/loading.tsx` skeleton. It made both `/about` and `/work` navigations slower in the same test (≈1.6 s and ≈2.5 s), cause not investigated, so it was dropped.

### Reverted: route-change ViewTransition (`ea8a085`)

A clean A/B on the merged branch showed `/work` mobile Lighthouse falling from 99 to 86 (simulated LCP 756 ms → 3–4 s, repeatable; bisected to this commit alone, other perf commits 755–757 ms). Under real DevTools throttling LCP was unchanged (~1.9 s) but FCP was ~200 ms later (1.6 s vs 1.4 s). Variants tried: `default="page-fade"`, `update="page-fade" default="none"` (still regressed), `enter`/`exit` only (no regression, but no animation on route change because the layout wrapper never remounts). A 150 ms fade is not worth a visible Lighthouse drop and a later first paint, so it is reverted. If revisited: key a `ViewTransition` per route segment or use per-page wrappers, and re-run this same A/B before keeping it.

Method note: an earlier bisect looked inconsistent because a stale `next start` kept serving a previous build on port 3100. Every comparison here kills the server, deletes `.next`, rebuilds, and warms the page first.
