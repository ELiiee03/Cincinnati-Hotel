import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  // pdfjs-dist references a worker file (pdf.worker.mjs) via a relative path at runtime.
  // When Turbopack bundles it, that relative path breaks. Marking it as an external lets
  // Node resolve it natively from node_modules where the worker file actually lives.
  // Native / Node-heavy drivers — let Node resolve them (Turbopack can fail to bundle these).
  serverExternalPackages: ['pdfjs-dist', 'mongodb'],
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**',
      },
    ],
  },
};

export default nextConfig;
