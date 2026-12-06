"use server"

import { revalidatePath } from "next/cache"
import { query } from "@/lib/db/pool"
import { getAdminUser } from "@/lib/auth/session"

export interface ChatReportItem {
  id: string
  conversation_id: string
  reason: string
  body: string | null
  created_at: string
  reporter_email: string
  other_email: string
  property_id: string
  property_title: string
}

export async function getChatReports(): Promise<ChatReportItem[] | null> {
  if (!(await getAdminUser())) return null
  const result = await query<ChatReportItem>(
    `SELECT r.id, r.conversation_id, r.reason, m.body, r.created_at, reporter.email AS reporter_email,
            CASE WHEN c.buyer_id = r.reporter_id THEN owner.email ELSE buyer.email END AS other_email,
            p.id AS property_id, COALESCE(p.title_ar, p.title_en, p.title) AS property_title
       FROM message_reports r
       JOIN conversations c ON c.id = r.conversation_id
       JOIN properties p ON p.id = c.property_id
       JOIN user_profiles reporter ON reporter.id = r.reporter_id
       JOIN user_profiles buyer ON buyer.id = c.buyer_id
       JOIN user_profiles owner ON owner.id = c.owner_id
       LEFT JOIN messages m ON m.id = r.message_id
      WHERE r.status = 'open' ORDER BY r.created_at DESC LIMIT 200`,
  )
  return result.rows
}

export async function resolveChatReport(id: string, outcome: "resolved" | "dismissed") {
  const admin = await getAdminUser()
  if (!admin || !/^[0-9a-f-]{36}$/i.test(id) || !["resolved", "dismissed"].includes(outcome)) return { success: false }
  await query(`UPDATE message_reports SET status = $2 WHERE id = $1`, [id, outcome])
  await query(`INSERT INTO admin_audit_log (admin_id, action, target_type, target_id) VALUES ($1, $2, 'message_report', $3)`, [admin.id, `message_report.${outcome}`, id])
  revalidatePath("/", "layout")
  return { success: true }
}
