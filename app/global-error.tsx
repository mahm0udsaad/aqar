"use client"

import "./globals.css"
import { AppError } from "@/components/app-error"

/** Last-resort error page (an error in the root layout itself). It replaces the whole document. */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const lng = typeof window !== "undefined" && /\/en(\/|$)/.test(window.location.pathname) ? "en" : "ar"
  return (
    <html lang={lng} dir={lng === "ar" ? "rtl" : "ltr"}>
      <body>
        <AppError error={error} reset={reset} lng={lng} />
      </body>
    </html>
  )
}
