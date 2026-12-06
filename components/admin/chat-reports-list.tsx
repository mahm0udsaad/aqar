"use client"

import Link from "next/link"
import { useTransition } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { resolveChatReport, type ChatReportItem } from "@/lib/actions/chat-moderation"

export function ChatReportsList({ items, lng }: { items: ChatReportItem[]; lng: string }) {
  const [pending, startTransition] = useTransition()
  const router = useRouter()
  const isAr = lng === "ar"
  const resolve = (id: string, outcome: "resolved" | "dismissed") => startTransition(async () => { await resolveChatReport(id, outcome); router.refresh() })
  if (!items.length) return <Card><CardContent className="p-10 text-center text-muted-foreground">{isAr ? "لا توجد بلاغات محادثات." : "No open chat reports."}</CardContent></Card>
  return <div className="space-y-3">{items.map((item) => <Card key={item.id}><CardContent className="p-4 space-y-3"><div className="font-semibold">{item.reason} · <Link className="hover:underline" href={`/${lng}/properties/${item.property_id}`}>{item.property_title}</Link></div><div className="text-sm text-muted-foreground" dir="ltr">{item.reporter_email} → {item.other_email}</div>{item.body && <p className="rounded bg-muted p-3 text-sm">{item.body}</p>}<div className="flex gap-2"><Button size="sm" disabled={pending} onClick={() => resolve(item.id, "resolved")}>{isAr ? "تم الحل" : "Resolve"}</Button><Button size="sm" variant="ghost" disabled={pending} onClick={() => resolve(item.id, "dismissed")}>{isAr ? "تجاهل" : "Dismiss"}</Button></div></CardContent></Card>)}</div>
}
