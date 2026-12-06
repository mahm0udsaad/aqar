import { AdminHeader } from "@/components/admin/admin-header"
import { AreasGrid } from "./components/areas-grid"
import { createDb } from "@/lib/db"
import type { Database } from "@/lib/supabase/types"
import { getDictionary } from "@/lib/i18n/get-dictionary"
import type { Locale } from "@/lib/i18n/config"
import { requireAdminPage } from "@/lib/auth/session"

interface PageProps {
  params: Promise<{ lng: Locale }>
}

export default async function AreasPage({ params }: PageProps) {
  const { lng } = await params
  await requireAdminPage(lng)
  const supabase = createDb()
  const dict = await getDictionary(lng)

  // Fetch all areas (including inactive ones for admin management)
  const { data: areas } = await supabase
    .from("areas")
    .select("*")
    .order("order_index", { ascending: true })

  return (
    <div>
      <AdminHeader 
        title={dict.admin.areas?.title || dict.admin.categories.title}
        description={dict.admin.areas?.description || ""}
        lng={lng}
        dict={dict}
      />
      <div className="p-6">
        <AreasGrid areas={areas || []} lng={lng} dict={dict} />
      </div>
    </div>
  )
} 