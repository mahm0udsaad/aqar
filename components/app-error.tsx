"use client"

import { useEffect } from "react"

/** Errors that mean this tab still runs the site's previous version (a deploy happened after it loaded). */
const STALE_VERSION =
  /ChunkLoadError|Loading chunk|Failed to fetch dynamically imported module|Failed to find Server Action|unexpected response was received from the server/i

const RELOAD_KEY = "aqar:error-reload"

/**
 * Shown instead of Next's blank "Application error" screen. When the error comes from an old
 * version of the site, the page reloads itself once (at most every 30 seconds) to pick up the new one.
 */
export function AppError({ error, reset, lng }: { error: Error & { digest?: string }; reset: () => void; lng?: string }) {
  const isAr = (lng || (typeof document !== "undefined" ? document.documentElement.lang : "ar")) !== "en"

  useEffect(() => {
    console.error(error)
    if (!STALE_VERSION.test(`${error?.name} ${error?.message}`)) return
    try {
      const last = Number(sessionStorage.getItem(RELOAD_KEY) || 0)
      if (Date.now() - last < 30_000) return
      sessionStorage.setItem(RELOAD_KEY, String(Date.now()))
    } catch {
      // storage blocked: reload anyway, once per page
    }
    window.location.reload()
  }, [error])

  return (
    <div dir={isAr ? "rtl" : "ltr"} className="min-h-[60vh] flex items-center justify-center px-4 py-16">
      <div className="max-w-md w-full rounded-xl border bg-card p-6 text-center space-y-4 shadow-sm">
        <h1 className="text-xl font-semibold">{isAr ? "حصلت مشكلة في تحميل الصفحة" : "Something went wrong loading this page"}</h1>
        <p className="text-sm text-muted-foreground">
          {isAr ? "جرّب إعادة تحميل الصفحة. لو المشكلة استمرت، ارجع للصفحة الرئيسية." : "Try reloading the page. If it keeps happening, go back to the home page."}
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            {isAr ? "إعادة تحميل الصفحة" : "Reload page"}
          </button>
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex h-10 items-center rounded-md border px-4 text-sm font-medium hover:bg-muted"
          >
            {isAr ? "حاول مرة أخرى" : "Try again"}
          </button>
          <a
            href={`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/${isAr ? "ar" : "en"}`}
            className="inline-flex h-10 items-center rounded-md border px-4 text-sm font-medium hover:bg-muted"
          >
            {isAr ? "الصفحة الرئيسية" : "Home page"}
          </a>
        </div>
        {error?.digest && <p className="text-xs text-muted-foreground" dir="ltr">ref: {error.digest}</p>}
      </div>
    </div>
  )
}
