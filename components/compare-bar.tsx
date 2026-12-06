"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { GitCompare, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useComparison } from "@/contexts/comparison-context"
import { assetUrl } from "@/lib/utils"

/** Floating bar shown once at least one listing is picked for comparison, so the next step is obvious. */
export function CompareBar({ lng }: { lng: string }) {
  const { comparisonList, count, clearComparison } = useComparison()
  const pathname = usePathname()
  const t = (ar: string, en: string) => (lng === "ar" ? ar : en)

  if (count === 0 || pathname.includes("/compare") || pathname.includes("/admin")) return null

  return (
    <div className="fixed inset-x-0 bottom-24 md:bottom-5 z-40 flex justify-center px-4 pointer-events-none">
      <div
        dir={lng === "ar" ? "rtl" : "ltr"}
        className="pointer-events-auto flex items-center gap-3 rounded-full border bg-background/95 backdrop-blur shadow-lg ps-4 pe-2 py-2 max-w-full"
      >
        <GitCompare className="h-5 w-5 text-blue-600 shrink-0" />
        <span className="text-sm font-medium whitespace-nowrap">
          {count === 1
            ? t("اخترت عقار واحد للمقارنة، اختار عقار تاني", "1 property picked, add one more to compare")
            : t(`${count} عقارات جاهزة للمقارنة`, `${count} properties ready to compare`)}
        </span>
        <div className="hidden sm:flex -space-x-2 rtl:space-x-reverse">
          {comparisonList.slice(0, 4).map((p) => (
            <span key={p.id} className="h-7 w-7 rounded-full border-2 border-background bg-muted overflow-hidden">
              {p.thumbnail_url && <img src={assetUrl(p.thumbnail_url)} alt="" className="h-full w-full object-cover" />}
            </span>
          ))}
        </div>
        {count >= 2 && (
          <Button asChild size="sm" className="rounded-full bg-blue-600 hover:bg-blue-700">
            <Link href={`/${lng}/compare`}>{t("قارن الآن", "Compare now")}</Link>
          </Button>
        )}
        <Button
          size="icon"
          variant="ghost"
          className="h-8 w-8 rounded-full"
          onClick={clearComparison}
          aria-label={t("مسح المقارنة", "Clear comparison")}
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}
