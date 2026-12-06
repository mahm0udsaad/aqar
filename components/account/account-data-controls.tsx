"use client"

import { useState, useTransition } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { cancelAccountDeletion, exportMyAccountData, requestAccountDeletion } from "@/lib/actions/account"

export function AccountDataControls({ lng, pendingDeletion }: { lng: string; pendingDeletion: boolean }) {
  const isAr = lng === "ar"
  const [requested, setRequested] = useState(pendingDeletion)
  const [pending, startTransition] = useTransition()

  const download = () => startTransition(async () => {
    const data = await exportMyAccountData()
    if (!data) {
      toast.error(isAr ? "سجّل الدخول أولاً" : "Please sign in")
      return
    }
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }))
    const anchor = document.createElement("a")
    anchor.href = url
    anchor.download = `aqar-account-${new Date().toISOString().slice(0, 10)}.json`
    anchor.click()
    URL.revokeObjectURL(url)
  })

  const requestDeletion = () => {
    if (!window.confirm(isAr ? "إرسال طلب حذف الحساب وكل بياناته؟ يمكنك إلغاء الطلب قبل تنفيذه." : "Request deletion of your account and data? You can cancel before it is processed.")) return
    startTransition(async () => {
      const result = await requestAccountDeletion()
      if (result.success) { setRequested(true); toast.success(isAr ? "تم إرسال الطلب" : "Request submitted") }
      else toast.error(result.message)
    })
  }

  const cancel = () => startTransition(async () => { await cancelAccountDeletion(); setRequested(false); toast.success(isAr ? "تم إلغاء الطلب" : "Request cancelled") })

  return (
    <div className="mt-6 border-t pt-5 space-y-3">
      <h2 className="font-semibold">{isAr ? "بيانات الحساب" : "Account data"}</h2>
      <p className="text-sm text-muted-foreground">{isAr ? "نزّل نسخة من بياناتك أو اطلب حذف حسابك." : "Download a copy of your data or request account deletion."}</p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" disabled={pending} onClick={download}>{isAr ? "تنزيل بياناتي" : "Download my data"}</Button>
        {requested ? <Button type="button" variant="outline" disabled={pending} onClick={cancel}>{isAr ? "إلغاء طلب الحذف" : "Cancel deletion request"}</Button> : <Button type="button" variant="destructive" disabled={pending} onClick={requestDeletion}>{isAr ? "طلب حذف الحساب" : "Request account deletion"}</Button>}
      </div>
      {requested && <p className="text-sm text-amber-700">{isAr ? "طلب الحذف قيد المراجعة." : "Your deletion request is awaiting review."}</p>}
    </div>
  )
}
