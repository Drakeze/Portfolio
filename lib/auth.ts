import { dash } from "@better-auth/infra"
import type { D1Database } from "@cloudflare/workers-types"
import { betterAuth } from "better-auth"
import { D1Dialect } from "kysely-d1"

import { getD1 } from "@/lib/db"
import { resend } from "@/lib/resend"

function createAuth(db: D1Database) {
  return betterAuth({
  database: { dialect: new D1Dialect({ database: db }), type: "sqlite" },
  secret: process.env.BETTER_AUTH_SECRET!,
  baseURL: process.env.BETTER_AUTH_URL!,
  trustedOrigins:
    process.env.NODE_ENV === "production"
      ? ["https://drakeze.com", "https://www.drakeze.com"]
      : ["https://drakeze.com", "https://www.drakeze.com", "http://localhost:3000"],
  plugins: [dash()],
  emailAndPassword: {
    enabled: true,
    sendResetPassword: async ({ user, url }) => {
      // Reuses the guarded client in lib/resend.ts. This used to be its own
      // `new Resend(process.env.RESEND_API_KEY)` at module scope, and Resend's
      // constructor throws on an undefined key - so a missing RESEND_API_KEY
      // broke `next build` entirely, not just password resets.
      if (!resend) {
        throw new Error("RESEND_API_KEY is not set, so the reset email cannot be sent.")
      }

      await resend.emails.send({
        from: "Drakeze Admin <noreply@drakeze.com>",
        to: user.email,
        subject: "Reset your admin password",
        html: `
          <p>You requested a password reset for your Drakeze admin account.</p>
          <p><a href="${url}">Click here to reset your password</a></p>
          <p>This link expires in 1 hour. If you didn't request this, ignore this email.</p>
        `,
      })
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          // Only ADMIN_EMAIL may register, so the first visitor can't claim the single admin
          // slot. Fails closed if it is unset.
          if (!process.env.ADMIN_EMAIL || user.email !== process.env.ADMIN_EMAIL) {
            return false
          }
          // The single_admin trigger in migrations/0001_init.sql is the atomic guard;
          // this check just returns a clean refusal instead of a DB error.
          const existing = await db.prepare("SELECT 1 FROM user LIMIT 1").first()
          if (existing) {
            return false
          }
        },
      },
    },
  },
})
}

// One instance per isolate; the D1 binding only exists once a request (or build) context does.
let cached: ReturnType<typeof createAuth> | undefined
export async function getAuth() {
  return (cached ??= createAuth(await getD1()))
}
