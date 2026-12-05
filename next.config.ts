import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // build เป็น .next/standalone สำหรับ Docker image ขนาดเล็ก (ดู Dockerfile)
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
