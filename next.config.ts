import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  output: 'export', 
  basePath: '/ComOps-platform', // EXACTLY THIS
  images: {
    unoptimized: true, 
  },
}
export default nextConfig