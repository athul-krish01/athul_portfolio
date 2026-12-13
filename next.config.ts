import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The PPM, Hirebit and pricing grid case studies are static pages in public/case-studies;
  // serve them at /work/ppm, /work/hirebit and /work/pricing-grid.
  async rewrites() {
    return [
      { source: "/work/ppm", destination: "/case-studies/ppm/index.html" },
      { source: "/work/hirebit", destination: "/case-studies/hirebit/index.html" },
      { source: "/work/pricing-grid", destination: "/case-studies/pricing-grid/index.html" },
    ];
  },
  // The old recruitment case study is replaced by the Hirebit page.
  async redirects() {
    return [{ source: "/work/recruitment", destination: "/work/hirebit", permanent: false }];
  },
};

export default nextConfig;
