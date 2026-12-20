import type { NextConfig } from 'next';

const config: NextConfig = {
    // A production build must not replace chunks served by a running dev server.
    distDir: process.env.NODE_ENV === 'development' ? '.next-dev' : '.next',
    reactStrictMode: true,
    async rewrites() {
        return {
            beforeFiles:
                process.env.NODE_ENV === 'development'
                    ? [{ source: '/sw.js', destination: '/dev-worker.js' }]
                    : [],
            afterFiles: [
                {
                    source: '/:section(sales|purchases|expenses|loans|inventory|parties|banks|business|users|cash-book|ledger|accounts|reports|previous-records|backup|audit-history|settings|login|forgot-password|verify-otp)',
                    destination: '/',
                },
            ],
            fallback: [],
        };
    },
    async headers() {
        return [{ source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }] }];
    },
};

export default config;
