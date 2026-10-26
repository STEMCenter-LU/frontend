/** @type {import('next').NextConfig} */
const nextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // full-stack tests build into their own folder, so they can run next to `next dev`
  distDir: process.env.NEXT_DIST_DIR || ".next",
  experimental: {
    // listing photos go through the create/edit actions: up to 8, shrunk in the browser to about 0.5 MB each first
    serverActions: { bodySizeLimit: "12mb" },
  },
};

export default nextConfig;
