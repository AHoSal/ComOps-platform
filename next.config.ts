import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  output: 'export', // Tells Next.js to generate static HTML/CSS/JS files
  // Limit body size to 10MB
  serverExternalPackages: [],
  experimental: {
    serverActions: {
      bodySizeLimit: '10mb',
    },
  },
  images: {
    unoptimized: true, // Disables Vercel's default image optimization server
  },
}

export default nextConfig