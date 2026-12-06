import { notFound } from "next/navigation"
import { AdminHeader } from "@/components/admin/admin-header"
import { ChatReportsList } from "@/components/admin/chat-reports-list"
import { getChatReports } from "@/lib/actions/chat-moderation"
import { getDictionary } from "@/lib/i18n/get-dictionary"
import type { Locale } from "@/lib/i18n/config"
import { requireAdminPage } from "@/lib/auth/session"

export const dynamic = "force-dynamic"

export default async function ChatReportsPage({ params }: { params: Promise<{ lng: Locale }> }) {
  const { lng } = await params
  await requireAdminPage(lng)
  const [dict, reports] = await Promise.all([getDictionary(lng), getChatReports()])
  if (!reports) notFound()
  return <div><AdminHeader title={lng === "ar" ? "بلاغات المحادثات" : "Chat reports"} description={lng === "ar" ? "مراجعة الرسائل المبلغ عنها" : "Review reported conversations and messages"} lng={lng} dict={dict} /><div className="p-6"><ChatReportsList items={reports} lng={lng} /></div></div>
}
