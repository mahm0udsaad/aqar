import "server-only"
import { db as supabase, escapeLike } from "@/lib/db"
import type { Database } from "./types"

type Property = Database["public"]["Tables"]["properties"]["Row"]
type Category = Database["public"]["Tables"]["categories"]["Row"]
type PropertyImage = Database["public"]["Tables"]["property_images"]["Row"]
type PropertyRating = Database["public"]["Tables"]["property_ratings"]["Row"]
type PropertyVideo = Database["public"]["Tables"]["property_videos"]["Row"]
type PropertyInsert = Database["public"]["Tables"]["properties"]["Insert"]
type PropertyUpdate = Database["public"]["Tables"]["properties"]["Update"]
type Area = Database["public"]["Tables"]["areas"]["Row"]
type HomeHero = Database["public"]["Tables"]["home_hero"]["Row"]
type HomeStat = Database["public"]["Tables"]["home_stats"]["Row"]

export interface PropertyWithDetails extends Property {
  categories: Category | null
  property_images: PropertyImage[]
  property_ratings: PropertyRating | null
  areas: Area | null
  location_iframe_url: string | null
  property_videos?: PropertyVideo[]
}

export interface SearchFilters {
  category?: string
  minPrice?: number
  maxPrice?: number
  bedrooms?: number
  bathrooms?: number
  location?: string
  propertyType?: "sale" | "rent"
  amenities?: string[]
  features?: string[]
  minSize?: number
  maxSize?: number
  area?: string
  ownerType?: "owner" | "broker"
  isNew?: boolean
  isFeatured?: boolean
  isVerified?: boolean
  minPricePerMeter?: number
  maxPricePerMeter?: number
  floor?: number
  yearBuilt?: number
}

// Applies the shared listing filters. User-provided text goes through escapeLike + orFilters,
// never into a raw PostgREST-style string.
function applyFilters(query: any, filters?: SearchFilters) {
  if (!filters) return query
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined)
  const text = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim().slice(0, 100) : undefined)

  if (text(filters.category)) query = query.eq("category_id", text(filters.category))
  if (num(filters.minPrice)) query = query.gte("price", filters.minPrice)
  if (num(filters.maxPrice)) query = query.lte("price", filters.maxPrice)
  if (num(filters.bedrooms)) query = query.eq("bedrooms", filters.bedrooms)
  if (num(filters.bathrooms)) query = query.eq("bathrooms", filters.bathrooms)
  const location = text(filters.location)
  if (location) {
    const like = `%${escapeLike(location)}%`
    query = query.orFilters([
      { col: "location", op: "ilike", val: like },
      { col: "location_en", op: "ilike", val: like },
      { col: "location_ar", op: "ilike", val: like },
      { col: "area", op: "ilike", val: like },
      { col: "area_ar", op: "ilike", val: like },
      { col: "area_en", op: "ilike", val: like },
    ])
  }
  if (filters.propertyType === "sale" || filters.propertyType === "rent") query = query.eq("property_type", filters.propertyType)
  if (filters.ownerType === "owner" || filters.ownerType === "broker") query = query.eq("owner_type", filters.ownerType)
  if (num(filters.minSize)) query = query.gte("size", filters.minSize)
  if (num(filters.maxSize)) query = query.lte("size", filters.maxSize)
  if (Array.isArray(filters.amenities) && filters.amenities.length > 0) query = query.contains("amenities", filters.amenities.map(String))
  if (Array.isArray(filters.features) && filters.features.length > 0) query = query.contains("features", filters.features.map(String))
  const area = text(filters.area)
  if (area) {
    const like = `%${escapeLike(area)}%`
    query = query.orFilters([
      { col: "area", op: "ilike", val: like },
      { col: "area_ar", op: "ilike", val: like },
      { col: "area_en", op: "ilike", val: like },
    ])
  }
  if (typeof filters.isNew === "boolean") query = query.eq("is_new", filters.isNew)
  if (typeof filters.isFeatured === "boolean") query = query.eq("is_featured", filters.isFeatured)
  if (typeof filters.isVerified === "boolean") query = query.eq("is_verified", filters.isVerified)
  if (num(filters.minPricePerMeter)) query = query.gte("price_per_meter", filters.minPricePerMeter)
  if (num(filters.maxPricePerMeter)) query = query.lte("price_per_meter", filters.maxPricePerMeter)
  if (num(filters.floor)) query = query.eq("floor", filters.floor)
  if (num(filters.yearBuilt)) query = query.eq("year_built", filters.yearBuilt)
  return query
}

