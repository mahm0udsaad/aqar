import type { Metadata } from "next"
import { ListingTypePage } from "@/components/listing/listing-type-page"
import type { Locale } from "@/lib/i18n/config"

// Listings change at any time: always render with fresh data from the database
export const dynamic = "force-dynamic"

export async function generateMetadata({ params }: { params: Promise<{ lng: Locale }> }): Promise<Metadata> {
  const { lng } = await params
  return {
    title: lng === "ar" ? "عقارات للإيجار" : "Properties for Rent",
    description: lng === "ar" ? "كل العقارات المعروضة للإيجار في مصر من الملاك والوسطاء" : "All properties for rent in Egypt from owners and brokers",
  }
}

export default async function ForRentPage({
  params,
  searchParams,
}: {
  params: Promise<{ lng: Locale }>
  searchParams: Promise<{ page?: string; sort?: string }>
}) {
  const [{ lng }, sp] = await Promise.all([params, searchParams])
  return <ListingTypePage lng={lng} type="rent" searchParams={sp} />
}
