/** @type {import('next').NextConfig} */
const nextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // full-stack tests build into their own folder, so they can run next to `next dev`
  distDir: process.env.NEXT_DIST_DIR || ".next",
};

export default nextConfig;
