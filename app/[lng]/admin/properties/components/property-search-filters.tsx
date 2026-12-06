"use client"

import { useEffect, useRef, useState } from "react"
import { useSearchParams, useRouter, usePathname } from "next/navigation"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Search, X } from "lucide-react"
import { Dictionary } from "@/lib/i18n/types"
import { categoryLabel } from "@/lib/listing-options"

interface Category {
  id: string
  name: string
  name_ar?: string | null
  name_en?: string | null
}

interface PropertySearchFiltersProps {
  categories: Category[]
  dict: Dictionary
  lng: string
}

/** Search box + category + status. Filters live in the address so the server list follows them. */
export function PropertySearchFilters({ categories, dict, lng }: PropertySearchFiltersProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const [search, setSearch] = useState(searchParams.get("search") || "")
  const category = searchParams.get("category") || "all"
  const status = searchParams.get("status") || "all"
  const first = useRef(true)

  const push = (changes: Record<string, string | undefined>) => {
    const params = new URLSearchParams(searchParams.toString())
    for (const [k, v] of Object.entries(changes)) {
      if (v && v !== "all") params.set(k, v)
      else params.delete(k)
    }
    const q = params.toString()
    router.replace(q ? `${pathname}?${q}` : pathname)
  }

  // search after the admin stops typing
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    const timer = setTimeout(() => {
      if ((searchParams.get("search") || "") !== search.trim()) push({ search: search.trim() || undefined })
    }, 350)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search])

  const hasActiveFilters = !!search || category !== "all" || status !== "all"
  const s = dict.admin.properties.search

  return (
    <div className="flex flex-col sm:flex-row gap-4 flex-1 max-w-4xl">
      <div className="relative flex-1 max-w-md">
        <Search className="absolute start-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
        <Input
          placeholder={s.placeholder}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && push({ search: search.trim() || undefined })}
          className="ps-10"
        />
      </div>

      <Select value={category} onValueChange={(value) => push({ category: value })} dir={lng === "ar" ? "rtl" : "ltr"}>
        <SelectTrigger className="w-[180px]">
          <SelectValue placeholder={s.allCategories} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{s.allCategories}</SelectItem>
          {categories.map((cat) => (
            <SelectItem key={cat.id} value={cat.id}>
              {categoryLabel(cat as any, lng)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={status} onValueChange={(value) => push({ status: value })} dir={lng === "ar" ? "rtl" : "ltr"}>
        <SelectTrigger className="w-[180px]">
          <SelectValue placeholder={s.allStatuses} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{s.allStatuses}</SelectItem>
          <SelectItem value="active">{s.active}</SelectItem>
          <SelectItem value="draft">{s.draft}</SelectItem>
          <SelectItem value="sold">{s.sold}</SelectItem>
          <SelectItem value="rented">{s.rented}</SelectItem>
          <SelectItem value="inactive">{s.inactive}</SelectItem>
        </SelectContent>
      </Select>

      {hasActiveFilters && (
        <Button
          variant="outline"
          size="icon"
          aria-label={lng === "ar" ? "مسح الفلاتر" : "Clear filters"}
          onClick={() => {
            setSearch("")
            router.replace(pathname)
          }}
        >
          <X className="h-4 w-4" />
        </Button>
      )}
    </div>
  )
}
