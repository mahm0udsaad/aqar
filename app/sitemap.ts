import type { MetadataRoute } from "next"
import { query } from "@/lib/db/pool"

export const dynamic = "force-dynamic"

function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL || "https://www.alakkareya.com/aqar").replace(/\/$/, "")
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl()
  const locales = ["ar", "en"]
  const staticPaths = ["", "/for-sale", "/for-rent", "/search", "/categories", "/areas", "/contact", "/legal/terms", "/legal/policies"]
  const [properties, categories] = await Promise.all([
    query<{ id: string; updated_at: string | null }>(
      `SELECT id, updated_at FROM properties WHERE status = 'active' AND moderation_status = 'approved'
         AND COALESCE(expires_at, 'infinity'::timestamptz) > now() ORDER BY updated_at DESC`,
    ),
    query<{ slug: string; updated_at: string | null }>(`SELECT slug, updated_at FROM categories ORDER BY order_index`),
  ])

  const entries: MetadataRoute.Sitemap = []
  for (const lng of locales) {
    for (const path of staticPaths) entries.push({ url: `${base}/${lng}${path}`, changeFrequency: path === "" ? "daily" : "weekly", priority: path === "" ? 1 : 0.7 })
    for (const row of categories.rows) entries.push({ url: `${base}/${lng}/categories/${row.slug}`, lastModified: row.updated_at || undefined, changeFrequency: "daily", priority: 0.8 })
    for (const row of properties.rows) entries.push({ url: `${base}/${lng}/properties/${row.id}`, lastModified: row.updated_at || undefined, changeFrequency: "weekly", priority: 0.8 })
  }
  return entries
}
