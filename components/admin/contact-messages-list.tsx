"use client"

import { useTransition } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { updateContactMessageStatus, type ContactMessage } from "@/lib/actions/contact"

export function ContactMessagesList({ items, lng }: { items: ContactMessage[]; lng: string }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const isAr = lng === "ar"

  const update = (id: string, status: ContactMessage["status"]) => {
    startTransition(async () => {
      const result = await updateContactMessageStatus(id, status)
      if (!result.success) toast.error(result.message)
      else router.refresh()
    })
  }

  if (!items.length) {
    return <Card><CardContent className="p-10 text-center text-muted-foreground">{isAr ? "لا توجد رسائل تواصل." : "No contact messages."}</CardContent></Card>
  }

  return (
    <div className="space-y-3">
      {items.map((item) => (
        <Card key={item.id} className={pending ? "opacity-70" : ""}>
          <CardContent className="p-4 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="font-semibold">{item.name}</div>
                <div className="text-sm text-muted-foreground" dir="ltr">{item.email}{item.phone ? ` · ${item.phone}` : ""}</div>
                <div className="text-xs text-muted-foreground">{new Date(item.created_at).toLocaleString(isAr ? "ar-EG" : "en-GB")}</div>
              </div>
              <div className="flex gap-2"><Badge variant="outline">{item.subject}</Badge><Badge>{item.status}</Badge></div>
            </div>
            <p className="whitespace-pre-wrap rounded-md bg-muted p-3 text-sm">{item.message}</p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" disabled={pending} onClick={() => update(item.id, "read")}>{isAr ? "مقروءة" : "Mark read"}</Button>
              <Button size="sm" disabled={pending} onClick={() => update(item.id, "resolved")}>{isAr ? "تم الحل" : "Resolve"}</Button>
              <Button size="sm" variant="ghost" disabled={pending} onClick={() => update(item.id, "spam")}>{isAr ? "مزعجة" : "Spam"}</Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
