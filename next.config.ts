import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  allowedDevOrigins: [
    "192.168.22.11",
    "192.168.5.131",
    "immense-crab-lively.ngrok-free.app",
    "asset.devlmu.com"
  ],
  experimental: {
    serverActions: {
      bodySizeLimit: "101mb",
    },
  },
}

export default nextConfig
