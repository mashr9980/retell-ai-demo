import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Prevent Next.js from bundling googleapis on the client — server-only package
  serverExternalPackages: ['googleapis'],
};

export default nextConfig;
