import { NextResponse } from "next/server"
import { query } from "@/lib/db/pool"

export const dynamic = "force-dynamic"

export async function GET() {
  const started = Date.now()
  try {
    await query(`SELECT 1`)
    return NextResponse.json(
      { status: "ok", database: "ok", responseMs: Date.now() - started, timestamp: new Date().toISOString() },
      { headers: { "Cache-Control": "no-store" } },
    )
  } catch {
    return NextResponse.json(
      { status: "unavailable", database: "unavailable", timestamp: new Date().toISOString() },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    )
  }
}
