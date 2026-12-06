"use client"

import { useEffect } from "react"

// Browser back/forward should keep the position the visitor left; every other arrival starts at the top.
let lastPopState = 0
if (typeof window !== "undefined") {
  window.addEventListener("popstate", () => {
    lastPopState = Date.now()
  })
}

/** Opens the page at its top (also when `pageKey` changes, e.g. next page of results). */
export function ScrollToTop({ pageKey }: { pageKey?: string }) {
  useEffect(() => {
    if (Date.now() - lastPopState < 1000) return
    window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior })
  }, [pageKey])
  return null
}
