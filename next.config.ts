import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  // Limit body size to 10MB
  serverExternalPackages: [],
  experimental: {
    serverActions: {
      bodySizeLimit: '10mb',
    },
  },
}

export default nextConfig