"use server"

import { z } from "zod"
import { revalidatePath } from "next/cache"
import { query } from "@/lib/db/pool"
import { getCurrentUser } from "@/lib/auth/session"
import { normalizeEgyptPhone } from "@/lib/listing-options"

export type AccountActionResult = { success: boolean; message?: string; fieldErrors?: Record<string, string> }

const ProfileSchema = z.object({
  account_type: z.enum(["owner", "broker"]),
  full_name: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(8).max(25),
  whatsapp: z.string().trim().max(25).optional().default(""),
  office_name: z.string().trim().max(120).optional().default(""),
  license_number: z.string().trim().max(40).optional().default(""),
})

/** Saves the first-time setup (owner/broker, name, phone) and later profile edits. */
export async function saveProfile(input: z.input<typeof ProfileSchema>, lng: string = "ar"): Promise<AccountActionResult> {
  const user = await getCurrentUser()
  if (!user) return { success: false, message: lng === "ar" ? "يجب تسجيل الدخول" : "Please sign in" }

  const parsed = ProfileSchema.safeParse(input)
  if (!parsed.success) {
    return { success: false, message: lng === "ar" ? "راجع البيانات المطلوبة" : "Please check the required fields" }
  }
  const data = parsed.data
  const fieldErrors: Record<string, string> = {}

  const phone = normalizeEgyptPhone(data.phone)
  if (!phone) fieldErrors.phone = lng === "ar" ? "اكتب رقم موبايل مصري صحيح (مثال 01001234567)" : "Enter a valid Egyptian mobile (e.g. 01001234567)"
  const whatsapp = data.whatsapp ? normalizeEgyptPhone(data.whatsapp) : phone
  if (data.whatsapp && !whatsapp) fieldErrors.whatsapp = lng === "ar" ? "رقم واتساب غير صحيح" : "Invalid WhatsApp number"
  if (data.account_type === "broker" && !data.office_name) {
    fieldErrors.office_name = lng === "ar" ? "اكتب اسم المكتب أو الشركة" : "Enter your office or company name"
  }
  if (Object.keys(fieldErrors).length) return { success: false, fieldErrors }

  await query(
    `UPDATE user_profiles
        SET account_type = $2, full_name = $3, phone = $4, whatsapp = $5,
            office_name = $6, license_number = $7,
            onboarded_at = COALESCE(onboarded_at, now()), updated_at = now()
      WHERE id = $1`,
    [
      user.id,
      data.account_type,
      data.full_name,
      phone,
      whatsapp,
      data.account_type === "broker" ? data.office_name : null,
      data.account_type === "broker" ? data.license_number || null : null,
    ],
  )

  // Keep contact details on the user's own listings in sync with the profile
  await query(
    `UPDATE properties SET contact_name = $2, contact_phone = $3, contact_whatsapp = $4, owner_type = $5::owner_type, updated_at = now()
      WHERE owner_id = $1`,
    [
      user.id,
      data.account_type === "broker" && data.office_name ? data.office_name : data.full_name,
      phone,
      whatsapp,
      data.account_type,
    ],
  )

  revalidatePath("/", "layout")
  return { success: true }
}

export async function exportMyAccountData() {
  const user = await getCurrentUser()
  if (!user) return null
  const [listings, favorites, conversations, messages, ratings] = await Promise.all([
    query(`SELECT * FROM properties WHERE owner_id = $1 ORDER BY created_at`, [user.id]),
    query(`SELECT property_id FROM loved_properties WHERE user_id = $1`, [user.id]),
    query(`SELECT * FROM conversations WHERE buyer_id = $1 OR owner_id = $1 ORDER BY created_at`, [user.id]),
    query(`SELECT m.* FROM messages m JOIN conversations c ON c.id = m.conversation_id WHERE c.buyer_id = $1 OR c.owner_id = $1 ORDER BY m.created_at`, [user.id]),
    query(`SELECT * FROM area_ratings WHERE user_id = $1 ORDER BY created_at`, [user.id]).catch(() => ({ rows: [] })),
  ])
  return {
    exported_at: new Date().toISOString(),
    profile: user,
    listings: listings.rows,
    favorites: favorites.rows,
    conversations: conversations.rows,
    messages: messages.rows,
    area_ratings: ratings.rows,
  }
}

export async function getMyDeletionRequest() {
  const user = await getCurrentUser()
  if (!user) return null
  const result = await query<{ id: string; status: string; requested_at: string }>(
    `SELECT id, status, requested_at FROM account_deletion_requests WHERE user_id = $1 AND status = 'pending' ORDER BY requested_at DESC LIMIT 1`,
    [user.id],
  )
  return result.rows[0] || false
}

export async function requestAccountDeletion(reason = "") {
  const user = await getCurrentUser()
  if (!user) return { success: false, message: "Please sign in" }
  await query(
    `INSERT INTO account_deletion_requests (user_id, reason) VALUES ($1, $2)
     ON CONFLICT (user_id) WHERE status = 'pending' DO UPDATE SET reason = EXCLUDED.reason, requested_at = now()`,
    [user.id, reason.trim().slice(0, 500) || null],
  )
  await query(
    `INSERT INTO user_notifications (user_id, kind, title_ar, title_en, body_ar, body_en)
     VALUES ($1, 'account', 'تم استلام طلب حذف الحساب', 'Account deletion requested', 'سنراجع الطلب قبل حذف بياناتك نهائياً.', 'We will review the request before permanently deleting your data.')`,
    [user.id],
  ).catch(() => {})
  revalidatePath("/", "layout")
  return { success: true }
}

export async function cancelAccountDeletion() {
  const user = await getCurrentUser()
  if (!user) return { success: false }
  await query(`UPDATE account_deletion_requests SET status = 'cancelled' WHERE user_id = $1 AND status = 'pending'`, [user.id])
  revalidatePath("/", "layout")
  return { success: true }
}
