import type { MetadataRoute } from "next"

function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL || "https://www.alakkareya.com/aqar").replace(/\/$/, "")
}

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: ["/ar/admin/", "/en/admin/", "/ar/account/", "/en/account/", "/api/"] },
    ],
    sitemap: `${siteUrl()}/sitemap.xml`,
    host: siteUrl(),
  }
}
