import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Keep in sync with OPTIMIZED_HOSTS in src/components/MediaImage.tsx.
    remotePatterns: [
      { protocol: "https", hostname: "firebasestorage.googleapis.com" },
      { protocol: "https", hostname: "storage.googleapis.com" },
    ],
  },
};

export default nextConfig;
