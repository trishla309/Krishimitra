/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ['mongoose'],
  devIndicators: false,
  experimental: {
    agentUpgrade: 'security',
  },
};

module.exports = nextConfig;

