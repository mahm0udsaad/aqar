import { notFound } from "next/navigation"
import { AdminHeader } from "@/components/admin/admin-header"
import { ContactMessagesList } from "@/components/admin/contact-messages-list"
import { getContactMessages } from "@/lib/actions/contact"
import { getDictionary } from "@/lib/i18n/get-dictionary"
import type { Locale } from "@/lib/i18n/config"
import { requireAdminPage } from "@/lib/auth/session"

export const dynamic = "force-dynamic"

export default async function AdminContactPage({ params }: { params: Promise<{ lng: Locale }> }) {
  const { lng } = await params
  await requireAdminPage(lng)
  const [dict, messages] = await Promise.all([getDictionary(lng), getContactMessages()])
  if (!messages) notFound()

  return (
    <div>
      <AdminHeader title={lng === "ar" ? "رسائل التواصل" : "Contact inbox"} description={lng === "ar" ? "رسائل الزوار المرسلة من صفحة تواصل معنا" : "Messages submitted through the public contact page"} lng={lng} dict={dict} />
      <div className="p-6"><ContactMessagesList items={messages} lng={lng} /></div>
    </div>
  )
}