// Public listing order: admin-pinned listings first (by their position), then the rest by first upload date, newest first.
function defaultOrder(query: any) {
  return query.order("pin_rank", { ascending: true, nullsFirst: false }).order("created_at", { ascending: false })
}

function unexpired(query: any) {
  return query.orFilters([
    { col: "expires_at", op: "is", val: null },
    { col: "expires_at", op: "gt", val: new Date().toISOString() },
  ])
}

function sortImages(rows: any[]) {
  rows.forEach((p) => p?.property_images?.sort((a: any, b: any) => (a.order_index || 0) - (b.order_index || 0)))
  return rows
}

// Properties
export async function getProperties(filters?: SearchFilters) {
  const query = applyFilters(
    unexpired(supabase
      .from("properties")
      .select(`
      *,
      categories (*),
      property_images (*),
      property_ratings (*),
      areas (*)
    `)
      .eq("status", "active")
    .eq("moderation_status", "approved")),
    filters,
  )

  const { data, error } = await defaultOrder(query)

  if (error) {
    console.error("Error fetching properties:", error)
    return []
  }

  return sortImages(data) as PropertyWithDetails[]
}

/**
 * A public listing (active + approved). With includeUnpublished, any status is returned:
 * callers must check that the viewer is the owner or an admin before showing it.
 */
export async function getPropertyById(id: string, opts: { includeUnpublished?: boolean } = {}) {
  if (!/^[0-9a-f-]{36}$/i.test(id || "")) return null
  let query = supabase
    .from("properties")
    .select(`
      *,
      categories (*),
      property_images (*),
      property_ratings (*),
      areas (*),
      property_videos (*),
      locations (id, name_ar, name_en, slug, level),
      user_profiles (id, full_name, avatar_url, account_type, office_name, is_verified_broker, created_at)
    `)
    .eq("id", id)
  if (!opts.includeUnpublished) query = unexpired(query.eq("status", "active").eq("moderation_status", "approved"))
  const { data, error } = await query.maybeSingle()

  if (error || !data) {
    if (error) console.error("Error fetching property:", error)
    return null
  }

  // Sort property images by order_index
  if (data.property_images) {
    data.property_images.sort((a: PropertyImage, b: PropertyImage) => (a.order_index || 0) - (b.order_index || 0))
  }

  // Sort property videos by order_index
  if ((data as any).property_videos) {
    ;(data as any).property_videos.sort((a: PropertyVideo, b: PropertyVideo) => (a.order_index || 0) - (b.order_index || 0))
  }

  return data as PropertyWithDetails
}

export async function getFeaturedProperties() {
  const { data, error } = await unexpired(supabase
    .from("properties")
    .select(`
      *,
      categories (*),
      property_images (*),
      areas (*)
    `)
    .eq("is_featured", true)
    .eq("status", "active")
    .eq("moderation_status", "approved"))
    .order("is_main_featured", { ascending: false })
    .order("order_index", { ascending: true })
    .limit(6)

  if (error) {
    console.error("Error fetching featured properties:", error)
    return []
  }

  // Sort property images for each property
  data.forEach((property: any) => {
    if (property.property_images) {
      property.property_images.sort((a: any, b: any) => (a.order_index || 0) - (b.order_index || 0))
    }
  })

  return data as PropertyWithDetails[]
}

