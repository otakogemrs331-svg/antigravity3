import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "*.supabase.co", // حتمي لتشغيل صور المخزن الخاص بك مستقبلاً
      },
    ],
  },
};

export default nextConfig;
