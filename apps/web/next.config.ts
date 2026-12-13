import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@shiny/shared", "three"],
  images: {
    unoptimized: true,
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "50mb",
    },
  },
};

export default nextConfig;
