/** @type {import('next').NextConfig} */
const nextConfig = {
  /* config options here */
  // Marketplace pages are dynamic (auth session + live listings), so
  // Cache Components prerendering is disabled for these routes.
  cacheComponents: false,
  partialPrefetching: false,
  reactCompiler: true,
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
