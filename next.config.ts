import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Next 16's dev server rejects /_next/* requests whose Origin is not allowed;
  // 127.0.0.1 is not a default, and the page then renders but never hydrates.
  allowedDevOrigins: ['localhost', '127.0.0.1'],
  // Pin the workspace root: a lockfile in a parent directory otherwise wins.
  turbopack: { root: __dirname },
};

export default nextConfig;
