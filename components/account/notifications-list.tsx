"use client"

import Link from "next/link"
import { useTransition } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { markAllNotificationsRead, markNotificationRead, type UserNotification } from "@/lib/actions/notifications"

export function NotificationsList({ items, lng }: { items: UserNotification[]; lng: string }) {
  const [pending, startTransition] = useTransition()
  const router = useRouter()
  const isAr = lng === "ar"
  const refreshAfter = (work: () => Promise<unknown>) => startTransition(async () => { await work(); router.refresh() })

  return (
    <div className="space-y-4">
      {items.some((item) => !item.read_at) && <div className="flex justify-end"><Button variant="outline" disabled={pending} onClick={() => refreshAfter(markAllNotificationsRead)}>{isAr ? "تحديد الكل كمقروء" : "Mark all read"}</Button></div>}
      {!items.length && <Card><CardContent className="p-10 text-center text-muted-foreground">{isAr ? "لا توجد إشعارات." : "No notifications."}</CardContent></Card>}
      {items.map((item) => {
        const content = (
          <Card className={!item.read_at ? "border-primary/50 bg-primary/5" : ""}>
            <CardContent className="p-4">
              <div className="font-semibold">{isAr ? item.title_ar : item.title_en}</div>
              {(isAr ? item.body_ar : item.body_en) && <p className="mt-1 text-sm text-muted-foreground">{isAr ? item.body_ar : item.body_en}</p>}
              <div className="mt-2 text-xs text-muted-foreground">{new Date(item.created_at).toLocaleString(isAr ? "ar-EG" : "en-GB")}</div>
            </CardContent>
          </Card>
        )
        return item.link ? <Link key={item.id} href={`/${lng}${item.link}`} onClick={() => { if (!item.read_at) void markNotificationRead(item.id) }}>{content}</Link> : <div key={item.id} onClick={() => { if (!item.read_at) void markNotificationRead(item.id) }}>{content}</div>
      })}
    </div>
  )
}
