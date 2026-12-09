// Creates the single admin through the running app (local `bun dev`/`wrangler dev`
// or production). The single_admin trigger rejects a second user.
const email = process.env.ADMIN_EMAIL
const password = process.env.ADMIN_PASSWORD
const base = process.env.BETTER_AUTH_URL ?? "http://localhost:3000"

if (!email || !password) {
  console.error("ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env")
  process.exit(1)
}

async function main() {
  console.log(`Creating admin user ${email} at ${base}`)
  const res = await fetch(`${base}/api/auth/sign-up/email`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: base },
    body: JSON.stringify({ email, password, name: "Admin" }),
  })

  if (!res.ok) {
    console.error("Failed to create admin:", res.status, await res.text())
    process.exit(1)
  }
  console.log("Admin user created successfully.")
}

main()
