/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    instrumentationHook: true, // starts the node-cron follow-up worker (src/instrumentation.ts)
    serverComponentsExternalPackages: ["pdf-parse", "node-cron", "nodemailer", "bcryptjs"],
  },
};
export default nextConfig;
