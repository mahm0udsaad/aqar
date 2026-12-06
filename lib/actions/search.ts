import "server-only"
import { getPropertiesPage } from "@/lib/supabase/queries"
import { parseSearchParams, type ServerSearchParams } from "@/lib/search-params"

export type { ServerSearchParams } from "@/lib/search-params"
export { parseSearchParams, buildSearchUrl, getActiveFiltersCount } from "@/lib/search-params"

export async function serverSearchProperties(searchParams: ServerSearchParams) {
  try {
    const { filters, query, sort, page, limit } = parseSearchParams(searchParams)
    
    const { properties, total } = await getPropertiesPage({ query, filters, sort, page, limit })

    return {
      properties,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page * limit < total,
        hasPreviousPage: page > 1
      }
    }
  } catch (error) {
    console.error("Error in server search:", error)
    throw new Error("Failed to search properties")
  }
}

