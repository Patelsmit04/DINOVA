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
  serverExternalPackages: ["pdfkit"],
  outputFileTracingIncludes: {
    "/api/**/*": ["./prisma/dev.db"],
  },
};

export default nextConfig;
