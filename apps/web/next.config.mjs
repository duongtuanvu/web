/** @type {import('next').NextConfig} */
const config = {
  output: "standalone",
  transpilePackages: ["@realty/search"],
  images: { unoptimized: true },
  poweredByHeader: false,
  devIndicators: false,
  // Resolve listing/CMS metadata before sending headers, including nonexistent URLs.
  htmlLimitedBots: /.*/,
  experimental: { cpus: 2 },
  async headers() {
    const common = [
      {key:"Referrer-Policy",value:"strict-origin-when-cross-origin"},
      {key:"X-Content-Type-Options",value:"nosniff"},
      {key:"X-Frame-Options",value:"SAMEORIGIN"},
      {key:"Permissions-Policy",value:"camera=(), microphone=(), geolocation=()"}
    ];
    return [{source:"/:path*",headers:common}, {source:"/admin/:path*",headers:[{key:"X-Robots-Tag",value:"noindex, nofollow"}]}];
  }
};
export default config;
