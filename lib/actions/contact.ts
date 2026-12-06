"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { query } from "@/lib/db/pool"
import { getAdminUser } from "@/lib/auth/session"
import { requestIdentity, takeRateLimit } from "@/lib/security/rate-limit"

const ContactSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().max(30).optional().default(""),
  subject: z.enum(["general", "buying", "selling", "renting", "support"]),
  message: z.string().trim().min(10).max(3000),
})

export type ContactMessageInput = z.input<typeof ContactSchema>
export type ContactMessage = z.output<typeof ContactSchema> & {
  id: string
  status: "new" | "read" | "resolved" | "spam"
  created_at: string
}

export async function submitContactMessage(input: unknown, lng = "ar") {
  const parsed = ContactSchema.safeParse(input)
  if (!parsed.success) {
    return { success: false as const, message: lng === "ar" ? "راجع البيانات واكتب رسالة من 10 أحرف على الأقل" : "Check the form and write at least 10 characters" }
  }

  const identity = await requestIdentity()
  if (!(await takeRateLimit("contact", identity, 3, 60 * 60))) {
    return { success: false as const, message: lng === "ar" ? "تم إرسال عدة رسائل. حاول لاحقاً." : "Too many messages. Please try again later." }
  }

  const value = parsed.data
  await query(
    `INSERT INTO contact_messages (name, email, phone, subject, message, ip_hash)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [value.name, value.email.toLowerCase(), value.phone || null, value.subject, value.message, identity],
  )
  revalidatePath("/", "layout")
  return { success: true as const }
}

export async function getContactMessages(): Promise<ContactMessage[] | null> {
  if (!(await getAdminUser())) return null
  const result = await query<ContactMessage>(
    `SELECT id, name, email, phone, subject, message, status, created_at
       FROM contact_messages ORDER BY created_at DESC LIMIT 300`,
  )
  return result.rows
}

export async function updateContactMessageStatus(id: string, status: ContactMessage["status"]) {
  if (!(await getAdminUser())) return { success: false, message: "Admin access required" }
  if (!/^[0-9a-f-]{36}$/i.test(id) || !["new", "read", "resolved", "spam"].includes(status)) {
    return { success: false, message: "Invalid request" }
  }
  await query(`UPDATE contact_messages SET status = $2, updated_at = now() WHERE id = $1`, [id, status])
  revalidatePath("/", "layout")
  return { success: true }
}
