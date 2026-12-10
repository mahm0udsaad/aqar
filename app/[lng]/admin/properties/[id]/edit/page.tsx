import { AdminHeader } from "@/components/admin/admin-header"
import { PropertyForm } from "../../components/property-form"
import type { Database } from "@/lib/supabase/types"
import { getAreas } from "@/lib/actions/areas"
import { getDictionary } from "@/lib/i18n/get-dictionary"
import { createDb } from "@/lib/db"
import { requireAdminPage } from "@/lib/auth/session"

interface PageProps {
  params: Promise<{ lng: string; id: string }>
}

export default async function EditPropertyPage({ params }: PageProps) {
  const { lng, id } = await params
  await requireAdminPage(lng)
  const supabase = createDb()
  const dict = await getDictionary(lng as any)
  const dictEn = await getDictionary("en" as any)
  const dictAr = await getDictionary("ar" as any)

  // Fetch the property with all related data
  const primarySelect = `
      *,
      categories (id, name),
      property_images (id, url, alt_text, is_main, order_index),
      property_videos (id, url, caption, order_index)
    `
  let property: any = null
  try {
    const { data, error } = await supabase
      .from("properties")
      .select(primarySelect)
      .eq("id", id)
      .single()
    if (error) {
      console.error("EditPropertyPage: primary fetch error", error)
    }
    property = data
  } catch (err) {
    console.error("EditPropertyPage: unexpected error", err)
  }

  // Fallback without videos in case the relation is unavailable
  if (!property) {
    try {
      const { data } = await supabase
        .from("properties")
        .select(`
          *,
          categories (id, name),
          property_images (id, url, alt_text, is_main, order_index)
        `)
        .eq("id", id)
        .single()
      property = data
    } catch (err) {
      console.error("EditPropertyPage: fallback fetch error", err)
    }
  }

  // Fetch categories and areas for the form
  const { data: categories } = await supabase
    .from("categories")
    .select("id, name, name_ar, name_en, slug")
    .order("order_index", { ascending: true })

  const areas = await getAreas()

  if (!property) {
    return (
      <div>
        <AdminHeader 
          title={"Property not found"} 
          description={"We couldn't load this property. It may have been removed."}
          lng={lng}
          dict={dict as any}
        />
        <div className="p-6 text-sm text-muted-foreground">
          Try returning to the properties list and selecting a different property.
        </div>
      </div>
    )
  }

  return (
    <div>
      <AdminHeader 
        title={`Edit Property: ${(property as any).title_en || (property as any).title_ar || ""}`} 
        description="Update property information and settings"
        lng={lng}
        dict={dict as any}
      />
      <div className="p-6">
        <PropertyForm 
          categories={categories || []} 
          areas={areas || []}
          lng={lng}
          mode="edit"
          property={property}
          dict={dict as any}
          dictEn={dictEn as any}
          dictAr={dictAr as any}
        />
      </div>
    </div>
  )
}
