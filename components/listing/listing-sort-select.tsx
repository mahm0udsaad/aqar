"use client"

import { usePathname, useRouter } from "next/navigation"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

const OPTIONS: [string, string, string][] = [
  ["newest", "الأحدث", "Newest"],
  ["price-low", "السعر: من الأقل للأعلى", "Price: low to high"],
  ["price-high", "السعر: من الأعلى للأقل", "Price: high to low"],
  ["area-large", "المساحة: الأكبر أولاً", "Size: largest first"],
  ["area-small", "المساحة: الأصغر أولاً", "Size: smallest first"],
]

export function ListingSortSelect({ lng, value }: { lng: string; value: string }) {
  const router = useRouter()
  const pathname = usePathname()
  return (
    <Select
      value={value}
      onValueChange={(v) => router.push(v === "newest" ? pathname : `${pathname}?sort=${encodeURIComponent(v)}`)}
    >
      <SelectTrigger className="w-[220px]" aria-label={lng === "ar" ? "ترتيب حسب" : "Sort by"}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {OPTIONS.map(([v, ar, en]) => (
          <SelectItem key={v} value={v}>
            {lng === "ar" ? ar : en}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
