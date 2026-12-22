// PostHog is ~100 KB of JS. Load it after the page is interactive instead of
// on the critical path: when the browser is idle, or on first user input,
// whichever comes first. Visitors who leave before then are not tracked.
let started = false

function start() {
  if (started) return
  started = true
  removeEventListener("pointerdown", start)
  removeEventListener("keydown", start)
  removeEventListener("scroll", start)
  void import("posthog-js").then(({ default: posthog }) => {
    posthog.init(process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN!, {
      api_host: "/ingest",
      ui_host: "https://us.posthog.com",
      defaults: "2026-01-30",
      capture_exceptions: true,
      debug: process.env.NODE_ENV === "development",
    })
  })
}

addEventListener("pointerdown", start, { once: true, passive: true })
addEventListener("keydown", start, { once: true })
addEventListener("scroll", start, { once: true, passive: true })

const whenIdle = () =>
  "requestIdleCallback" in window
    ? requestIdleCallback(start, { timeout: 4000 })
    : setTimeout(start, 3000)

if (document.readyState === "complete") whenIdle()
else addEventListener("load", whenIdle, { once: true })
