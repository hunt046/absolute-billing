/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ['mongoose']
  },
  async headers() {
    const assetCache = [
      {
        key: 'Cache-Control',
        value: 'public, max-age=2592000, stale-while-revalidate=86400'
      }
    ];
    return [
      { source: '/logo.jpg', headers: assetCache },
      { source: '/favicon.ico', headers: assetCache },
      { source: '/apple-touch-icon.png', headers: assetCache },
      { source: '/images/:path*', headers: assetCache }
    ];
  }
};

export default nextConfig;
