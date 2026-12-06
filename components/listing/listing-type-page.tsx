import Link from "next/link"
import { SlidersHorizontal, ChevronLeft, ChevronRight, Home } from "lucide-react"
import { Navbar } from "@/components/navbar"
import { Footer } from "@/components/footer"
import { PropertyCard } from "@/components/property-card"
import { Button } from "@/components/ui/button"
import { ScrollToTop } from "@/components/listing/scroll-to-top"
import { ListingSortSelect } from "@/components/listing/listing-sort-select"
import { getDictionary } from "@/lib/i18n/get-dictionary"
import { getPropertiesPage } from "@/lib/supabase/queries"
import type { Locale } from "@/lib/i18n/config"

const PAGE_SIZE = 24
const SORTS = new Set(["newest", "price-low", "price-high", "area-large", "area-small"])

/** "Properties for sale" / "Properties for rent": every listing of one type, own title, opens at the top. */
export async function ListingTypePage({
  lng,
  type,
  searchParams,
}: {
  lng: Locale
  type: "sale" | "rent"
  searchParams: { page?: string; sort?: string }
}) {
  const t = (ar: string, en: string) => (lng === "ar" ? ar : en)
  const page = Math.max(1, Math.min(1000, Number.parseInt(searchParams.page || "1", 10) || 1))
  const sort = searchParams.sort && SORTS.has(searchParams.sort) ? searchParams.sort : "newest"

  const [dict, result] = await Promise.all([
    getDictionary(lng),
    getPropertiesPage({ filters: { propertyType: type }, sort, page, limit: PAGE_SIZE }).catch(() => ({ properties: [], total: 0 })),
  ])
  const totalPages = Math.max(1, Math.ceil(result.total / PAGE_SIZE))
  const base = `/${lng}/${type === "sale" ? "for-sale" : "for-rent"}`
  const pageUrl = (n: number) => {
    const q = new URLSearchParams()
    if (sort !== "newest") q.set("sort", sort)
    if (n > 1) q.set("page", String(n))
    const s = q.toString()
    return s ? `${base}?${s}` : base
  }
  const title = type === "sale" ? t("عقارات للبيع", "Properties for Sale") : t("عقارات للإيجار", "Properties for Rent")
  const Prev = lng === "ar" ? ChevronRight : ChevronLeft
  const Next = lng === "ar" ? ChevronLeft : ChevronRight

  return (
    <div className="min-h-screen bg-background">
      <ScrollToTop pageKey={`${type}-${page}-${sort}`} />
      <Navbar lng={lng} dict={dict} />
      <main className="container mx-auto px-4 py-8">
        <nav className="flex items-center gap-2 text-sm text-muted-foreground mb-4" aria-label={t("مسار الصفحة", "Breadcrumb")}>
          <Link href={`/${lng}`} className="hover:text-primary flex items-center gap-1">
            <Home className="w-4 h-4" />
            {t("الرئيسية", "Home")}
          </Link>
          <span>/</span>
          <span className="text-foreground">{title}</span>
        </nav>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold mb-2">{title}</h1>
            <p className="text-muted-foreground">
              {result.total > 0
                ? t(`${result.total.toLocaleString("ar-EG")} عقار متاح`, `${result.total.toLocaleString("en-US")} available`)
                : t("لا توجد عقارات متاحة حالياً", "No properties available right now")}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link href={`/${lng}/${type === "sale" ? "for-rent" : "for-sale"}`}>
              <Button variant="ghost">
                {type === "sale" ? t("عقارات للإيجار", "For rent instead") : t("عقارات للبيع", "For sale instead")}
              </Button>
            </Link>
            <Link href={`/${lng}/search?type=${type}`}>
              <Button variant="outline" className="gap-2">
                <SlidersHorizontal className="w-4 h-4" />
                {t("فلترة وبحث متقدم", "Filter & search")}
              </Button>
            </Link>
            <ListingSortSelect lng={lng} value={sort} />
          </div>
        </div>

        {result.properties.length === 0 ? (
          <div className="text-center py-20 space-y-4">
            <p className="text-muted-foreground">{t("مفيش عقارات في الصفحة دي.", "No properties on this page.")}</p>
            <Link href={`/${lng}/listings/new`}>
              <Button>{t("أضف عقارك مجاناً", "List your property free")}</Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {result.properties.map((p) => (
              <PropertyCard key={p.id} property={p} lng={lng} />
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 mt-10">
            {page > 1 ? (
              <Link href={pageUrl(page - 1)}>
                <Button variant="outline" className="gap-1">
                  <Prev className="w-4 h-4" />
                  {t("السابق", "Previous")}
                </Button>
              </Link>
            ) : (
              <Button variant="outline" className="gap-1" disabled>
                <Prev className="w-4 h-4" />
                {t("السابق", "Previous")}
              </Button>
            )}
            <span className="text-sm text-muted-foreground px-3">
              {t(`صفحة ${page} من ${totalPages}`, `Page ${page} of ${totalPages}`)}
            </span>
            {page < totalPages ? (
              <Link href={pageUrl(page + 1)}>
                <Button variant="outline" className="gap-1">
                  {t("التالي", "Next")}
                  <Next className="w-4 h-4" />
                </Button>
              </Link>
            ) : (
              <Button variant="outline" className="gap-1" disabled>
                {t("التالي", "Next")}
                <Next className="w-4 h-4" />
              </Button>
            )}
          </div>
        )}
      </main>
      <Footer dict={dict} lng={lng} />
    </div>
  )
}
