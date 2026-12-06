import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The PPM and pricing grid case studies are static pages in public/case-studies;
  // serve them at /work/ppm and /work/pricing-grid.
  async rewrites() {
    return [
      { source: "/work/ppm", destination: "/case-studies/ppm/index.html" },
      { source: "/work/pricing-grid", destination: "/case-studies/pricing-grid/index.html" },
    ];
  },
};

export default nextConfig;
