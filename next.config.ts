import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1", "10.1.14.172", "10.7.96.198"],
  cacheComponents: true,
  partialPrefetching: true,
  redirects: async () => [{ source: "/conceitos", destination: "/aprender#funcoes", permanent: false }],
};

export default nextConfig;
