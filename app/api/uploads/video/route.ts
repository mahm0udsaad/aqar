import { NextResponse } from "next/server"
import { randomUUID } from "crypto"
import { getCurrentUser } from "@/lib/auth/session"
import { needsOnboarding } from "@/lib/auth/profiles"
import { takeRateLimit } from "@/lib/security/rate-limit"
import { storage } from "@/lib/db/storage"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const MAX_BYTES = 200 * 1024 * 1024 // admin
const USER_MAX_BYTES = 100 * 1024 * 1024 // owners and brokers
const EXT: Record<string, string> = {
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/ogg": "ogg",
  "video/quicktime": "mov",
}

export async function POST(req: Request) {
  // Admins upload for any listing; signed-in, set-up owners/brokers upload for their own listings.
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: "Please sign in" }, { status: 401 })
  const isAdmin = user.role === "admin"
  if (!isAdmin && (user.is_suspended || needsOnboarding(user))) return NextResponse.json({ error: "Not allowed" }, { status: 403 })
  if (!isAdmin && !(await takeRateLimit("video-upload", user.id, 20, 60 * 60))) {
    return NextResponse.json({ error: "Too many uploads, try again later" }, { status: 429 })
  }
  const limit = isAdmin ? MAX_BYTES : USER_MAX_BYTES
  const tooBig = isAdmin ? "Video too large (max 200MB)" : "الفيديو أكبر من 100 ميجا / Video is larger than 100MB"

  const length = Number(req.headers.get("content-length") || 0)
  if (length > limit + 1024 * 1024) return NextResponse.json({ error: tooBig }, { status: 413 })

  let file: File | null = null
  try {
    const form = await req.formData()
    const f = form.get("file")
    file = f instanceof File ? f : null
  } catch {
    return NextResponse.json({ error: "Invalid upload" }, { status: 400 })
  }
  if (!file) return NextResponse.json({ error: "No file provided" }, { status: 400 })
  const ext = EXT[file.type]
  if (!ext) return NextResponse.json({ error: "Unsupported video type" }, { status: 415 })
  if (file.size > limit) return NextResponse.json({ error: tooBig }, { status: 413 })

  const path = isAdmin ? `videos/properties/${randomUUID()}.${ext}` : `videos/listings/${user.id}/${randomUUID()}.${ext}`
  const bucket = storage.from("property-videos")
  const { error } = await bucket.upload(path, file, { contentType: file.type })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ url: bucket.getPublicUrl(path).data.publicUrl })
}
