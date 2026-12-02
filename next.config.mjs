/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ["@libsql/client"],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
