"use server"

import { revalidatePath } from "next/cache"
import { pool, query } from "@/lib/db/pool"
import { getAdminUser } from "@/lib/auth/session"
import { pathFromPublicUrl, storage } from "@/lib/db/storage"

const UUID = /^[0-9a-f-]{36}$/i

export interface AdminUserRow {
  id: string
  email: string
  full_name: string | null
  phone: string | null
  role: string
  account_type: string | null
  office_name: string | null
  license_number: string | null
  is_verified_broker: boolean
  is_suspended: boolean
  created_at: string
  listing_count: number
  pending_deletion_id: string | null
}

export async function getUsersForAdmin(): Promise<AdminUserRow[] | null> {
  if (!(await getAdminUser())) return null
  const result = await query<AdminUserRow>(
    `SELECT u.id, u.email, u.full_name, u.phone, u.role, u.account_type, u.office_name, u.license_number,
            u.is_verified_broker, u.is_suspended, u.created_at,
            (SELECT count(*)::int FROM properties p WHERE p.owner_id = u.id) AS listing_count,
            (SELECT d.id FROM account_deletion_requests d WHERE d.user_id = u.id AND d.status = 'pending' ORDER BY d.requested_at LIMIT 1) AS pending_deletion_id
       FROM user_profiles u ORDER BY u.created_at DESC LIMIT 500`,
  )
  return result.rows
}

export async function updateUserControl(id: string, control: "suspended" | "verified", value: boolean) {
  const admin = await getAdminUser()
  if (!admin) return { success: false, message: "Admin access required" }
  if (!UUID.test(id) || (id === admin.id && control === "suspended" && value)) return { success: false, message: "Invalid request" }
  const column = control === "suspended" ? "is_suspended" : "is_verified_broker"
  await query(`UPDATE user_profiles SET "${column}" = $2, updated_at = now() WHERE id = $1`, [id, value])
  await query(
    `INSERT INTO admin_audit_log (admin_id, action, target_type, target_id, details)
     VALUES ($1, $2, 'user', $3, jsonb_build_object('value', $4::boolean))`,
    [admin.id, `user.${control}`, id, value],
  )
  revalidatePath("/", "layout")
  return { success: true }
}

export async function setUserRole(id: string, role: "admin" | "user") {
  const admin = await getAdminUser()
  if (!admin) return { success: false, message: "Admin access required" }
  if (!UUID.test(id) || (role !== "admin" && role !== "user")) return { success: false, message: "Invalid request" }
  // An admin can't remove their own access, so there is always at least one admin left.
  if (id === admin.id && role !== "admin") return { success: false, message: "You can't remove your own admin access" }
  const updated = await query(
    `UPDATE user_profiles SET role = $2, updated_at = now() WHERE id = $1 AND role IS DISTINCT FROM $2`,
    [id, role],
  )
  if (updated.rowCount) {
    await query(
      `INSERT INTO admin_audit_log (admin_id, action, target_type, target_id, details)
       VALUES ($1, 'user.role', 'user', $2, jsonb_build_object('role', $3::text))`,
      [admin.id, id, role],
    )
  }
  revalidatePath("/", "layout")
  return { success: true }
}

export async function completeAccountDeletion(userId: string, requestId: string) {
  const admin = await getAdminUser()
  if (!admin) return { success: false, message: "Admin access required" }
  if (!UUID.test(userId) || !UUID.test(requestId) || userId === admin.id) return { success: false, message: "Invalid request" }

  const client = await pool.connect()
  let files: string[] = []
  try {
    await client.query("BEGIN")
    const request = await client.query(
      `SELECT id FROM account_deletion_requests WHERE id = $1 AND user_id = $2 AND status = 'pending' FOR UPDATE`,
      [requestId, userId],
    )
    if (!request.rows[0]) {
      await client.query("ROLLBACK")
      return { success: false, message: "Deletion request not found" }
    }
    const images = await client.query<{ url: string; thumbnail_url: string | null }>(
      `SELECT i.url, i.thumbnail_url FROM property_images i JOIN properties p ON p.id = i.property_id WHERE p.owner_id = $1`,
      [userId],
    )
    files = images.rows.flatMap((row) => [row.url, row.thumbnail_url]).filter((url): url is string => Boolean(url)).map((url) => pathFromPublicUrl("property-images", url)).filter((file): file is string => Boolean(file))
    await client.query(`DELETE FROM properties WHERE owner_id = $1`, [userId])
    await client.query(`DELETE FROM conversations WHERE buyer_id = $1 OR owner_id = $1`, [userId])
    await client.query(`DELETE FROM loved_properties WHERE user_id = $1`, [userId])
    await client.query(`DELETE FROM area_ratings WHERE user_id = $1`, [userId]).catch(() => {})
    await client.query(`DELETE FROM user_notifications WHERE user_id = $1`, [userId])
    await client.query(
      `UPDATE user_profiles SET email = $2, full_name = 'Deleted account', avatar_url = NULL, phone = NULL, whatsapp = NULL,
              account_type = NULL, office_name = NULL, license_number = NULL, is_verified_broker = false,
              plan_id = NULL, is_suspended = true, updated_at = now() WHERE id = $1`,
      [userId, `deleted-${userId}@invalid.local`],
    )
    await client.query(`UPDATE account_deletion_requests SET status = 'completed', completed_at = now(), completed_by = $2 WHERE id = $1`, [requestId, admin.id])
    await client.query(`INSERT INTO admin_audit_log (admin_id, action, target_type, target_id) VALUES ($1, 'user.delete', 'user', $2)`, [admin.id, userId])
    await client.query("COMMIT")
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {})
    return { success: false, message: error instanceof Error ? error.message : "Deletion failed" }
  } finally {
    client.release()
  }
  if (files.length) await storage.from("property-images").remove(files)
  revalidatePath("/", "layout")
  return { success: true }
}
