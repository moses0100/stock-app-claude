import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  // สร้าง .next/standalone ที่รวม server.js + node_modules เท่าที่ใช้จริง → ใช้ทำ Docker image ขนาดเล็ก
  output: "standalone",
}

export default nextConfig
