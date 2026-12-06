import { redirect } from "next/navigation"
import { Navbar } from "@/components/navbar"
import { NotificationsList } from "@/components/account/notifications-list"
import { getMyNotifications } from "@/lib/actions/notifications"
import { getDictionary } from "@/lib/i18n/get-dictionary"
import type { Locale } from "@/lib/i18n/config"

export const dynamic = "force-dynamic"
export const metadata = { robots: { index: false } }

export default async function NotificationsPage({ params }: { params: Promise<{ lng: Locale }> }) {
  const { lng } = await params
  const [dict, notifications] = await Promise.all([getDictionary(lng), getMyNotifications()])
  if (!notifications) redirect(`/${lng}/auth/login`)
  return <div className="min-h-screen bg-background"><Navbar lng={lng} dict={dict} /><main className="mx-auto max-w-3xl px-4 py-8"><h1 className="mb-6 text-3xl font-bold">{lng === "ar" ? "الإشعارات" : "Notifications"}</h1><NotificationsList items={notifications} lng={lng} /></main></div>
}
