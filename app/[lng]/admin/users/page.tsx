import { notFound } from "next/navigation"
import { AdminHeader } from "@/components/admin/admin-header"
import { UsersList } from "@/components/admin/users-list"
import { getUsersForAdmin } from "@/lib/actions/admin-users"
import { getAdminUser } from "@/lib/auth/session"
import { getDictionary } from "@/lib/i18n/get-dictionary"
import type { Locale } from "@/lib/i18n/config"
import { requireAdminPage } from "@/lib/auth/session"

export const dynamic = "force-dynamic"

export default async function AdminUsersPage({ params }: { params: Promise<{ lng: Locale }> }) {
  const { lng } = await params
  await requireAdminPage(lng)
  const [dict, users, admin] = await Promise.all([getDictionary(lng), getUsersForAdmin(), getAdminUser()])
  if (!users || !admin) notFound()
  return <div><AdminHeader title={lng === "ar" ? "المستخدمون والمعلنون" : "Users and advertisers"} description={lng === "ar" ? "إيقاف الحسابات وتوثيق الوسطاء وإدارة المشرفين ومراجعة طلبات الحذف" : "Suspend accounts, verify brokers, manage admins, and process deletion requests"} lng={lng} dict={dict} /><div className="p-6"><UsersList users={users} lng={lng} currentAdminId={admin.id} /></div></div>
}
