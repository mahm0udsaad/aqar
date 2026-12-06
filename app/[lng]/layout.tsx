import type React from "react"
import { Inter, Cairo } from "next/font/google"
import { i18n, type Locale } from "@/lib/i18n/config"
import { getDictionary } from "@/lib/i18n/get-dictionary"
import { ThemeProvider } from "@/components/theme-provider"
import { AuthProvider } from "@/lib/auth/auth-context"
import { ComparisonProvider } from "@/contexts/comparison-context"
import { CompareBar } from "@/components/compare-bar"
import { FavoritesProvider } from "@/contexts/favorites-context"
import { ChatProvider } from "@/components/chat/chat-dock"
import { Toaster } from "@/components/ui/toaster"
import { Toaster as SonnerToaster } from "@/components/ui/sonner"
import { Footer } from "@/components/footer"
import "../globals.css"

const inter = Inter({ subsets: ["latin"] })
const cairo = Cairo({ subsets: ["arabic"] })

export async function generateStaticParams() {
  return i18n.locales.map((locale) => ({ lng: locale }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lng: Locale }>
}) {
  const { lng } = await params
  const dict = await getDictionary(lng)

  return {
    title: lng === "ar" ? "عقار - منصة العقارات الرائدة في مصر" : "Aqar - Egypt's Leading Real Estate Platform",
    description:
      lng === "ar"
        ? "اكتشف أفضل العقارات للبيع والإيجار في مصر. شقق، فيلل، أراضي ومشاريع جديدة في أفضل المواقع"
        : "Discover the best properties for sale and rent in Egypt. Apartments, villas, land and new projects in prime locations",
    keywords:
      lng === "ar"
        ? "عقارات مصر، شقق للبيع، فيلل للإيجار، أراضي، مشاريع جديدة، القاهرة الجديدة، الشيخ زايد"
        : "Egypt real estate, apartments for sale, villas for rent, land, new projects, New Cairo, Sheikh Zayed",
    openGraph: {
      title: lng === "ar" ? "عقار - منصة العقارات الرائدة في مصر" : "Aqar - Egypt's Leading Real Estate Platform",
      description:
        lng === "ar"
          ? "اكتشف أفضل العقارات للبيع والإيجار في مصر"
          : "Discover the best properties for sale and rent in Egypt",
      locale: lng === "ar" ? "ar_EG" : "en_US",
      type: "website",
    },
    alternates: {
      languages: {
        en: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/en`,
        ar: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/ar`,
      },
    },
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://example.com"),
  }
}

export default async function RootLayout({
  children,
  params: initialParams,
}: {
  children: React.ReactNode
  params: Promise<{ lng: Locale }>
}) {
  const params = await initialParams
  const { lng } = params
  const dict = await getDictionary(lng)

  return (
    <html lang={lng} dir={lng === "ar" ? "rtl" : "ltr"} suppressHydrationWarning>
      <body className={lng === "ar" ? cairo.className : inter.className}>
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
          <AuthProvider lng={lng} devLogin={process.env.NODE_ENV !== "production" && process.env.AUTH_DEV_LOGIN === "1"}>
            <FavoritesProvider>
              <ChatProvider lng={lng}>
                <ComparisonProvider>
                  {children}
                  <CompareBar lng={lng} />
                </ComparisonProvider>
              </ChatProvider>
            </FavoritesProvider>
          </AuthProvider>
          <SonnerToaster />
          <Toaster />
          <Footer lng={lng} dict={dict} />
        </ThemeProvider>
      </body>
    </html>
  )
}