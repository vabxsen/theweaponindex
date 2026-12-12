import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    // Weapon photographs are hot-linked from Wikimedia Commons at Wikimedia's
    // standard thumbnail widths through a custom loader (src/lib/wikimedia-loader.ts),
    // so Next's image optimizer is not used for them.
    remotePatterns: [{ protocol: "https", hostname: "upload.wikimedia.org" }],
  },
  experimental: {
    optimizePackageImports: ["lucide-react", "motion", "@react-three/drei"],
  },
  async headers() {
    // Public files are not content-hashed, so cache them for a week (not "immutable")
    // and let browsers revalidate in the background after a model or decoder update.
    const week = "public, max-age=604800, stale-while-revalidate=86400";
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
        ],
      },
      { source: "/models/:file*", headers: [{ key: "Cache-Control", value: week }] },
      { source: "/draco/:file*", headers: [{ key: "Cache-Control", value: week }] },
      { source: "/flags/:file*", headers: [{ key: "Cache-Control", value: week }] },
      { source: "/data/:file*", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=86400" }] },
    ];
  },
};

export default nextConfig;
