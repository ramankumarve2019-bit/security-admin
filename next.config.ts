import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The build output directory can be relocated with NEXT_DIST_DIR. This is
  // useful on Windows, where editor/indexer file watchers can lock the output
  // directory and make Next.js fail with `EPERM: operation not permitted`
  // while it rewrites its manifest files.
  distDir:
    process.env.NEXT_DIST_DIR ??
    (process.env.NODE_ENV === "development" ? ".next-dev" : ".next"),
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  // Hides the Next.js development indicator (the logo badge in the bottom
  // corner). Compile errors and runtime errors are still reported.
  devIndicators: false,
};

export default nextConfig;