export async function getNewProperties() {
  const { data, error } = await unexpired(supabase
    .from("properties")
    .select(`
      *,
      categories (*),
      property_images (*)
    `)
    .eq("is_new", true)
    .eq("status", "active")
    .eq("moderation_status", "approved"))
    .order("pin_rank", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false })
    .limit(6)

  if (error) {
    console.error("Error fetching new properties:", error)
    return []
  }

  // Sort property images for each property
  data.forEach((property: any) => {
    if (property.property_images) {
      property.property_images.sort((a: any, b: any) => (a.order_index || 0) - (b.order_index || 0))
    }
  })

  return data as PropertyWithDetails[]
}

// Categories
export async function getCategories() {
  const { data, error } = await supabase.from("categories").select("*").order("order_index", { ascending: true })

  if (error) {
    console.error("Error fetching categories:", error)
    return []
  }

  return data
}

export async function getCategoryBySlug(slug: string) {
  const { data, error } = await supabase.from("categories").select("*").eq("slug", slug).single()

  if (error) {
    console.error("Error fetching category:", error)
    return null
  }

  return data
}

export async function searchProperties(query: string, filters?: SearchFilters) {
  let searchQuery = unexpired(supabase
    .from("properties")
    .select(`
      *,
      categories (*),
      property_images (*),
      property_ratings (*),
      areas (*)
    `)
    .eq("status", "active")
    .eq("moderation_status", "approved"))

  const q = typeof query === "string" ? query.trim().slice(0, 100) : ""
  if (q) {
    const like = `%${escapeLike(q)}%`
    searchQuery = searchQuery.orFilters(
      ["title", "title_en", "title_ar", "description", "location", "location_en", "location_ar", "area", "area_ar", "area_en"].map((col) => ({
        col,
        op: "ilike" as const,
        val: like,
      })),
    )
  }

  searchQuery = defaultOrder(applyFilters(searchQuery, filters))

  const { data, error } = await searchQuery

  if (error) {
    console.error("Error searching properties:", error)
    return []
  }

  return sortImages(data) as PropertyWithDetails[]
}

export async function getPropertiesPage(input: {
  query?: string
  filters?: SearchFilters
  sort?: string
  page: number
  limit: number
}) {
  let pageQuery = unexpired(
    supabase
      .from("properties")
      .select(`*, categories (*), property_images (*), property_ratings (*), areas (*)`, { count: "exact" })
      .eq("status", "active")
      .eq("moderation_status", "approved"),
  )
  const search = typeof input.query === "string" ? input.query.trim().slice(0, 100) : ""
  if (search) {
    const like = `%${escapeLike(search)}%`
    pageQuery = pageQuery.orFilters(
      ["title", "title_en", "title_ar", "description", "location", "location_en", "location_ar", "area", "area_ar", "area_en"].map((col) => ({ col, op: "ilike" as const, val: like })),
    )
  }
  pageQuery = applyFilters(pageQuery, input.filters)
  const order: Record<string, [string, boolean]> = {
    oldest: ["created_at", true],
    "price-low": ["price", true],
    "price-high": ["price", false],
    "area-large": ["size", false],
    "area-small": ["size", true],
    "price-per-meter-low": ["price_per_meter", true],
    "price-per-meter-high": ["price_per_meter", false],
    newest: ["created_at", false],
  }
  const sort = input.sort && order[input.sort] ? input.sort : "newest"
  const [column, ascending] = order[sort]
  const start = (input.page - 1) * input.limit
  // The default order respects the admin's pinned listings; any sort the visitor picks does not.
  const ordered = sort === "newest" ? defaultOrder(pageQuery) : pageQuery.order(column, { ascending })
  const { data, error, count } = await ordered.range(start, start + input.limit - 1)
  if (error) throw new Error(error.message)
  return { properties: sortImages(data) as PropertyWithDetails[], total: count || 0 }
}

