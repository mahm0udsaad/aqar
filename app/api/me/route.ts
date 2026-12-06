import { NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth/session"
import { needsOnboarding } from "@/lib/auth/profiles"
import { getMyUnreadCount } from "@/lib/actions/chat"
import { query } from "@/lib/db/pool"

export const dynamic = "force-dynamic"

export async function GET() {
  const user = await getCurrentUser()
  const [unread, unreadNotices] = user
    ? await Promise.all([
        getMyUnreadCount(),
        // chat messages have their own badge; this counts the other notices (listing approved/rejected/removed...)
        query<{ n: number }>(
          `SELECT count(*)::int AS n FROM user_notifications WHERE user_id = $1 AND read_at IS NULL AND kind <> 'message'`,
          [user.id],
        )
          .then((r) => r.rows[0]?.n ?? 0)
          .catch(() => 0),
      ])
    : [0, 0]
  return NextResponse.json(
    {
      user: user
        ? {
            id: user.id,
            email: user.email,
            full_name: user.full_name,
            avatar_url: user.avatar_url,
            phone: user.phone,
            whatsapp: user.whatsapp,
            role: user.role,
            account_type: user.account_type,
            office_name: user.office_name,
            is_suspended: user.is_suspended,
            needs_onboarding: needsOnboarding(user),
            unread_messages: unread,
            unread_notifications: unreadNotices,
          }
        : null,
    },
    { headers: { "Cache-Control": "private, no-store" } },
  )
}
