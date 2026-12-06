import { redirect } from "next/navigation"
import { ShieldCheck } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { adminLoginConfigured } from "@/lib/auth/admin-password"
import { getCurrentUser } from "@/lib/auth/session"
import type { Locale } from "@/lib/i18n/config"

export const dynamic = "force-dynamic"

export default async function AdminLoginPage({
  params,
  searchParams,
}: {
  params: Promise<{ lng: Locale }>
  searchParams: Promise<{ error?: string }>
}) {
  const { lng } = await params
  const { error } = await searchParams
  const isAr = lng === "ar"
  const user = await getCurrentUser()
  if (user?.role === "admin") redirect(`/${lng}/admin`)
  const configured = adminLoginConfigured()

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <ShieldCheck className="w-12 h-12 text-primary" />
          </div>
          <CardTitle className="text-2xl">{isAr ? "دخول الإدارة" : "Admin sign-in"}</CardTitle>
          <CardDescription>
            {isAr ? "اسم المستخدم وكلمة المرور الخاصة بلوحة الإدارة" : "The admin panel's username and password"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>
                {isAr
                  ? "اسم المستخدم أو كلمة المرور غير صحيحة، أو محاولات كثيرة. انتظر قليلاً ثم حاول مرة أخرى."
                  : "Wrong username or password, or too many tries. Wait a few minutes and try again."}
              </AlertDescription>
            </Alert>
          )}
          {!configured ? (
            <p className="text-sm text-muted-foreground">
              {isAr ? "دخول الإدارة بكلمة مرور غير مفعّل على هذا الخادم." : "Admin password sign-in isn't set up on this server."}
            </p>
          ) : (
            <form method="post" action={`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/api/admin-login`} className="space-y-3">
              <input type="hidden" name="lng" value={lng} />
              <div className="space-y-1">
                <Label htmlFor="username">{isAr ? "اسم المستخدم" : "Username"}</Label>
                <Input id="username" name="username" autoComplete="username" dir="ltr" required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="password">{isAr ? "كلمة المرور" : "Password"}</Label>
                <Input id="password" name="password" type="password" autoComplete="current-password" dir="ltr" required />
              </div>
              <Button type="submit" className="w-full">
                {isAr ? "دخول" : "Sign in"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
