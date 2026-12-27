import type { NextConfig } from 'next';

const config: NextConfig = {
    distDir: process.env.ERP_LOCAL_DEMO === '1' ? '.next-demo' : '.next',
    reactStrictMode: true,
    devIndicators: false,
    serverExternalPackages: ['@netlify/database'],
    async redirects() {
        return [
            { source: '/user-tracking', destination: '/users', permanent: false },
            { source: '/invoice', destination: '/customers', permanent: false },
        ];
    },
    async rewrites() {
        return {
            beforeFiles:
                process.env.NODE_ENV === 'development'
                    ? [{ source: '/sw.js', destination: '/dev-worker.js' }]
                    : [],
            afterFiles: [
                {
                    source: '/:section(invoice|customers|users|cash-book|ledger|accounts|reports|previous-records|backup|audit-history|settings|login|signin|signup|forgot-password|verify-otp)',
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
