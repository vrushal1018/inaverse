/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    remotePatterns: [
      // Site photos and profile pictures served from SharePoint / Graph later
      { protocol: "https", hostname: "*.sharepoint.com" },
      { protocol: "https", hostname: "graph.microsoft.com" }
    ]
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Content-Security-Policy",
            value:
              "frame-ancestors 'self' https://teams.microsoft.com https://*.teams.microsoft.com https://*.skype.com https://outlook.office.com https://*.office.com https://*.office365.com https://outlook.cloud.microsoft https://*.cloud.microsoft https://outlook.live.com https://*.microsoft.com"
          },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }
        ]
      },
      {
        source: "/outlook-addin/(.*)",
        headers: [
          { key: "Access-Control-Allow-Origin", value: "*" },
          { key: "Access-Control-Allow-Methods", value: "GET, OPTIONS" }
        ]
      }
    ];
  }
};
export default nextConfig;
