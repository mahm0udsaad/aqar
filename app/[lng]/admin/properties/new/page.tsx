import { AdminHeader } from "@/components/admin/admin-header"
import { PropertyForm } from "../components/property-form"
import { createDb } from "@/lib/db"
import type { Database } from "@/lib/supabase/types"
import { getAreas } from "@/lib/actions/areas"
import { getDictionary } from "@/lib/i18n/get-dictionary"
import { requireAdminPage } from "@/lib/auth/session"

interface PageProps {
  params: Promise<{ lng: string }>
}

export default async function NewPropertyPage({ params }: PageProps) {
  const { lng } = await params
  await requireAdminPage(lng)
  const supabase = createDb()
  const locale = lng === "ar" ? "ar" : "en"
  const dict = await getDictionary(locale)
  const dictEn = await getDictionary("en" as any)
  const dictAr = await getDictionary("ar" as any)
  // Fetch categories and areas for the form
  const { data: categories } = await supabase
    .from("categories")
    .select("id, name, name_ar, name_en, slug")
    .order("order_index", { ascending: true })

  const areas = await getAreas()

  return (
    <div>
      <AdminHeader 
        title={dict.admin.properties.form.createTitle}
        description={dict.admin.properties.description}
        lng={locale}
        dict={dict as any}
      />
      <div className="p-6">
        <PropertyForm 
          dict={dict}
          dictEn={dictEn as any}
          dictAr={dictAr as any}
          categories={categories || []} 
          areas={areas || []}
          lng={lng}
          mode="create"
        />
      </div>
    </div>
  )
}
