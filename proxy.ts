import { getSessionCookie } from "better-auth/cookies"
import type { NextRequest } from "next/server"
import { NextResponse } from "next/server"

/**
 * Optimistic UX redirect ONLY. getSessionCookie reads the cookie header and
 * returns the raw token; it does not verify a signature or hit the database,
 * so a forged cookie passes this check.
 *
 * Real auth lives in:
 *   - app/admin/layout.tsx  -> guardAdmin()  (reads)
 *   - every Server Action   -> guardAdmin()  (writes)
 *   - app/api/admin/*       -> requireAdmin()
 *
 * The matcher deliberately excludes /api/admin/* : those self-guard and must
 * answer with 401 JSON, not an HTML redirect their fetch callers can't parse.
 */
export function proxy(request: NextRequest) {
  // www is canonical. The apex is attached to this Worker only so it can
  // answer with a permanent redirect (same path and query).
  const host = (request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "").split(":")[0]
  if (host === "drakeze.com") {
    const target = new URL(request.nextUrl.pathname + request.nextUrl.search, "https://www.drakeze.com")
    return NextResponse.redirect(target, 308)
  }

  const path = request.nextUrl.pathname
  if (path !== "/admin" && !path.startsWith("/admin/")) return NextResponse.next()

  if (getSessionCookie(request)) {
    return NextResponse.next()
  }

  const url = new URL("/sign-in", request.url)
  url.searchParams.set("next", request.nextUrl.pathname)
  return NextResponse.redirect(url)
}

export const config = {
  // Every page (for the apex redirect) except Next's static assets. The admin
  // guard above still only applies to /admin; /api/admin/* self-guards.
  matcher: ["/((?!_next/static|_next/image).*)"],
}
