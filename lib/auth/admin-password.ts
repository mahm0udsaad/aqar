import "server-only"
import { scrypt, timingSafeEqual } from "crypto"

/**
 * Shared admin login (username + password), separate from anyone's Google account.
 *
 * Env:
 *   ADMIN_LOGIN_USERNAME       the username to type on /auth/admin
 *   ADMIN_LOGIN_PASSWORD_HASH  made with `node scripts/hash-admin-password.mjs` (never the plain password)
 *
 * The hash format is scrypt:<salt>:<key>, both base64url. It has no "$" so .env variable expansion leaves it alone.
 */

/** The user_profiles row every shared-admin sign-in maps to (.invalid can never be a real mailbox). */
export const SHARED_ADMIN_EMAIL = "site-admin@aqar.invalid"

const KEY_LENGTH = 64

function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scrypt(password, salt, KEY_LENGTH, (error, key) => (error ? reject(error) : resolve(key))),
  )
}

function sameText(a: string, b: string) {
  const left = Buffer.from(a)
  const right = Buffer.from(b)
  return left.length === right.length && timingSafeEqual(left, right)
}

export function adminLoginConfigured() {
  return Boolean(process.env.ADMIN_LOGIN_USERNAME && process.env.ADMIN_LOGIN_PASSWORD_HASH)
}

export async function checkAdminLogin(username: string, password: string): Promise<boolean> {
  const expectedUser = (process.env.ADMIN_LOGIN_USERNAME || "").trim()
  const [scheme, saltText, keyText] = (process.env.ADMIN_LOGIN_PASSWORD_HASH || "").trim().split(":")
  if (!expectedUser || scheme !== "scrypt" || !saltText || !keyText || !password) return false

  const expectedKey = Buffer.from(keyText, "base64url")
  // Always run scrypt, even for a wrong username, so timing doesn't reveal which part was wrong.
  const actualKey = await derive(password, Buffer.from(saltText, "base64url"))
  const passwordOk = actualKey.length === expectedKey.length && timingSafeEqual(actualKey, expectedKey)
  return sameText(username.trim().toLowerCase(), expectedUser.toLowerCase()) && passwordOk
}
