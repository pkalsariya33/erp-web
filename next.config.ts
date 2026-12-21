import type { NextConfig } from 'next';

const config: NextConfig = {
    reactStrictMode: true,
    async redirects() {
        return [{ source: '/user-tracking', destination: '/users', permanent: false }];
    },
    async rewrites() {
        return {
            beforeFiles:
                process.env.NODE_ENV === 'development'
                    ? [{ source: '/sw.js', destination: '/dev-worker.js' }]
                    : [],
            afterFiles: [
                {
                    source: '/:section(invoice|users|cash-book|ledger|accounts|reports|previous-records|backup|audit-history|settings|login|signin|forgot-password|verify-otp)',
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
