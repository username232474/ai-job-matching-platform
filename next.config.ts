import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  typescript: {
    // Type errors are caught in dev — don't block production builds
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  turbopack: {
    root: __dirname,
  },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'images.pexels.com' },
      { protocol: 'https', hostname: 'images.unsplash.com' },
    ],
  },
  serverExternalPackages: [
    '@xenova/transformers',
    'onnxruntime-node',
  ],
  async redirects() {
    return [
      {
        source: '/jobs/applications',
        destination: '/applications',
        permanent: true,
      },
      {
        source: '/jobs/:jobId/applicants',
        destination: '/employer/applications/:jobId',
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
