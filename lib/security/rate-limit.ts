import "server-only"

import { createHmac, randomUUID } from "crypto"
import { cookies, headers } from "next/headers"
import { query } from "@/lib/db/pool"

const VISITOR_COOKIE = "aqar_visitor"

function digest(value: string) {
  const secret = process.env.AUTH_SECRET || "aqar-development-only-secret"
  return createHmac("sha256", secret).update(value).digest("hex")
}

export async function requestIdentity() {
  const jar = await cookies()
  let visitorId = jar.get(VISITOR_COOKIE)?.value
  if (!visitorId) {
    visitorId = randomUUID()
    try {
      jar.set(VISITOR_COOKIE, visitorId, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 365 * 24 * 60 * 60,
      })
    } catch {
      // Some read-only rendering contexts cannot set cookies; the IP/UA still provides a fallback identity.
    }
  }

  const h = await headers()
  const forwarded = (h.get("x-forwarded-for") || "").split(",")[0].trim()
  const ip = forwarded || h.get("x-real-ip") || "unknown"
  const userAgent = (h.get("user-agent") || "unknown").slice(0, 300)
  return digest(`${visitorId}|${ip}|${userAgent}`)
}

export async function takeRateLimit(scope: string, keyHash: string, maximum: number, windowSeconds: number) {
  const windowKey = Math.floor(Date.now() / 1000 / windowSeconds)
  const result = await query<{ hits: number }>(
    `INSERT INTO request_rate_limits (scope, key_hash, window_key, hits, expires_at)
     VALUES ($1, $2, $3, 1, now() + ($4::int * interval '1 second'))
     ON CONFLICT (scope, key_hash, window_key)
     DO UPDATE SET hits = request_rate_limits.hits + 1
     RETURNING hits`,
    [scope, keyHash, windowKey, windowSeconds * 2],
  )
  return (result.rows[0]?.hits ?? maximum + 1) <= maximum
}
