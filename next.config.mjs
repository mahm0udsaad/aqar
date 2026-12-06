/** @type {import('next').NextConfig} */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || ""

const nextConfig = {
  // Served under https://www.alakkareya.com/aqar by cPanel Passenger (see deploy/README.md)
  basePath: basePath || undefined,
  output: "standalone",
  images: {
    unoptimized: true,
  },
  experimental: {
    serverActions: {
      // Property forms send images through server actions
      bodySizeLimit: "50mb",
    },
  },
  // The bare base path ("/aqar") never reaches middleware, so send it to the default language here
  async redirects() {
    return [{ source: "/", destination: "/ar", permanent: false }]
  },
  // Local uploads are runtime data, never part of the build output
  outputFileTracingExcludes: { "*": [".uploads/**", "db/**", "*.sql"] },
  // pg is loaded at runtime on the server, not bundled
  serverExternalPackages: ["pg", "sharp"],
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
        ],
      },
    ]
  },
}

export default nextConfig
