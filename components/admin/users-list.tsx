"use client"

import { useTransition } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { completeAccountDeletion, setUserRole, updateUserControl, type AdminUserRow } from "@/lib/actions/admin-users"

export function UsersList({ users, lng, currentAdminId }: { users: AdminUserRow[]; lng: string; currentAdminId: string }) {
  const [pending, startTransition] = useTransition()
  const router = useRouter()
  const isAr = lng === "ar"
  const run = (work: () => Promise<{ success: boolean; message?: string }>) => startTransition(async () => { const result = await work(); if (!result.success) toast.error(result.message); else router.refresh() })

  return <div className="space-y-3">{users.map((user) => (
    <Card key={user.id}><CardContent className="p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><div className="font-semibold">{user.full_name || user.email}</div><div className="text-sm text-muted-foreground" dir="ltr">{user.email}{user.phone ? ` · ${user.phone}` : ""}</div><div className="text-xs text-muted-foreground">{user.listing_count} {isAr ? "إعلانات" : "listings"}</div></div>
        <div className="flex flex-wrap gap-2">{user.role === "admin" ? <Badge>{isAr ? "مشرف" : "Admin"}</Badge> : <Badge variant="outline">{user.role}</Badge>}{user.account_type && <Badge>{user.account_type}</Badge>}{user.is_suspended && <Badge variant="destructive">{isAr ? "موقوف" : "Suspended"}</Badge>}{user.is_verified_broker && <Badge variant="secondary">{isAr ? "وسيط موثّق" : "Verified broker"}</Badge>}</div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => updateUserControl(user.id, "suspended", !user.is_suspended))}>{user.is_suspended ? (isAr ? "إلغاء الإيقاف" : "Unsuspend") : (isAr ? "إيقاف" : "Suspend")}</Button>
        {user.account_type === "broker" && <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => updateUserControl(user.id, "verified", !user.is_verified_broker))}>{user.is_verified_broker ? (isAr ? "إلغاء التوثيق" : "Remove verification") : (isAr ? "توثيق الوسيط" : "Verify broker")}</Button>}
        {user.role === "admin"
          ? user.id !== currentAdminId && <Button size="sm" variant="outline" disabled={pending} onClick={() => { if (window.confirm(isAr ? `إزالة صلاحيات المشرف من ${user.email}؟` : `Remove admin access from ${user.email}?`)) run(() => setUserRole(user.id, "user")) }}>{isAr ? "إزالة صلاحية المشرف" : "Remove admin"}</Button>
          : <Button size="sm" variant="outline" disabled={pending || user.is_suspended} onClick={() => { if (window.confirm(isAr ? `منح ${user.email} صلاحيات المشرف الكاملة؟` : `Give ${user.email} full admin access?`)) run(() => setUserRole(user.id, "admin")) }}>{isAr ? "تعيين كمشرف" : "Make admin"}</Button>}
        {user.pending_deletion_id && <Button size="sm" variant="destructive" disabled={pending} onClick={() => { if (window.confirm(isAr ? "حذف الحساب والإعلانات والرسائل نهائياً؟" : "Permanently delete this account, listings, and messages?")) run(() => completeAccountDeletion(user.id, user.pending_deletion_id!)) }}>{isAr ? "تنفيذ طلب الحذف" : "Complete deletion"}</Button>}
      </div>
    </CardContent></Card>
  ))}</div>
}
