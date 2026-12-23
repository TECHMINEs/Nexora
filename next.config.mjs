const isDev = process.env.NODE_ENV === 'development';

/** @type {import('next').NextConfig} */
const nextConfig = {
  basePath: '/Nexora',
  images: { unoptimized: true },
  // Keep `next dev` from writing its own notes file into the repo
  agentRules: false,
  experimental: { agentUpgrade: false },
  // The static export rejects client-rendered dynamic routes in `next dev`, so only builds use it.
  ...(isDev
    ? {
        async redirects() {
          return [{ source: '/', destination: '/Nexora', basePath: false, permanent: false }];
        },
      }
    : { output: 'export' }),
};

export default nextConfig;
