"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { ImageIcon, Save } from "lucide-react"
import { toast } from "sonner"
import { AdminHeader } from "@/components/admin/admin-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { getHomeContentForAdmin, saveHomeContent } from "@/lib/actions/site-content"
import { uploadImages } from "@/lib/actions/uploads"
import type { Dictionary } from "@/lib/i18n/types"
import type { Locale } from "@/lib/i18n/config"
import { assetUrl } from "@/lib/utils"

export function SettingsClientPage({ lng, dict }: { lng: Locale; dict: Dictionary }) {
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [hero, setHero] = useState({ title_en: "", title_ar: "", subtitle_en: "", subtitle_ar: "", background_image_url: "" })
  const [stats, setStats] = useState<Record<string, string>>({ properties_for_sale: "", properties_for_rent: "", new_projects: "", happy_customers: "" })

  useEffect(() => {
    void getHomeContentForAdmin().then((latest) => {
      if (latest.hero) setHero(latest.hero)
      setStats((current) => ({ ...current, ...latest.stats }))
    })
  }, [])

  const save = async () => {
    setSaving(true)
    try {
      const result = await saveHomeContent(hero, stats)
      if (!result.success) throw new Error(result.message)
      toast.success(lng === "ar" ? "تم حفظ محتوى الصفحة الرئيسية" : "Homepage content saved")
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Save failed")
    } finally {
      setSaving(false)
    }
  }

  const upload = async (file: File) => {
    const form = new FormData()
    form.append("files", file)
    form.append("bucket", "site-images")
    form.append("prefix", "homepage")
    const result = await uploadImages({ success: false }, form)
    if (!result.success || !result.urls?.[0]) {
      toast.error(result.message || "Upload failed")
      return
    }
    setHero((current) => ({ ...current, background_image_url: result.urls![0] }))
  }

  const labels: Record<string, string> = {
    properties_for_sale: lng === "ar" ? "عقارات للبيع" : "Properties for sale",
    properties_for_rent: lng === "ar" ? "عقارات للإيجار" : "Properties for rent",
    new_projects: lng === "ar" ? "مشروعات جديدة" : "New projects",
    happy_customers: lng === "ar" ? "عملاء سعداء" : "Happy customers",
  }

  return (
    <div>
      <AdminHeader title={dict.admin.settings.title} description={lng === "ar" ? "إدارة المحتوى الفعلي الظاهر في الصفحة الرئيسية" : "Manage the content displayed on the homepage"} lng={lng} dict={dict} />
      <div className="mx-auto max-w-4xl space-y-6 p-6">
        <Card>
          <CardHeader><CardTitle>{lng === "ar" ? "القسم الرئيسي" : "Hero section"}</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div><Label htmlFor="hero_title_en">Title (EN)</Label><Input id="hero_title_en" value={hero.title_en} onChange={(event) => setHero((current) => ({ ...current, title_en: event.target.value }))} /></div>
              <div><Label htmlFor="hero_title_ar">العنوان (AR)</Label><Input id="hero_title_ar" value={hero.title_ar} onChange={(event) => setHero((current) => ({ ...current, title_ar: event.target.value }))} /></div>
              <div><Label htmlFor="hero_subtitle_en">Subtitle (EN)</Label><Input id="hero_subtitle_en" value={hero.subtitle_en} onChange={(event) => setHero((current) => ({ ...current, subtitle_en: event.target.value }))} /></div>
              <div><Label htmlFor="hero_subtitle_ar">العنوان الفرعي (AR)</Label><Input id="hero_subtitle_ar" value={hero.subtitle_ar} onChange={(event) => setHero((current) => ({ ...current, subtitle_ar: event.target.value }))} /></div>
            </div>
            <div>
              <Label htmlFor="hero_image">{lng === "ar" ? "صورة الخلفية" : "Background image"}</Label>
              <div className="flex items-center gap-2"><Input id="hero_image" value={hero.background_image_url} onChange={(event) => setHero((current) => ({ ...current, background_image_url: event.target.value }))} /><ImageIcon className="h-4 w-4" /></div>
              <Input className="mt-2" type="file" accept="image/*" onChange={(event) => { const file = event.target.files?.[0]; if (file) void upload(file) }} />
              {hero.background_image_url && <img className="mt-3 h-40 w-full rounded-md object-cover" src={assetUrl(hero.background_image_url)} alt="" />}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>{lng === "ar" ? "إحصاءات الصفحة الرئيسية" : "Homepage statistics"}</CardTitle></CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            {Object.entries(labels).map(([key, label]) => <div key={key}><Label htmlFor={key}>{label}</Label><Input id={key} value={stats[key] || ""} onChange={(event) => setStats((current) => ({ ...current, [key]: event.target.value }))} /></div>)}
          </CardContent>
        </Card>
        <div className="flex justify-end"><Button onClick={save} disabled={saving}><Save className="me-2 h-4 w-4" />{saving ? (lng === "ar" ? "جارٍ الحفظ" : "Saving") : dict.admin.settings.save}</Button></div>
      </div>
    </div>
  )
}
