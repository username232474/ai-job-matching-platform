import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  turbopack: {
    root: __dirname,
  },
  serverExternalPackages: ['@xenova/transformers', 'onnxruntime-node'],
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
