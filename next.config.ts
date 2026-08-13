import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  // Remove output: "export" - middleware requires a server
  serverExternalPackages: [],
  experimental: {
    serverActions: {
      bodySizeLimit: '10mb',
    },
  },
}

export default nextConfig