import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  ...(process.env.CLASSIC_BUILD_STANDALONE === "1" ? {output: "standalone" as const} : {}),
  poweredByHeader: false,
  devIndicators: false,
  async headers() {
    return [
      {source: "/:path*", headers: [
        {key: "X-Content-Type-Options", value: "nosniff"},
        {key: "Referrer-Policy", value: "strict-origin-when-cross-origin"},
        {key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()"},
        {key: "Strict-Transport-Security", value:"max-age=31536000"},
      ]},
      {source: "/previews/:path*", headers: [
        {key: "X-Robots-Tag", value: "noindex, nofollow, noarchive"},
        {key: "Referrer-Policy", value: "no-referrer"},
        {key: "X-Content-Type-Options", value: "nosniff"},
      ]},
      ...Object.entries({customer: "مشتری", admin: "ادمین"}).map(([file, label]) => ({
        source: `/previews/${file}.html`,
        has: [{type: "query" as const, key: "download", value: "1"}],
        headers: [{key: "Content-Disposition", value: `attachment; filename="${file}.html"; filename*=UTF-8''${encodeURIComponent(label)}.html`}],
      })),
      {source: "/daftar-kd/:path*", headers: [
        {key: "X-Frame-Options", value: "SAMEORIGIN"},
        {key: "X-Robots-Tag", value: "noindex, nofollow, noarchive"},
        {key: "Referrer-Policy", value: "no-referrer"},
      ]},
    ];
  },
};
export default nextConfig;
