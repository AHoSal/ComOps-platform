import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  output: 'export', 
  basePath: '/ComOps-platform',
  images: {
    unoptimized: true, 
  },
}
export default nextConfig