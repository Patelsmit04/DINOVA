import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: [
    "192.168.29.20",
  ],
  devIndicators: {
    appIsrStatus: false,
    buildActivityPosition: 'bottom-right',
    buildActivity: false,
  } as any,
  serverExternalPackages: ["pdfkit", "better-sqlite3", "@prisma/adapter-better-sqlite3"],
  outputFileTracingIncludes: {
    "/*": ["./prisma/dev.db"],
    "/api/**/*": ["./prisma/dev.db"],
    "/**/*": ["./prisma/dev.db"],
  },
};

export default nextConfig;
