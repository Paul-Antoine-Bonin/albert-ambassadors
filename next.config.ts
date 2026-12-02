import type { NextConfig } from "next"

// Sites allowed to show the platform in an iframe (the albertschool.com plugin).
// Space separated, e.g. EMBED_ORIGINS="https://www.albertschool.com https://albertschool.com"
const EMBED_ORIGINS = process.env.EMBED_ORIGINS || "https://www.albertschool.com https://albertschool.com"

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        // Prospect-facing pages: embeddable on the school site only.
        source: "/:path*",
        headers: [{ key: "Content-Security-Policy", value: `frame-ancestors 'self' ${EMBED_ORIGINS}` }],
      },
      {
        // Staff and student areas are never embeddable.
        source: "/:area(admin|ambassador|login)/:path*",
        headers: [{ key: "Content-Security-Policy", value: "frame-ancestors 'none'" }],
      },
      {
        source: "/:area(admin|ambassador|login)",
        headers: [{ key: "Content-Security-Policy", value: "frame-ancestors 'none'" }],
      },
      {
        source: "/embed.js",
        headers: [{ key: "Cache-Control", value: "public, max-age=300" }],
      },
    ]
  },
}

export default nextConfig
