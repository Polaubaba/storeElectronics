/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  experimental: {
    // allow product photo uploads up to ~6 MB from the admin panel
    serverActions: { bodySizeLimit: "6mb" },
  },
};

export default nextConfig;
