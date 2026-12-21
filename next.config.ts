import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The site is static HTML. The homepage and its styles, scripts and images
  // live in public/site (built from the Portfolio 2.0 repo's Option K); the
  // PPM, Hirebit and pricing grid case studies are in public/case-studies.
  // Serve them at /, /work/ppm, /work/hirebit and /work/pricing-grid.
  async rewrites() {
    return [
      { source: "/", destination: "/site/index.html" },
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
