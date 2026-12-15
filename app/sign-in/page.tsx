import { headers } from "next/headers"
import { redirect } from "next/navigation"

import { getAuth } from "@/lib/auth"

import { AdminSignInForm } from "./sign-in-form"

export default async function SignInPage() {
  const session = await (await getAuth()).api.getSession({ headers: await headers() })

  if (session) {
    redirect("/admin")
  }

  return <AdminSignInForm />
}
