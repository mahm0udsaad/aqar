"use server"

import { revalidatePath } from "next/cache"
import { query } from "@/lib/db/pool"
import { getCurrentUser } from "@/lib/auth/session"

export interface UserNotification {
  id: number
  kind: string
  title_ar: string
  title_en: string
  body_ar: string | null
  body_en: string | null
  link: string | null
  read_at: string | null
  created_at: string
}

export async function getMyNotifications(): Promise<UserNotification[] | null> {
  const user = await getCurrentUser()
  if (!user) return null
  const result = await query<UserNotification>(
    `SELECT id, kind, title_ar, title_en, body_ar, body_en, link, read_at, created_at
       FROM user_notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 100`,
    [user.id],
  )
  return result.rows
}

export async function markNotificationRead(id: number) {
  const user = await getCurrentUser()
  if (!user || !Number.isSafeInteger(id)) return { success: false }
  await query(`UPDATE user_notifications SET read_at = COALESCE(read_at, now()) WHERE id = $1 AND user_id = $2`, [id, user.id])
  revalidatePath("/", "layout")
  return { success: true }
}

export async function markAllNotificationsRead() {
  const user = await getCurrentUser()
  if (!user) return { success: false }
  await query(`UPDATE user_notifications SET read_at = now() WHERE user_id = $1 AND read_at IS NULL`, [user.id])
  revalidatePath("/", "layout")
  return { success: true }
}
