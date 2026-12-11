import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Autorise un téléphone du même réseau Wi-Fi à utiliser le serveur de dev (npm run dev:mobile).
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "172.*.*.*", "*.local"],
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
