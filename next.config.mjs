/** @type {import('next').NextConfig} */
// DIST_DIR lets a test build sit beside the one being served.
const nextConfig = { distDir: process.env.DIST_DIR || '.next' };

export default nextConfig;
