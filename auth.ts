import NextAuth from "next-auth"
import Credentials from "next-auth/providers/credentials"
import type { Provider } from "next-auth/providers"
import { authConfig } from "./auth.config"
import { upsertProfileForSignIn } from "@/lib/auth/profiles"
import { adminLoginConfigured, checkAdminLogin, SHARED_ADMIN_EMAIL } from "@/lib/auth/admin-password"
import { requestIdentity, takeRateLimit } from "@/lib/security/rate-limit"

// Local-only login so admin flows can be tested without Google credentials.
// Never active in production builds (NODE_ENV is "production" there).
const devLoginEnabled = process.env.NODE_ENV !== "production" && process.env.AUTH_DEV_LOGIN === "1"

const providers: Provider[] = [...authConfig.providers]
if (devLoginEnabled) {
  providers.push(
    Credentials({
      id: "dev-login",
      name: "Dev login",
      credentials: { email: { label: "Email", type: "email" } },
      authorize: async (creds) => {
        const email = String(creds?.email || "").trim().toLowerCase()
        if (!email) return null
        return { id: email, email, name: email.split("@")[0] }
      },
    }),
  )
}

// Shared admin login: one username and password (from the server .env), not tied to a Google account.
providers.push(
  Credentials({
    id: "admin-login",
    name: "Admin login",
    credentials: { username: { label: "Username" }, password: { label: "Password", type: "password" } },
    authorize: async (creds) => {
      if (!adminLoginConfigured()) return null
      // 5 tries per 15 minutes per browser, and 30 per 15 minutes overall, to slow down password guessing.
      const visitor = await requestIdentity()
      const allowed =
        (await takeRateLimit("admin-login", visitor, 5, 15 * 60)) &&
        (await takeRateLimit("admin-login-all", "all", 30, 15 * 60))
      if (!allowed) return null
      const ok = await checkAdminLogin(String(creds?.username || ""), String(creds?.password || ""))
      return ok ? { id: SHARED_ADMIN_EMAIL, email: SHARED_ADMIN_EMAIL, name: "Admin" } : null
    },
  }),
)

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers,
  callbacks: {
    ...authConfig.callbacks,
    async signIn({ account, profile, user }) {
      if (account?.provider === "google") {
        // Only accept Google accounts with a verified email address
        return Boolean(profile?.email && (profile as any).email_verified !== false)
      }
      if (account?.provider === "dev-login") return devLoginEnabled && Boolean(user?.email)
      if (account?.provider === "admin-login") return user?.email === SHARED_ADMIN_EMAIL
      return false
    },
    async jwt({ token, user, account }) {
      // `user` is only present right after sign-in: link it to a user_profiles row.
      if (user?.email) {
        const profile = await upsertProfileForSignIn({
          email: user.email,
          name: user.name ?? null,
          image: user.image ?? null,
          forceAdmin: account?.provider === "admin-login" && user.email === SHARED_ADMIN_EMAIL,
        })
        token.uid = profile.id
        token.role = profile.role
      }
      return token
    },
  },
})