export async function getPopularAreasWithCounts(lng: string = "ar") {
  try {
    const { data, error } = await unexpired(supabase
      .from("properties")
      .select("area, area_ar, area_en")
      .eq("status", "active")
      .eq("moderation_status", "approved"))
      .not("area", "is", null)
      .not("area", "eq", "")

    if (error) throw error

    // Count by area in the page language
    const areaCounts: Record<string, number> = {}
    data.forEach((p: any) => {
      const name = (lng === "ar" ? p.area_ar || p.area_en : p.area_en || p.area_ar) || p.area
      if (name) areaCounts[name] = (areaCounts[name] || 0) + 1
    })

    return Object.entries(areaCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name, count]) => ({
        name,
        count,
        trend: count > 100 ? "+15%" : count > 50 ? "+10%" : count > 20 ? "+8%" : "+5%",
      }))
  } catch (error) {
    console.error("Error fetching popular areas with counts:", error)
    return []
  }
}

// Admin: Get all properties (including inactive)
export async function getAllPropertiesForAdmin(filters: { search?: string; category?: string; status?: string } = {}) {
  let q = supabase
    .from("properties")
    .select(`
      *,
      categories (id, name, name_ar, name_en),
      property_images (id, url, alt_text, is_main, order_index)
    `)
  const search = typeof filters.search === "string" ? filters.search.trim().slice(0, 100) : ""
  if (search) {
    const like = `%${escapeLike(search)}%`
    q = q.orFilters(
      ["title", "title_ar", "title_en", "location", "location_ar", "location_en", "area", "area_ar", "area_en", "contact_name", "contact_phone"].map(
        (col) => ({ col, op: "ilike" as const, val: like }),
      ),
    )
  }
  if (filters.category && /^[0-9a-f-]{36}$/i.test(filters.category)) q = q.eq("category_id", filters.category)
  if (filters.status && ["active", "draft", "sold", "rented", "inactive"].includes(filters.status)) q = q.eq("status", filters.status)
  const { data, error } = await q
    .order("pin_rank", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false })

  if (error) {
    console.error("Error fetching properties for admin:", error)
    throw error
  }

  return data
}

// Home content: hero and stats
export async function getHomeHero(): Promise<HomeHero | null> {
  const { data, error } = await supabase
    .from("home_hero")
    .select("*")
    .order("updated_at", { ascending: false })
    .limit(1)
    .single()
  if (error && error.code !== "PGRST116") {
    console.error("Error fetching home hero:", error)
    return null
  }
  return data as HomeHero | null
}

export async function getHomeStats(): Promise<Record<string, string>> {
  const { data, error } = await supabase.from("home_stats").select("key,value").order("key")
  if (error) {
    console.error("Error fetching home stats:", error)
    return {}
  }
  const map: Record<string, string> = {}
  data?.forEach((row: any) => {
    map[row.key] = row.value
  })
  return map
}

/** Real numbers for the home page (replaces the hand-typed stats). */
export async function getSiteCounts(): Promise<{ sale: number; rent: number; advertisers: number; newThisWeek: number }> {
  const { query } = await import("@/lib/db/pool")
  const res = await query<{ sale: number; rent: number; advertisers: number; new_this_week: number }>(
    `SELECT count(*) FILTER (WHERE property_type = 'sale')::int AS sale,
            count(*) FILTER (WHERE property_type = 'rent')::int AS rent,
            count(DISTINCT owner_id)::int AS advertisers,
            count(*) FILTER (WHERE COALESCE(published_at, created_at) > now() - interval '7 days')::int AS new_this_week
       FROM properties WHERE status = 'active' AND moderation_status = 'approved' AND COALESCE(expires_at, 'infinity'::timestamptz) > now()`,
  )
  const r = res.rows[0] || { sale: 0, rent: 0, advertisers: 0, new_this_week: 0 }
  return { sale: r.sale, rent: r.rent, advertisers: r.advertisers, newThisWeek: r.new_this_week }
}
