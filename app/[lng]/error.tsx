"use client"

import { useParams } from "next/navigation"
import { AppError } from "@/components/app-error"

export default function LocaleError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const params = useParams<{ lng?: string }>()
  return <AppError error={error} reset={reset} lng={params?.lng} />
}
