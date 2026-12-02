/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ["@libsql/client", "tesseract.js"],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
