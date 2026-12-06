import { assetUrl, areaLabel } from "@/lib/utils"
import { Navbar } from "@/components/navbar"
import { Footer } from "@/components/footer"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { getDictionary } from "@/lib/i18n/get-dictionary"
import type { Locale } from "@/lib/i18n/config"
import Link from "next/link"
import { MapPin } from "lucide-react"
import { createDb } from "@/lib/db"
import type { Database } from "@/lib/supabase/types"

// Listings change at any time: always render with fresh data from the database
export const dynamic = "force-dynamic"

interface AreasPageProps {
  params: Promise<{ lng: Locale }>
}

export async function generateMetadata({ params }: { params: Promise<{ lng: Locale }> }) {
  const { lng } = await params
  return {
    title: lng === "ar" ? "المناطق" : "Areas",
    description: lng === "ar" ? "استكشف جميع المناطق وعدد العقارات بكل منطقة" : "Explore all areas and the number of properties in each",
  }
}

export default async function AreasPage({ params }: AreasPageProps) {
  const { lng } = await params
  const dict = await getDictionary(lng)
  const supabase = createDb()

  // Fetch active areas
  const { data: areas } = await supabase
    .from("areas")
    .select("id, name, name_ar, name_en, slug, is_active, order_index, image_url")
    .eq("is_active", true)
    .order("order_index", { ascending: true })

  // Fetch property areas to count by name
  const { data: propsData } = await supabase
    .from("properties")
    .select("area, area_ar, area_en")
    .eq("status", "active")
    .eq("moderation_status", "approved")
    .orFilters([{ col: "expires_at", op: "is", val: null }, { col: "expires_at", op: "gt", val: new Date().toISOString() }])
    .not("area", "is", null)
    .not("area", "eq", "")

  // Count each listing once per name it is known by (Arabic, English, stored name)
  const areaCounts: Record<string, number> = {}
  propsData?.forEach((p: any) => {
    for (const n of new Set([p.area, p.area_ar, p.area_en].filter(Boolean).map((x: string) => x.toLowerCase()))) {
      areaCounts[n] = (areaCounts[n] || 0) + 1
    }
  })
  const countFor = (a: any) =>
    Math.max(...[a.name, a.name_ar, a.name_en].filter(Boolean).map((n: string) => areaCounts[n.toLowerCase()] || 0), 0)

  return (
    <div className="min-h-screen bg-background">
      <Navbar lng={lng} dict={dict} />
      <main className="container mx-auto px-4 py-8">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold mb-2">{lng === "ar" ? "المناطق" : "Areas"}</h1>
          <p className="text-muted-foreground">
            {lng === "ar" ? "تصفح المناطق واكتشف عدد العقارات المتاحة بكل منطقة" : "Browse areas and see how many properties are available in each area"}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {(areas || []).map((area: any) => {
            const count = countFor(area)
            const label = areaLabel(area, lng)
            return (
              <Link key={area.id} href={`/${lng}/search?area=${encodeURIComponent(area.name)}`}>
                <Card className="hover:shadow-md transition-shadow cursor-pointer h-full overflow-hidden">
                  {area.image_url && (
                    <img src={assetUrl(area.image_url)} alt={label} className="w-full h-32 object-cover" />
                  )}
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <MapPin className="w-4 h-4" />
                        {label}
                      </span>
                      <Badge variant={count > 0 ? "default" : "secondary"}>
                        {count} {count === 1 ? (lng === "ar" ? "عقار" : "Property") : (lng === "ar" ? "عقارات" : "Properties")}
                      </Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">
                      {lng === "ar" ? "انقر لعرض العقارات في هذه المنطقة" : "Click to view properties in this area"}
                    </p>
                  </CardContent>
                </Card>
              </Link>
            )
          })}
        </div>
      </main>
      <Footer dict={dict} lng={lng} />
    </div>
  )
}


