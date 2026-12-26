/** @type {import('next').NextConfig} */
const apiProxyUrl = process.env.API_PROXY_URL || "http://127.0.0.1:4000";
if (process.env.NODE_ENV === "production" && !process.env.API_PROXY_URL) {
  throw new Error("API_PROXY_URL must point to the deployed Express API in production.");
}
const nextConfig = {
  reactStrictMode: true,
  async rewrites() {
    return [
      { source: "/api/:path*", destination: `${apiProxyUrl}/api/:path*` },
      { source: "/uploads/:path*", destination: `${apiProxyUrl}/uploads/:path*` }
    ];
  }
};

export default nextConfig;
