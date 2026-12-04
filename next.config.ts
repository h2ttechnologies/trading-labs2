import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Never ship source maps to browsers, so only minified production code is visible.
  productionBrowserSourceMaps: false,
  // Don't advertise the framework in response headers.
  poweredByHeader: false,
};

export default nextConfig;
