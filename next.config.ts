import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The PPM case study is a static page in public/case-studies/ppm; serve it at /work/ppm.
  async rewrites() {
    return [{ source: "/work/ppm", destination: "/case-studies/ppm/index.html" }];
  },
};

export default nextConfig;
