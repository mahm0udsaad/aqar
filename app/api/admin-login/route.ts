import { AuthError } from "next-auth"
import { signIn } from "@/auth"

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || ""

/** A 303 with a relative Location, so it works behind the hosting proxy whatever host it reports. */
function goTo(path: string) {
  return new Response(null, { status: 303, headers: { Location: `${BASE_PATH}${path}` } })
}

/**
 * Shared admin sign-in. The /auth/admin page posts a plain HTML form here (no server action),
 * so it keeps working when the page was opened before a deploy, and the browser does a full
 * page load afterwards: nothing from a previously signed-in account stays in memory.
 */
export async function POST(req: Request) {
  const form = await req.formData().catch(() => null)
  const lng = form?.get("lng") === "en" ? "en" : "ar"

  // Only accept the form from this site.
  const origin = req.headers.get("origin")
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host")
  if (origin && host && new URL(origin).host !== host) return goTo(`/${lng}/auth/admin?error=1`)
  if (!form) return goTo(`/${lng}/auth/admin?error=1`)

  try {
    await signIn("admin-login", {
      username: String(form.get("username") || ""),
      password: String(form.get("password") || ""),
      redirect: false,
    })
  } catch (error) {
    // Wrong password or too many tries
    if (error instanceof AuthError) return goTo(`/${lng}/auth/admin?error=1`)
    throw error
  }
  return goTo(`/${lng}/admin`)
}
